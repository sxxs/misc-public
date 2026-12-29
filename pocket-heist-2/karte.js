// The save as a picture: made to be kept among the photos or printed (3:2, 10 x 15 cm at 300 dpi). It has to be of use to
// somebody who finds it a year later: what it is, how far, the code to type and the same as a QR code to scan.
import {qr} from './qr.js'
const W=1800,H=1200
const load=src=>{const i=new Image();i.src=src;return i.decode().then(()=>i)}
export const sketch=async({code,mission,url})=>{
  const back=getComputedStyle(document.querySelector('#back')).backgroundImage.slice(5,-2) // the shaft, wherever style.css has it from
  const [shaft,drone]=await Promise.all([load(back),load('art/icon-512.png'),...['italic 800 9px Cond','700 9px Cond','600 9px Barlow','9px Mono'].map(f=>document.fonts.load(f))])
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d')
  canvas.width=W;canvas.height=H
  const high=1290,wide=high*shaft.width/shaft.height
  c.drawImage(shaft,W-wide,0,wide,high)
  // The drone comes with its own light: the round edge of it fades into the haze.
  const lit=document.createElement('canvas'),l=lit.getContext('2d'),s=700
  lit.width=lit.height=s;l.drawImage(drone,0,0,s,s)
  const edge=l.createRadialGradient(s/2,s/2,s*.4,s/2,s/2,s*.5)
  edge.addColorStop(0,'#000');edge.addColorStop(1,'#0000');l.globalCompositeOperation='destination-in';l.fillStyle=edge;l.fillRect(0,0,s,s)
  c.drawImage(lit,144,-48)
  const write=(text,x,y,font,color,most)=>{
    c.font=font;const w=c.measureText(text).width
    if(most&&w>most)c.font=font.replace(/([\d.]+)px/,(_,n)=>n*most/w+'px')
    c.fillStyle=color;c.fillText(text,x,y);return c.measureText(text).width
  }
  c.shadowColor='#02121b';c.shadowBlur=30
  const w=write('EINHEIT ',90,735,'italic 800 176px Cond','#f2f7fc')
  write('EINS',90+w,735,'italic 800 176px Cond','#ffae32')
  write('Mission '+mission+' geschafft',94,833,'700 82px Cond','#f2f7fc')
  write(new Date().toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'}),96,896,'600 38px Barlow','#c5d6e0')
  c.shadowBlur=0
  // A paper label, held by the same yellow tape the drone wears.
  const x=1010,y=66,side=720,m=qr(url),cell=Math.floor(side/(m.length+8)),from=Math.floor((side-cell*m.length)/2)
  c.save();c.shadowColor='#000b';c.shadowBlur=36;c.shadowOffsetY=12;c.fillStyle='#f1f2ec';c.fillRect(x,y,side,side+84);c.restore()
  c.fillStyle='#0a1620'
  m.forEach((r,j)=>r.forEach((on,i)=>{if(on)c.fillRect(x+from+i*cell,y+from+j*cell,cell,cell)}))
  c.textAlign='center';write('Scannen und weiterspielen',x+side/2,y+side+36,'600 42px Barlow','#0a1620');c.textAlign='left'
  c.save();c.translate(x+side/2,y+2);c.rotate(-.03);c.fillStyle='#e0ab35';c.beginPath()
  for(let i=0;i<=8;i++)c.lineTo(-110+(i%2?7:0),-32+i*8)
  for(let i=8;i>=0;i--)c.lineTo(110-(i%2?0:7),-32+i*8)
  c.fill();c.restore()
  c.fillStyle='#050d15';c.fillRect(0,948,W,H-948)
  c.textAlign='center'
  write(code,W/2,1070,'112px Mono','#ffae32',W-180)
  write('Oder abtippen: im Spiel unter „Missionen“, „Spielstand“  ·  '+url.split('#')[0].replace(/^\w+:\/\/|\/$/g,''),W/2,1145,'600 34px Barlow','#c5d6e0',W-180)
  return canvas
}
export const png=canvas=>new Promise(done=>canvas.toBlob(done,'image/png'))
