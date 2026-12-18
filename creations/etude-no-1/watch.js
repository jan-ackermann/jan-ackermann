import * as T from '../vendor/three.module.min.js'
import {studio} from './studio.js'
import {architectures} from './architecture.js'

// Presentation of the selected watch. The same model and train drive the workbench.
const canvas=document.querySelector('canvas')
const st=studio(canvas,{refined:true})
const {root,scene,renderer,inverse}=st
const [watch]=architectures(st,[4])
const {engine,settings}=watch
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
let view=0,zoom=1,transition=null,drag=null,scaleFactor=1
let running=!reduced.matches,last=performance.now()
function framing(index){
  const mobile=compact.matches,aspect=canvas.clientHeight/canvas.clientWidth
  if(index===1)return Math.min(mobile?.78:.49,aspect*1.15)
  if(index===2)return Math.min(mobile?1.49:.89,aspect*1.32)
  return Math.min(mobile?.85:.52,aspect*.79)
}
function choose(index,animate=true){
  const before=scaleFactor*zoom
  view=index
  const pose=views[index]
  const angle=rotation(pose.angle),point=index===2?signature:origin
  transition=null
  if(animate&&!reduced.matches){
    transition={start:performance.now(),from:root.quaternion.clone(),to:angle,
      previous:target.clone(),point,before}
    scaleFactor=before;zoom=1
  }else{
    root.quaternion.copy(angle);target.copy(point);zoom=1;scaleFactor=framing(view)
  }
  document.querySelector('p').textContent=pose.caption
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===view))
  draw()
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
  root.updateMatrixWorld(true)
  inverse.copy(root.matrixWorld).invert()
  st.closed.value=root.matrixWorld.elements[10]>0?1:0
  watch.pose(engine.snapshot(state))
  renderer.render(scene,camera)
}
function frame(now){
  const dt=Math.max(0,(now-last)/1000)
  last=now
  if(running&&!document.hidden)engine.advance(state,dt)
  if(transition){
    const m=transition,t=T.MathUtils.clamp((now-m.start)/680,0,1),u=t*t*(3-2*t)
    root.quaternion.slerpQuaternions(m.from,m.to,u)
    target.lerpVectors(m.previous,m.point,u)
    scaleFactor=T.MathUtils.lerp(m.before,framing(view),u)
    if(t===1)transition=null
    draw()
  }else if(running&&!document.hidden)draw()
  requestAnimationFrame(frame)
}
buttons.forEach((button,i)=>button.onclick=()=>choose(i))
document.querySelector('#reset').onclick=()=>choose(view)
const play=document.querySelector('#play')
function playback(){
  play.textContent=running?'Pause':'Play'
}
play.onclick=()=>{running=!running;last=performance.now();playback()}
canvas.onpointerdown=e=>{
  transition=null
  drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  spin.setFromAxisAngle(T.Object3D.DEFAULT_UP,(e.clientX-drag.x)*.006)
  tilt.setFromEuler(new T.Euler((e.clientY-drag.y)*.006,0,0))
  root.quaternion.premultiply(spin).premultiply(tilt).normalize()
  drag.x=e.clientX;drag.y=e.clientY
  draw()
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>drag=null
function magnify(f){
  transition=null
  zoom=T.MathUtils.clamp(zoom*f,.57,3.4)
  draw()
}
canvas.onwheel=e=>{e.preventDefault();magnify(Math.exp(-.0013*e.deltaY))}
canvas.ondblclick=()=>choose(view)
window.onkeydown=e=>{
  if(e.key==='ArrowRight')choose((view+1)%views.length)
  if(e.key==='ArrowLeft')choose((view+views.length-1)%views.length)
  if(e.key==='+'||e.key==='=')magnify(1.2)
  if(e.key==='-')magnify(1/1.2)
  if(e.key==='Escape')choose(view)
}
window.onresize=()=>{scaleFactor=framing(view);draw()}
document.addEventListener('visibilitychange',()=>{last=performance.now()})
playback()
choose(Math.max(0,buttons.findIndex(b=>b.textContent.toLowerCase()===location.hash.slice(1))),false)
requestAnimationFrame(frame)
