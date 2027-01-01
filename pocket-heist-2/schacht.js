// Life in the shaft around the station, far away and rare: a light passes deep below, or one of the lamps on the walls over there fails
// and comes back after a while. Nobody explains it. The places are pixels of art/shaft.webp, the light runs along lines one can believe in.
const W0=1672,H0=941,soft=u=>u*u*(3-2*u),clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const lamps=[[695,110,26,58],[956,22,26,46],[1481,31,30,56],[1507,580,34,58],[1579,384,70,60]] // x, y, how wide and how high its light is
const ways=[[[250,640],[700,560],[1420,430]],[[1330,760],[930,650],[420,400]],[[760,60],[740,420],[800,930]],[[1010,930],[980,500],[1030,50]]]
const state={next:9,now:null,count:0}
const along=([a,b,c],u)=>{const v=1-u;return [0,1].map(i=>v*v*a[i]+2*v*u*b[i]+u*u*c[i])}
// shift: how far the backdrop is moved (see `draw` in view.js). failed: called when a lamp goes out.
export function shaft(c,t,{W,H,shift:[sx,sy],glow,still},failed){
  const k=Math.max(W/W0,H/H0),place=([x,y])=>[W/2+(x-W0/2)*k*1.16+sx,H/2+(y-H0/2)*k*1.16+sy],z=k*1.16
  const s=state
  if(s.last===undefined||t<s.last||t-s.last>5){s.now=null;s.next=t+9} // another level, or back from a pause
  s.last=t
  if(!s.now&&t>s.next){
    const seen=l=>{const [x,y]=place(l);return x>6&&x<W-6&&y>4&&y<H-4},free=lamps.filter(l=>l!==s.old&&seen(l))
    s.now=s.count++%2&&free.length?{from:t,lamp:s.old=free[Math.floor(Math.random()*free.length)],long:7+Math.random()*9}:{from:t,way:ways[Math.floor(Math.random()*ways.length)],long:15+Math.random()*7}
    if(s.now.lamp)failed()
  }
  const e=s.now;if(!e)return
  const u=(t-e.from)/e.long
  if(u>=1){s.now=null;s.next=t+16+Math.random()*26;return}
  if(e.lamp){
    const q=t-e.from,left=e.long-q
    const out=still?Math.min(1,q,left):q<.9?[.55,0,.8,.2,1][Math.floor(q/.18)]:left<.7?[1,.3,.9,.1][Math.floor((.7-left)/.18)]:1
    const [x,y]=place(e.lamp),[,,w,h]=e.lamp
    glow(x,y,w*z*1.5,h*z*1.5,'#04222c',.95*out,'source-over');glow(x,y,w*z,h*z,'#04202a',.95*out,'source-over')
  }else{
    const a=Math.sin(Math.PI*clamp(u,0,1))**.7,mist=.7+.3*Math.sin(t*.9)*Math.sin(t*.37+2),[x,y]=place(along(e.way,soft(u)*.5+u*.5)),[p,q]=place(along(e.way,Math.max(0,u-.045)))
    glow(x,y,230*z,130*z,'#4aa3b4',.5*a*mist);glow(x,y,62*z,42*z,'#a9dbe2',.75*a*mist);glow(x,y,17*z,13*z,'#f2fbfb',a*mist)
    const d=Math.hypot(x-p,y-q)||1;for(let i=1;i<6;i++)glow(x-(x-p)/d*i*21*z,y-(y-q)/d*i*21*z,(40-4*i)*z,(27-3*i)*z,'#6fb6c2',(.42-.07*i)*a*mist) // what it drags through the mist
  }
}
export const wake=(kind,t)=>Object.assign(state,{next:t,now:null,count:kind==='lamp'?1:0}) // for pictures and tests
