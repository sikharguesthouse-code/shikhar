import {faq} from './seo-content.js';
import {pages} from './seo-meta.js';
export const origin='https://shikharpalaceujjain.com';
export function structuredData(route){
  const url=origin+route;
  const graph=[];
  if(route==='/') graph.push({
    '@type':'Hotel','@id':origin+'/#hotel',name:'Shikhar Palace',url,
    telephone:'+91 97537 69084',
    address:{'@type':'PostalAddress',streetAddress:'Kanch ka Ghoda, Bhagsipura, Lakherwadi, Kamri Marg',addressLocality:'Ujjain',addressRegion:'Madhya Pradesh',postalCode:'456006',addressCountry:'IN'},
    amenityFeature:['Air conditioning','Wi-Fi','Separate entrance','Nearby parking'].map(name=>({'@type':'LocationFeatureSpecification',name,value:true}))
  });
  const capacity={'/rooms/double-bed':2,'/rooms/four-bed':4,'/rooms/six-bed':6}[route];
  if(capacity) graph.push({'@type':'HotelRoom',name:pages.find(p=>p[0]===route)?.[1],url,occupancy:{'@type':'QuantitativeValue',value:capacity},containedInPlace:{'@id':origin+'/#hotel'}});
  if(route==='/faq') graph.push({'@type':'FAQPage',mainEntity:faq.map(([name,text])=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}}))});
  if(route!=='/'){
    const parts=route.split('/').filter(Boolean);
    const paths=['/',...parts.map((_,i)=>'/'+parts.slice(0,i+1).join('/'))];
    graph.push({'@type':'BreadcrumbList',itemListElement:paths.map((p,i)=>({'@type':'ListItem',position:i+1,name:p==='/'?'Home':pages.find(x=>x[0]===p)?.[1]||p,item:origin+p}))});
  }
  return {'@context':'https://schema.org','@graph':graph};
}
