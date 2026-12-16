import {build} from 'esbuild';
import sharp from 'sharp';
import {mkdirSync,rmSync,copyFileSync,readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {dirname} from 'node:path';
rmSync('dist',{recursive:true,force:true});
mkdirSync('dist/js',{recursive:true});
for(const name of readdirSync('assets',{recursive:true,withFileTypes:true})){
 if(!name.isFile()) continue;
 const path=name.parentPath+'/'+name.name;
 const out='dist/'+path;
 mkdirSync(dirname(out),{recursive:true});
 if(path.endsWith('.png')){
   await sharp(path).webp({quality:92,alphaQuality:100}).toFile(out.replace(/\.png$/,'.webp'));
 }else copyFileSync(path,out);
}
copyFileSync('node_modules/phaser/dist/phaser.min.js','dist/js/phaser.min.js');
copyFileSync('node_modules/phaser/LICENSE.md','dist/Phaser-LICENSE.md');
for(const file of ['LICENSE','LICENSES.txt','THIRD_PARTY.md'])copyFileSync(file,'dist/'+file);
const bundle=await build({entryPoints:['src/main.ts'],bundle:true,minify:true,target:'es2020',
 define:{'import.meta.env':'{}'},alias:{phaser:'./phaser-shim.cjs'},write:false});
function webp(text){return text.replaceAll(/assets\/[\w/-]+\.png/g,x=>x.slice(0,-3)+'webp')}
writeFileSync('dist/js/game.js',webp(bundle.outputFiles[0].text));
writeFileSync('dist/index.html',webp(readFileSync('index.html','utf8')));
