import {leverTrial} from './escapement.js'
import {singleLayout,drivenAngle} from './single.js'

// Mechanical state for Étude E. Axial dimensions in mm. Positive turns
// rotate counterclockwise as seen through the back (clockwise on the dial).
export function movementE(cal){
  const {PI,sqrt,sin,exp,min,max}=Math,tau=2*PI
  const a=singleLayout(cal),rg=cal.regulator
  const lever=leverTrial(rg)
  // Relieve the custom 70-tooth wheel by 6 µm per flank at pitch. Keep
  // the reference pinion and the original 03 pair intact.
  const w=cal.pairs[3].a
  const fourth=cal.cycloid(w.n,w.m,w.tip,w.root,w.roller,2*w.r*w.halfPitch-.012)
  const spec={
    // Model assumptions, NOT measurements of a donor.
    inertia:1e-9,quality:230,efficiency:.245,torque:.003,torqueSlope:.16,
    stemZ:.965,stemRadius:.145,travel:.86,windTeeth:8,setTeeth:9,
    bridgeTop:4.24,bridgeLand:.15,bevel:.08,
    studAngle:0,secondsZ:.35,transferZ:1.405,clutchZ:.47
  }
  // Fixed arbor pairs. Phase the free idler and the output against the
  // SAME 64-tooth wheel, including the angle between both lines of centres.
  const plain=(n,m,x=0,trim=0)=>cal.gear(n,m,x,trim)
  function meshPair(src,dst,driver,follower,dir,z,thickness){
    const q={src,dst,a:driver,b:follower,dir,z,thickness,baseOffset:0,offset:dir*cal.lash/(2*follower.r)}
    q.zero=drivenAngle(q,a[src],a[dst])/tau
    q.drive=t=>q.zero-t*driver.n/follower.n
    return q
  }
  const seconds=plain(44,.12),idler=plain(64,.12)
  const fs=meshPair('F','I',seconds,idler,-1,spec.secondsZ-.08,.16)
  const is=meshPair('I','S',idler,seconds,1,spec.secondsZ-.08,.16)
  const crown=plain(40,.11),rw=meshPair('R','W',crown,crown,-1,1.33,.15)
  const setting=plain(30,.11,.15,.05)
  const km=meshPair('K','M',setting,cal.pairs[4].b,1,.39,.16)
  const [cm,mh,wb]=cal.pairs.slice(4).map((q,i)=>
    meshPair(['C','M','W'][i],['M','C','B'][i],q.a,q.b,q.dir,q.z,q.thickness))
  const windRatio=spec.windTeeth/rw.a.n*rw.a.n/rw.b.n*wb.a.n/wb.b.n
  const setRatio=spec.setTeeth/km.a.n*km.a.n/km.b.n*cm.b.n/cm.a.n
  spec.windX=a.R[0]+rw.a.r
  spec.setX=a.K[0]-km.a.r
  const half=1/cal.bps,omega=tau*rg.hz,gamma=omega/(2*spec.quality)
  const survival=exp(-2*gamma*half)
  const lift=lever.limit
  // Exact free flight of a linearly damped torsion oscillator between
  // neutral crossings. Kinetic energy at each crossing is the state.
  // Escapement work is lumped at neutral. A bank can release only once
  // per excursion past the lift angle. No tooth-face forces are inferred.
  const energy=angle=>.5*spec.inertia*(omega*angle)**2
  const amplitude=joules=>sqrt(2*joules/spec.inertia)/omega
  const angleAt=(s,t)=>s.direction*amplitude(s.energy)*exp(-gamma*t)*sin(omega*t)
  const peakTime=Math.atan(omega/gamma)/omega
  const readyEnergy=energy(lift/(exp(-gamma*peakTime)*sin(omega*peakTime)))
  const remaining=s=>max(0,s.wound-s.steps)
  const torque=s=>spec.torque*(1+spec.torqueSlope*(2*remaining(s)/cal.full-1))
  const released=s=>remaining(s)>=1-1e-7
  function create(wind=3){
    const wound=min(cal.full,max(0,wind*cal.perBarrel))
    return {wound,steps:0,phase:0,direction:1,energy:wound?energy(rg.amplitude):0,
      mode:'wind',stem:0,setting:0,blocked:false,work:0,loss:0,seed:0}
  }
  function cross(s){
    const before=s.energy
    s.energy*=survival
    s.loss+=before-s.energy
    if(!s.blocked&&released(s)&&before>=readyEnergy){
      const work=torque(s)*tau/cal.perBarrel*spec.efficiency
      s.work+=work
      s.energy+=work
      s.steps++
    }
    s.direction=-s.direction
    if(s.energy<readyEnergy){s.loss+=s.energy;s.energy=0}
  }
  function advance(s,seconds){
    if(!(seconds>0&&Number.isFinite(seconds))||!s.energy)return
    const start=s.steps
    s.phase+=seconds
    let count=Math.floor(s.phase/half+1e-9)
    s.phase=max(0,s.phase-count*half)
    while(count-->0&&s.energy)cross(s)
    if(!s.energy)s.phase=0
    // An engaged, free crown is back-driven by the minute wheel.
    if(s.mode==='set')s.stem-=(s.steps-start)/(cal.bps*3600*setRatio)
  }
  function pull(s,mode){
    if(!['wind','set'].includes(mode))throw new Error('Unknown clutch position')
    s.mode=mode
  }
  // Positive user input winds in the inner detent or advances the hands
  // in the outer detent. A friction fit lets the cannon slip on the centre.
  function turn(s,turns){
    if(!Number.isFinite(turns))return 0
    if(s.mode==='set'){
      s.stem-=turns
      s.setting+=turns*setRatio
      return turns
    }
    const added=min(max(0,cal.full-remaining(s)),max(0,turns)*windRatio*cal.perBarrel)
    s.wound+=added
    const actual=turns<0?turns:added/(windRatio*cal.perBarrel)
    s.stem+=actual
    if(added>0)restart(s)
    return actual
  }
  function restart(s){
    if(s.energy||s.blocked||!released(s))return false
    // Manual starting nudge, accounted for separately from barrel work.
    s.energy=energy(PI/3)
    s.seed+=s.energy
    return true
  }
  function snapshot(s){
    const balance=angleAt(s,s.phase)
    const direction=s.phase<peakTime?s.direction:-s.direction
    const fork=s.energy?lever.angle(balance,direction):0
    const drum=s.steps/cal.perBarrel,arbor=s.wound/cal.perBarrel
    const train=cal.multiplier.map(v=>v*drum)
    const intermediate=fs.drive(-train[3]),output=is.drive(intermediate)
    const cannon=-train[1]+s.setting,minute=cm.drive(cannon)
    const hour=mh.drive(minute-cm.zero)
    const setWheel=(km.zero-minute)*km.b.n/km.a.n
    const input=-arbor/windRatio*spec.windTeeth/rw.a.n
    const transfer=rw.drive(input)
    const ratchet=wb.drive(transfer-rw.zero)
    const hands=[hour-mh.zero+(608+37/60)/720,cannon+(8+37/60)/60,output-is.drive(fs.zero)+37/60]
    const stage=!s.energy?'Stopped':s.blocked?'Blocked':!released(s)?'Coasting':
      Math.abs(balance)>=lift?'Locked':s.phase<peakTime?'Impulse':'Unlocking'
    return {balance,fork,stage,train,intermediate,output,drum,arbor,input,transfer,ratchet,
      cannon,minute,hour,setWheel,hands,pulled:s.mode==='set',stem:s.stem,
      secondsLeft:remaining(s)/cal.bps,amplitude:Math.abs(angleAt(s,peakTime)),steps:s.steps}
  }
  return {a,spec,lever,fourth,fs,is,rw,km,cm,mh,wb,windRatio,setRatio,create,advance,snapshot,pull,turn,remaining,half,energy,restart}
}
