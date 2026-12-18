import * as T from '../vendor/three.module.min.js'

// Shared by all cases. A 6-unit dial surround corresponds to about 38 mm.
export function buildExterior({ back, group, mesh, ring, wire, cut, steel, polish, caseLug, caseGroove, customRoundBand=false,strapSkin=null,lugSeat=null }) {
  const {sin,cos,PI,sqrt}=Math
  const tau=2*PI
  const barY=3.47, barZ=.205, halfWidth=1.53
  const cases={lyre:group(back),deco:group(back),round:group(back),cushion:group(back)}
  const bands=[]

  // Connect corresponding points of successive cross sections. Separate
  // surfaces at a crease keep the reflections on the facet boundaries sharp.
  function surface(parent, material, rows, reverse=false) {
    const geometry=new T.BufferGeometry()
    const vertices=[], indices=[], width=rows[0].length
    for(let i=0;i<rows.length;i++){
      for(let j=0;j<width;j++){
        vertices.push(...rows[i][j])
        if(i===0||j===0)continue
        const a=i*width+j,b=a-1,c=a-width,d=b-width
        if(reverse)indices.push(d,b,c,b,a,c)
        else indices.push(d,c,b,b,c,a)
      }
    }
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    return mesh(parent,geometry,material)
  }

  // The bezel stays circular. The case band below it grows at the corners.
  function caseBand(parent,exponent) {
    const section=[
      [2.96,-.391,0],[3.008,-.391,0],[3.048,-.324,.27],
      [3.088,-.291,.86],[3.109,-.239,1],[3.115,.161,1],
      [3.086,.229,.91],[3.024,.29,.18],[2.987,.30,0]
    ]
    const rows=section.map(([r,z,k])=>Array.from({length:257},(_,i)=>{
      const a=tau*i/256,x=cos(a),y=sin(a)
      const scale=(Math.abs(x)**exponent+Math.abs(y)**exponent)**(-1/exponent)
      const radius=r*(1+k*(scale-1))
      return [radius*x,radius*y,z]
    }))
    for(let j=1;j<rows.length;j++){
      surface(parent,j===5||j===3?steel:polish,[rows[j-1],rows[j]])
    }
  }

  // Match the two polished bevels and the satin face to the actual turned
  // section. Use arc length along the case, before mirroring the four lugs.
  function seatShoulder(cross,seat){
    const {angle,scale,datum,profile}=seat
    const r=profile[1][0],c=cos(angle),s=sin(angle)
    const side=row=>row[4][1]*c-row[4][0]*s
    const k=cross.findIndex(row=>side(row)>=0)
    const a=cross[k-1],b=cross[k],t=side(a)/(side(a)-side(b))
    const {lerp,smoothstep}=T.MathUtils
    cross.splice(k,0,a.map((p,i)=>p.map((v,j)=>lerp(v,b[i][j],t))))
    const distance=cross.map(row=>r*(Math.atan2(row[4][1],row[4][0])-angle))
    const end=distance.findIndex(d=>d>=2.5),length=distance[end]
    const step=distance[end+1]-length
    for(let i=k;i<cross.length;i++){
      const row=cross[i],arc=i===k?0:distance[i]
      if(arc>=6)break
      const u=arc/length,drop=smoothstep(arc,.25,6)
      for(let j=0;j<profile.length;j++){
        const [radius,z]=profile[j],v=row[j+3]
        // Cubic Hermite in plan, tangent to the turned rail at one end
        // and to the unchanged lug at the other. Ease the drop separately.
        if(i<end){
          const p=cross[end][j+3],q=cross[end+1][j+3]
          const start=[radius*scale*c,radius*scale*s],tangent=[-s,c]
          for(let axis=0;axis<2;axis++){
            const d0=tangent[axis]*radius*scale/r,d1=(q[axis]-p[axis])/step
            v[axis]=lerp(start[axis],p[axis],u*u*(3-2*u))+
              length*u*(1-u)*((1-u)*d0-u*d1)
          }
        }
        v[2]=lerp(datum+z*scale,v[2],drop)
      }
    }
    return k
  }

  // Taper the shoulders and drop the rounded tips towards the wrist.
  function lug(parent,cushion){
    const rows=[]
    for(let j=0;j<=44;j++){
      const t=j/44
      const y=1.77+1.75*t
      const outer=1.923+.53*(1-t)**2+.082*(1-t)+(cushion ? .14 : 0)*(1-t)
      const inner=1.565+.24*(1-t)**3
      const mid=-.039+.275*t*t, thickness=.32-.078*t
      rows.push({y,outer,inner,mid,thickness})
    }
    const last=rows.at(-1)
    for(let j=1;j<=14;j++){
      const a=PI*.499*j/14
      rows.push({...last,y:last.y+.244*sin(a),outer:last.outer-.033*sin(a),
        inner:last.inner+.012*sin(a),mid:last.mid+.023*sin(a),thickness:last.thickness*cos(a)})
    }
    // Clockwise section from the dial-facing inner edge to the polished flank.
    const cross=rows.map(({y,outer:o,inner:i,mid:m,thickness:h})=>{
      const f=Math.min(h/.155,1)
      return [[i,m-h+.035*f],[i+.035*f,m-h],[o-.106*f,m-h+.013*f],
        [o-.027*f,m-h+.085*f],[o,m-h+.145*f],[o,m+h-.091*f],
        [o-.071*f,m+h],[i+.039*f,m+h],[i,m+h-.04*f],[i,m-h+.035*f]]
         .map(([x,z])=>{
          // Seat each facet inside the case wall, clear of the movement.
          const blend=Math.max(0,1-(y-1.77)/.95)**1.5
          return [x,y+blend*(sqrt(2.95**2-x*x)-1.77),z]
        })
    })
    const seat=customRoundBand&&!cushion&&lugSeat
    const join=seat&&seatShoulder(cross,seat)
    for(let j=0;j<9;j++){
      const finish=seat&&j>=3&&j<=5 ? (j===4?seat.satin:seat.mirror) :
        [1,4,6].includes(j)?caseLug:polish
      const facet=surface(parent,finish,cross.map(row=>row.slice(j,j+2)),true)
      if(seat&&j>=3&&j<=5){
        facet.name=['Dial lug bevel','Lug flank','Back lug bevel'][j-3]
        facet.userData.join=join
        const normals=facet.geometry.attributes.normal
        // The concealed overlap inside the case must not pull the first
        // visible pair of normals away from the circular section.
        const [r0,z0]=seat.profile[j-3],[r1,z1]=seat.profile[j-2]
        const d=Math.hypot(r1-r0,z1-z0)
        for(const i of [2*join,2*join+1]){
          normals.setXYZ(i,cos(seat.angle)*(z1-z0)/d,sin(seat.angle)*(z1-z0)/d,(r0-r1)/d)
        }
      }
    }
  }
  const shadowLine=caseGroove
  const satin=steel
  const bright=polish

  // Both new silhouettes have a circular seat for the same dial.
  // The rows describe a path up the wall from the front to the back.
  function shapedBand(parent,deco){
    const section=deco ? [
      [2.984,-.392,0,polish],[3.011,-.398,0,shadowLine],
      [3.033,-.388,.27,bright],[3.042,-.372,.64,satin],
      [3.052,-.33,.71,polish],[3.052,-.259,.71,shadowLine],
      [3.078,-.259,.91,steel],[3.114,-.213,1,bright],
      [3.121,.159,1,steel],[3.086,.226,.92,polish],
      [3.024,.259,.22,satin],[2.995,.307,0,bright]
    ] : [
      [2.98,-.382,0,steel],[3.059,-.382,0,polish],
      [3.097,-.334,0,bright],[3.104,-.265,0,satin],
      [3.045,-.21,0,polish],[3.042,-.172,0,shadowLine],
      [3.074,-.125,.90,polish],[3.076,.094,1,steel],
      [3.045,.143,.7,shadowLine],[3.085,.177,.48,bright],
      [3.067,.253,.3,satin],[3.009,.307,0,polish]
    ]
    const rows=section.map(([r,z,k])=>Array.from({length:385},(_,i)=>{
      const a=tau*i/384,x=cos(a),y=sin(a)
      const u=Math.abs(x),v=Math.abs(y)
      // Softly break the eight corners of the octagon. The lyre instead
      // swells continuously at the four points where the lugs emerge.
      const scale=deco ?
        (u**64+v**64+((u+v)/1.60)**64)**(-1/64) :
        1+.054*sin(2*a)**4
      const radius=r*(1+k*(scale-1))
      return [radius*x,radius*y,z]
    }))
    for(let j=1;j<rows.length;j++){
      surface(parent,section[j][3],[rows[j-1],rows[j]])
    }
  }

  // Bend a bevelled blank toward the wrist and transform its normals
  // with the inverse transpose of the bend's local derivative.
  function bend(blank,start,drop,twist=0){
    const {position,normal}=blank.geometry.attributes
    const n=new T.Vector3()
    for(let i=0;i<position.count;i++){
      const d=Math.max(0,position.getY(i)-start)
      const offset=position.getX(i)-2
      position.setZ(i,position.getZ(i)+drop*d*d+twist*(d-1.42)*offset)
      n.fromBufferAttribute(normal,i)
      n.x-=twist*(d-1.42)*n.z
      if(d>0)n.y-=(2*drop*d+twist*offset)*n.z
      n.normalize()
      normal.setXYZ(i,n.x,n.y,n.z)
    }
  }

  function lyreLug(p){
    // An open teardrop lets light through the shoulder. The inner rail
    // remains solid around the ends of the spring bar.
    const outline=new T.Shape()
    outline.moveTo(2.742,1.174)
    outline.bezierCurveTo(2.888,2.131,2.416,2.622,2.246,3.017)
    outline.bezierCurveTo(2.079,3.418,2.185,3.63,1.891,3.785)
    outline.bezierCurveTo(1.76,3.863,1.618,3.754,1.618,3.561)
    outline.lineTo(1.618,3.243)
    outline.bezierCurveTo(1.618,2.906,1.845,2.726,1.848,2.425)
    outline.bezierCurveTo(2.124,2.206,2.626,1.605,2.742,1.174)
    const aperture=new T.Path()
    aperture.moveTo(2.557,2.177)
    aperture.bezierCurveTo(2.332,2.466,1.863,2.776,1.789,3.174)
    aperture.bezierCurveTo(1.74,3.439,1.984,3.389,2.032,3.136)
    aperture.bezierCurveTo(2.112,2.798,2.472,2.514,2.557,2.177)
    outline.holes.push(aperture)
    bend(cut(p,outline,-.244,.369,.05,caseLug,bright,6),1.61,.077,.235)
    const pin=group(p,2.093,barY,barZ)
    pin.rotation.y=PI/2
    ring(pin,polish,0,0,0,.091,0,.052,.012)
    ring(pin,shadowLine,0,0,.026,.066,0,.009)
    ring(pin,steel,0,0,.034,.05,0,.017,.006)
  }

  function decoLug(p){
    // Three descending terraces meet the diagonal of the octagonal body.
    const base=cut(p,[['M',1.64,2.65],['L',2.125,2.46],['L',2.125,3.163],
      ['L',1.647,3.621]],-.129,.251,.025,shadowLine,polish,3)
    bend(base,2.48,.233)
    for(let j=0;j<3;j++){
      const left=1.597+j*.213,right=left+.166
      const end=3.71-j*.215
      const start=2.53-j*.175
      const step=cut(p,[
        ['M',left,start],['L',right,start],['L',right,end-.066],
        ['L',right-.055,end],['L',left,end]
      ],-.274+j*.058,.46-j*.035,.032,steel,polish,4)
      bend(step,2.48,.233)
    }
  }
  for(const [kind,parent] of Object.entries(cases)){
    if(kind==='round'||kind==='cushion'){
      if(kind!=='round'||!customRoundBand)caseBand(parent,kind==='round'?2:3.22)
    }
    else shapedBand(parent,kind==='deco')
    for(const side of [-1,1]){
      const pair=group(parent)
      pair.rotation.z=side===1?0:PI
      for(const direction of [-1,1]){
        const mount=group(pair)
        mount.scale.x=direction
        if(kind==='lyre')lyreLug(mount)
        else if(kind==='deco')decoLug(mount)
        else lug(mount,kind==='cushion')
      }
    }
  }
  function select(kind){
    for(const [key,parent] of Object.entries(cases))parent.visible=key===kind
  }
  select('round')

  // Leather is shaded in strap coordinates so the grain and edge seams
  // move with each tapered strip, including the curve around the wrist.
  function leather(color,side){
    return new T.ShaderMaterial({
      uniforms:{base:{value:new T.Color(color)},face:{value:side}},
      vertexShader:`
        varying vec3 n,p,v;
        void main(){
          vec4 pos=modelViewMatrix*vec4(position,1.);
          n=normalMatrix*normal;
          p=position;
          v=-pos.xyz;
          gl_Position=projectionMatrix*pos;
        }`,
      fragmentShader:`
        varying vec3 n,p,v;
        uniform vec3 base;
        uniform float face;
        float hash(vec2 u){
          vec3 a=fract(u.xyx*vec3(.1031,.103,.0973));
          a+=dot(a,a.yzx+33.33);
          return fract((a.x+a.y)*a.z);
        }
        float noise(vec2 q){
          vec2 i=floor(q),f=fract(q);
          f=f*f*(3.-2.*f);
          return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                     mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
        }
        void main(){
          vec3 N=normalize(n),V=normalize(v);
          vec3 light=normalize(vec3(-.56,.68,.85));
          float d=max(0.,p.y-3.47);
          float edge=1.53-.292*smoothstep(.22,8.,d)-abs(p.x);
          vec2 st=p.xy*vec2(1.,1.25);
          float broad=noise(st*3.);
          float wrinkle=noise(st*17.+broad*2.);
          float fine=noise(st*65.);
          float grain=hash(floor(st*227.));
          float textureStrength=1.-smoothstep(.015,.09,fwidth(st.y));
          float shade=.36+.63*max(0.,dot(light,N));
          float glint=pow(max(0.,dot(N,normalize(light+V))),18.);
          float height=.13*(broad-.5)+.19*(wrinkle-.5)+.28*(fine-.5)+.29*(grain-.5);
          vec3 col=base*(1.+height*textureStrength);
          col+=vec3(.06,.045,.033)*glint*(.52+fine*.46);
          if(face!=0.){
            col*=.68+.32*smoothstep(.0,.105,edge);
            col*=1.-.3*exp(-abs(edge-.07)*110.);
            float seam=abs(edge-.16);
            float end=smoothstep(.03,.15,d);
            float aa=min(.022,max(.002,fwidth(edge)*.55));
            float u=mod(d+.014, .345)-.1725;
            float line=length(vec2(max(0.,abs(u)-.115),edge-.16+.046*u));
            float stitch=(1.-smoothstep(.012-aa,.018+aa,line))*end;
            col*=1.-.5*end*exp(-seam*42.);
            col=mix(col,face>0.?vec3(.43,.23,.119):vec3(.29,.126,.06),stitch);
            float puncture=length(vec2(abs(u)-.134,edge-.16));
            col*=1.-.55*end*(1.-smoothstep(.006,.029,puncture));
            col+=vec3(.065,.039,.02)*stitch*max(0.,sin(u*122.));
          }
          float occlusion=.4+.6*smoothstep(3.05,3.89,p.y);
          if(p.y<2.) occlusion=.94;
          gl_FragColor=vec4(col*shade*occlusion,1.);
          #include <colorspace_fragment>
        }`
    })
  }
  const {calf,lining,edge,keeper}=strapSkin??{
    calf:leather(0x673528,-1),lining:leather(0xbb8055,1),
    edge:leather(0x391d17,0),keeper:leather(0x673528,0)
  }
  const curve=d=>barZ+.22*d+.008*d*d
  const width=d=>halfWidth-.292*T.MathUtils.smoothstep(d,.22,8)
  function strap(direction){
    const p=group(back)
    p.rotation.z=direction===1?0:PI
    bands.push({p,direction})
    const buckle=direction===1
    const len=buckle?10.9:17.6
    const bar=group(p,0,barY,barZ)
    bar.rotation.y=PI/2
    ring(bar,steel,0,0,0,.105,0,3.195,.018,polish)
    const sections=[]
    // Rounded fold over the spring bar, then a raised core and rolled edges.
    for(let i=0;i<=12;i++){
      const a=PI*.499*(1-i/12)
      sections.push({d:-.246*sin(a),height:cos(a),hole:0})
    }
    function straight(until){
      const from=sections.at(-1).d
      const count=Math.ceil((until-from)/.22)
      for(let i=1;i<=count;i++)sections.push({d:from+(until-from)*i/count,height:1,hole:0})
    }
    if(!buckle){
      for(let i=0;i<7;i++){
        const center=8+i*1.045,r=.13
        straight(center-r)
        for(let j=1;j<=24;j++){
          const a=PI*j/24
          sections.push({d:center-r*cos(a),height:1,hole:r*sin(a)})
        }
      }
    }
    straight(len-1.35)
    for(let i=1;i<=20;i++){
      const t=i/20
      sections.push({d:len-1.35+1.35*t,height:1,hole:0,
        tip:buckle?1:Math.sqrt(1-t*t)*(.999-.56*t)+.001})
    }
    for(const side of [-1,1]){
      const tops=[],bottoms=[],edges=[],insides=[]
      for(const {d,height:h,hole,tip=1} of sections){
        const w=width(d)*tip,z=curve(d),y=barY+d
        const pad=.135-.061*T.MathUtils.smoothstep(d,0,6)
        const top=[],bottom=[]
        for(let j=0;j<=20;j++){
          const x=hole+(w-hole)*j/20
          const roll=T.MathUtils.smoothstep(w-x,.055,.52)
          top.push([x,y,z-h*(.155+pad*roll+.052*Math.exp(-d*d*4))])
          bottom.push([x,y,z+h*(.139+.031*roll)])
        }
        tops.push(top);bottoms.push(bottom)
        edges.push([top.at(-1),[w+.027*tip,y,z-.115*h],[w+.027*tip,y,z+.101*h],bottom.at(-1)])
        insides.push([top[0],bottom[0]])
      }
      const half=group(p)
      half.scale.x=side
      function panel(material,rows,reverse){
        const part=surface(half,material,rows,reverse)
        if(!strapSkin)return
        const uv=[]
        rows.forEach((row,i)=>{
          const w=(rows.length===2?tops.at(-1):tops[i]).at(-1)[0]
          for(const [x,y] of row)uv.push(side*x,direction*y,w-x)
        })
        part.geometry.setAttribute('hide',new T.Float32BufferAttribute(uv,3))
      }
      panel(calf,tops,true)
      panel(lining,bottoms)
      panel(edge,edges,true)
      if(!buckle)panel(edge,insides)
      panel(edge,[tops.at(-1),bottoms.at(-1)],true)
    }
    if(buckle){
      // Keepers and pin buckle follow the slope at the short end.
      function fitting(d){
        const g=group(p,0,barY+d,curve(d))
        g.rotation.x=Math.atan(.22+.016*d)
        return g
      }
      for(const d of [7.99,9.66]){
        const g=fitting(d)
        const shape=new T.Shape()
        shape.moveTo(-1.36,-.25)
        shape.quadraticCurveTo(-1.36,-.39,-1.19,-.39)
        shape.lineTo(1.19,-.39);shape.quadraticCurveTo(1.36,-.39,1.36,-.25)
        shape.lineTo(1.36,.32);shape.quadraticCurveTo(1.36,.47,1.19,.47)
        shape.lineTo(-1.19,.47);shape.quadraticCurveTo(-1.36,.47,-1.36,.32)
        shape.closePath()
        const slot=new T.Path()
        slot.moveTo(-1.29,-.26);slot.lineTo(-1.29,.34);slot.lineTo(1.29,.34);slot.lineTo(1.29,-.26);slot.closePath()
        shape.holes.push(slot)
        const geo=new T.ExtrudeGeometry(shape,{depth:.55,bevelSize:.023,bevelThickness:.023,bevelSegments:3})
        mesh(g,geo,keeper,0,.275,0).rotation.x=PI/2
      }
      const g=fitting(len-.12)
      wire(g,[[-1.37,0,0],[-1.42,1.26,-.08],[-1.22,1.56,-.12],
        [0,1.63,-.14],[1.22,1.56,-.12],[1.42,1.26,-.08],[1.37,0,0]],.122,polish)
      wire(g,[[-1.37,0,0],[1.37,0,0]],.093,steel)
      wire(g,[[0,0,0],[0,.29,-.12],[0,1.28,-.27],[0,1.68,-.25]],.08,polish)
    }
  }
  strap(1)
  strap(-1)
  return {
    select,
    separate(amount){
      for(const {p,direction} of bands){
        p.position.y=direction*amount*12
        p.visible=amount<.8
      }
    }
  }
}
