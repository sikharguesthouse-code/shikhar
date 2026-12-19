import app from '../server/src/index.js';

export default function handler(req,res){
  const url=new URL(req.url,'https://localhost');
  const route=url.searchParams.get('route');
  if(route===null){res.statusCode=404;return res.end('Not found')}
  url.searchParams.delete('route');
  req.url=`/api/${route.replace(/^\/+/, '')}${url.search}`;
  return app(req,res);
}
