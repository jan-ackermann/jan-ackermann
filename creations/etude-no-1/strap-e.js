import * as T from '../vendor/three.module.min.js'

// The calfskin impression, lining, thread and edge paint share one palette.
// Surface coordinates come from the hide before it bends around the wrist.
export function strapE(){
  const tones=[
    {name:'Midnight',hex:0x153e63,thread:0x9ab9d4,lining:0x829aaa,scale:true},
    {name:'Petrol',hex:0x1a575a,thread:0x80b9b4,lining:0x78958c,scale:false},
    {name:'Oxblood',hex:0x75232e,thread:0xcf9680,lining:0xbd9276,scale:true}
  ]
  const base={value:new T.Color()},thread={value:new T.Color()},liningColor={value:new T.Color()}
  const stamped={value:1}
  function choose(i){
    const t=tones[i]
    base.value.setHex(t.hex)
    liningColor.value.setHex(t.lining)
    thread.value.setHex(t.thread)
    stamped.value=Number(t.scale)
  }
  choose(0)
  function skin(face){
    return new T.ShaderMaterial({
      uniforms:{face:{value:face},base,thread,liningColor,stamped},
      vertexShader:`
        attribute vec3 hide;
        varying vec3 pos,eye,n;
        uniform float face;
        void main(){
          vec4 v=modelViewMatrix*vec4(position,1.);
          pos=face==2.?vec3(position.xy,1.):hide;
          eye=-v.xyz;
          n=normalMatrix*normal;
          gl_Position=projectionMatrix*v;
        }`,
      fragmentShader:`
        varying vec3 pos,eye,n;
        uniform float face,stamped;
        uniform vec3 base,thread,liningColor;
        float hash(vec2 p){
          vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
          q+=dot(q,q.yzx+33.33);
          return fract((q.x+q.y)*q.z);
        }
        float noise(vec2 p){
          vec2 k=floor(p),f=fract(p);
          f=f*f*(3.-2.*f);
          return mix(mix(hash(k),hash(k+vec2(1,0)),f.x),
                     mix(hash(k+vec2(0,1)),hash(k+1.),f.x),f.y);
        }
        // Irregular courses of rounded scales, narrowing towards the edges.
        vec2 scaleGrain(vec2 p){
          vec2 q=p*vec2(1.14,1.76);
          q.x*=1.+.14*p.x*p.x;
          q.y+=.105*p.x*p.x+.21*noise(p*2.1)+.054*noise(p*8.);
          q.x+=.14*noise(p*2.7)+.047*noise(p*11.);
          float row=floor(q.y);
          q.x+=.88*hash(vec2(row,61.));
          vec2 u=abs(fract(q)-.5)-vec2(.365,.295);
          u.y*=.66;
          float inside=.132-(min(max(u.x,u.y),0.)+length(max(u,0.)));
          return vec2(inside,hash(floor(q)));
        }
        void main(){
          vec3 N=normalize(n),V=normalize(eye);
          vec2 p=pos.xy;
          float d=abs(p.y)-3.47;
          float edge=pos.z;
          float g=hash(floor(193.*p));
          float hideNoise=noise(p*4.);
          float pores=noise(p*56.);
          float wrinkle=noise(21.*p+hideNoise*2.);
          float pix=max(fwidth(p.x),fwidth(p.y));
          float textureStrength=1.-smoothstep(.018,.12,pix);
          vec3 col=face==1.?liningColor:base;
          col*=.74+.30*hideNoise+.12*noise(p*1.4);
          float relief=.004*(pores-.5)+.006*(wrinkle-.5);
          float shine=.027;
          if(face<0. || face==2.){
            if(stamped>.5){
              vec2 sc=scaleGrain(p);
              float w=max(.006,.5*pix);
              float lip=smoothstep(-.009-w,.036+w,sc.x);
              float mound=smoothstep(.0,.23,sc.x);
              relief+=.014*lip+.022*mound;
              col*=mix(.22,.93+.27*sc.y,lip)*(.83+.21*mound);
              shine=.073*lip+.007;
            }else{
              vec2 crossed=vec2(p.x+p.y,p.x-p.y)+.016*hideNoise;
              float hatch=sin(crossed.x*88.)*sin(crossed.y*88.);
              relief+=.003*hatch*textureStrength;
              col*=1.+.16*hatch*textureStrength;
              shine=.045;
            }
            if(face<0.)col*=.48+.52*smoothstep(0.,.55,edge);
          }
          // Differentiate the relief in the actual bent leather surface.
          vec3 dx=-dFdx(eye),dy=-dFdy(eye);
          vec3 U=cross(dy,N),W=cross(N,dx);
          float det=dot(dx,U);
          vec3 slope=(U*dFdx(relief)+W*dFdy(relief))*sign(det)/max(abs(det),1.e-8);
          N=normalize(N-.82*slope);
          vec3 lamp=normalize(vec3(-.47,.69,.84));
          float light=.44+.65*max(0.,dot(N,lamp));
          vec3 R=reflect(-V,N);
          float gloss=exp(-15.*pow(abs(.78*R.x+.4*R.y+.26),2.));
          float rim=pow(1.-clamp(dot(V,N),0.,1.),3.);
          col*=light*(1.+(.23*(wrinkle-.5)+.38*(g-.5)+.23*(pores-.5))*textureStrength);
          col+=(vec3(.38)+.85*sqrt(base))*(shine*gloss*(.7+.32*pores)+.058*rim);
          if(face==0.){
            col=base*.16+vec3(.013+.042*gloss+.028*rim);
            col*=.92+.12*noise(vec2(p.y*13.,edge*93.));
          }
          if(abs(face)==1.){
            // Creased edges, slanted saddle stitches, and two short
            // return stitches either side of the folded end.
            float aa=clamp(.54*fwidth(edge),.002,.029);
            float end=smoothstep(-.015,.074,d)*(1.-smoothstep(16.06,16.58,d));
            float seam=edge-.147;
            col*=1.-.54*exp(-abs(edge-.061)*88.);
            col*=1.-.58*end*exp(-abs(seam)*36.);
            float u=mod(d-.058,.355)-.1775;
            float stitch=length(vec2(max(0.,abs(u)-.13),seam+.125*u));
            float hole=length(vec2(abs(u)-.148,seam+.125*u));
            col*=1.-.8*end*(1.-smoothstep(.012,.042+aa,hole));
            float bar=length(vec2(max(0.,abs(edge-.084)-.064),min(abs(d-.094),abs(d-.168))));
            float dist=min(stitch,bar);
            float mask=(1.-smoothstep(.015-aa,.024+aa,dist))*end;
            vec3 yarn=thread*(.89+.11*sin(165.*u)+.30*exp(-dist*85.));
            col=mix(col,yarn*light,mask);
          }
          if(face!=2.)col*=.37+.63*smoothstep(-.30,.53,d);
          gl_FragColor=vec4(col,1.);
          #include <colorspace_fragment>
        }`
    })
  }
  return {calf:skin(-1),lining:skin(1),edge:skin(0),keeper:skin(2),tones,choose}
}
