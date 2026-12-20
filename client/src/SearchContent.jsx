import React,{useEffect} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {copy,extra,hindi,faq,planning,notes} from '../scripts/seo-content.js';
import {pages} from '../scripts/seo-meta.js';
import {origin,structuredData} from '../scripts/seo-schema.js';

export default function SearchContent(){
  const {pathname}=useLocation();
  const route=pathname.replace(/\/$/,'')||'/';
  const page=pages.find(([path])=>path===route);
  useEffect(()=>{
    const upsert=(selector,tag,attrs)=>{
      let el=document.head.querySelector(selector);
      if(!el){el=document.createElement(tag);document.head.appendChild(el)}
      Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));
    };
    let script=document.getElementById('page-structured-data')||document.head.querySelector('script[type="application/ld+json"]');
    if(!script){script=document.createElement('script');script.type='application/ld+json';document.head.appendChild(script)}
    script.id='page-structured-data';
    if(!page){script.remove();upsert('meta[name="robots"]','meta',{name:'robots',content:'noindex, nofollow'});return}
    document.head.querySelector('meta[name="robots"]')?.remove();
    const [,title,description]=page;
    document.title=title;
    upsert('meta[name="description"]','meta',{name:'description',content:description});
    upsert('link[rel="canonical"]','link',{rel:'canonical',href:origin+route});
    for(const [key,value] of Object.entries({'og:title':title,'og:description':description,'og:url':origin+route,'og:type':'website'}))
      upsert(`meta[property="${key}"]`,'meta',{property:key,content:value});
    for(const [key,value] of Object.entries({'twitter:card':'summary','twitter:title':title,'twitter:description':description}))
      upsert(`meta[name="${key}"]`,'meta',{name:key,content:value});
    script.textContent=JSON.stringify(structuredData(route));
  },[route]);
  const sections=[...(copy[route]||[]),...[extra[route],planning[route],notes[route]].filter(Boolean)];
  if(!page)return null;
  if(!sections.length&&route!=='/faq')return null;
  return <section className="section container" aria-label="Visitor information">
    <div className="max-w-3xl space-y-6">
      {sections.map(([heading,text])=><section key={heading}><h2 className="text-2xl font-display">{heading}</h2><p className="muted mt-3">{text}</p></section>)}
      {route==='/faq'&&faq.map(([q,a])=><section key={q}><h2 className="text-xl font-display">{q}</h2><p className="muted mt-2">{a}</p></section>)}
      {hindi[route]&&<details lang="hi"><summary>हिंदी में जानकारी</summary>{hindi[route].map(([h,p])=><section className="mt-4" key={h}><h2 className="text-xl">{h}</h2><p className="muted">{p}</p></section>)}</details>}
      <nav aria-label="Explore the hotel" className="flex flex-wrap gap-4">
        <Link className="link-gold" to="/booking">Check room availability</Link>
        <Link className="link-gold" to="/rooms">Compare rooms</Link>
        <Link className="link-gold" to="/packages">Explore tour packages</Link>
        <Link className="link-gold" to="/contact">Contact the hotel</Link>
      </nav>
    </div>
  </section>;
}
