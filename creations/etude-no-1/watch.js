import * as T from '../vendor/three.module.min.js'
import {inspection} from './inspection.js'
import {studio} from './studio.js'
import {architectures} from './architecture.js'

// Presentation of the selected watch. The same model and train drive the workbench.
const canvas=document.querySelector('canvas')
const st=studio(canvas,{refined:true})
const {root,scene,renderer,inverse}=st
const [watch]=architectures(st,[4])
const {engine,settings}=watch
const assembly=inspection(st,watch)
const state=engine.create()
settings.windows(0)
settings.finish(0)
st.blank.visible=false
st.stem.position.z=watch.rotor.position.z+engine.spec.stemZ*st.scale
watch.pose(engine.snapshot(state))
st.bake()

const camera=new T.OrthographicCamera(-1,1,1,-1,.1,55)
camera.position.z=25
const {PI}=Math
const views=[
  {angle:[-.16,PI-.22,-.18,'ZXY'],caption:'39 mm  ·  Platinum  ·  Hand-wound'},
  {angle:[0,-PI/2+.045,-PI/2,'ZXY'],caption:'Reeded platinum  ·  8.75 mm thick'},
  {angle:[PI/2-.46,PI,0,'YXZ'],caption:'Eight blue sapphires spell JAN in Morse'},
  {angle:[-.06,.10,.08,'ZXY'],caption:'Ice blue  ·  Single barrel  ·  18,000 A/h'}
]
const compact=matchMedia('(orientation:portrait),(max-width:660px)')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const buttons=[...document.querySelectorAll('nav button')]
const origin=new T.Vector3(),signature=new T.Vector3(0,-19.43*st.scale,st.datum+1.165*st.scale)
const target=new T.Vector3(),projected=new T.Vector3()
const spin=new T.Quaternion(),tilt=new T.Quaternion()
const rotation=angle=>new T.Quaternion().setFromEuler(new T.Euler(...angle))
const explode=document.querySelector('#explode'),picker=document.querySelector('#layer')
const all=document.querySelector('#all')
assembly.layers.forEach((layer,i)=>picker.add(new Option(layer.title,String(i))))
let opened=false,focus=null,spread=0
let view=0,zoom=1,transition=null,scaleFactor=1
let running=!reduced.matches,last=performance.now()
function framing(index){
  const mobile=compact.matches,aspect=canvas.clientHeight/canvas.clientWidth
  if(focus)return Math.min(mobile?.82:.49,aspect*(mobile?.76:.81))*39/focus.size
  if(opened)return Math.min(mobile?.55:.30,aspect*(mobile?.34:.375))
  if(index===1)return Math.min(mobile?.78:.49,aspect*1.15)
  if(index===2)return Math.min(mobile?1.49:.89,aspect*1.32)
  return Math.min(mobile?.85:.52,aspect*.79)
}
function choose(index,{open=false,layer=null,animate=true}={}){
  const before=scaleFactor*zoom
  // A direct cut between isolated parts keeps them centred even when
  // switching from the back of the movement to the dial side.
  if(focus&&layer)animate=false
  view=index
  opened=open
  focus=layer
  explode.setAttribute('aria-expanded',String(open))
  explode.querySelector('span').textContent=open?'Assemble':'Explode'
  document.querySelector('#specs').hidden=open
  document.querySelector('#inspection').hidden=!open
  document.querySelector('#hint').hidden=!!layer
  all.hidden=!layer
  picker.value=layer?String(assembly.layers.indexOf(layer)):''
  document.querySelector('#specs p').textContent=views[index].caption
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===(open?3:view)))

  const angle=rotation(layer?views[layer.front?0:3].angle:
    open?[-1.29,.12,-.27,'ZXY']:views[index].angle)
  const point=layer?layer.centre:!open&&index===2?signature:origin
  zoom=1
  transition=null
  if(animate&&!reduced.matches){
    const duration=Number(open)!==spread?900:open?560:680
    transition={start:performance.now(),from:root.quaternion.clone(),to:angle,
      previous:target.clone(),point,before,spread,duration}
    scaleFactor=before
  }else{
    root.quaternion.copy(angle);target.copy(point);scaleFactor=framing(view)
    spread=Number(open)
  }
  draw()
}
function inspect(layer=null){
  choose(view,{open:true,layer})
}
function cycle(step){
  if(!opened)return choose((view+step+views.length)%views.length)
  const n=assembly.layers.length
  const i=focus?assembly.layers.indexOf(focus):step>0?-1:0
  inspect(assembly.layers[(i+step+n)%n])
}
function reset(){
  choose(view,{open:opened,layer:focus})
}
function settle(){
  if(transition)choose(view,{open:opened,layer:focus,animate:false})
}
function draw(){
  const dpi=Math.min(devicePixelRatio||1,2)
  const w=Math.round(canvas.clientWidth*dpi),h=Math.round(canvas.clientHeight*dpi)
  if(!w||!h)return
  if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false)
  const mobile=compact.matches
  const unit=3.115/(w*scaleFactor*zoom)
  projected.copy(target).applyQuaternion(root.quaternion)
  const x=projected.x-(mobile?0:.34)*w*unit,y=projected.y
  Object.assign(camera,{left:x-w*unit,right:x+w*unit,top:y+h*unit,bottom:y-h*unit})
  camera.updateProjectionMatrix()
  assembly.pose(spread,focus)
  root.updateMatrixWorld(true)
  inverse.copy(root.matrixWorld).invert()
  st.closed.value=root.matrixWorld.elements[10]>0?Math.max(0,1-5*spread):0
  watch.pose(engine.snapshot(state))
  renderer.render(scene,camera)
}
function frame(now){
  const dt=Math.max(0,(now-last)/1000)
  last=now
  if(running&&!document.hidden)engine.advance(state,dt)
  if(transition){
    const m=transition,t=T.MathUtils.clamp((now-m.start)/m.duration,0,1),u=t*t*(3-2*t)
    root.quaternion.slerpQuaternions(m.from,m.to,u)
    target.lerpVectors(m.previous,m.point,u)
    // Interpolate the camera's field width so off-centre layers stay in frame.
    scaleFactor=1/T.MathUtils.lerp(1/m.before,1/framing(view),u)
    spread=T.MathUtils.lerp(m.spread,Number(opened),u)
    if(t===1)transition=null
    draw()
  }else if(running&&!document.hidden)draw()
  requestAnimationFrame(frame)
}
buttons.forEach((button,i)=>button.onclick=()=>choose(i))
document.querySelector('#reset').onclick=reset
explode.onclick=()=>choose(view,{open:!opened})
picker.onchange=()=>inspect(assembly.layers[picker.value])
document.querySelector('#prev').onclick=()=>cycle(-1)
document.querySelector('#next').onclick=()=>cycle(1)
all.onclick=()=>inspect()
const play=document.querySelector('#play')
function playback(){
  play.textContent=running?'Pause':'Play'
}
play.onclick=()=>{running=!running;last=performance.now();playback()}
const pointers=new Map()
let tap=null
function pinchDistance(){
  const [a,b]=pointers.values()
  return Math.hypot(a.x-b.x,a.y-b.y)
}
canvas.onpointerdown=e=>{
  settle()
  const point=new T.Vector2(e.clientX,e.clientY)
  tap=opened&&!focus&&!pointers.size?point.clone():null
  pointers.set(e.pointerId,point)
  canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
  const point=pointers.get(e.pointerId)
  if(!point)return
  const previous=pointers.size===2?pinchDistance():0
  const dx=e.clientX-point.x,dy=e.clientY-point.y
  point.set(e.clientX,e.clientY)
  if(tap&&tap.distanceTo(point)<=5)return
  tap=null
  if(pointers.size>1){
    if(previous>0)magnify(pinchDistance()/previous)
    return
  }
  spin.setFromAxisAngle(T.Object3D.DEFAULT_UP,dx*.006)
  tilt.setFromEuler(new T.Euler(dy*.006,0,0))
  root.quaternion.premultiply(spin).premultiply(tilt).normalize()
  draw()
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(!pointers.delete(e.pointerId))return
  const pick=tap&&e.type==='pointerup'&&opened&&!focus
  tap=null
  if(!pick)return
  const r=canvas.getBoundingClientRect()
  const layer=assembly.pick(camera,2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height)
  if(layer)inspect(layer)
}
function magnify(f){
  settle()
  zoom=T.MathUtils.clamp(zoom*f,.57,3.4)
  draw()
}
canvas.onwheel=e=>{e.preventDefault();magnify(Math.exp(-.0013*e.deltaY))}
canvas.ondblclick=reset
window.onkeydown=e=>{
  if(e.altKey||e.metaKey||e.ctrlKey)return
  if(e.key==='Escape')return focus?inspect():choose(view)
  if(e.target===picker)return
  if(e.key==='ArrowRight')cycle(1)
  if(e.key==='ArrowLeft')cycle(-1)
  if(e.key==='+'||e.key==='=')magnify(1.2)
  if(e.key==='-')magnify(1/1.2)
}
window.onresize=()=>{scaleFactor=framing(view);draw()}
document.addEventListener('visibilitychange',()=>{last=performance.now()})
playback()
const initial=location.hash.slice(1)
choose(initial==='exploded'?3:Math.max(0,buttons.findIndex(b=>b.textContent.toLowerCase()===initial)),
  {open:initial==='exploded',animate:false})
requestAnimationFrame(frame)
