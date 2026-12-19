import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import multer from 'multer';
import { put } from '@vercel/blob';
import { v2 as cloudinary } from 'cloudinary';
import Razorpay from 'razorpay';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { verifyCheckoutSignature, verifyWebhookSignature, paymentMatchesBooking } from './payment.js';

const db = new PrismaClient();
const app = express();
export default app;
app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({origin: process.env.CLIENT_URL?.split(',') || 'http://localhost:5173',credentials:true}));
app.post('/api/payments/webhook',express.raw({type:'application/json',limit:'1mb'}),async(req,res,next)=>{
  try {
    if(!verifyWebhookSignature(req.body,req.headers['x-razorpay-signature'],process.env.RAZORPAY_WEBHOOK_SECRET))return res.status(401).json({error:'Invalid webhook signature'});
    const event=JSON.parse(req.body.toString('utf8'));
    if(event.event!=='payment.captured')return res.json({ok:true});
    const payment=event.payload?.payment?.entity;
    const booking=await db.booking.findUnique({where:{razorpayOrderId:payment?.order_id||''}});
    if(!booking||!paymentMatchesBooking(payment,booking))return res.status(409).json({error:'Payment does not match a booking'});
    const outcome=await recordCapturedPayment(booking,payment.id);
    return res.json({ok:true,outcome});
  } catch(error){next(error)}
});
app.use(express.json({limit:'1mb'}));
app.use(cookieParser());
app.use('/api',rateLimit({windowMs:15*60*1000,limit:120}));
const api = express.Router();
const secret = process.env.JWT_SECRET;
const fail = (res,code,message) => res.status(code).json({error:message});
const parse = (schema,req,res) => { const result=schema.safeParse(req.body); if(!result.success){fail(res,400,result.error.issues[0].message);return null} return result.data };
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const person = {name:z.string().trim().min(2).max(100),phone:z.string().regex(/^[+\d\s()-]{10,20}$/)};
const bookingSchema=z.object({roomId:z.string(),checkIn:date,checkOut:date,guests:z.coerce.number().int().min(1).max(12),...person,email:z.union([z.string().email(),z.literal('')]).optional(),requests:z.string().max(1000).optional()});
const validDates=(a,b)=>{const start=new Date(a+'T00:00:00Z'),end=new Date(b+'T00:00:00Z');return !Number.isNaN(+start)&&!Number.isNaN(+end)&&start.toISOString().slice(0,10)===a&&end.toISOString().slice(0,10)===b&&start>=new Date(new Date().toISOString().slice(0,10)+'T00:00:00Z')&&end>start&&(+end-start)/86400000<=30};
const activeBooking={status:{in:['PENDING','CONFIRMED','CHECKED_IN']}};
const auth=(req,res,next)=>{try{const token=req.cookies.admin_token||req.headers.authorization?.replace(/^Bearer /,'');req.admin=jwt.verify(token,secret);next()}catch{fail(res,401,'Admin sign in required')}};
const wrap=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
const safeBooking={id:true,reference:true,checkIn:true,checkOut:true,guests:true,name:true,phone:true,email:true,requests:true,total:true,status:true,paymentStatus:true,room:{select:{label:true,category:{select:{name:true}}}}};
const expireHolds=()=>db.booking.updateMany({where:{status:'PENDING',holdExpiresAt:{lt:new Date()}},data:{status:'CANCELLED'}});
const razorpayClient=()=>new Razorpay({key_id:process.env.RAZORPAY_KEY_ID,key_secret:process.env.RAZORPAY_KEY_SECRET});
async function recordCapturedPayment(booking,paymentId){
  if(booking.paymentStatus==='PAID'){
    if(booking.razorpayPaymentId!==paymentId)throw Error('Different payment already recorded for booking');
    return booking.status==='CONFIRMED'?'confirmed':'review';
  }
  const confirmed=await db.booking.updateMany({where:{id:booking.id,status:'PENDING',paymentStatus:'UNPAID',holdExpiresAt:{gt:new Date()}},data:{status:'CONFIRMED',paymentStatus:'PAID',razorpayPaymentId:paymentId,holdExpiresAt:null}});
  if(confirmed.count)return 'confirmed';
  await db.booking.updateMany({where:{id:booking.id,paymentStatus:'UNPAID'},data:{paymentStatus:'PAID',razorpayPaymentId:paymentId}});
  return 'review';
}

api.get('/health',(_,res)=>res.json({ok:true}));
api.get('/public',wrap(async(_,res)=>{const [categories,packages,faqs,settings]=await Promise.all([db.roomCategory.findMany({include:{rooms:{where:{active:true},select:{id:true,label:true}}},orderBy:{price:'asc'}}),db.package.findMany({where:{active:true}}),db.faq.findMany({orderBy:{order:'asc'}}),db.siteSetting.findMany()]);res.json({categories,packages,faqs,settings:Object.fromEntries(settings.map(s=>[s.key,s.value]))})}));
api.get('/availability',wrap(async(req,res)=>{const {categoryId,checkIn,checkOut}=req.query;if(!categoryId||!validDates(checkIn,checkOut))return fail(res,400,'Choose valid dates within 30 nights');await expireHolds();const rooms=await db.room.findMany({where:{categoryId,active:true},select:{id:true,label:true,bookings:{where:{...activeBooking,checkIn:{lt:new Date(checkOut)},checkOut:{gt:new Date(checkIn)}},select:{id:true}}}});res.json({rooms:rooms.filter(r=>!r.bookings.length).map(({id,label})=>({id,label})),available:rooms.filter(r=>!r.bookings.length).length})}));
api.post('/bookings',wrap(async(req,res)=>{const data=parse(bookingSchema,req,res);if(!data)return;if(!validDates(data.checkIn,data.checkOut))return fail(res,400,'Choose valid dates within 30 nights');await expireHolds();const room=await db.room.findUnique({where:{id:data.roomId},include:{category:true}});if(!room?.active)return fail(res,404,'Room unavailable');if(data.guests>room.category.capacity)return fail(res,400,'Too many guests for this room');const nights=(new Date(data.checkOut)-new Date(data.checkIn))/86400000;const paymentConfigured=!!(process.env.RAZORPAY_KEY_ID&&process.env.RAZORPAY_KEY_SECRET);try{const booking=await db.booking.create({data:{...data,email:data.email||null,checkIn:new Date(data.checkIn),checkOut:new Date(data.checkOut),total:nights*room.category.price,reference:'SP-'+crypto.randomBytes(4).toString('hex').toUpperCase(),status:paymentConfigured?'PENDING':'CONFIRMED',holdExpiresAt:paymentConfigured?new Date(Date.now()+15*60000):null},select:safeBooking});res.status(201).json({...booking,paymentRequired:paymentConfigured})}catch(e){if(e.code==='P2002'||e.code==='P2010'||e.code==='23P01'||e.message?.includes('booking_no_overlap'))return fail(res,409,'That room has just been booked. Please choose another.');throw e}}));
api.get('/bookings/:reference',wrap(async(req,res)=>{const booking=await db.booking.findUnique({where:{reference:req.params.reference},select:{reference:true,name:true,checkIn:true,checkOut:true,guests:true,total:true,status:true,paymentStatus:true,room:{select:{label:true,category:{select:{name:true}}}}}});if(!booking)return fail(res,404,'Booking not found');res.json(booking)}));
api.post('/payments/order',wrap(async(req,res)=>{
  if(!process.env.RAZORPAY_KEY_ID||!process.env.RAZORPAY_KEY_SECRET)return fail(res,503,'Online payment is not configured');
  const data=parse(z.object({reference:z.string().min(3)}),req,res);if(!data)return;
  const booking=await db.booking.findUnique({where:{reference:data.reference}});
  if(!booking||booking.status!=='PENDING'||!booking.holdExpiresAt||booking.holdExpiresAt<new Date())return fail(res,409,'Booking hold expired');
  let orderId=booking.razorpayOrderId;
  if(!orderId){const order=await razorpayClient().orders.create({amount:booking.total*100,currency:'INR',receipt:booking.reference});orderId=order.id;await db.booking.update({where:{id:booking.id},data:{razorpayOrderId:orderId}})}
  res.json({orderId,key:process.env.RAZORPAY_KEY_ID,amount:booking.total*100,currency:'INR'});
}));
api.post('/payments/verify',wrap(async(req,res)=>{
  if(!process.env.RAZORPAY_KEY_ID||!process.env.RAZORPAY_KEY_SECRET)return fail(res,503,'Online payment is not configured');
  const data=parse(z.object({reference:z.string(),razorpay_order_id:z.string(),razorpay_payment_id:z.string(),razorpay_signature:z.string()}),req,res);if(!data)return;
  const booking=await db.booking.findUnique({where:{reference:data.reference}});
  if(!booking||booking.razorpayOrderId!==data.razorpay_order_id)return fail(res,400,'Invalid payment order');
  if(!verifyCheckoutSignature(booking.razorpayOrderId,data.razorpay_payment_id,data.razorpay_signature,process.env.RAZORPAY_KEY_SECRET))return fail(res,400,'Invalid payment signature');
  const payment=await razorpayClient().payments.fetch(data.razorpay_payment_id);
  if(!paymentMatchesBooking(payment,booking))return fail(res,409,'Payment has not been captured for this booking');
  const outcome=await recordCapturedPayment(booking,payment.id);
  if(outcome!=='confirmed')return fail(res,409,'Payment received after the room hold expired. Please contact the hotel for resolution.');
  res.json({ok:true});
}));
api.post('/enquiries',wrap(async(req,res)=>{const data=parse(z.object({packageId:z.string(),...person,travellers:z.coerce.number().int().min(1).max(100),travelDate:date,days:z.coerce.number().int().min(1).max(30),requirements:z.string().max(1000).optional()}),req,res);if(!data)return;const pkg=await db.package.findUnique({where:{id:data.packageId}});if(!pkg?.active)return fail(res,404,'Package not found');const enquiry=await db.enquiry.create({data:{...data,travelDate:new Date(data.travelDate)}});res.status(201).json({id:enquiry.id,message:'Thank you. Your enquiry has been received.'})}));
api.post('/admin/login',wrap(async(req,res)=>{if(!secret)return fail(res,503,'Admin authentication is not configured');const data=parse(z.object({email:z.string().email(),password:z.string()}),req,res);if(!data)return;const admin=await db.admin.findUnique({where:{email:data.email.toLowerCase()}});if(!admin||!await bcrypt.compare(data.password,admin.passwordHash))return fail(res,401,'Invalid credentials');const token=jwt.sign({id:admin.id,email:admin.email},secret,{expiresIn:'8h'});res.cookie('admin_token',token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',maxAge:8*3600000});res.json({email:admin.email})}));
api.post('/admin/logout',(_,res)=>{res.clearCookie('admin_token');res.json({ok:true})});
api.get('/admin/me',auth,(req,res)=>res.json(req.admin));
api.get('/admin/dashboard',auth,wrap(async(_,res)=>{const [bookings,enquiries,rooms]=await Promise.all([db.booking.findMany({include:{room:{include:{category:true}}},orderBy:{createdAt:'desc'}}),db.enquiry.findMany({include:{package:true},orderBy:{createdAt:'desc'}}),db.room.findMany({include:{category:true},orderBy:{label:'asc'}})]);res.json({bookings,enquiries,rooms})}));
api.post('/admin/bookings',auth,wrap(async(req,res)=>{const data=parse(bookingSchema,req,res);if(!data)return;if(!validDates(data.checkIn,data.checkOut))return fail(res,400,'Invalid dates');const room=await db.room.findUnique({where:{id:data.roomId},include:{category:true}});if(!room?.active||data.guests>room.category.capacity)return fail(res,400,'Invalid room or guest count');try{const booking=await db.booking.create({data:{...data,email:data.email||null,checkIn:new Date(data.checkIn),checkOut:new Date(data.checkOut),total:(new Date(data.checkOut)-new Date(data.checkIn))/86400000*room.category.price,reference:'SP-'+crypto.randomBytes(4).toString('hex').toUpperCase(),status:'CONFIRMED',source:'STAFF'}});res.status(201).json(booking)}catch(e){if(e.code==='23P01'||e.message?.includes('booking_no_overlap'))return fail(res,409,'Room already booked for these dates');throw e}}));
api.patch('/admin/bookings/:id',auth,wrap(async(req,res)=>{const data=parse(z.object({status:z.enum(['PENDING','CONFIRMED','CANCELLED','CHECKED_IN','CHECKED_OUT']).optional(),paymentStatus:z.enum(['UNPAID','PAID','REFUNDED']).optional()}),req,res);if(!data)return;const updated=await db.booking.update({where:{id:req.params.id},data});res.json(updated)}));
api.put('/admin/categories/:id',auth,wrap(async(req,res)=>{const data=parse(z.object({name:z.string().min(2),description:z.string(),capacity:z.coerce.number().int().min(1),beds:z.coerce.number().int().min(1),price:z.coerce.number().int().min(1),amenities:z.array(z.string()),images:z.array(z.string().url())}),req,res);if(!data)return;res.json(await db.roomCategory.update({where:{id:req.params.id},data}))}));
api.post('/admin/categories',auth,wrap(async(req,res)=>{const data=parse(z.object({slug:z.string().regex(/^[a-z0-9-]+$/),name:z.string(),description:z.string(),capacity:z.number().int().min(1),beds:z.number().int().min(1),price:z.number().int().min(1),amenities:z.array(z.string()),images:z.array(z.string().url())}),req,res);if(data)res.status(201).json(await db.roomCategory.create({data}))}));
api.post('/admin/rooms',auth,wrap(async(req,res)=>{const data=parse(z.object({categoryId:z.string(),label:z.string().min(1)}),req,res);if(data)res.status(201).json(await db.room.create({data}))}));
api.patch('/admin/rooms/:id',auth,wrap(async(req,res)=>{const data=parse(z.object({active:z.boolean().optional(),label:z.string().min(1).optional(),categoryId:z.string().optional()}),req,res);if(data)res.json(await db.room.update({where:{id:req.params.id},data}))}));
api.put('/admin/packages/:id',auth,wrap(async(req,res)=>{const schema=z.object({title:z.string().min(2),duration:z.string(),description:z.string(),destinations:z.array(z.string()),inclusions:z.array(z.string()),exclusions:z.array(z.string()),itinerary:z.array(z.object({day:z.string(),title:z.string(),description:z.string()})),transport:z.string(),price:z.coerce.number().int().min(0).nullable(),images:z.array(z.string().url()),active:z.boolean()});const data=parse(schema,req,res);if(data)res.json(await db.package.update({where:{id:req.params.id},data}))}));
api.post('/admin/packages',auth,wrap(async(req,res)=>{const data=parse(z.object({slug:z.string(),title:z.string(),duration:z.string(),description:z.string(),destinations:z.array(z.string()),inclusions:z.array(z.string()),exclusions:z.array(z.string()),itinerary:z.array(z.any()),transport:z.string(),price:z.number().nullable(),images:z.array(z.string()),active:z.boolean()}),req,res);if(data)res.status(201).json(await db.package.create({data}))}));
api.patch('/admin/enquiries/:id',auth,wrap(async(req,res)=>{const data=parse(z.object({status:z.enum(['NEW','CONTACTED','CLOSED'])}),req,res);if(data)res.json(await db.enquiry.update({where:{id:req.params.id},data}))}));
api.put('/admin/settings/:key',auth,wrap(async(req,res)=>{if(!['hotel','home','contact','gallery'].includes(req.params.key))return fail(res,400,'Invalid setting');const value=req.body?.value;if(typeof value!=='object'||value===null)return fail(res,400,'Invalid value');res.json(await db.siteSetting.upsert({where:{key:req.params.key},create:{key:req.params.key,value},update:{value}}))}));
api.post('/admin/faqs',auth,wrap(async(req,res)=>{const data=parse(z.object({question:z.string(),answer:z.string(),order:z.number().int()}),req,res);if(data)res.status(201).json(await db.faq.create({data}))}));
api.put('/admin/faqs/:id',auth,wrap(async(req,res)=>{const data=parse(z.object({question:z.string(),answer:z.string(),order:z.number().int()}),req,res);if(data)res.json(await db.faq.update({where:{id:req.params.id},data}))}));
api.delete('/admin/faqs/:id',auth,wrap(async(req,res)=>{await db.faq.delete({where:{id:req.params.id}});res.json({ok:true})}));
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:4*1024*1024},fileFilter:(_,file,cb)=>cb(null,['image/jpeg','image/png','image/webp'].includes(file.mimetype))});
api.post('/admin/upload',auth,upload.single('image'),wrap(async(req,res)=>{if(!req.file)return fail(res,400,'Upload a JPG, PNG, or WebP image under 4 MB');if(process.env.BLOB_READ_WRITE_TOKEN){const extension={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[req.file.mimetype];const blob=await put(`shikhar-palace/${crypto.randomUUID()}.${extension}`,req.file.buffer,{access:'public',contentType:req.file.mimetype});return res.json({url:blob.url})}if(!process.env.CLOUDINARY_CLOUD_NAME)return fail(res,503,'Photo storage is not configured');cloudinary.config({cloud_name:process.env.CLOUDINARY_CLOUD_NAME,api_key:process.env.CLOUDINARY_API_KEY,api_secret:process.env.CLOUDINARY_API_SECRET});const result=await new Promise((resolve,reject)=>{const stream=cloudinary.uploader.upload_stream({folder:'shikhar-palace',resource_type:'image'},(err,data)=>err?reject(err):resolve(data));stream.end(req.file.buffer)});res.json({url:result.secure_url})}));
app.use('/api',api);
app.use((err,req,res,next)=>{console.error(err);if(err.code==='P2025')return fail(res,404,'Record not found');if(err.code==='P2002')return fail(res,409,'Already exists');fail(res,500,'An unexpected error occurred')});
if(!process.env.VERCEL){const port=Number(process.env.PORT||4000);app.listen(port,()=>console.log(`API listening on ${port}`))}
