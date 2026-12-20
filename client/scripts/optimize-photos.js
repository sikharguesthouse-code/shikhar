import sharp from 'sharp';
import {readdir,mkdir} from 'node:fs/promises';
await mkdir('dist/photos',{recursive:true});
for(const file of await readdir('public/photos')){
  if(!/\.(jpe?g|png)$/i.test(file))continue;
  const stem=file.replace(/\.[^.]+$/,'');
  for(const width of [640,1200]){
    await sharp('public/photos/'+file).rotate().resize({width,withoutEnlargement:true})
      .webp({quality:82}).toFile(`dist/photos/${stem}-${width}.webp`);
  }
}
