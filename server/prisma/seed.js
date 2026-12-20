import 'dotenv/config';
import {PrismaClient} from '@prisma/client';
import bcrypt from 'bcryptjs';
const db=new PrismaClient();
const categories=[
 {slug:'double-bed',name:'Double-Bed Room',description:'A comfortable, air-conditioned stay for two, close to Ujjain’s sacred landmarks.',capacity:2,beds:1,price:1800,amenities:['Air conditioning','Wi-Fi','Nearby parking'],images:[],labels:['D01','D02']},
 {slug:'four-bed',name:'Four-Bed Room',description:'Space for a family or small group, with the essentials for a restful visit.',capacity:4,beds:2,price:2500,amenities:['Air conditioning','Wi-Fi','Nearby parking'],images:[],labels:['F01','F02','F03','F04']},
 {slug:'six-bed',name:'Six-Bed Room',description:'A generous room for larger families and groups visiting Ujjain together.',capacity:6,beds:3,price:3000,amenities:['Air conditioning','Wi-Fi','Nearby parking'],images:[],labels:['S01','S02']}
];
for(const {labels,...data} of categories){const category=await db.roomCategory.upsert({where:{slug:data.slug},update:{},create:data});for(const label of labels)await db.room.upsert({where:{label},update:{},create:{label,categoryId:category.id}})}
const packages=[
 {slug:'ujjain-omkareshwar',title:'Ujjain + Omkareshwar Darshan',duration:'2–3 days',description:'A devotional journey through Ujjain and Omkareshwar with planned vehicle travel.',destinations:['Mahakaleshwar Temple','Ujjain Darshan','Omkareshwar Temple'],inclusions:['Planned sightseeing itinerary','Vehicle charges','Transportation for planned destinations'],exclusions:['Meals','Temple tickets or special darshan','Personal expenses'],itinerary:[{day:'Day 1',title:'Arrive in Ujjain',description:'Visit Mahakaleshwar Temple and important Ujjain landmarks.'},{day:'Day 2',title:'Omkareshwar Darshan',description:'Travel to Omkareshwar Temple and return as planned.'},{day:'Day 3 (optional)',title:'More time in Ujjain',description:'Flexible additional local sightseeing before departure.'}],transport:'Vehicle for the planned destinations; exact vehicle and schedule confirmed on enquiry.',price:null,images:[]},
 {slug:'ujjain-omkareshwar-indore',title:'Ujjain + Omkareshwar + Indore',duration:'3–4 days',description:'A longer itinerary combining temple visits with the sights of Indore.',destinations:['Mahakaleshwar Temple','Ujjain Darshan','Omkareshwar Temple','Rajwada Palace','Indore sightseeing'],inclusions:['Planned sightseeing itinerary','Vehicle charges','Transportation for planned destinations'],exclusions:['Meals','Entry tickets','Personal expenses'],itinerary:[{day:'Day 1',title:'Ujjain Darshan',description:'Explore Mahakaleshwar Temple and key religious destinations.'},{day:'Day 2',title:'Omkareshwar',description:'Travel for Omkareshwar Darshan.'},{day:'Day 3',title:'Indore',description:'Visit Rajwada Palace and selected Indore attractions.'},{day:'Day 4 (optional)',title:'Flexible departure',description:'Additional sightseeing or a relaxed return.'}],transport:'Vehicle for the planned destinations; exact vehicle and schedule confirmed on enquiry.',price:null,images:[]}
];
for(const pkg of packages)await db.package.upsert({where:{slug:pkg.slug},update:{},create:pkg});
const settings={hotel:{name:'Shikhar Palace',description:'A comfortable family stay in the heart of Ujjain.',heroImage:'/photos/hotel-8.jpeg',logo:'',address:'Ujjain, Madhya Pradesh',mapUrl:'',phone:'',whatsapp:''},home:{headline:'Your Comfortable Stay in the Heart of Ujjain',intro:'Stay close to the moments that matter. Approximately 100 metres from Khade Hanuman and 500 metres from Mahakaleshwar Temple.'},contact:{email:''},gallery:{images:Array.from({length:8},(_,i)=>`/photos/hotel-${i+1}.jpeg`)}};
for(const [key,value] of Object.entries(settings))await db.siteSetting.upsert({where:{key},update:{},create:{key,value}});
const hotelSetting=await db.siteSetting.findUnique({where:{key:'hotel'}});
if(hotelSetting&&(hotelSetting.value.address==='Ujjain, Madhya Pradesh'||!hotelSetting.value.address)){
  await db.siteSetting.update({where:{key:'hotel'},data:{value:{...hotelSetting.value,address:'5QPF+F3Q Kanch ka Ghoda, Bhagsipura, Lakherwadi, Kamri Marg, Ujjain, Madhya Pradesh 456006'}}});
}
if(hotelSetting&&!hotelSetting.value.whatsapp){
  await db.siteSetting.update({where:{key:'hotel'},data:{value:{...hotelSetting.value,whatsapp:'+919753769084'}}});
}
const faqs=[['How far is the hotel from Mahakaleshwar Temple?','Shikhar Palace is approximately 500 metres from Mahakaleshwar Temple.'],['Is parking available?','Nearby parking is available. Please contact us for current details.'],['What are the check-in and check-out times?','Please contact the hotel to confirm current check-in and check-out times.'],['Can I enquire about a tour package?','Yes. Submit an enquiry on a package page and the team will contact you.']];
if(await db.faq.count()===0)for(let i=0;i<faqs.length;i++)await db.faq.create({data:{question:faqs[i][0],answer:faqs[i][1],order:i}});
if(process.env.ADMIN_EMAIL&&process.env.ADMIN_PASSWORD){await db.admin.upsert({where:{email:process.env.ADMIN_EMAIL.toLowerCase()},update:{},create:{email:process.env.ADMIN_EMAIL.toLowerCase(),passwordHash:await bcrypt.hash(process.env.ADMIN_PASSWORD,12)}});console.log('Admin account ready')}
await db.$disconnect();
