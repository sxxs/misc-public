// Bundle the static game for file:// play, without requiring npm packages.
import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs'
import {films} from './film.js'
import {fileURLToPath} from 'node:url'
const out=process.argv[2]||'Einheit-Eins.html'
const root=fileURLToPath(new URL('.',import.meta.url))
const read=path=>readFileSync(root+path,'utf8')
function data(path){
  const type=path.endsWith('.woff2')?'font/woff2':path.endsWith('.svg')?'image/svg+xml':path.endsWith('.png')?'image/png':'image/webp'
  return 'data:'+type+';base64,'+readFileSync(root+path).toString('base64')
}
const images=Object.fromEntries(readdirSync(root+'art').filter(f=>f.endsWith('.webp')&&f!=='shaft.webp').map(f=>[f.slice(0,-5),data('art/'+f)]))
const css=read('style.css').replace(/url\(([^)]+)\)/g,(_,p)=>'url('+data(p)+')')
const modules=['lib/icons','laden','pakete','engine','share','save','qr','karte','stand','haze','partitur','stimmung','audio','briefings','film','interlude','licht','schacht','dunkel','bewegung','view','input','proben','zugabe','telefon','briefing','editor','flug','tasten','help','takt','app']
const sounds=Object.fromEntries(['sfx','musik','musik/kapitel','stimme'].flatMap(d=>readdirSync(root+'klang/'+d).filter(f=>f.endsWith('.mp3')).map(f=>[d+'/'+f,readFileSync(root+'klang/'+d+'/'+f).toString('base64')])))
const movies=Object.fromEntries(Object.entries(films)
  .map(([id,f])=>[id,f.source.split('?')[0]])
  .filter(([,path])=>existsSync(root+path))
  .map(([id,path])=>[id,readFileSync(root+path).toString('base64')]))
let js='globalThis.KLANG='+JSON.stringify(sounds)+'\n'+'globalThis.FILM='+JSON.stringify(movies)+'\n'+'const assets='+JSON.stringify(images)+', modules={}\n'
for(const file of modules){
  const src=read(file+'.js')
  const exports=[...src.matchAll(/^export (?:function|class|const) (\w+)/gm)].map(m=>m[1])
  const code=src.replace(/^import (.+) from '\.\/(.+)\.js'/gm,(_,ids,path)=>
    'const '+ids.replace(/ as /g,':').replace(/^(\w+),\s*(?=\{)/,(_,d)=>d+'=modules["'+path+'"].default,')+'=modules["'+path+'"]'+(ids.includes('{')?'':'.default'))
    .replace(/^export default /gm,'const defaultExport=')
    .replace(/^export /gm,'')
    .replace(/'art\/'\+key\+'\.webp'\+\(.*?'\?v=2':''\)/,'assets[key]')
    .replace('src="art/hero0.webp"',()=>'src="'+images.hero0+'"')
    .replace("'art/hero1.webp'",'assets.hero1').replace("'art/vera.webp'",'assets.vera').replace("'art/vera2.webp'",'assets.vera2')
    .replace("'art/icon-512.png'",()=>"'"+data('art/icon-512.png')+"'")
    .replace("'film/periskop.mp4?v=1'",()=>"'data:video/mp4;base64,"+readFileSync(root+'film/periskop.mp4').toString('base64')+"'")
    .replace('src="logo.svg?v=2"', 'src="'+data('logo.svg')+'"')
  if(src.includes('export default '))exports.push('default:defaultExport')
  js+='modules["'+file+'"]=await (async()=>{\n'+code+'\nreturn {'+exports.join(',')+'}\n})()\n'
}
const licenses=readdirSync(root+'lib').filter(f=>f.endsWith('.LICENSE')).map(f=>f+'\n'+read('lib/'+f)).join('\n')
const html=read('index.html').replace(/href="logo\.svg[^"]*"/,'href="'+data('logo.svg')+'"')
  .replace(/<link rel="(?:module)?preload"[^>]*>\n/g,'').replace('url(art/shaft.webp)','#050d15').replace('src="art/hero0.webp"',()=>'src="'+images.hero0+'"')
  .replace(/<link rel="stylesheet" href="style.css[^>]*>/,()=>'<style>'+css+'</style>')
  .replace('<script defer src="lib/lz-string.min.js"></script>',()=>'<script>'+read('lib/lz-string.min.js')+'</script>')
  .replace(/<script type="importmap">.*?<\/script>\n/s,'')
  .replace(/<script type="module" src="app.js[^"]*"><\/script>/,()=>'<script type="module">'+js+'</script>\n<!--\n'+licenses+'\n-->')
writeFileSync(out,html)
