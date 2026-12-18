import * as T from '../vendor/three.module.min.js'
import {buildDialE} from './face.js'

// Dial side, built in the same right-handed, millimetre frame as the train.
// All gears have their own arbor. Looking at the dial flips X and Z.
export function dialWorks(st,rotor,engine,tools){
  const {group,mesh,ring,steel,polish,brass,blue,graphite,rose,metal,cut}=st
  const {gear,heat}=tools
  const {a,spec,cm,mh,km,fs,is,rw}=engine
  const tau=2*Math.PI
  const lower=group(rotor),cover=group(lower)
  const frost=metal(0xb7b1a4,18),dusk=metal(0x5b6370,18)
  function wheel(name,axis,profile,z,h,arms,mat){
    const w=gear(lower,axis,z,profile.n,profile.r,arms,mat,h,'train',profile)
    w.name=name
    // Mirror the decoration onto the side that is seen from the front.
    if(arms){
      ring(w,polish,0,0,-h/2,profile.r-.584,profile.r-.647,.028,.009)
      ring(w,mat,0,0,-h/2,.191*profile.r,0,.032,.01,polish)
    }
    return w
  }
  // Recessed wheel seats and contrasting polished rims stay fixed as
  // the wheels turn. The idler is free of the pinions to either side.
  for(const [axis,r] of [[a.F,2.92],[a.I,4.12],[a.S,2.92]]){
    ring(lower,dusk,...axis,.679,r,0,.044,.012,polish)
    ring(lower,polish,...axis,.648,r-.046,r-.087,.018,.006)
  }
  const pickup=wheel('Fourth extension',a.F,fs.a,spec.secondsZ,.16,5,brass)
  const idler=wheel('Seconds idler',a.I,fs.b,spec.secondsZ,.16,6,steel)
  const seconds=wheel('Seconds wheel',a.S,is.b,spec.secondsZ,.16,5,brass)
  const cannon=wheel('Cannon pinion',a.C,cm.a,.47,.16,0,steel)
  const minute=wheel('Minute wheel',a.M,cm.b,.47,.16,5,brass)
  const pinion=wheel('Minute pinion',a.M,mh.a,.18,.16,0,steel)
  const hour=wheel('Hour wheel',a.C,mh.b,.18,.16,5,brass)
  const setting=wheel('Setting wheel',a.K,km.a,.47,.16,4,steel)
  const input=wheel('Face wheel',a.R,rw.a,spec.transferZ,.15,0,steel)
  const transfer=wheel('Winding transfer',a.W,rw.b,spec.transferZ,.15,5,brass)
  for(const [id,r,start,end] of [
    ['S',.155,-.745,.78],['I',.16,.04,.79],['F',.17,.04,1.34],
    ['K',.16,.08,.80],['M',.17,.04,.77],['W',.19,1.33,3.63],['R',.17,1.26,1.63],
    ['C',.23,-1.48,1.32]
  ])ring(lower,steel,...a[id],(start+end)/2,r,0,end-start,.015,polish)
  ring(lower,steel,0,0,-.27,.342,.255,1.39,.018,polish)
  ring(lower,brass,0,0,-.33,.49,.369,1.01,.019,polish)
  for(const id of ['F','I','S','K','M','R','W']){
    const w={F:pickup,I:idler,S:seconds,K:setting,M:pinion,R:input,W:transfer}[id]
    const r=id==='M'?.41:.53
    ring(w,polish,0,0,-.107,r,.245,.064,.018)
    ring(w,heat,0,0,-.115,.274,0,.054,.019,polish)
    mesh(w,new T.BoxGeometry(.43,.066,.012),graphite,0,0,-.144)
  }

  // Square stem, freely revolving winding pinion, two separate sets of
  // contrate teeth and the axially sliding clutch. The two face contacts
  // are ideal right-angle pairs; the display teeth are schematic.
  const stem=group(lower,0,0,spec.stemZ)
  const stemRod=group(stem,-14.46);stemRod.rotation.y=Math.PI/2
  ring(stemRod,steel,0,0,0,spec.stemRadius,0,12.76,.023,polish)
  mesh(stem,new T.BoxGeometry(3.72,.275,.275),steel,-10.19,0,0)
  ring(stemRod,polish,0,0,-.38,.283,0,.12,.018)
  ring(stemRod,polish,0,0,.14,.283,0,.12,.018)
  function transverse(x,r,n,width){
    const carrier=group(lower,x,0,spec.stemZ)
    carrier.rotation.y=Math.PI/2
    const g=group(carrier)
    ring(g,steel,0,0,0,r-.082,.168,width,.036,polish)
    for(let i=0;i<n;i++){
      const row=group(g);row.rotation.z=tau*i/n
      mesh(row,new T.BoxGeometry(.18,.144,width*.96),steel,r-.016,0,0)
    }
    return {carrier,g}
  }
  const wind=transverse(spec.windX,.44,spec.windTeeth,.5)
  const slide=transverse(spec.setX,.495,spec.setTeeth,.26)
  const length=spec.setX-spec.travel-spec.windX-.25
  ring(slide.g,steel,0,0,-length/2,.298,.166,length-.08,.034,polish)
  for(const d of [-1,1])ring(slide.g,polish,0,0,-.67+d*.29,.464,.28,.17,.021)
  for(let i=0;i<10;i++){
    const row=group(slide.g);row.rotation.z=tau*i/10
    mesh(row,new T.BoxGeometry(.17,.12,.24),frost,.302,0,-length+.08)
  }

  // Setting lever and yoke. Stem and clutch move in opposite directions.
  const pivotX=-12.75,pivotY=2.22
  const lever=group(cover,pivotX,pivotY,.13)
  const yoke=group(cover,-10.31,-2.54,.125)
  function arm(parent,outline,material){
    cut(parent,outline,0,.12,.048,material,polish,3)
  }
  arm(lever,[['M',-2.47,-1.88],['Q',-2.72,-2.72,-1.76,-2.64],
    ['L',-.48,-.83],['C',.72,-.36,1.05,-2.46,2.11,-2.94],
    ['L',2.47,-2.45],['Q',1.02,.45,-.03,.52],
    ['Q',-.83,.66,-2.47,-1.88]],steel)
  arm(yoke,[['M',-.47,-.03],['Q',-.66,-.88,.45,-.5],
    ['C',.94,.73,-.32,1.26,.36,2.84],['L',-.12,3.02],
    ['Q',-1.02,1.88,-.47,-.03]],dusk)
  for(const g of [yoke,lever]){
    ring(g,polish,0,0,-.05,.396,0,.084,.024)
    ring(g,heat,0,0,-.1,.3,0,.047,.018)
    mesh(g,new T.BoxGeometry(.49,.064,.014),graphite,0,0,-.124)
  }
  // Keep the stem slot visible in the cutaway.
  for(const [x,y] of [[-12.75,2.22],[-10.31,-2.54]]){
    ring(cover,steel,x,y,.455,.23,0,.5,.03,polish)
  }
  // Read the factory mark from the dial side when the dial is lifted.
  const mark=group(lower,0,8.46,.69)
  mark.rotation.y=Math.PI
  st.printing(mark,0,0,0,14,3,c=>{
    c.font='.86px Georgia'
    c.fillStyle='#e5cc9f'
    c.fillText('É T U D E    ·    E',0,-.63)
    c.font='.61px Georgia'
    c.fillStyle='#e0d7c6'
    c.fillText('18 000  A/h',0,.72)
  },1024)
  const face=buildDialE(st,rotor,engine)
  return {face,lower,cover,pose(u){
    const turns=[-u.train[3],u.intermediate,u.output,u.cannon,u.minute,u.minute-cm.zero,
      u.hour,u.setWheel,u.input,u.transfer]
    ;[pickup,idler,seconds,cannon,minute,pinion,hour,setting,input,transfer]
      .forEach((gear,i)=>gear.rotation.z=turns[i]*tau)
    const pull=+u.pulled
    stem.rotation.x=tau*u.stem
    stem.position.x=-spec.travel*pull
    wind.g.rotation.z=-u.input*rw.a.n/spec.windTeeth*tau
    slide.carrier.position.x=spec.setX-spec.travel*(1-pull)
    slide.g.rotation.z=tau*u.stem
    lever.rotation.z=-.27*pull
    yoke.rotation.z=.116-.339*pull
    face.pose(u)
  }}
}

// Open drum view. Angular span is tied to relative arbor/drum travel.
// Bias the radial distribution so the average turn radius falls as turns
// are added. This illustrates packing; the torque law is in engine.mjs.
export function barrelSpring(st,drum){
  const {mesh,group,ring,steel,brass,polish,blue,graphite}=st
  const n=2650
  const geo=new T.BufferGeometry(),idx=[]
  const pos=new T.BufferAttribute(new Float32Array(6*(n+1)),3)
  for(let j=0;j<2*n;j+=2)idx.push(j,j+1,j+2,j+1,j+3,j+2)
  geo.setAttribute('position',pos)
  geo.setIndex(idx)
  ring(drum,graphite,0,0,.148,7.12,0,.065,.02)
  ring(drum,brass,0,0,.54,7.12,6.78,.944,.036,polish)
  ring(drum,polish,0,0,1.01,7.06,7.01,.022,.008)
  const coil=mesh(drum,geo,new T.MeshBasicMaterial({color:0xb8bdc7,side:T.DoubleSide}),0,0,.91)
  coil.frustumCulled=false
  coil.name='Mainspring'
  const hub=group(drum)
  ring(hub,steel,0,0,.55,1.08,0,.95,.063,polish)
  ring(hub,blue,0,0,1.036,.75,.48,.047,.015,polish)
  mesh(hub,new T.BoxGeometry(.46,.18,.056),brass,1.13,0,.90)
  mesh(drum,new T.BoxGeometry(.32,.17,.06),steel,6.77,0,.91)
  let last=-1
  return u=>{
    const wind=u.arbor-u.drum
    if(wind===last)return
    last=wind
    hub.rotation.z=-2*Math.PI*wind
    const turns=19+wind
    const inner=1.075,span=6.764-inner
    const bias=(21.6/turns-1)*(inner+span/2)*6/span
    for(let j=0;j<=n;j++){
      const t=j/n,th=2*Math.PI*(turns*t-wind)
      const r=inner+span*(t+bias*t*(1-t))
      const x=Math.cos(th),y=Math.sin(th)
      pos.setXYZ(j*2,(r-.034)*x,(r-.034)*y,0)
      pos.setXYZ(j*2+1,(r+.034)*x,(r+.034)*y,.009)
    }
    pos.needsUpdate=true
  }
}
