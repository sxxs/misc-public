// The game over a bad line, for tests (tests/laden.mjs) and for trying it on a real phone:
//   node werkzeug/netz.mjs schwach [port] [folder]     then open http://<address of this computer>:<port>/
// What makes a line bad is done here and not in the browser, so that every browser and every phone sees the same:
// all answers together share one bandwidth, every request waits one round trip, a new connection three more or less (TCP and TLS).
// Like the own server it speaks HTTP/1.1, compresses text and answers ranges. Packet loss and slow start are not imitated.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {extname,normalize} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
// down in bits per second, rtt in milliseconds. schwach: "Slow 4G" of Lighthouse, what it uses for every phone. miserabel: 3G at the edge
// of its reach ("Slow 3G" of the older Chrome). gut: 4G with good reception.
export const NETS={gut:{down:20e6,rtt:50},schwach:{down:1.6e6,rtt:150},miserabel:{down:.4e6,rtt:400},frei:{down:1e10,rtt:0}}
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.mp3':'audio/mpeg','.mp4':'video/mp4','.woff2':'font/woff2'}
const pause=ms=>new Promise(r=>setTimeout(r,ms))
// fails(path): true answers with 503, 'stall' never answers. Both may change while it runs. log: what was asked for, in this order.
export async function serve(root,net='schwach',port=0){
  const line={...(NETS[net]||net)},out=[],log=[],packed=new Map(),known=new WeakSet()
  const self={line,log,fails:()=>false,sent:0}
  let free=0 // when the line has passed on everything so far
  async function pump(){ // turn by turn, a small piece of every answer
    if(pump.on)return
    pump.on=true
    while(out.length){
      const o=out.shift();if(o.res.destroyed){o.done();continue}
      const piece=o.body.subarray(o.at,o.at+=4096),now=performance.now()
      free=Math.max(free,now)+piece.length*8e3/line.down
      if(free-now>4)await pause(free-now)
      self.sent+=piece.length;o.entry.sent+=piece.length;o.res.write(piece)
      if(o.at<o.body.length)out.push(o);else{o.entry.end=performance.now();o.res.end();o.done()}
    }
    pump.on=false
  }
  const server=createServer(async(req,res)=>{
    const path=decodeURIComponent(req.url.split('?')[0]),entry={path,at:performance.now(),range:req.headers.range,sent:0};log.push(entry)
    const fresh=!known.has(req.socket);known.add(req.socket)
    await pause(line.rtt*(fresh?3:1))
    const bad=self.fails(path)
    if(bad==='stall')return
    if(bad){res.writeHead(503);return res.end()}
    let file=normalize(path).replace(/^(\.\.[/\\])+/,'');if(file.endsWith('/'))file+='index.html'
    let body;try{body=await readFile(root+file)}catch{res.writeHead(404);return res.end()}
    const type=types[extname(file)]||'application/octet-stream',head={'Content-Type':type,'Cache-Control':'no-cache','Accept-Ranges':'bytes'}
    let code=200
    if(/text|json|svg/.test(type)&&/gzip/.test(req.headers['accept-encoding']||'')){if(!packed.get(file)?.from.equals(body))packed.set(file,{from:body,to:gzipSync(body)});body=packed.get(file).to;head['Content-Encoding']='gzip'}
    const r=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
    if(r){const from=+r[1],to=Math.min(body.length-1,r[2]?+r[2]:1/0);if(from>=body.length){res.writeHead(416,{'Content-Range':'bytes */'+body.length});return res.end()}head['Content-Range']='bytes '+from+'-'+to+'/'+body.length;body=body.subarray(from,to+1);code=206}
    res.writeHead(code,{...head,'Content-Length':body.length})
    if(req.method==='HEAD'||!body.length)return res.end()
    out.push({res,body,at:0,entry,done(){}});pump()
  })
  server.keepAliveTimeout=6e4
  await new Promise(r=>server.listen(port,r))
  return Object.assign(self,{url:'http://localhost:'+server.address().port+'/',close(){server.closeAllConnections();server.close()}})
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [net='schwach',port='8200',root=fileURLToPath(new URL('..',import.meta.url))]=process.argv.slice(2)
  if(!NETS[net]){console.error('Netz: '+Object.keys(NETS).join(', '));process.exit(1)}
  const s=await serve(root.replace(/\/?$/,'/'),net,+port)
  console.log(net+': '+NETS[net].down/1e6+' Mbit/s, '+NETS[net].rtt+' ms. '+s.url+' oder unter der Adresse dieses Rechners im WLAN')
}
