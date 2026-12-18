import * as T from '../vendor/three.module.min.js'

// Only the visible crown and girdle are modelled. Local +Z faces outwards.
// Duplicate vertices across facet boundaries for crisp reflections.
function sapphireCut(width,round){
  const points=[],h=width/2
  function outline(inset,z,phase=0){
    const b=h-inset,a=3*h-inset
    if(round)return Array.from({length:16},(_,i)=>{
      const phi=(i+phase)*Math.PI/8
      return [b*Math.cos(phi),b*Math.sin(phi),z]
    })
    const c=.072-.5*inset
    return [[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c],[-a+c,-b],[a-c,-b],[a,-b+c]]
      .map(([x,y])=>[x,y,z])
  }
  const sections=[outline(0,-.101),outline(0,-.056),outline(.052,.001,.5),outline(.111,.029)]
  for(let k=1;k<sections.length;k++){
    const a=sections[k-1],b=sections[k]
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length
      points.push(...a[i],...a[j],...b[j],...a[i],...b[j],...b[i])
    }
  }
  const table=sections.at(-1)
  for(let i=1;i<table.length-1;i++)points.push(...table[0],...table[i],...table[i+1])
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.computeVertexNormals()
  const material=new T.ShaderMaterial({
    uniforms:{halfWidth:{value:h},roundCut:{value:round}},
    vertexShader:`
      varying vec3 p,n,eye,localEye;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        p=position;
        n=normalMatrix*normal;
        eye=isOrthographic?vec3(0.,0.,1.):normalize(-v.xyz);
        localEye=eye*mat3(modelViewMatrix);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      uniform float halfWidth;
      uniform bool roundCut;
      varying vec3 p,n,eye,localEye;
      float strip(float x,float w){return 1.-smoothstep(.3*w,w,abs(x));}
      void main(){
        vec3 N=normalize(n),V=normalize(eye),L=normalize(localEye);
        vec3 R=reflect(-V,N);
        // Virtual pavilion facets under the table. Their reflected bands
        // move with the viewing direction, independently of the crown.
        vec2 q=p.xy/halfWidth-.38*L.xy;
        float zone;
        if(roundCut){
          float ray=floor(atan(q.y,q.x)*2.54648);
          zone=ray*2.36+floor(length(q)*3.)*1.75;
        }else{
          float stepEdge=max(abs(q.x)-2.,abs(q.y));
          zone=floor(stepEdge*5.)*1.65+sign(q.y)*.85;
          if(abs(q.x)-2.>abs(q.y))zone+=2.2*sign(q.x);
        }
        float light=.5+.5*cos(zone+6.*L.x-4.*L.y);
        float flash=strip(.84*R.x+.54*R.y-.38,.14);
        float blue=strip(.77*R.y-.64*R.x+.46,.35);
        vec3 color=mix(vec3(.002,.007,.055),vec3(.009,.091,.53),light);
        color*=.62+.38*abs(N.z);
        color+=vec3(.014,.153,.45)*blue+vec3(.20,.37,.57)*flash;
        color+=vec3(.72,.84,1.)*strip(R.y+.33*R.x-.63,.06);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`
  })
  return {geometry,material}
}

// Unwrap the middle in mm. Separate vertices at each bevel preserve the
// polished lips. The code sits on the six o'clock wall (-Y), dial up.
function reededFlanks(parent,mesh,metal,seat){
  const {angle,profile,satin,mirror}=seat
  const [, [r,low],[,high]]=profile,mid=(low+high)/2
  const finishes=[satin,mirror,metal(0x687380,21),metal(0x293744,22)]
  const {smoothstep,clamp}=T.MathUtils
  function reeds(x){
    const u=clamp((angle*r-.25-Math.abs(x))/.655,0,10)
    const phase=u-Math.floor(u)
    const fade=smoothstep(u,0,.42)*(1-smoothstep(u,6.3,10))
    const depth=.108*fade*4*phase*(1-phase)
    const h=.92-.48*smoothstep(u,2,10)
    const edge=.12*smoothstep(u,0,.42)
    return [[mid-h,0,1],[mid-h+edge,depth,0],[mid+h-edge,depth,2],[mid+h,0,0]]
  }
  // JAN occupies 29 units, including one-unit gaps between marks and
  // three-unit gaps between letters. A dash spans three dot diameters.
  const dot=.54,marks=[],z=mid-.26
  let pen=-14.5
  for(const letter of ['.---','.-','-.']){
    for(const ch of letter){
      const n=ch==='.'?1:3
      marks.push([pen+n/2,n])
      pen+=n+1
    }
    pen+=2
  }
  function engraving(x){
    let f=0
    for(const [centre,n] of marks){
      const cap=Math.max(0,Math.abs(-x-centre*.49)-(n-1)*.245)/.245
      if(cap<1)f=Math.sqrt(1-cap*cap)
    }
    return [[z-.245*f,0,1],[z-.164*f,.08*f,3],[z+.164*f,.08*f,2],[z+.245*f,0,0]]
  }
  function sockets(x){
    let outer=0,inner=0
    for(const [centre,n] of marks){
      const dx=Math.abs(x+centre*dot)
      if(dx>n*dot/2+.07)continue
      function height(margin){
        const h=dot/2+margin
        if(n===1)return Math.sqrt(Math.max(0,h*h-dx*dx))
        const edge=dot+h-dx
        return Math.max(0,Math.min(h,h+edge-.072-margin*.5,edge*16))
      }
      outer=height(.07);inner=height(.008)
    }
    const depth=outer>0?.116:0
    return [[z-outer,0,1],[z-inner,depth,3],[z+inner,depth,2],[z+outer,0,0]]
  }
  function make(section){
    const vertices=[],indices=finishes.map(()=>[])
    function arc(centre,half,count,section){
      let last,prev
      for(let i=0;i<=count;i++){
        const t=half*(2*i/count-1),a=centre+t
        const rows=[[low,0,0],...section(t*r),[high,0]]
        const start=vertices.length/3
        for(let j=0;j<rows.length-1;j++){
          const v=vertices.length/3
          for(const [z,d] of [rows[j],rows[j+1]]){
            vertices.push((r-d)*Math.cos(a),(r-d)*Math.sin(a),z)
          }
          if(!i)continue
          const p=last+2*j,ids=indices[rows[j][2]]
          if(prev[j+1][0]-prev[j][0]>1e-6)ids.push(p,v,p+1)
          if(rows[j+1][0]-rows[j][0]>1e-6)ids.push(p+1,v,v+1)
        }
        last=start;prev=rows
      }
    }
    const quarter=Math.PI/2,blank=()=>[]
    for(const side of [0,Math.PI])arc(side,angle,70*30,reeds)
    arc(quarter,quarter-angle,90,blank)
    arc(-quarter,quarter-angle,section?90*36:90,section||blank)
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geo.setIndex(indices.flat())
    let start=0
    indices.forEach((ids,i)=>{if(ids.length)geo.addGroup(start,ids.length,i);start+=ids.length})
    geo.computeVertexNormals()
    return geo
  }
  const settings={sapphires:make(sockets)}
  const panel=mesh(parent,settings.sapphires,finishes)
  panel.name='Reeds'
  const cuts={1:sapphireCut(dot,true),3:sapphireCut(dot,false)}
  const stones=marks.map(([centre,n])=>{
    const {geometry,material}=cuts[n],a=-centre*dot/r
    const stone=mesh(panel,geometry,material,r*Math.sin(a),-r*Math.cos(a),z)
    stone.rotation.set(Math.PI/2,0,a,'ZXY')
    stone.name=n===1?'Round sapphire':'Baguette sapphire'
    return stone
  })
  function sign(mode){
    panel.geometry=settings[mode]??=make(mode==='engraved'?engraving:null)
    stones.forEach(stone=>stone.visible=mode==='sapphires')
  }
  return {panel,sign}
}

// Sweep facets along the cylinder with separate normals on either side of
// each cut. The angled leaves and four-pointed stars use the same rails.
// The crown interrupts the pattern. The opposite flank is continuous.
function engravedFlanks(parent,mesh,metal,satin,mirror,laurel){
  const positions=[],indices=[[],[],[],[]]
  const radius=19.43,mid=1.425,step=Math.PI/160
  const facets=[satin,mirror,metal(laurel?0x78828d:0x697481,21),metal(0xb9c4d2,21)]
  function section(t){
    const leaf=Math.sin(Math.PI*t)
    // [height from centre, depth, finish of the next face]
    if(laurel){
      const c=.50+.052*Math.sin(2*Math.PI*t)
      return [[0,.028,1],[.044,0,0],[c-.426*leaf,0,2],
        [c-.292*leaf,.065*leaf,1],[c-.047*leaf,.016*leaf,3],
        [c,.055*leaf,2],[c+.072*leaf,.022*leaf,0],
        [c+.286*leaf,.036*leaf,1],[c+.422*leaf,0,0],
        [.973,0,2],[1.014,.038,1],[1.075,0]]
    }
    const star=Math.max(0,1-Math.abs(2*t-1)/.56)
    const point=.445*star*star+.012*star
    return [[0,.105*star,3],[point*.80,.024*star,1],[point,0,0],
      [.505*leaf,0,2],[.594*leaf,.067*leaf,1],[.69*leaf,0,0],
      [.764*leaf,0,3],[.82*leaf,.041*leaf,1],[.888*leaf,0,0],
      [.973,0,2],[1.014,.038,1],[1.075,0]]
  }
  function run(start,end,count=0,slant=1){
    const samples=laurel?36:84
    const steps=count?count*samples:Math.ceil((end-start)/step)
    for(const sign of [-1,1]){
      let last,previous
      for(let j=0;j<=steps;j++){
        const a=start+(end-start)*j/steps
        const rows=section(count?(j%samples)/samples:0)
        // Fan the leaf tips away from the crown. Bring the shear to zero
        // at the ends of the engraved area so the sections meet.
        const skew=laurel&&count?slant*1.82*Math.min(1/radius,.62*(a-start),.62*(end-a)):0
        const col=positions.length/3
        for(let k=0;k<rows.length-1;k++){
          const u=positions.length/3
          for(const [z,d] of [rows[k],rows[k+1]]){
            const phi=a+(z-.5)*skew
            positions.push((radius-d)*Math.cos(phi),(radius-d)*Math.sin(phi),mid+sign*z)
          }
          if(!j)continue
          const i=last+2*k
          const dst=indices[rows[k][2]]
          // At a pointed tip one side of the quad collapses. Only emit
          // the triangle on the side with a finite width.
          if(previous[k][0]<previous[k+1][0]){
            if(sign>0)dst.push(i,u,i+1)
            else dst.push(i,i+1,u)
          }
          if(rows[k][0]<rows[k+1][0]){
            if(sign>0)dst.push(i+1,u,u+1)
            else dst.push(i+1,u+1,u)
          }
        }
        last=col
        previous=rows
      }
    }
  }
  const span=35*step,clear=7*step
  run(-span,span,laurel?18:7)
  run(span,Math.PI-span)
  run(Math.PI-span,Math.PI-clear,laurel?7:3,-1)
  run(Math.PI-clear,Math.PI+clear)
  run(Math.PI+clear,Math.PI+span,laurel?7:3)
  run(Math.PI+span,2*Math.PI-span)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setIndex(indices.flat())
  let start=0
  indices.forEach((ids,i)=>{geo.addGroup(start,ids.length,i);start+=ids.length})
  geo.computeVertexNormals()
  const panel=mesh(parent,geo,facets)
  panel.name=laurel?'Laurel':'Stars'
  return panel
}

// E's exhibition back. All profile points are [radius, height] in mm.
// The dial seat is Z = 0. The movement and both glasses share this datum.
export function caseE(st){
  const {back,caseback,group,mesh,turn,scale,datum,metal,crystal,printing,arcText}=st
  const mount=parent=>{
    const g=group(parent,0,0,datum)
    g.scale.setScalar(scale)
    return g
  }
  const middle=mount(back),lid=mount(caseback)
  const mirror=metal(0xf2f5f9,21),satin=metal(0xd8dce1,22)
  const lugSeat={angle:35*Math.PI/160,scale,datum,satin,mirror,
    profile:[[19.5,.265],[19.43,.35],[19.43,2.50],[19.5,2.585]]}
  const [lip0,rail0,rail1,lip1]=lugSeat.profile
  const seam=metal(0x35373b,1,.25),gilt=metal(0xf4cb90,21)
  const materials=[mirror,satin,seam,gilt]
  const shoulder=4.55,seat=4.86,glass=1.04,top=seat+glass+.05
  // The wide shoulder belongs to the middle. Below it the back nestles
  // in a shallow rebate, with only one fine joint visible in profile.
  const band=turn(middle,0,0,0,[
    [18.66,-.26],[19.20,-.26,1],[19.34,-.143],[19.46,.02],[19.5,.13],
    lip0,rail0,[19.30,rail0[1],2],[19.30,rail1[1],2],[...rail1,2],
    lip1,[19.5,2.72],[19.485,2.83],[19.43,2.99],[19.31,3.24],
    [19.12,3.55],[18.86,3.91],[18.55,4.29],[18.35,4.49],
    [18.24,shoulder],[18.02,shoulder,2],[17.99,4.37,2],
    [17.06,4.37,1],[17.06,0,1],[17.94,0],[17.94,-.26],
    [18.04,-.26],[18.04,-.08],[18.66,-.08],[18.66,-.26]
  ],materials,320)
  const bed=seat-.07
  const rim=turn(lid,0,0,0,[
    [17.055,4.37],[17.968,4.37,2],[17.968,4.616,2],
    [18.156,4.616,2],[18.206,4.68],[18.171,4.91,1],[18.11,5.15,1],
    [18.008,5.43],[17.889,5.68],[17.782,5.84],[17.735,top],
    [17.04,top,1],[16.99,5.902],[16.94,5.85,3],[16.94,bed,2],
    [16.55,bed,2],[16.55,4.66],[17.055,4.558,1],[17.055,4.37,1]
  ],materials,320)
  // Blend the normals of adjacent lathe strips only on the rounded
  // shoulders. The seats, joint and polished lip retain their sharp edges.
  function blend(obj,first,last){
    const n=obj.geometry.attributes.normal
    const stride=2*(320+1)
    for(let row=first;row<=last;row++){
      for(let j=0;j<stride;j+=2){
        const i=(row-1)*stride+j+1,k=row*stride+j
        const x=n.getX(i)+n.getX(k),y=n.getY(i)+n.getY(k),z=n.getZ(i)+n.getZ(k)
        const length=Math.hypot(x,y,z)
        for(const target of [i,k])n.setXYZ(target,x/length,y/length,z/length)
      }
    }
  }
  blend(band,11,16)
  blend(rim,5,8)
  const plain=turn(middle,0,0,0,[rail0,rail1],satin,320)
  plain.name='Satin'
  const {panel,sign}=reededFlanks(middle,mesh,metal,lugSeat)
  const flanks=[panel,...[true,false].map(laurel=>engravedFlanks(middle,mesh,metal,satin,mirror,laurel)),plain]
  const selectFlank=index=>flanks.forEach((surface,i)=>surface.visible=index===i)
  selectFlank(0)
  const sapphire=turn(lid,0,0,0,[[0,seat],[16.84,seat],[16.84,seat+glass-.075],
    [16.765,seat+glass],[0,seat+glass]],crystal,320)
  printing(lid,0,0,top+.002,35.45,35.45,c=>{
    const r=17.357
    for(const [offset,color] of [[.024,'#fffdf0be'],[0,'#373331']]){
      c.save()
      c.translate(0,offset)
      arcText(c,'JAN ACKERMANN',r,.043,.628,color)
      arcText(c,'ÉTUDE  Nº 1',-r,-.039,.6,color)
      c.fillStyle=color
      for(const s of [-1,1]){
        c.save();c.translate(s*r,0)
        c.beginPath();c.moveTo(0,-.32);c.lineTo(.14,0)
        c.lineTo(0,.32);c.lineTo(-.14,0);c.fill()
        c.restore()
      }
      c.restore()
    }
  },3072)
  return {band,flanks,selectFlank,sign,rim,sapphire,seat,glass,shoulder,top,lugSeat}
}
