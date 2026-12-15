import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
const assets=JSON.parse(await readFile(new URL('../../../docs/generated-assets.json',import.meta.url),'utf8'));
for(const {name,path} of assets){const hero=name==='hero';await sharp(path).resize({width:hero?2200:1440,withoutEnlargement:true}).webp({quality:87}).toFile(`public/images/${hero?'hero/hero':`vehicles/${name}`}.webp`);console.log(`Optimized ${name}`);}
