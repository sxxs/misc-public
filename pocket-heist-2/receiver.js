// A tight shot of the three sockets on the roof. Leave the two buttons
// outside the frame until the films show what Vera does with them.
export function receiver(canvas){
  const c=canvas.getContext('2d')
  const paint=(x,y,w,h,fill,r=0)=>{
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()
  }
  const metal=(y,h,...colors)=>{
    const g=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    return g
  }
  const disc=(x,y,r,fill)=>{
    c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
  }
  const steel=metal(74,346,'#a2b3b6','#3b505b','#283944','#15232b','#07121b')
  paint(40,70,880,363,'#071219',17)
  paint(46,74,868,346,steel,14)
  paint(25,62,910,52,metal(62,52,'#f9d27f','#cf9031','#945917','#392812'),7)
  paint(28,114,904,12,'#080e13c0',3)
  paint(28,414,904,25,metal(414,25,'#4e6066','#1b292e','#040b0e'),4)
  // Chips and pits stay in exactly the same place across the cut.
  for(let i=0;i<320;i++){
    const x=34+Math.random()*885,y=63+Math.random()*48
    paint(x,y,Math.random()**4*18+1,Math.random()*5+1,'#192127a8',2)
  }
  paint(103,143,754,250,'#70868a',10)
  paint(103,140,754,250,metal(140,250,'#050e15','#23323a','#101c22'),10)
  for(const x of [76,884])for(const y of [155,375]){
    disc(x,y,15,'#10181e');disc(x,y,11,metal(y-11,22,'#859296','#323e42','#10181e'))
    paint(x-7,y-2,14,4,'#111a22')
  }
  for(const x of [242,480,718]){
    disc(x,266,109,'#081219')
    disc(x,266,104,metal(162,208,'#9bafb4','#253743','#0e171c','#617077'))
    disc(x,266,96,'#101c22')
    disc(x,266,89,metal(177,178,'#24333c','#07121b','#1d2d36'))
    c.save();c.translate(x,266);c.scale(.79,1);c.rotate(Math.PI/4)
    paint(-60,-60,120,120,'#53636b',5)
    paint(-56,-56,112,112,'#02080c',4)
    c.restore()
  }
  c.fillStyle='#cedccf0f'
  for(let i=0;i<13000;i++)c.fillRect(48+Math.random()*864,72+Math.random()*342,Math.random()*4,2)
  const empty=document.createElement('canvas')
  empty.width=960;empty.height=500
  empty.getContext('2d').drawImage(canvas,0,0)
  return full=>{
    canvas.setAttribute('aria-label',full?'Drei Kerne in Veras Kasten':'Die drei Fassungen in Veras Kasten sind leer')
    c.clearRect(0,0,960,500);c.drawImage(empty,0,0)
    if(!full)return
    for(const x of [242,480,718]){
      c.save();c.translate(x,266)
      const glow=c.createRadialGradient(0,0,12,0,0,175)
      glow.addColorStop(0,'#ffec9e');glow.addColorStop(.4,'#ffac34a8');glow.addColorStop(1,'#ffa21d00')
      disc(0,0,175,glow)
      c.scale(.79,1);c.rotate(Math.PI/4)
      paint(-54,-54,108,108,metal(-54,108,'#fff8cd','#ffdf72','#ffb11b'),5)
      c.fillStyle='#fff9c1';c.beginPath();c.moveTo(-54,-54);c.lineTo(-54,54);c.lineTo(0,0);c.fill()
      c.restore()
    }
  }
}
