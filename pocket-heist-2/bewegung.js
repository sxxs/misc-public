// Display state only. The engine owns position, timing, detection and replay data.
const tau=2*Math.PI
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const GAP=.05,DIP=.08 // seconds: no order yet between two fields; from flying to leaning back
const wrap=(n,count)=>(n%count+count)%count

export function resting(p,two){
  return {x:p.x,y:p.y,turn:p.second?two?Math.PI/8:0:Math.PI*3/8,
    flight:0,idle:0,stop:1,gap:0,left:0,pitch:0,bob:0,from:0,drop:0,blink:p.second?5.7:4.2,cycle:0,roll:0,
    scare:Infinity,calm:Infinity,hop:0,shiver:0}
}

// Measure travel, not key presses. A single order can span many tiles, change direction,
// or wait behind a guard. A bend isn't a stop. The second drone settles more slowly.
// A held finger or key orders one field after the other, and so does its replay: every field looks like the last one, and for a
// moment there is no order at all. Only a longer order says where she will stop. All others brake when she has stopped.
export function animate(pose,p,path,dt,alarm,still,tick){
  const dx=p.x-pose.x,dy=p.y-pose.y,next=path[0],distance=Math.hypot(dx,dy)
  pose.x=p.x;pose.y=p.y
  if(next||distance>.004)pose.want=next?Math.atan2(next.y-p.y,next.x-p.x):Math.atan2(dy,dx)
  const same=pose.tick===tick,left=path.length
  if(left!==pose.left?left!==pose.left-1:next!==pose.next)pose.planned=left>2
  pose.left=left;pose.next=next
  const flies=distance>.004&&distance<1.1
  pose.gap=flies?0:pose.gap+dt
  const moving=flies||pose.flight>0&&(same||!pose.planned&&pose.gap<GAP)
  pose.tick=tick
  const tempo=p.second?.84:1
  if(dt>0){
    if(moving){
      pose.flight+=dt*tempo
      pose.stop=1
    }else if(pose.flight){
      pose.stop=0
      pose.flight=0
      pose.from=pose.pitch;pose.drop=pose.bob
    }else pose.stop+=dt*tempo
    if(moving||alarm||next||still){
      pose.idle=0
      pose.blink=p.second?5.7:4.2
    }else{
      pose.idle+=dt
      if(pose.idle>pose.blink+.55){
        pose.cycle++
        pose.blink+=6.5+2.35*Math.sin(2.4*pose.cycle+(p.second?1:0))
      }
    }
  }
  const blink=pose.idle-pose.blink
  const eye=Math.min(Math.abs(blink),p.second&&pose.cycle%2===0?Math.abs(blink-.26):1)
  pose.lid=eye<.036?2:eye<.084?1:0
  pose.listen=!still&&blink>-.55&&blink<-.31
  // A brief glance before every other blink. It must not move the headlight.
  pose.glance=pose.cycle%2===1?.23*Math.sin(Math.PI*clamp((blink+1.25)/1.1)):0
  const delta=(pose.want??pose.turn)-pose.turn
  const turn=Math.atan2(Math.sin(delta),Math.cos(delta))
  pose.turn+=turn*(1-Math.exp(-dt*13*tempo))
  const bank=pose.flight?Math.sin(turn)*.085:0
  pose.roll+=(bank-pose.roll)*(1-Math.exp(-dt*16))
  if(Math.abs(pose.roll)<.0001)pose.roll=0
  const t=pose.flight,s=pose.stop,dip=pose.from<-5?0:DIP
  const brake=!pose.planned?0:!next?1:left===1?smooth(1-Math.hypot(next.x-p.x,next.y-p.y)/.47):0
  pose.pitch=t?((8-4*smooth((t-.1)/.18))*smooth(t/.1)*(1-brake)-6*brake)
    :s>=.30+dip?0:s<dip?pose.from+(-6-pose.from)*smooth(s/dip):-6*(1-smooth((s-dip)/.14))+2.6*Math.sin(Math.PI*clamp((s-dip-.12)/.18))
  pose.bob=t?3*Math.sin(Math.PI*clamp(t/.2))-4*brake:s>=.5?0:pose.drop+(-4*Math.cos(21*s)*Math.exp(-10*s)-pose.drop)*smooth(s/DIP)
  if(still)pose.roll=pose.pitch=pose.bob=pose.lid=pose.glance=0
}

// A guard has this very drone in its light. She starts at once, there may be only a few ticks left until she is caught: a leap of a
// quarter of a second, a small one after it, then she trembles as long as she is seen. It goes on in the picture that stands after
// she was caught. The light may come and go at its edge, so she only leaps again after she was out of it for a moment.
export function startle(pose,dt,seen,still){
  if(seen&&pose.calm>.5)pose.scare=0
  pose.calm=seen?0:pose.calm+dt
  pose.scare+=dt
  const t=pose.scare
  pose.hop=still?0:t<.26?18*Math.sin(Math.PI*t/.26):t<.42?5*Math.sin(Math.PI*(t-.26)/.16):0
  pose.shiver=seen&&!still?(.02+.06*Math.exp(-5*t))*Math.sin(tau*12*t):0
}

// Sheet order in werkzeug/posen.py. Even headings use the existing full resolution stills.
export function pilotFrame(angle,pitch,lid,listen=false,alert=false){
  if(alert)return 57+wrap(Math.round(angle*16/tau),16) // from every side, also in the middle of a turn
  const n=wrap(Math.round(angle*32/tau),32)
  if(n%2)return Math.floor(n/2)
  const side=n<16?n/2:n/2-16
  if(Math.abs(side)<=3){
    if(listen)return 50+side+3
    if(lid)return 36+(side+3)*2+lid-1
  }
  if(n%8!==4||Math.abs(pitch)<1.5)return -1
  return 16+Math.floor(n/8)*5+(pitch<-4.5?0:pitch<0?1:pitch<4.5?2:pitch<7?3:4)
}

export function guardFrame(angle,count){
  const n=wrap(Math.round(angle*count/tau),count)
  const stride=count/16,i=Math.floor(n/stride)
  return {a:n*tau/count,index:i,heading:n,extra:n%stride?n-i-1:-1}
}
