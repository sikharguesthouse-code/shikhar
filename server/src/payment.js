import crypto from 'node:crypto';

function matchesSignature(expected, received) {
  if (typeof received !== 'string' || !/^[a-f0-9]{64}$/i.test(received)) return false;
  return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(received, 'hex'));
}

export function verifyCheckoutSignature(orderId, paymentId, signature, secret) {
  if (!orderId || !paymentId || !secret) return false;
  const expected = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
  return matchesSignature(expected, signature);
}

export function verifyWebhookSignature(rawBody, signature, secret) {
  if (!Buffer.isBuffer(rawBody) || !secret) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  return matchesSignature(expected, signature);
}

export function paymentMatchesBooking(payment, booking) {
  return payment?.status === 'captured' &&
    payment.order_id === booking.razorpayOrderId &&
    payment.amount === booking.total * 100 &&
    payment.currency === 'INR';
}
