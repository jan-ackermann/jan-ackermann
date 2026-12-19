// Reuse the turned parts, case construction, materials and relief pass
// of Étude 02. The movement coordinates in this study are in mm.
import * as T from '../vendor/three.module.min.js'
import {caseE} from './case-e.js'
import {strapE} from './strap-e.js'
import { buildExterior } from './exterior.js'

export function studio(canvas,{refined=false}={}) {
const renderer=canvas&&new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
const camera=new T.PerspectiveCamera(30,1,.1,55)
camera.position.z=25
const scene=new T.Scene()
const {PI,cos,sin,hypot}=Math, tau=PI*2, clamp=T.MathUtils.clamp
function put(parent,obj,x=0,y=0,z=0){
  parent.add(obj)
  obj.position.set(x,y,z)
  return obj
}
const group=(p,...v)=>put(p,new T.Group(),...v)
const mesh=(p,g,m,...v)=>put(p,new T.Mesh(g,m),...v)

const root=group(scene), back=group(root), caseback=group(root)
const scale=3.115/19.5,datum=-.277
function texture(w,h,paint){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  paint(c.getContext('2d'),w,h)
  const t=new T.CanvasTexture(c)
  t.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8)
  return t
}

// Orthographic relief of the movement. The recesses between parts sample
// this map for local occlusion, independent of the viewing angle.
const relief=new T.WebGLRenderTarget(1024,1024)
const inverse=new T.Matrix4(), closed={value:1}
const vertexShader=`
varying vec3 N,P,Q,L;
varying vec2 plateRay;
varying float axial;
uniform mat4 inverseRoot;
void main(){
  vec4 world=modelMatrix*vec4(position,1.);
  N=normalMatrix*normal;
  axial=abs(normal.z);
  P=world.xyz;
  Q=(inverseRoot*world).xyz;
  // Wheel radius in the plate frame, independent of the wheel's centre.
  plateRay=(inverseRoot*(modelMatrix*vec4(position.xy,0.,0.))).xy;
  L=position;
  gl_Position=projectionMatrix*viewMatrix*world;
}`
// Analytic studio reflections keep the highlights narrow on the rounded
// edges. The radial brushing follows each wheel's own local coordinates.
const fragmentShader=`
varying vec3 N,P,Q,L;
varying vec2 plateRay;
varying float axial;
uniform vec3 tint;
uniform mat4 inverseRoot;
uniform float finish,shine,closed;
uniform sampler2D heightMap;
float grain(vec2 uv){
  vec3 p=fract(uv.xyx*vec3(.1031,.103,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z)-.5;
}
float softbox(float x,float width){
  return 1.-smoothstep(width*.53,width,abs(x));
}
// Interpolate the grain between cuts. A whole number of cuts per turn
// keeps a radial finish continuous through the angle wrap at ±pi.
float toolMarks(float x,float count,float footprint){
  float t=x*count;
  float j=floor(t);
  float g=mix(grain(vec2(mod(j,count),count)),grain(vec2(mod(j+1.,count),count)),
              smoothstep(0.,1.,fract(t)));
  return g*(1.-smoothstep(.38,1.15,footprint*count));
}
float ambient(){
  if(length(Q.xy)>3.0 || closed<.01 || Q.z<-.285 || Q.z>.81) return 1.;
  vec2 uv=.5+Q.xy/6.4;
  float shadow=0.;
  vec2 ray=vec2(.61,.79);
  for(int i=0;i<16;i++){
    float r=.012+.0013*float(i*i);
    float dh=texture2D(heightMap,uv+ray*(r/6.4)).r*1.4-.45-Q.z;
    shadow+=smoothstep(.009,r*1.38+.017,dh);
    ray=mat2(-.737,.675,-.675,-.737)*ray;
  }
  float occlusion=pow(max(.09,1.-shadow*.056),1.8);
  float depth=.29+.71*smoothstep(-.19,.38,Q.z);
  return mix(1.,float(occlusion)*depth,closed);
}
void main(){
  vec3 n=normalize(N);
  vec3 v=normalize(cameraPosition-P);
  vec3 r=reflect(-v,n);
  float speck=grain(floor(L.xy*640.));
  float brushed=grain(vec2(floor(L.y*580.),1.));
  float theta=atan(L.y,L.x);
  float radial=grain(vec2(2.,floor(theta*1700.)));
  float a=r.x*.91+r.y*.42;
  float b=r.y*.91-r.x*.42;
  float l=.052+.41*max(0.,dot(n,normalize(vec3(-.55,.72,.6))));
  l+=.28*r.z*r.z+.24*b;
  l+=1.45*softbox(a+.51,.24)+.95*softbox(b-.47,.23);
  l+=1.9*softbox(a-.44,.092)+1.35*softbox(b+.82,.12);
  l*=1.-.96*softbox(a+.15,.18);
  l+=.34*softbox(a-.13,.085);
  l=max(l,.038);
  float val=mix(.62+.2*n.z,l,shine);
  if(finish==1.){
    val*=.87+.28*speck+.07*brushed;
  }else if(finish==2.){
    float x=Q.x*15.+.18*Q.y*Q.y;
    val*=.91+.17*sin(x+2.*a)+.05*sin(x*2.+4.*a)+.11*brushed+.11*speck;
  }else if(finish==3.){
    float angle=theta-.31-1.1*a-.53*b;
    val=(.042+1.22*pow(abs(cos(angle)),3.1)+.085*l)*(.96+.115*radial+.057*speck);
  }else if(finish==4.){
    float rad=length(L.xy);
    float detail=1.-smoothstep(.0016,.004,fwidth(rad));
    val=(.59+.25*sin(2.*theta-a-b)+.16*min(l,2.))*(.95+.08*sin(122.*rad)*detail+.14*speck);
  }else if(finish==5.){
    val*=.72+.16*brushed+.035*speck;
  }else if(finish==6.){
    val=.16+1.4*pow(1.-max(dot(n,v),0.),1.5)+.42*l;
  }else if(finish==7.){
    val=.95+.035*r.x+.075*r.y+.04*speck+.05*n.z;
  }
  if(finish==8.){
    // Overlapping circles of perlage on the plate under the train
    vec2 pt=Q.xy*5.;
    pt.x+=.5*mod(floor(pt.y),2.);
    vec2 disk=vec2(fract(pt.x)-.5,fract(pt.y)-.17);
    if(length(disk)>.69)disk=vec2(fract(pt.x+.5)-.5,disk.y-1.);
    val*=.62+.127*sin(2.*atan(disk.y,disk.x)+a)+.12*speck+.04*sin(length(disk)*207.);
  }
  if(finish==20.){
    // Small overlapping circular graining on E's dial-side plate.
    vec2 xy=Q.xy*8.;
    float row=floor(xy.y);
    vec2 d=vec2(fract(xy.x+.5*mod(row,2.))-.5,fract(xy.y)-.29);
    if(length(d)>.605)d=vec2(fract(xy.x+.5*mod(row+1.,2.))-.5,d.y-1.);
    float f=atan(d.y,d.x);
    float brushedRings=sin(length(d)*180.)*(1.-smoothstep(.018,.07,fwidth(length(d))));
    val=.45+.09*sin(1.15*Q.x+.6*Q.y+a)+.058*cos(2.*f+a-b)+.04*brushedRings+.08*speck;
  }
  if(finish==9.){
    val=.014+1.16*softbox(.62*Q.x+1.4*n.y-.74*r.x-.61,.37)+.09*l;
  }
  if(finish==10.){
    float radius=length((L.xy*0.15974359));
    val=.94+.13*b+.14*speck-.068*radius+.07*softbox(a+.13,.49);
    // Two interleaved rose-engine passes, offset by half a pitch.
    const float lobes=48.,frequency=74.,twist=8.,amplitude=1.54;
    float pixel=length(fwidth((L.xy*0.15974359)));
    if(radius<1.78 && radius>.08){
      vec2 radialDir=(L.xy*0.15974359)/radius;
      vec2 tangent=vec2(-radialDir.y,radialDir.x);
      float wave=lobes*theta+twist*radius;
      float phase=frequency*radius;
      float offset=amplitude*cos(wave);
      vec2 pass=vec2(phase+offset,phase-offset+3.141593);
      vec2 cutDepth=cos(pass);
      float side=cutDepth.x>cutDepth.y ? 1. : -1.;
      float slope=side>0. ? sin(pass.x) : sin(pass.y);
      vec2 direction=radialDir-side*(amplitude/frequency)*sin(wave)*(twist*radialDir+lobes/radius*tangent);
      // The dial faces the negative Z side of the watch.
      vec3 across=vec3(-direction.x,direction.y,0.)*mat3(inverseRoot);
      vec3 normal=normalize(n-.41*slope*across);
      vec3 light=normalize(vec3(-.55,.72,.65));
      float glint=pow(max(0.,dot(normal,normalize(light+v))),32.);
      float groove=smoothstep(.73,.995,max(cutDepth.x,cutDepth.y));
      float turned=.62+.32*dot(normal,light)+.28*glint-.2*groove+.05*speck;
      // Fade the finest cuts before they alias, and keep the name legible.
      float detail=1.-smoothstep(1.8,4.1,pixel*frequency*length(direction));
      float name=length(max(abs((L.xy*0.15974359)-vec2(0.,1.16))-vec2(.86,.015),0.));
      val=mix(val,mix(.8,turned,detail),.38+.62*smoothstep(.11,.27,name));
    }
  }
  if(finish==11. || finish==12.){
    // Directional grain follows the circumference of the case band
    // and runs lengthwise along the lugs.
    float across=finish==12. ? L.x : (axial>.74 ? length(L.xy) : L.z);
    float lines=grain(vec2(floor(across*415.),5.));
    val=.26+.24*max(n.z,0.)+.16*min(l,2.)+.23*lines+.045*speck;

  }else if(finish==16. || finish==17. || finish==18.) {
    // A flat polished plane changes from light to dark with the reflection
    // of the soft boxes. Isotropic frost and two directions of striping.
    float p=finish==17.?Q.y*18.2:Q.x*18.2;
    float bands=.12*sin(p+.8*a)+.055*sin(2.*p+.8*a);
    float satin=.56+.124*sin(1.4*Q.x+2.*a)+.13*cos(Q.y-2.*b)+.105*min(l,1.75);
    val=(satin+(finish==18.?0.:bands))*(.98+.16*speck+.064*brushed);
  }else if(finish==19.) {
    float rad=length(L.xy);
    float grain2=grain(vec2(floor(rad*80.),1.));
    float phi=theta-.72-.075*rad-1.7*a-.8*b;
    val=(.11+1.02*pow(abs(cos(phi)),2.5)+.055*l)*(.995+.19*grain2+.14*radial+.055*speck);
  }
  if(finish==21.||finish==22.){
    // Narrow light banks and dark flags reflected in the polished case.
    float sweep=.62*r.x+.74*r.y+.22*r.z;
    float longitudinal=.86*r.x-.43*r.y+.25*r.z;
    float field=.125+.23*smoothstep(-.42,.84,b)+.20*n.z*n.z;
    field+=1.26*softbox(sweep+.54,.24)+.87*softbox(longitudinal-.22,.29);
    field+=1.85*softbox(sweep-.41,.094)+.61*softbox(longitudinal+.93,.18);
    field*=1.-.87*softbox(longitudinal+.135,.19);
    field+=.28*pow(1.-max(dot(n,v),0.),3.);
    if(finish==21.)val=1.16*(1.-exp(-1.03*field));
    else{
      // Use the case frame so the grain carries across mirrored lug faces.
      float across=axial>.74 ? length(L.xy) : (Q.z-(${datum}))/${scale};
      float grainLine=grain(vec2(floor(across*144.),0.));
      val=(.245+.43*min(field,1.8)+.083*cos(2.*atan(Q.y,Q.x)-a))*(1.+.12*grainLine+.035*speck);
    }
  }
  if(finish==23.){
    // Horizontal Geneva stripes in plate millimetres. Each overlapping
    // pass has one bright shoulder and a short, shadowed trailing edge.
    // Keep both lines of the signature within a single pass.
    float lane=(L.y-6.47)/3.14;
    float pixel=fwidth(lane);
    float u=fract(lane);
    float edge=max(.014,.61*pixel);
    float roll=smoothstep(.19,.99,u)-smoothstep(1.-edge,1.+edge,u)
              +1.-smoothstep(-edge,edge,u);
    float crest=.36+.13*a+.07*sin(1.21*Q.x+2.*b);
    float sheen=exp(-14.*(u-crest)*(u-crest))*smoothstep(.0,.17,u)*(1.-smoothstep(.80,1.,u));
    float sweep=.93+.13*cos(1.41*Q.x+2.1*a-1.2)+.07*cos(1.43*Q.y-b);
    float bands=.73-.39*roll+.21*sheen;
    // Shallow arcs across each pass. Fade unresolved grooves as the
    // view recedes so the edges stay clean at normal watch size.
    float y=(u-.42)*3.14;
    float path=L.x-sqrt(12.25-y*y)+5.37*floor(lane);
    float span=fwidth(path);
    float arcs=toolMarks(path/40.,305.,span/40.)+.85*toolMarks(path/40.,740.,span/40.);
    val=(sweep*mix(bands,.63,smoothstep(.12,.55,pixel))+.045*min(l,1.5))
         *(1.+.18*arcs+.078*speck);
  }else if(finish==24.){
    // Straight sunburst cuts turn with the steel. Reflected light stays
    // in the plate frame as the winding wheels rotate under it.
    float turn=theta/6.2831853;
    vec2 tangent=vec2(-L.y,L.x)/max(.01,dot(L.xy,L.xy));
    float span=length(vec2(dot(tangent,dFdx(L.xy)),dot(tangent,dFdy(L.xy))))/6.2831853;
    float rays=.33*toolMarks(turn,152.,span)+.57*toolMarks(turn,412.,span)
              +.66*toolMarks(turn,1040.,span)+.5*toolMarks(turn,2380.,span);
    float phi=atan(plateRay.y,plateRay.x)-.30-1.55*a+.78*b;
    float key=abs(cos(phi));
    float fill=abs(cos(phi-1.34));
    float light=.064+.59*pow(key,4.)+.63*pow(key,24.)
                +.60*pow(fill,12.)+.085*min(l,1.5);
    val=mix(.48,light,shine)*(1.+rays+.073*speck);
  }else if(finish==25.){
    // Flat-polished screw heads pass through dark and bright reflections.
    val=.135+.88*softbox(.67*Q.x+1.18*Q.y-.32-2.*a,.55)
       +.48*softbox(.83*Q.y-.42*Q.x+1.-1.6*b,1.23)+.25*min(l,2.);
  }else if(finish==26.){
    float strip=softbox(Q.x-.4+1.7*b,.85);
    val=(.21+.38*strip+.31*softbox(Q.x+1.35-2.*a,.51)+.215*min(l,1.4))
        *(.994+.13*brushed+.054*speck);
  }else if(finish==27.){
    float facet=cos(2.*theta-.39-1.4*b);
    val=.57+.44*facet+.48*pow(abs(sin(theta+.72)),4.);
  }else if(finish==28.){
    float halo=pow(abs(cos(theta-.31-1.25*a)),3.);
    val=.35+.69*halo+.34*min(l,1.72)+.07*speck;
  }
  vec3 c=tint*max(val,.012);
  if(finish==27.){
    c+=vec3(.59,.38,.40)*pow(softbox(a+.4,.36)*softbox(b-.45,.28),2.);
    c+=vec3(.47,.23,.29)*pow(softbox(a-.48,.23)*softbox(b+.11,.35),2.);
  }
  if(finish==6.) c+=vec3(pow(softbox(b-.36,.092),4.)*.44);
  if(Q.x < -3.02){
    // Contact shadow where the crown sits against the case band.
    float shade=1.-smoothstep(.0,.36,length(Q.yz));
    c*=1.-.69*shade*(1.-smoothstep(3.11,3.22,-Q.x));
  }
  #ifdef FLUTES
    // Reflections stay broad on the ridges and fall away inside each cut.
    float crest=.5+.5*cos(FLUTES*theta);
    float light=.047+.94*(1.-exp(-.87*l));
    c=tint*light*(.32+.68*crest)*(.65+.35*smoothstep(-.11,.04,L.z));
  #endif
  c*=ambient();
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`
function metal(color,finish=0,shine=1){
  return new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{
    inverseRoot:{value:inverse},tint:{value:new T.Color(color)},finish:{value:finish},
    shine:{value:shine},heightMap:{value:relief.texture},closed
  }})
}
const polish=metal(0xebecf2), steel=metal(0xd6d5d3,5,.43), ratchet=metal(0xd8d6d2,3)
const graphite=metal(0x545359,1,.32), stripe=metal(0x726e6c,2,.51), recess=metal(0x1c1b20,1,.22)
const brass=metal(0xe3ad6a,4,.76), rose=metal(0xf2bc84), brown=metal(0x7b4926)
const blue=metal(0x183360), ruby=metal(0xac1243,6), garnet=metal(0x590521)
const black=metal(0x13131a), mirror=metal(0xa1a1aa,9), charcoal=metal(0x28272c,1,.3)
const caches=new Map()

// Turned parts. A separate strip per profile segment preserves the sharp
// transition between a polished chamfer and a brushed flat surface.
function turn(p,x,y,z,profile,materials,steps=96){
  const key=JSON.stringify([profile,steps])
  if(!caches.has(key)){
    const pos=[],norm=[],idx=[],geo=new T.BufferGeometry()
    for(let j=1;j<profile.length;j++){
      const [r1,h1]=profile[j-1],[r2,h2,mat=0]=profile[j]
      const dr=r2-r1,dh=h2-h1,d=hypot(dr,dh)
      if(d===0)continue
      const start=idx.length
      for(let k=0;k<=steps;k++){
        const a=tau*k/steps,c=cos(a),s=sin(a),u=pos.length/3
        pos.push(r1*c,r1*s,h1,r2*c,r2*s,h2)
        for(let i=0;i<2;i++)norm.push(c*dh/d,s*dh/d,-dr/d)
        if(k<steps)idx.push(u,u+2,u+1,u+1,u+2,u+3)
      }
      geo.addGroup(start,idx.length-start,mat)
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
    geo.setIndex(idx)
    caches.set(key,geo)
  }
  return mesh(p,caches.get(key),materials,x,y,z)
}
function ring(p,m,x,y,z,r,i=0,h=.028,b=.006,edge=m){
  const f=Math.min(b,h*.45,(r-i)*.45),l=h/2
  const path=[[i,-l+f],[i+f,-l],[r-f,-l],[r,-l+f,1],[r,l-f],[r-f,l,1],[i+f,l],[i,l-f,1],[i,-l+f]]
  return turn(p,x,y,z,path,m===edge?m:[m,edge],r>2?224:r>.48?128:r>.15?64:32)
}
function makeShape(path){
  const s=new T.Shape()
  for(const row of path){
    const [op,...a]=row
    s[op==='M'?'moveTo':op==='L'?'lineTo':op==='Q'?'quadraticCurveTo':'bezierCurveTo'](...a)
  }
  s.closePath()
  return s
}
function cut(p,path,z,h,b,m,edge=polish,segments=3){
  const s=Array.isArray(path)?makeShape(path):path
  const geo=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelSegments:segments,curveSegments:24})
  // Smooth the rolled edge along the curve while keeping the inset
  // top and its perimeter optically separate.
  if(segments>1){
    const {position,normal}=geo.attributes
    const acc=new Map(),keys=[]
    const start=geo.groups[1].start
    for(let i=start;i<position.count;i++){
      const key=position.getX(i).toFixed(5)+','+position.getY(i).toFixed(5)+','+position.getZ(i).toFixed(5)
      const n=new T.Vector3().fromBufferAttribute(normal,i)
      if(!acc.has(key))acc.set(key,n)
      else acc.get(key).add(n)
      keys.push(acc.get(key))
    }
    keys.forEach((n,i)=>normal.setXYZ(i+start,...n.normalize().toArray()))
  }
  return mesh(p,geo,[m,edge],0,0,z)
}
function wire(p,pts,r,m){
  const path=new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v)))
  return mesh(p,new T.TubeGeometry(path,Math.max(32,pts.length),r,7,false),m)
}
function printing(p,x,y,z,w,h,fn,res=1536){
  if(!canvas)return group(p,x,y,z)
  const t=texture(res,Math.round(res*h/w),(ctx,W,H)=>{
    ctx.translate(W/2,H/2);ctx.scale(W/w,W/w)
    ctx.textAlign='center';ctx.textBaseline='middle';fn(ctx)
  })
  t.colorSpace=T.SRGBColorSpace
  return mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}),x,y,z)
}
function arcText(c,text,r,step,size,color,start=0){
  c.fillStyle=color;c.font=size+'px Georgia'
  Array.from(text).forEach((letter,i)=>{
    c.save();c.rotate(start+(i-(text.length-1)/2)*step)
    c.fillText(letter,0,-r);c.restore()
  })
}
function screw(p,x,y,z,r=.095,angle=x*7+y*3,m=steel){
  const g=group(p,x,y,z)
  g.rotation.z=angle
  ring(g,black,0,0,0,r*1.22,0,.012,.003)
  ring(g,polish,0,0,.004,r*1.27,r*1.06,.02,.009)
  ring(g,m,0,0,.012,r,0,.035,.012,polish)
  mesh(g,new T.BoxGeometry(1.96*r,.172*r,.004),black,0,0,.030)
  mesh(g,new T.BoxGeometry(1.89*r,.027*r,.004),polish,0,.09*r,.031)
  return g
}
function jewel(p,x,y,z,k=1){
  const j=group(p,x,y,z)
  j.scale.setScalar(k)
  turn(j,0,0,0,[[.19,-.015],[.19,.012],[.172,.026],[.153,.006,1],[.136,.026],[.107,.027,1],[.096,.006]], [polish,rose],64)
  ring(j,garnet,0,0,.015,.109,0,.034,.009)
  turn(j,0,0,.028,[[.099,0],[.080,.024],[.058,.026],[.04,.013],[.018,.009]],ruby,48)
  ring(j,black,0,0,.044,.038)
  ring(j,polish,0,0,.058,.018,0,.014)
  return j
}

const caseEdge=metal(0xe6e5e2)
const caseFace=metal(0xe6e5e2,11)
const caseLug=metal(0xe6e5e2,12)
const caseGroove=metal(0x646464,5,.52)

caseEdge.uniforms.tint.value.set(0xf0f3fa)
caseFace.uniforms.tint.value.set(0xdde1e8)
caseLug.uniforms.tint.value.set(0xebeff6)
const blank=ring(back,caseEdge,0,0,-.42,3.04,0,.16,.04)
const crystalSeat=.515
if(!refined){
ring(back,caseFace,0,0,-.055,3.02,2.69,.79,.038,caseEdge)
ring(back,caseGroove,0,0,.18,2.75,2.686,.30,.011)
ring(back,polish,0,0,.32,2.77,2.701,.05,.014)
// The heights here represent a caseback design allowance.
turn(caseback,0,0,0,[
  [2.698,.31],[2.974,.31,2],[3.024,.346],[3.024,.444,1],[2.953,.514],
  [2.953,.571,2],[2.998,.594],[2.998,.655],[2.962,.69],
  [2.758,.69,3],[2.741,.681],[2.716,.681,4],[2.697,.663],
  [2.697,crystalSeat,2],[2.698,.31,1]
],[caseEdge,caseFace,caseGroove,graphite,rose],288)
}
// A restrained sky reflection leaves the movement and dial clear head-on
// and picks up the light at a grazing angle.
const crystal=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`
    varying vec3 normalV,eye;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      eye=-p.xyz;
      normalV=normalMatrix*normal;
      gl_Position=projectionMatrix*p;
    }`,
  fragmentShader:`
    varying vec3 normalV,eye;
    void main(){
      vec3 n=normalize(normalV),v=normalize(eye);
      vec3 r=reflect(-v,n);
      float grazing=pow(1.-clamp(dot(n,v),0.,1.),4.);
      float light=1.-smoothstep(.018,.13,abs(dot(r.xy,vec2(.78,.63))-.48));
      gl_FragColor=vec4(mix(vec3(.33,.5,.71),vec3(.95,.99,1.),light),.022+.09*light+.42*grazing);
      #include <colorspace_fragment>
    }`
})

const profile=refined?caseE({back,caseback,group,mesh,turn,scale,datum,metal,crystal,printing,arcText}):null
if(!refined)turn(caseback,0,0,0,[[0,crystalSeat],[2.697,crystalSeat],[2.697,.64],[2.668,.681],[0,.681]],crystal,256)
const strapSkin=refined?strapE():null
const exterior=(canvas||refined)&&buildExterior({back,group,mesh,ring,wire,cut,steel:caseFace,polish:caseEdge,caseLug,caseGroove,customRoundBand:refined,strapSkin,lugSeat:profile?.lugSeat})
const stem=group(back,-3.277,0,0)
stem.rotation.y=-PI/2
ring(stem,caseGroove,0,0,-.14,.159,0,.22)
ring(stem,caseEdge,0,0,-.17,.184,0,.048,.008)
function flutes(parent,count,profile){
  const width=count*12,vertices=[],indices=[]
  for(const [radius,z,depth] of profile){
    const start=vertices.length/3
    for(let j=0;j<width;j++){
      const angle=tau*j/width
      const r=radius-depth*(.5-.5*cos(angle*count))
      vertices.push(r*cos(angle),r*sin(angle),z)
      if(!start)continue
      const u=start+j,v=start+(j+1)%width
      indices.push(u-width,v-width,u,u,v-width,v)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const grip=metal(0xffffff)
  grip.uniforms.tint=caseEdge.uniforms.tint
  grip.defines={FLUTES:count.toFixed(1)}
  mesh(parent,geo,grip)
}

// A rounded grip with a plain, recessed cap and a stepped polished rim.
function flutedCrown(p){
  turn(p,0,0,0,[[0,-.126],[.212,-.126],[.25,-.107],[.265,-.098]],caseEdge)
  flutes(p,28,[
    [.265,-.098,0],[.279,-.092,.009],[.303,-.071,.023],[.313,-.045,.026],
    [.318,.008,.026],[.313,.062,.026],[.303,.091,.022],[.28,.114,.01],[.257,.124,0]
  ])
  turn(p,0,0,0,[
    [.257,.124],[.239,.131],[.229,.131,1],[.224,.145],[.214,.154],
    [.199,.154,2],[.191,.148],[.184,.148,1],[.18,.151],[0,.151,2]
  ],[caseEdge,caseGroove,caseFace],144)
}

const grip=group(stem)
flutedCrown(grip)
if(!refined)printing(caseback,0,0,.694,6.02,6.02,c=>{
  arcText(c,'JAN ACKERMANN',2.856,.052,.137,'#ffe3bb')
  arcText(c,'ÉTUDE    •    03',-2.856,-.042,.116,'#ffe3bb')
  for(const d of [1,-1]){
    c.fillStyle='#ffdaa1'
    for(let j=-2;j<=2;j++){
      c.beginPath();c.arc(2.852*d,j*.106,j===0?.026:.011,0,tau);c.fill()
    }
  }
},3072)
function bake(){
  const c=new T.OrthographicCamera(-3.2,3.2,3.2,-3.2,.1,6)
  c.position.z=3
  const depth=new T.ShaderMaterial({
    vertexShader:`varying float h;
      void main(){vec4 p=modelMatrix*vec4(position,1.);
      h=(p.z+.45)/1.4;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying float h;void main(){gl_FragColor=vec4(h,h,h,1.);}`
  })

  const hide=[]
  root.traverseVisible(o=>{
    if(o.material?.transparent||o.userData.moving||o===caseback)hide.push(o)
  })
  const angles=root.rotation.clone()
  root.rotation.set(0,0,0)
  hide.forEach(o=>o.visible=false)
  scene.overrideMaterial=depth
  renderer.setRenderTarget(relief);renderer.render(scene,c)
  renderer.setRenderTarget(null)
  scene.overrideMaterial=null
  hide.forEach(o=>o.visible=true)
  depth.dispose()
  root.rotation.copy(angles)
}
return {renderer,camera,scene,root,scale,refined,profile,strapSkin,datum,group,mesh,turn,ring,cut,wire,makeShape,metal,
  polish,steel,ratchet,graphite,recess,brass,rose,brown,blue,ruby,black,mirror,charcoal,
  printing,arcText,screw,jewel,inverse,bake,exterior,back,caseback,crystal,blank,closed,stem,grip}
}
