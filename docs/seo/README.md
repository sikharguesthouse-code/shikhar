# Shikhar Palace SEO handover

## 1. Project files and launch

The application uses React 18, Vite, Express and Prisma. The implementation lives in the following files.

| File | Purpose |
| --- | --- |
| vercel.json | 301 redirects to the main hostname and page rewrites |
| client/scripts/seo-meta.js | Page titles and descriptions |
| client/scripts/seo-content.js | English and Hindi copy, FAQ answers |
| client/scripts/seo-schema.js | Hotel, room, FAQ and breadcrumb JSON-LD |
| client/scripts/search-pages.js | Static HTML, canonical URLs, social tags, sitemap and robots |
| client/scripts/optimize-photos.js | WebP conversion for bundled hotel photos |
| client/src/SearchContent.jsx | Visible content and metadata during navigation |
| docs/seo/articles.md | First two editorial drafts |

Run from the repository root.

```sh
npm ci
npm run build -w client
```

The output is in client/dist. Inspect index.html, seo/*.html, sitemap.xml and robots.txt. The Vercel production build also runs the existing database migration and seed command. Review the deployment before making it public.

The static HTML contains the editorial sections. The React interface renders additional booking and hotel data after loading. New categories or packages require corresponding metadata, static routes and sitemap entries. The current static content uses the confirmed starting prices; update the copy when the owner changes rates.

The www and previous production hostname redirect to the primary domain. Update any external integrations using the previous hostname to the new domain before enabling redirects. Keep preview deployments out of search through the Vercel deployment settings. Verify the actual redirect status and all page URLs after deployment.

## 2. Owner details to confirm

The public calling and WhatsApp number is +91 97537 69084. The address is 5QPF+F3Q Kanch ka Ghoda, Bhagsipura, Lakherwadi, Kamri Marg, Ujjain, Madhya Pradesh 456006. The approximate temple distance is 500 metres. Confirm the map pin and the actual walking route. Check-in and checkout times remain to be confirmed. Add confirmed times and geographic coordinates to the Hotel schema only after the owner supplies them. The cancellation and refund policy also needs an owner decision before publishing payment terms.

## 3. Google Business Profile

Suggested description

> Shikhar Palace offers family accommodation in Ujjain, approximately 500 metres from Mahakaleshwar Temple and 100 metres from Khade Hanuman. Choose from double-bed, four-bed and six-bed rooms with air conditioning and Wi-Fi. The hotel has a separate entrance and nearby parking. Ask about room availability and sightseeing enquiries for Ujjain, Omkareshwar and Indore. Call or WhatsApp our team to plan your visit.

Use Hotel as the primary category if it describes the business. Consider a secondary category only when it accurately describes the property and is offered by Google. List AC, Wi-Fi and separate entrance where the profile supports them. Describe parking as nearby. Use the real business name without adding search keywords.

Ten post ideas

1. Introduce the property and show the entrance.
2. Show the double-bed room.
3. Explain the four-bed family option.
4. Show the six-bed room.
5. Share directions from the hotel to Mahakaleshwar Temple.
6. Explain how to check room availability.
7. Introduce the Ujjain and Omkareshwar itinerary.
8. Describe the optional Indore route.
9. Share a practical tip for visiting Mahakal Lok.
10. Explain how to ask about nearby parking.

Review reply template

> Thank you for staying at Shikhar Palace and sharing your experience. We appreciate your feedback about [specific detail]. [If there was a problem, acknowledge it and offer a way to contact the hotel.] We hope to welcome you again.

Review request for all guests

> Thank you for staying at Shikhar Palace. We would appreciate an honest review of your visit on Google. You can share your feedback here [GOOGLE REVIEW LINK]. Thank you for your time.

Use the profile's review link or QR code. Ask guests consistently and do not offer incentives or request only positive reviews. See https://support.google.com/business/answer/16816815 .

## 4. Blog plan

| Topic | Target query |
| --- | --- |
| Official aarti planning | Bhasma Aarti booking Ujjain |
| One day in Ujjain | one day Ujjain itinerary |
| Temple visit planning | Mahakaleshwar Temple visit guide |
| A flexible family schedule | Ujjain family trip itinerary |
| Omkareshwar transport | Ujjain to Omkareshwar taxi |
| Two temple towns | Ujjain Omkareshwar darshan package |
| Three city route | Ujjain Omkareshwar Indore tour |
| Seasonal planning | best time to visit Ujjain |
| Walking routes | hotel near Mahakal Mandir Ujjain |
| Mahakal Lok visit | Mahakal Lok visitor guide |
| Riverside visit | Ram Ghat Ujjain guide |
| Temple stops | Harsiddhi Temple Ujjain |
| Additional sightseeing | Kal Bhairav Ujjain visit |
| Room planning | family rooms in Ujjain |
| Travel checklist | Ujjain pilgrimage travel checklist |

Publish the articles in articles.md after checking current official guidance. These are editorial drafts; the website does not yet have a blog route. Add a blog index, individual URLs and sitemap entries when publishing. Link articles to relevant room, package and contact pages.

## 5. Listings and outreach

Consider these platforms where eligible. Check fees, availability and editorial policies before applying. Listing sites may require a commercial agreement. Avoid duplicate listings.

1. Google Business Profile
2. Bing Places for Business
3. Apple Business Connect
4. MakeMyTrip
5. Goibibo
6. Booking.com
7. Agoda
8. Expedia
9. Cleartrip
10. Yatra
11. EaseMyTrip
12. Airbnb, if the property is eligible
13. Tripadvisor
14. Justdial
15. Sulekha
16. Trip.com
17. Hotels.com
18. trivago
19. Madhya Pradesh Tourism, for relevant editorial opportunities
20. Ujjain district tourism office, for relevant local information

The last two are outreach opportunities and may not offer self-service listings. Hotels.com and trivago may receive inventory through partner channels. Google Hotel free booking links have separate eligibility and integration requirements. OTAs can take commissions. Keep inventory synchronized manually until a channel manager is connected to avoid double bookings.

Outreach email

> Subject: Shikhar Palace Ujjain information for your travel guide
>
> Hello [name],
>
> We run Shikhar Palace, a family hotel in Ujjain about 500 metres from Mahakaleshwar Temple. Our website is https://shikharpalaceujjain.com . If you are updating a relevant Ujjain travel guide, we can provide accurate room details, photographs and contact information for your editorial consideration.
>
> Thank you for your time,
> [Name and role]

## 6. Performance checklist

- Test mobile pages with https://pagespeed.web.dev/ and the Search Console Core Web Vitals report.
- Aim for LCP at or below 2.5 seconds, INP at or below 200 ms and CLS at or below 0.1 at the 75th percentile.
- Prioritize the hero image, lazy-load below-the-fold images, and reserve image dimensions.
- Use descriptive alt text based on the actual image. Examples include “Shikhar Palace room with two beds” only when the photo shows two beds, “Bathroom shower at Shikhar Palace” and “View from the hotel window”.
- Uploads in Blob need separate image processing if resized variants are wanted. The bundled photo build handles only local images.
- Keep navigation links to rooms, packages and contact visible. Link package pages to room availability and room pages to sightseeing enquiries.
- Test with the Google Rich Results Test and URL Inspection. FAQ rich results are generally restricted to authoritative government and health sites. Markup must match visible content.
- Use Search Console to submit https://shikharpalaceujjain.com/sitemap.xml after deployment. Request indexing of the homepage and monitor queries.

## 7. 30, 60 and 90 days

**First 30 days** Deploy and verify the domain, redirects, sitemap and metadata. Verify the Business Profile and Search Console. Confirm hotel details, upload actual photographs and collect honest guest feedback.

**By 60 days** Publish the two reviewed guides, complete relevant listings and contact local travel partners. Check mobile performance and fix issues found in the reports.

**By 90 days** Review Search Console queries, clicks and average positions. Refresh useful pages using real guest questions and verified information. Continue outreach and track direct booking enquiries. Rankings vary by location and competition and cannot be guaranteed.

Further reading

- https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics
- https://developers.google.com/search/docs/appearance/structured-data/sd-policies
- https://support.google.com/business/answer/7091
- https://web.dev/articles/vitals
