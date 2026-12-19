import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {verifyCheckoutSignature,verifyWebhookSignature,paymentMatchesBooking} from './payment.js';

test('checkout signature binds payment to the stored order',()=>{
  const signature=crypto.createHmac('sha256','test-secret').update('order_123|pay_456').digest('hex');
  assert.equal(verifyCheckoutSignature('order_123','pay_456',signature,'test-secret'),true);
  assert.equal(verifyCheckoutSignature('order_other','pay_456',signature,'test-secret'),false);
  assert.equal(verifyCheckoutSignature('order_123','pay_456','invalid','test-secret'),false);
});

test('webhook signature checks the exact raw bytes',()=>{
  const raw=Buffer.from('{"event":"payment.captured"}');
  const signature=crypto.createHmac('sha256','webhook-secret').update(raw).digest('hex');
  assert.equal(verifyWebhookSignature(raw,signature,'webhook-secret'),true);
  assert.equal(verifyWebhookSignature(Buffer.from('{ "event":"payment.captured"}'),signature,'webhook-secret'),false);
});

test('only a captured payment for the booked order, amount and currency qualifies',()=>{
  const booking={razorpayOrderId:'order_123',total:1800};
  const payment={order_id:'order_123',amount:180000,currency:'INR',status:'captured'};
  assert.equal(paymentMatchesBooking(payment,booking),true);
  assert.equal(paymentMatchesBooking({...payment,status:'authorized'},booking),false);
  assert.equal(paymentMatchesBooking({...payment,amount:100},booking),false);
  assert.equal(paymentMatchesBooking({...payment,order_id:'order_other'},booking),false);
});
