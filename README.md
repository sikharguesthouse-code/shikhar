# Shikhar Palace

React/Vite frontend and Express/Prisma/PostgreSQL API for the eight-room Shikhar Palace in Ujjain.

## Local setup

1. Install Node.js 22 and PostgreSQL 16 or newer.
2. Run `npm install` in this directory.
3. Copy `server/.env.example` to `server/.env` and set `DATABASE_URL`, a long random `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
4. Run `npx prisma migrate deploy --schema server/prisma/schema.prisma`.
5. Run `npm run db:seed -w server`. The seed adds the three categories, exactly eight physical rooms, two packages, FAQs, and the admin account. Re-running it does not reset existing bookings or owner edits.
6. Run `npm run dev`. The frontend is at `http://localhost:5173` and the API at `http://localhost:4000/api`.

The admin page is `/admin`. Add real property and room photos, the exact address, map link, phone number, WhatsApp number, package prices and any updated itineraries there before launch. Empty photo areas are intentional; no generated or stock image is presented as a real hotel room. The map button appears when the owner supplies an exact map URL.

## Deployment on Vercel

Create **one Vercel project** with its root at this repository (`D:\shikhar` locally). The root `vercel.json` builds the React frontend into `client/dist`, routes `/api/*` to the Express Vercel Function, and routes other URLs to the React app. The frontend uses same-origin `/api` requests, so `VITE_API_URL` is unnecessary in production. Set the project build command to `npm run build` and output directory to `client/dist` if Vercel asks for overrides. The health endpoint is `/api/health`.

Vercel no longer operates a first-party Postgres database. Add **Neon Postgres from the Vercel Marketplace** to this project; the database is provisioned and managed through Vercel and injects connection variables. The application uses `DATABASE_URL`. Use the database's direct connection URL to run `npx prisma migrate deploy --schema server/prisma/schema.prisma`, then run `npm run db:seed -w server` once in an environment with the production variables. The migration creates the `btree_gist` extension to enforce non-overlapping room bookings. Enable and verify database backups in the integration settings.

Set `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` as Vercel project environment variables. Set `CLIENT_URL` to the final Vercel or custom-domain HTTPS origin. For admin photo uploads, create a public Vercel Blob store connected to this project. Vercel adds `BLOB_READ_WRITE_TOKEN` automatically; uploaded image URLs are saved in PostgreSQL. Cloudinary remains an optional fallback when Blob is not connected. Set the two Razorpay variables there for payments. Keep all secrets server-side. With Razorpay configured, public bookings hold a room for 15 minutes and require checkout; the API verifies the checkout signature before marking payment paid. Without Razorpay, reservations confirm without online payment. Configure the merchant's refund and cancellation policy before accepting live payments.

### Razorpay setup

1. In the Razorpay Dashboard, select **Test Mode** and generate a Key ID and Key Secret. Put them in `server/.env` locally as `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. Never put the secret in `client/.env` or `VITE_*` variables.
2. Enable automatic payment capture in Razorpay. The application confirms a booking only after it verifies the Checkout signature and fetches a `captured` payment with the expected order, amount, and INR currency.
3. Once deployed on Vercel, add both variables to the Vercel project. Configure a Razorpay webhook at `https://YOUR-DOMAIN/api/payments/webhook`, subscribe to `payment.captured`, and give it a distinct webhook secret. Set the same secret as `RAZORPAY_WEBHOOK_SECRET` in Vercel. Test webhooks cannot reach localhost without a public HTTPS endpoint.
4. Test a successful payment, a failed payment, a dismissed checkout, and a delayed webhook with Test Mode keys. Only after those checks should you use Live Mode keys. A payment captured after the room hold expires is marked paid but its room is **not** re-confirmed automatically; the owner must resolve it in the dashboard and Razorpay (including a refund if appropriate).

Point the chosen domain at Vercel and use Vercel's managed HTTPS. The domain and service accounts must be supplied by the owner.

## Photo storage

In the Vercel project, open Storage, create a public Blob store, and connect it to Production. Public access is needed because hotel and room photos are shown to all visitors. New photos uploaded in the admin dashboard go to Blob when `BLOB_READ_WRITE_TOKEN` is present. The app stores each returned URL in PostgreSQL. Existing bundled photos in `client/public/photos` continue to work. Admin uploads accept JPG, PNG, or WebP files under 4 MB.

## Booking behavior

Each physical room has its own ID. Availability checks booking date intersections, and a PostgreSQL exclusion constraint rejects overlapping reservations even when two customers submit simultaneously. Check-out is an exclusive date. Staff reservations use the same database constraint. Cancelled bookings free the room. Payment holds expire after 15 minutes; the API clears expired holds when availability or booking requests arrive. Prices are stored as whole INR and the nightly rate is captured on each booking.

## Handover checklist

- Update the hotel profile and contact details on the Website admin tab.
- Upload actual hotel, room, and destination photos through the dashboard.
- Confirm room labels, prices, bed configuration and package itinerary/prices.
- Test a booking and a package enquiry on the production URLs.
- Confirm Neon database backups through Vercel, domain DNS and the Razorpay live account.
- Change the initial admin password in Vercel and rerun the seed to update its hash.

External costs depend on the selected Vercel, Neon, Cloudinary, Razorpay and domain plans. Check each provider's current pricing before purchase. No development or maintenance charge is included in this repository.
