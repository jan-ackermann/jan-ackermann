// Run with node tests/etude-no-1.mjs. Measure the website's meshes without WebGL.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readdirSync,readFileSync,writeFileSync} from 'node:fs'
import * as T from '../creations/vendor/three.module.min.js'
import cal from '../creations/etude-no-1/calibre.js'
import {studio} from '../creations/etude-no-1/studio.js'
import {architectures} from '../creations/etude-no-1/architecture.js'
import {inspection} from '../creations/etude-no-1/inspection.js'

// The CDN caches scripts longer than HTML. A query on watch.js alone
// doesn't propagate to its imports, so version each dependency as well.
const base=new URL('../creations/etude-no-1/',import.meta.url)
const versioned=file=>{
  const bytes=readFileSync(new URL(file,base))
  return './'+file+'?v='+createHash('sha256').update(bytes).digest('hex').slice(0,12)
}
const modules=readdirSync(base).filter(f=>f.endsWith('.js')&&f!=='calibre.js'&&f!=='watch.js').sort()
const imports=Object.fromEntries(modules.map(file=>['./'+file,versioned(file)]))
const page=new URL('index.html',base)
const html=readFileSync(page,'utf8')
const scripts=[
  '<script src="'+versioned('calibre.js')+'"></script>',
  '<script type="importmap">',
  JSON.stringify({imports},null,2),
  '</script>',
  '<script type="module" src="'+versioned('watch.js')+'"></script>'
].join('\n')
const block=/(<!-- Watch scripts\..*? -->\n)[\s\S]*?(?=<!-- End watch scripts -->)/
assert.match(html,block)
const updated=html.replace(block,'$1'+scripts+'\n')
if(process.argv.includes('--update-assets'))writeFileSync(page,updated)
else assert.ok(html===updated,'Stale watch scripts. Run node tests/etude-no-1.mjs --update-assets')

globalThis.Calibre=cal
const st=studio(null,{refined:true})
const [watch]=architectures(st,[4])
const {engine,rotor}=watch
const near=(x,y,tol=1e-6)=>assert(Math.abs(x-y)<tol,x+' vs '+y)
const bounds=o=>new T.Box3().setFromObject(o,true)
const part=name=>rotor.getObjectByName(name)
const state=engine.create()
watch.settings.windows(0)
watch.pose(engine.snapshot(state))
st.root.updateMatrixWorld(true)
const mm=z=>(z-st.datum)/st.scale
const rear=mm(bounds(st.profile.sapphire).min.z)
near(bounds(st.profile.band).getSize(new T.Vector3()).x/st.scale,39)
near(mm(bounds(st.profile.rim).max.z)-mm(bounds(part('Front crystal')).min.z),8.75)
near(rear-mm(bounds(watch.upper).max.z),.19)

// The exploded view translates complete assemblies, preserving the train's phase.
st.blank.visible=false
const assembly=inspection(st,watch)
const {layers}=assembly
assert.equal(new Set(layers.map(l=>l.part)).size,8)
const homes=layers.map(l=>l.part.position.clone())
const expected=[[],['Upper balance setting'],['Balance','Balance staff','Pallet fork','Escape wheel'],
  ['Mainspring','Fourth wheel','Fourth arbor'],['Bearing web','Lower endstone','Mainplate inscription'],
  ['Seconds wheel','Setting wheel'],['Reeds'],['Small seconds hand']]
const camera=new T.OrthographicCamera(-4,4,4,-4,.1,50)
camera.position.z=25
camera.updateMatrixWorld()
const running=engine.create()
assembly.pose(1)
engine.advance(running,.123)
watch.pose(engine.snapshot(running))
st.root.updateMatrixWorld(true)
let previous=Infinity
for(const [i,{title,part}] of layers.entries()){
  for(const name of expected[i])assert(part.getObjectByName(name),title+' missing '+name)
  const box=new T.Box3()
  part.traverseVisible(o=>{if(o.isMesh)box.expandByObject(o,true)})
  assert(!box.isEmpty()&&box.max.z<previous,title+' must be clear of the layer above')
  previous=box.min.z
}
for(const layer of layers){
  assembly.pose(1,layer)
  assert.deepEqual(layers.filter(l=>l.part.visible),[layer])
}
assembly.pose(1,layers[4])
assert.equal(assembly.pick(camera,0,0)?.part,watch.deck)
const phase=part('Balance').rotation.z
assembly.pose(0)
near(part('Balance').rotation.z,phase)
layers.forEach(({part},i)=>assert(part.visible&&part.position.equals(homes[i])))
watch.pose(engine.snapshot(state))
console.log('Eight clear inspection layers, isolation, picking and reassembly passed.')

// Normalize the internal assembly to the dial datum before probing it.
rotor.scale.setScalar(1)
rotor.position.z=0
rotor.updateMatrixWorld(true)
const low=name=>bounds(part(name)).min.z
const high=name=>bounds(part(name)).max.z
// Probe the seats in local dial coordinates. The locator outside the
// blank is intentionally higher than the shoulder.
const bezel=part('Stepped bezel')
function probe(r,z,dr,dz){
  const point=bezel.localToWorld(new T.Vector3(r,0,z))
  const dir=new T.Vector3(dr,0,dz).transformDirection(bezel.matrixWorld)
  return new T.Raycaster(point,dir).intersectObject(bezel)[0].distance
}
near(probe(17.5,-low('Dial blank'),0,1),.08)
near(probe(17.1,-high('Front crystal'),0,-1),.07)
near(probe(17.2,1.85,1,0),.12,2e-6)
near(low('Balance staff')-high('Lower endstone'),.015)
near(low('Upper endstone')-high('Balance staff'),.015)
near(high('Bearing web')-low('Bearing web'),.17)
near(low('Bearing web')-high('Seconds arbor'),.05)
near(low('Pallet fork')-high('Roller table'),.05)
near(low('Pallet bridge')-high('Pallet fork'),.03)
for(const name of ['Seconds wheel','Seconds idler','Fourth extension']){
  near(part(name).position.z,.35)
  assert(low(name)>high('Seconds bar'))
  assert(high(name)<low('Rear seconds jewel'))
}
near(engine.fourth.land,.02023976)
near(engine.fourth.halfPitch*2*engine.fourth.r,.240)
near(engine.lever.limit*360/Math.PI,43.8540164)
near(engine.lever.bank*180/Math.PI,6)

// Get each side wall directly from the triangulated, unbevelled fork.
// Test the pin and stops as full circles, including between mesh vertices.
const fork=part('Pallet fork'),pin=part('Impulse pin')
const banks=rotor.getObjectsByProperty('name','Banking pin')
assert.equal(banks.length,2)
const {attributes:{position},groups}=fork.geometry
const walls=[]
for(let i=groups[1].start;i<position.count;i+=6){
  const a=new T.Vector2().fromBufferAttribute(position,i)
  const edge=new T.Vector2().fromBufferAttribute(position,i+1).sub(a)
  if(edge.lengthSq()>0)walls.push({a,edge})
}
function gap(obj){
  const centre=fork.worldToLocal(obj.getWorldPosition(new T.Vector3()))
  const v=new T.Vector2()
  let min=Infinity
  for(const {a,edge} of walls){
    v.subVectors(centre,a)
    const t=T.MathUtils.clamp(v.dot(edge)/edge.lengthSq(),0,1)
    min=Math.min(min,v.addScaledVector(edge,-t).lengthSq())
  }
  return Math.sqrt(min)-obj.geometry.boundingBox.max.x
}
for(const obj of [pin,...banks])obj.geometry.computeBoundingBox()
near(pin.geometry.boundingBox.max.x,.125)
let contacts=0,transfers=0
const reached=new Set()
for(let i=0;i<=4000;i++){
  const u=engine.snapshot(state)
  watch.pose(u)
  const clearance=gap(pin)
  assert(clearance>=-1e-6,'pin clips fork at '+u.balance)
  const stop=Math.min(...banks.map(gap))
  assert(stop>=-1e-6,'lever crosses a banking pin')
  if(Math.abs(u.balance)>engine.lever.limit){
    near(stop,0)
    reached.add(Math.sign(u.fork))
  }else if(clearance<1e-6)contacts++
  else transfers++
  engine.advance(state,.0001)
}
assert.equal(reached.size,2)
assert(contacts>100&&transfers>5)
console.log('Case, bearings, seconds train and 4,001 poses through both fork crossings passed.')

// Changing the lift window must preserve the rate, setting ratios and reserve.
const full=engine.create(6)
const start=engine.snapshot(full)
engine.advance(full,60)
const minute=engine.snapshot(full)
near(minute.hands[2]-start.hands[2],1)
near(minute.hands[1]-start.hands[1],1/60)
near(minute.hands[0]-start.hands[0],1/720)
engine.pull(full,'set')
engine.turn(full,1)
const set=engine.snapshot(full)
near(set.hands[0]-minute.hands[0],.05)
near(set.hands[1]-minute.hands[1],.6)
near(set.hands[2],minute.hands[2])
engine.pull(full,'wind')
engine.advance(full,48*3600-60)
assert.equal(full.steps,864000)
near(engine.remaining(full),0)
engine.advance(full,160)
assert.equal(engine.snapshot(full).stage,'Stopped')
engine.turn(full,1)
engine.advance(full,2)
assert.equal(full.steps,864010)
console.log('Hand rates, setting, 48-hour run-down and restart passed.')
