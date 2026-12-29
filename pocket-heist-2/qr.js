// A small QR code of its own: bytes only, correction level M, versions 1 to 10 (up to 213 characters), enough for any link
// to a save. Returns rows of 0 and 1 without the quiet zone. Compared module by module with the generator of K. Arase and read by jsQR and OpenCV when it was written.
const total=[26,44,70,100,134,172,196,242,292,346],check=[10,16,26,18,24,16,18,22,22,26],parts=[1,1,1,2,2,4,4,4,5,5]
const exp=[1];for(let i=1;i<255;i++){const n=exp[i-1]*2;exp[i]=n>255?n^285:n}
const log=[];exp.forEach((v,i)=>log[v]=i)
const times=(a,b)=>a&&b?exp[(log[a]+log[b])%255]:0
function remainder(data,n){ // Reed and Solomon
  let g=[1]
  for(let i=0;i<n;i++)g=[...g,0].map((v,k)=>v^times(g[k-1]||0,exp[i]))
  const r=[...data,...Array(n).fill(0)]
  data.forEach((_,i)=>{const f=r[i];g.forEach((v,k)=>r[i+k]^=times(v,f))})
  return r.slice(-n)
}
const masks=[(x,y)=>(x+y)%2,(x,y)=>y%2,x=>x%3,(x,y)=>(x+y)%3,(x,y)=>((y>>1)+Math.floor(x/3))%2,(x,y)=>x*y%2+x*y%3,(x,y)=>(x*y%2+x*y%3)%2,(x,y)=>((x+y)%2+x*y%3)%2]
function penalty(m){ // the four rules of the standard: the mask with the smallest sum is the easiest to read
  const n=m.length,lines=[...m,...m.map((_,x)=>m.map(r=>r[x]))].map(r=>r.join(''))
  let sum=0
  for(const l of lines){
    for(const [run] of l.matchAll(/0{5,}|1{5,}/g))sum+=run.length-2
    for(const f of ['10111010000','00001011101'])for(let i=l.indexOf(f);i>=0;i=l.indexOf(f,i+1))sum+=40
  }
  for(let y=1;y<n;y++)for(let x=1;x<n;x++)if(m[y][x]===m[y-1][x]&&m[y][x]===m[y][x-1]&&m[y][x]===m[y-1][x-1])sum+=3
  return sum+10*Math.floor(Math.abs(m.flat().reduce((a,b)=>a+b,0)*20/(n*n)-10))
}
export function qr(text){
  const bytes=[...new TextEncoder().encode(text)],room=i=>total[i]-check[i]*parts[i],v=total.findIndex((_,i)=>room(i)>=bytes.length+(i>8?3:2))+1
  if(!v)throw Error('Zu lang für einen QR-Code.')
  // The data: kind, length, text, end, filled up.
  const bits=[[4,4],[bytes.length,v>9?16:8],...bytes.map(b=>[b,8]),[0,4]].map(([n,l])=>n.toString(2).padStart(l,0)).join('')
  const data=bits.match(/.{8}/g).map(b=>parseInt(b,2))
  for(let k=0;data.length<room(v-1);k++)data.push(k%2?17:236)
  // Cut into blocks, the last ones are one longer, each with its own check; then dealt out in turns.
  const count=parts[v-1],short=Math.floor(data.length/count),longer=data.length%count,blocks=[]
  for(let i=0,at=0;i<count;i++){const l=short+(i>=count-longer);blocks.push(data.slice(at,at+=l))}
  const deal=list=>Array.from({length:Math.max(...list.map(b=>b.length))},(_,i)=>list.map(b=>b[i])).flat().filter(b=>b!==undefined)
  const stream=[...deal(blocks),...deal(blocks.map(b=>remainder(b,check[v-1])))].map(b=>b.toString(2).padStart(8,0)).join('')
  // What is the same in every code of this size.
  const n=17+4*v,m=Array.from({length:n},()=>Array(n).fill(0)),fixed=m.map(r=>r.map(()=>false))
  const set=(x,y,on)=>{if(x>=0&&y>=0&&x<n&&y<n){m[y][x]=+on;fixed[y][x]=true}}
  for(let i=0;i<n;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
  for(const [cx,cy] of [[3,3],[n-4,3],[3,n-4]])for(let y=-4;y<5;y++)for(let x=-4;x<5;x++){const d=Math.max(Math.abs(x),Math.abs(y));set(cx+x,cy+y,d!==2&&d!==4)}
  const marks=v<2?[]:v<7?[6,n-7]:[6,(n-1)/2,n-7]
  for(const cy of marks)for(const cx of marks)if(![[6,6],[6,n-7],[n-7,6]].some(([a,b])=>a===cx&&b===cy))
    for(let y=-2;y<3;y++)for(let x=-2;x<3;x++)set(cx+x,cy+y,Math.max(Math.abs(x),Math.abs(y))!==1)
  if(v>6){
    let r=v;for(let i=0;i<12;i++)r=r<<1^(r>>11)*7973
    for(let i=0;i<18;i++){const on=(v<<12|r)>>i&1,a=Math.floor(i/3),b=n-11+i%3;set(a,b,on);set(b,a,on)}
  }
  const format=(m,k)=>{ // level M is 00
    let r=k;for(let i=0;i<10;i++)r=r<<1^(r>>9)*1335
    const f=(k<<10|r)^21522,bit=i=>f>>i&1
    for(let i=0;i<15;i++){
      const down=i<6?i:i<8?i+1:n-15+i,left=i<8?n-1-i:i<9?7:14-i
      m[down][8]=bit(i);m[8][left]=bit(i)
    }
    m[n-8][8]=1
  }
  for(let i=0;i<9;i++){set(8,i,m[i][8]);set(i,8,m[8][i])}
  for(let i=0;i<8;i++){set(8,n-1-i,0);set(n-1-i,8,0)}
  // The stream runs up and down in columns two wide, from the right.
  let at=0
  for(let right=n-1,up=true;right>0;right-=2,up=!up){
    if(right===6)right--
    for(let i=0;i<n;i++)for(const x of [right,right-1]){const y=up?n-1-i:i;if(!fixed[y][x])m[y][x]=+(stream[at++]||0)}
  }
  return masks.map((f,k)=>{
    const t=m.map((r,y)=>r.map((b,x)=>b^(!fixed[y][x]&&!f(x,y))));format(t,k)
    return [penalty(t),t]
  }).reduce((a,b)=>b[0]<a[0]?b:a)[1]
}
