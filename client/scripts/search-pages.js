import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';

const origin=(process.env.SITE_URL||'https://shikhar-theta.vercel.app').replace(/\/$/,'');
const pages=[
  ['/','Shikhar Palace Ujjain | Hotel near Mahakaleshwar Temple','Book a stay at Shikhar Palace in Ujjain, approximately 500 metres from Mahakaleshwar Temple. Explore rooms and tour packages.'],
  ['/about','About Shikhar Palace | Ujjain','Learn about Shikhar Palace, family accommodation in Ujjain near Mahakaleshwar Temple.'],
  ['/rooms','Rooms at Shikhar Palace Ujjain','Explore double, four-bed and six-bed rooms at Shikhar Palace in Ujjain. Check availability for your visit.'],
  ['/rooms/double-bed','Double-Bed Room | Shikhar Palace Ujjain','Explore the air-conditioned double-bed room for two at Shikhar Palace, Ujjain.'],
  ['/rooms/four-bed','Four-Bed Room | Shikhar Palace Ujjain','Explore the family room for up to four guests at Shikhar Palace, Ujjain.'],
  ['/rooms/six-bed','Six-Bed Room | Shikhar Palace Ujjain','Explore accommodation for up to six guests at Shikhar Palace, Ujjain.'],
  ['/packages','Ujjain Tour Packages | Shikhar Palace','Explore sightseeing packages for Ujjain, Omkareshwar and Indore with Shikhar Palace.'],
  ['/packages/ujjain-omkareshwar','Ujjain and Omkareshwar Darshan | Shikhar Palace','Explore a two to three day Ujjain and Omkareshwar pilgrimage itinerary. Enquire with Shikhar Palace.'],
  ['/packages/ujjain-omkareshwar-indore','Ujjain, Omkareshwar and Indore Tour | Shikhar Palace','Explore a three to four day itinerary covering Ujjain, Omkareshwar and Indore.'],
  ['/gallery','Hotel Gallery | Shikhar Palace Ujjain','View photos of Shikhar Palace rooms and accommodation in Ujjain.'],
  ['/contact','Contact Shikhar Palace Ujjain','Find contact information and plan your visit to Shikhar Palace in Ujjain.'],
  ['/faq','FAQs | Shikhar Palace Ujjain','Find answers about staying at Shikhar Palace, parking and tour enquiries.']
];
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const template=await readFile('dist/index.html','utf8');
await mkdir('dist/seo',{recursive:true});
for(const [route,title,description] of pages){
  const url=origin+route;
  const ld=route==='/'?{ '@context':'https://schema.org','@type':'Hotel',name:'Shikhar Palace',url,address:{'@type':'PostalAddress',addressLocality:'Ujjain',addressRegion:'Madhya Pradesh',addressCountry:'IN'}}:null;
  const head=`<link rel="canonical" href="${escape(url)}"/><meta property="og:title" content="${escape(title)}"/><meta property="og:description" content="${escape(description)}"/><meta property="og:url" content="${escape(url)}"/><meta property="og:type" content="website"/>${ld?`<script type="application/ld+json">${JSON.stringify(ld)}</script>`:''}`;
  const fallback=`<main><h1>${escape(title)}</h1><p>${escape(description)}</p><nav>${pages.map(([p,t])=>`<a href="${escape(p)}">${escape(t)}</a>`).join(' ')}</nav></main>`;
  const html=template.replace(/<title>.*?<\/title>/s,`<title>${escape(title)}</title>`).replace(/<meta name="description"[^>]*>/,`<meta name="description" content="${escape(description)}"/>`).replace('</head>',head+'</head>').replace('<div id="root"></div>',`<div id="root">${fallback}</div>`);
  await writeFile(path.join('dist/seo',route==='/'?'home.html':route.slice(1).replaceAll('/','-')+'.html'),html);
  if(route==='/') await writeFile('dist/index.html',html);
}
await writeFile('dist/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map(([p])=>`<url><loc>${escape(origin+p)}</loc></url>`).join('')}</urlset>`);
await writeFile('dist/robots.txt',`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /confirmation/\nSitemap: ${origin}/sitemap.xml\n`);
await writeFile('dist/seo/private.html',template.replace('</head>','<meta name="robots" content="noindex, nofollow"/></head>'));
