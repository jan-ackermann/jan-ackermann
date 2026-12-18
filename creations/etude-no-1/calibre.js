// Étude 03. mm, radians, seconds. Looking at the back, +y down, CW positive.
// Z = 0 at the dial face of the works, increasing towards the caseback.
const Calibre = (() => {
  const pi = Math.PI, tau = 2*pi, pressure = pi/9, lash = .008
  const {cos,sin,tan,atan,sqrt,hypot,atan2} = Math
  const inv = a => tan(a) - a
  const dist = (a,b) => hypot(b.x-a.x,b.y-a.y)
  const angle = (a,b) => atan2(b.y-a.y,b.x-a.x)
  function gear(n,m,shift,trim) {
    const r = m*n/2, base = r*cos(pressure), root = r-m*(1.25-shift), tip = r+m*(1+shift-trim)
    const half = pi/(2*n) + 2*shift*tan(pressure)/n + inv(pressure) - lash/(4*r)
    const t0 = sqrt(Math.max(0,(root/base)**2-1)), t1 = sqrt((tip/base)**2-1)
    const width = t => half - (t - atan(t))
    // A single tooth in polar coordinates. Straight radial relief below base circle.
    const flank = [], profile = []
    for(let i=0;i<=48;i++){
      const t=t0+(t1-t0)*i/48
      flank.push([base*hypot(1,t),width(t)])
    }
    if(root<base) flank.unshift([root, width(t0)])
    for(const [r,a] of flank) profile.push([r,-a])
    for(let j=1;j<5;j++) profile.push([tip,width(t1)*(j/2.5-1)])
    profile.push(...flank.reverse())
    for(let j=1;j<=6;j++) profile.push([root,width(t0)+(tau/n-2*width(t0))*j/6])
    return {n,m,r,base,root,tip,shift,trim,profile,halfPitch:half-inv(pressure),land:2*tip*width(t1)}
  }
  const axis=(name,x,y,r,z0,z1)=>({name,x,y,r,z0,z1})
  const B=axis('Barrel',0,-8.415,.55,1.24,3.94)
  const C=axis('Centre',0,0,.28,-1.48,3.94)
  const F=axis('Fourth',0,8.85,.17,-.72,3.94)
  const y3=(7.65**2+F.y**2-6.975**2)/(2*F.y)
  const T=axis('Third',sqrt(7.65**2-y3**2),y3,.20,1.24,3.94)
  // ETA 6498-1 reference set. Evidence and limits in REGULATOR.md.
  // Component diameters are third-party measurements. Bearing spacings
  // are working estimates. The clocking angles are our own.
  const regulator={
    family:'ETA 6498-1', hz:2.5, lift:44*pi/180, balanceD:14.05, escapeD:6.34,
    fourthD:8.42, pinionD:.97, fourth:70, leaves:7, teeth:15,
    fourthEscape:4.42, escapeLever:3.623, leverBalance:4.945,
    exitAngle:132.1*pi/180, axisAngle:235.75*pi/180,
    amplitude:250*pi/180, jewelOrbit:1.04, jewelRadius:.125,
    // Edge vertices of the near half of the illustrative fork slot.
    horn:[[3.51,.14],[3.68,.30],[3.99,.27],[3.91,.14],[3.70,.14],[3.70,0]]
  }
  const rg=regulator
  const along=(a,r,t)=>[a.x+r*cos(t),a.y+r*sin(t)]
  const E=axis('Escape',...along(F,rg.fourthEscape,rg.exitAngle),.11,1.24,3.94)
  const P=axis('Lever',...along(E,rg.escapeLever,rg.axisAngle),.11,1.24,2.96)
  const H=axis('Balance',...along(P,rg.leverBalance,rg.axisAngle),.14,1.24,3.94)
  const M=axis('Minute',-3.30,0,.17,0,.72)
  const W=axis('Winding',-sqrt(9.01**2-5.015**2),-3.40,.36,3.28,3.92)
  const shafts=[B,C,T,F,E,P,H,M,W]
  const pairs=[]
  // Ideal cycloidal surrogate. The mating pitch radius divided by two
  // gives a straight radial dedendum on the opposing part. Sample each
  // epicycloid to its measured outside diameter. No cutter rounding.
  function cycloid(n,m,tip,root,roller,thickness) {
    const r=m*n/2,halfPitch=thickness/(2*r)
    const reach=roller*Math.acos(1-(tip**2-r**2)/(2*roller*(r+roller)))
    const flank=[[root,halfPitch]],profile=[]
    for(let i=0;i<=96;i++){
      const s=i*reach/96,t=s/roller
      const x=r+roller*(1-cos(t)),y=roller*sin(t)
      flank.push([hypot(x,y),halfPitch-s/r+atan2(y,x)])
    }
    const top=flank.at(-1)[1]
    for(const [rr,a] of flank)profile.push([rr,-a])
    for(let i=1;i<8;i++)profile.push([tip,top*(i/4-1)])
    profile.push(...flank.reverse())
    for(let i=1;i<=16;i++)profile.push([root,halfPitch+(tau/n-2*halfPitch)*i/16])
    return {r,n,m,profile,land:2*tip*top,halfPitch,tip,root,roller,reach}
  }
  function pair(name,from,to,n,k,m,x,trimA,trimB,dir,z,thickness){
    const d=dist(from,to), line=angle(from,to), isCycloid=to===E
    const wheelWidth=.252
    const a=isCycloid ? cycloid(n,m,rg.fourthD/2,d-rg.pinionD/2-.025,m*k/4,wheelWidth) : gear(n,m,x,trimA)
    const b=isCycloid ? cycloid(k,m,rg.pinionD/2,d-rg.fourthD/2-.020,m*n/4,pi*m-lash-wheelWidth) : gear(k,m,-x,trimB)
    const path = g => sqrt(g.tip**2-g.base**2) - g.r*sin(pressure)
    const approach=b.reach??path(b), recess=a.reach??path(a), pitch=pi*m*(isCycloid?1:cos(pressure))
    // At zero, align the driven space to the driver and take up half the
    // nominal backlash to bring the working flanks into contact.
    const baseOffset=line+pi-(pi-n*line)/k
    const offset=baseOffset + dir*lash/(2*b.r)
    pairs.push({name,from,to,a,b,m,d,line,dir,z,thickness,offset,baseOffset,
      isCycloid,approach,recess,pitch,ratio:(approach+recess)/pitch})
  }
  pair('Barrel to centre', B,C,88,11,.170,-.40,0,.10, 1,1.78,.22)
  pair('Centre to third', C,T,75,10,.180,-.45,0,.10,-1,1.40,.16)
  pair('Third to fourth', T,F,80,10,.155,-.45,0,.10, 1,1.84,.16)
  pair('Fourth to escape', F,E,rg.fourth,rg.leaves,2*rg.fourthEscape/(rg.fourth+rg.leaves),0,0,0,-1,2.19,.16)
  pair('Cannon to minute', C,M,15,45,.110,.15,.05,0,-1,.39,.16)
  pair('Minute to hour', M,C,12,48,.110,.33,.08,0, 1,.10,.16)
  pair('Crown wheel to ratchet', W,B,40,66,.170,0,0,0,-1,3.56,.22)
  function contactPath(p,s){
    if(!p.isCycloid)return [s*sin(pressure),s*p.dir*cos(pressure)]
    const roller=s<0?p.b.roller:p.a.roller
    return [Math.sign(s)*roller*(1-cos(s/roller)),p.dir*roller*sin(s/roller)]
  }
  function contacts(p,theta) {
    const {a,dir,line,pitch,approach,recess}=p
    const offset=(p.isCycloid?a.r:a.base)*(dir*(theta-line)+a.halfPitch)
    const first=Math.ceil((-approach-offset)/pitch)
    const points=[]
    for(let j=first;offset+j*pitch<=recess;j++){
      const s=offset+j*pitch
      points.push(contactPath(p,s))
    }
    return points
  }
  const drive=(i,u)=> -u*pairs[i].a.n/pairs[i].b.n
  const plate=34, diameter=39, height=4.5
  const stack=[
    ['Front crystal',1.05],['Hands & clearance',1.35],['Dial',.40],
    ['Calibre',height],['Back clearance',.35],['Rear crystal',1.10],['Back rim',.35]
  ]
  const total=stack.reduce((s,v)=>s+v[1],0)
  // Conservative cylindrical sweeps, with the wheel and its pinion on
  // distinct levels. A common axis denotes a compound or coaxial assembly.
  const volumes=[]
  function solid(name,axis,r,z0,z1,mesh=null){volumes.push({name,axis,r,z0,z1,mesh})}
  const pinionTop=[2.00,1.82,2.17,2.54,.55,.26,3.78]
  pairs.forEach(({a,b,from,to,z,thickness},i)=>{
    solid(['Drum teeth','Centre wheel','Third wheel','Fourth wheel','Cannon','Minute pinion','Crown wheel'][i],
      from,a.tip,z,z+thickness,i)
    solid(['Centre pinion','Third pinion','Fourth pinion','Escape pinion','Minute wheel','Hour wheel','Ratchet'][i],
      to,b.tip, i===0?1.58:i===5?.10:z, pinionTop[i],i)
  })
  solid('Barrel shell',B,7.12,1.66,2.96)
  solid('Escape wheel',E,rg.escapeD/2,2.56,2.70)
  solid('Roller',H,1.49,2.50,2.80)
  solid('Balance rim',H,rg.balanceD/2,3.08,3.40)
  solid('Hairspring',H,3.72,3.50,3.82)
  solid('Seconds cap',F,.44,-.75,-.47)
  solid('Seconds hand',F,4.20,-.67,-.57)
  solid('Hour hand',C,9.65,-1.08,-.92)
  solid('Minute hand',C,14.9,-1.40,-1.25)
  const bridges=[['Barrel bridge',3.06,3.35],['Train bridge',2.96,3.41],['Balance cock',3.95,4.50]]
  const bps=rg.hz*2, teeth=rg.teeth, perEscape=2*teeth
  const multiplier=[1]
  for(let i=0;i<4;i++) multiplier.push(drive(i,multiplier[i]))
  const perBarrel=multiplier[4]*perEscape, full=6*perBarrel
  const periods=multiplier.map(x=>perBarrel/bps/Math.abs(x))
  const create=()=>({beats:0,wind:perBarrel*3,setting:0,locked:false})
  // 'wind' is the cumulative arbor input measured in equivalent beats.
  // The barrel releases a half-tooth at the escape wheel once per beat.
  function advance(s,seconds) {
    if(!s.locked) s.beats=Math.min(s.wind,s.beats+Math.max(0,seconds)*bps)
  }
  function step(s) {
    if(!s.locked) s.beats=Math.min(s.wind,s.beats+1)
  }
  function wind(s,turns) {
    const limit=Math.floor(released(s.beats)+1e-8)+full
    s.wind=Math.max(s.wind,Math.min(limit,s.wind+Math.max(0,turns)*perBarrel))
  }
  // A setting operation slips the ideal cannon clutch. The train keeps its phase.
  function setHands(s,minutes){s.setting+=minutes/60}
  const ease=t=>t<0?0:t>1?1:t*t*(3-2*t)
  // The rest of each swing is a free arc. The 44 degree lift window
  // defines the coupling interval around the neutral position only.
  const halfLift=rg.lift/2
  const liftTime=2*Math.asin(halfLift/rg.amplitude)/(pi*bps)
  function action(t){
    const beat=Math.floor(t),swing=beat%2?-1:1
    const u=rg.amplitude*cos(pi*(t-beat)),balance=swing*u
    const progress=Math.min(1,Math.max(0,(halfLift-u)/rg.lift))
    const lift=swing*(halfLift-rg.lift*progress)
    const x=rg.leverBalance-rg.jewelOrbit*cos(lift)
    const y=-rg.jewelOrbit*sin(lift)
    // Track the jewel while in lift, then hold the lever against a bank.
    const fork=atan2(y,x)
    const stage=progress===0||progress===1?'Locked':progress<.12?'Unlocking':progress<.90?'Impulse':'Drop'
    const ticks=beat+ease((progress-.12)/.88)
    return {balance,fork,progress,stage,ticks}
  }
  function released(t){return action(t).ticks}
  function snapshot(s){
    const cycle=action(s.beats),ticks=cycle.ticks, drum=ticks/perBarrel, arbor=s.wind/perBarrel
    const train=multiplier.map(x=>x*drum)
    const cannon=train[1]-s.setting, minute=drive(4,cannon), hour=drive(5,minute)
    const inputs=[...train.slice(0,4),cannon,minute,-arbor*66/40]
    const phase=inputs.map((turn,i)=>[turn*tau,pairs[i].offset+drive(i,turn)*tau])
    return {...cycle,train,drum,arbor,phase,cannon,minute,hour,
      secondsLeft:(s.wind-ticks)/bps,
      hands:[-hour+(608+37/60)/720,-cannon+(8+37/60)/60,-train[3]+37/60],
      remaining:s.wind-ticks}
  }
  return {gear,cycloid,regulator,liftTime,action,contactPath,pressure,contacts,lash,angle,dist,shafts,B,C,T,F,E,H,P,M,W,pairs,volumes,bridges,
    plate,diameter,height,stack,total,bps,teeth,perEscape,perBarrel,full,periods,
    multiplier,create,advance,step,wind,setHands,snapshot}
})()
if(typeof module!=='undefined') module.exports=Calibre
