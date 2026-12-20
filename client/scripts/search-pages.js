import {pages} from './seo-meta.js';
import {copy,extra,hindi,faq,planning,notes} from './seo-content.js';
import {origin,structuredData} from './seo-schema.js';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';


const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const template=await readFile('dist/index.html','utf8');
await mkdir('dist/seo',{recursive:true});
for(const [route,title,description] of pages){
  const url=origin+route;
  const ld=structuredData(route);
  const head=`<link rel="canonical" href="${escape(url)}"/><meta property="og:title" content="${escape(title)}"/><meta property="og:description" content="${escape(description)}"/><meta property="og:url" content="${escape(url)}"/><meta property="og:type" content="website"/><meta name="twitter:card" content="summary"/><meta name="twitter:title" content="${escape(title)}"/><meta name="twitter:description" content="${escape(description)}"/><script type="application/ld+json">${JSON.stringify(ld).replaceAll('<','\\u003c')}</script>`;
  const sections=[...(copy[route]||[]),...[extra[route],planning[route],notes[route]].filter(Boolean)];
  const renderSections=items=>items.map(([h,p])=>`<section><h2>${escape(h)}</h2><p>${escape(p)}</p></section>`).join('');
  const fallback=`<main><h1>${escape(title)}</h1><p>${escape(description)}</p>${renderSections(sections)}${hindi[route]?`<section lang="hi"><h2>हिंदी में जानकारी</h2>${renderSections(hindi[route])}</section>`:''}${route==='/faq'?faq.map(([q,a])=>`<section><h2>${escape(q)}</h2><p>${escape(a)}</p></section>`).join(''):''}<nav>${pages.map(([p,t])=>`<a href="${escape(p)}">${escape(t)}</a>`).join(' ')}</nav></main>`;
  const html=template.replace(/<title>.*?<\/title>/s,`<title>${escape(title)}</title>`).replace(/<meta name="description"[^>]*>/,`<meta name="description" content="${escape(description)}"/>`).replace('</head>',head+'</head>').replace('<div id="root"></div>',`<div id="root">${fallback}</div>`);
  await writeFile(path.join('dist/seo',route==='/'?'home.html':route.slice(1).replaceAll('/','-')+'.html'),html);
  if(route==='/') await writeFile('dist/index.html',html);
}
await writeFile('dist/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map(([p])=>`<url><loc>${escape(origin+p)}</loc></url>`).join('')}</urlset>`);
await writeFile('dist/robots.txt',`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /confirmation/\nSitemap: ${origin}/sitemap.xml\n`);
await writeFile('dist/seo/private.html',template.replace('</head>','<meta name="robots" content="noindex, nofollow"/></head>'));
