import * as T from '../vendor/three.module.min.js'
import {bore,trainBores,trainSupport,upperTrainSupport,palletBridge,balanceSupport} from './supports.js'
import {drivenAngle} from './single.js'
import {movementE} from './engine.js'
import {finishesE} from './finishing.js'
import {dialWorks,barrelSpring} from './works.js'

// Caseback proposals viewed from the back. Units are mm and +Y is 12 o'clock.
// Study E uses the JA-01 B trial geometry with the existing decorative surfaces.
export function architectures(st,collection=[0,1,2]) {
  const {root,scale,group,mesh,turn,ring,cut,wire,makeShape,metal,polish,steel,
    graphite,recess,brass,rose,brown,blue,ruby,black,mirror,charcoal,printing,arcText}=st
  const detail=st.refined?finishesE(st):null
  const {screw,jewel}=detail??st
  const {PI,sin,cos,hypot,atan2}=Math,tau=2*PI
  const cal=Calibre,engine=collection.includes(4)?movementE(cal):null
  const point=p=>[p.x,-p.y]
  const bearing=detail?.bezel??metal(0xffce89,4),heat=detail?.heat??metal(0x244782,4),gold=detail?.bezel??metal(0xfac679),satinGold=metal(0xfee1a3,18)
  const light=metal(0xe4dfd4,18),ruthenium=metal(0x626469,18),silver=metal(0xcfcfce,16)
  const waves=metal(0xc4b29a,17),dusk=metal(0x4b505a,16),blackPolish=metal(0x787a82,9)
  const sun=detail?.ratchet??metal(0xe8e6e0,19),darkSun=detail?.crown??metal(0x9a9da5,19),spiral=metal(0xffdc9a,19)
  const spots=metal(0x95918a,8,.25),shadow=metal(0x353438,4),key=metal(0xb78b56,1,.3)
  const rim=metal(0xffca7f,4)
  const variants=[]
  const at=(p,x,y,z,size)=>{const mount=group(p,x,y,z);mount.scale.setScalar(size);return mount}
  const bolt=(p,x,y,z,r=.52,a=x-y,m=heat)=>screw(at(p,x,y,z,r*10),0,0,0,.10,a,m)
  function pivot(p,x,y,z,r=1,chaton=false) {
    ring(p,recess,x,y,z,r*1.10,0,.034,.013)
    if(detail&&chaton)detail.chaton(p,x,y,z,r)
    else ring(p,chaton?bearing:steel,x,y,z+.027,r*1.035,.83*r,.058,.022,chaton?gold:polish)
    jewel(at(p,x,y,z+.036,r*4.55),0,0,0)
    if(chaton)for(const j of [-1,1]){
      const a=y<-8?1.08:0
      bolt(p,x+j*r*1.26*cos(a),y+j*r*1.26*sin(a),z,.185,-.26*j,blue)
    }
  }
  function engraving(p,x,y,z,w,t,ink='#38302b',h=.75,spacing=.15,rotate=0) {
    const obj=printing(p,x,y,z,w,h*1.5,c=>{
      c.font=h+'px Georgia'
      const len=c.measureText(t).width+spacing*(t.length-1)
      let left=-len/2
      c.scale(Math.min(.96*w/len,1),1)
      for(const l of t){
        const width=c.measureText(l).width
        c.fillStyle='#fff4';c.fillText(l,left+width/2,.035)
        c.fillStyle=ink;c.fillText(l,left+width/2,0)
        left+=width+spacing
      }
    },896)
    obj.rotation.z=rotate
  }
  function plate(p,outline,z,face,bevel=.15,depth=.32,edge=polish) {
    return cut(p,outline,z-depth-bevel,depth,bevel,face,detail&&edge===polish?detail.bevel:edge,detail?5:3)
  }
  // Rounded spoke apertures, leaving a broad land at the tip of each spoke.
  function spokes(s,n,outer,inner,width) {
    for(let i=0;i<n;i++){
      const a=tau*i/n,b=tau*(i+1)/n
      const hole=new T.Path()
      const pt=(r,t)=>[r*cos(t),r*sin(t)]
      const f=width/outer,g=width/inner
      hole.moveTo(...pt(outer,a+f+.055))
      hole.absarc(0,0,outer,a+f+.055,b-f-.055,false)
      hole.quadraticCurveTo(...pt(outer,b-f),...pt(outer*.94,b-f))
      hole.lineTo(...pt(inner*1.2,b-g))
      hole.quadraticCurveTo(...pt(inner,b-g),...pt(inner,b-g-.125))
      hole.absarc(0,0,inner,b-g-.125,a+g+.125,true)
      hole.quadraticCurveTo(...pt(inner,a+g),...pt(inner*1.2,a+g))
      hole.lineTo(...pt(outer*.94,a+f))
      hole.quadraticCurveTo(...pt(outer,a+f),...pt(outer,a+f+.055))
      hole.closePath()
      s.holes.push(hole)
    }
  }
  function gear(parent,[x,y],z,n,r,arms,m=brass,h=.17,kind='train',profile=null,shaft=0){
    const g=group(parent,x,y,z),s=new T.Shape()
    const pitch=tau*r/n
    let tooth
    if(profile){
      // Reduce the engineering profile for display. Wheel centres and
      // counts come directly from Calibre 03. Do not bevel into the mesh.
      const v=profile.profile
      // Preserve the radial root relief and both corners of the narrow
      // cycloidal tip while simplifying the flanks for the web.
      tooth=v.filter(([radius],k)=>k%8===0||k===Math.floor(v.length/2)||k===v.length-1||
        (profile.roller&&(k===1||Math.abs(radius-profile.tip)<1e-8||
          (radius===profile.root&&v[k-1]?.[0]!==profile.root))))
    }else if(kind==='escape'){
      tooth=[[r*.71,-.205],[r*.91,-.083],[r,0],[r*.992,.042],[r*.94,.042],[r*.79,-.033],[r*.72,.01]]
    }else{
      tooth=[[-.5,-.335],[-.33,-.32],[-.18,.22],[-.11,.275],[.1,.275],[.18,.21],[.33,-.32]]
        .map(([a,d])=>[r+d*pitch,a*tau/n])
    }
    let start=true
    for(let i=0;i<n;i++){
      for(const [radius,offset] of tooth){
        const a=tau*i/n+offset
        s[start?'moveTo':'lineTo'](radius*cos(a),radius*sin(a));start=false
      }
    }
    s.closePath()
    const outer=kind==='escape'?r*.66:r-.66
    if(shaft)bore(s,[0,0],shaft)
    if(arms)spokes(s,arms,outer,.188*r,.035*r)
    const edge=kind==='train'?gold:polish
    const wheel=cut(g,s,-h/2,h,profile||shaft?0:.017,m,edge,1)
    if(profile)wheel.material=m
    if(arms){
      ring(g,m,0,0,.07,.188*r,shaft||.055*r,.06,.021,edge)
      ring(g,edge,0,0,h/2,outer+.057,outer+.014,.037,.012)
      g.userData.moving=true
    }
    return g
  }
  function winding(p,pos,z,r,n,face=sun,detail=0,profile=null) {
    const [x,y]=pos
    ring(p,shadow,x,y,z-.19,r+.225,0,.072,.03,polish)
    ring(p,polish,x,y,z-.15,r+.175,r+.09,.047,.015)
    const g=gear(p,pos,z,n,r,0,steel,.205,'ratchet',profile)
    const a=r-.235
    turn(g,0,0,.115,[[a,0],[a,.045],[a-.1,.133],[a-.25,.133,1],[a-.39,.052],[.94,.052,2],[.84,.142],[.73,.142,1],[.68,.1]], [polish,light,face],160)
    ring(g,graphite,0,0,.191,1.05,.99,.042,.012)
    if(st.refined){
      ring(g,polish,0,0,.178,a-.416,a-.504,.022,.009)
      ring(g,steel,0,0,.178,a-.586,a-.608,.021,.005)
      ring(g,polish,0,0,.18,1.15,1.096,.022,.009)
    }
    if(detail){
      ring(g,bearing,0,0,.222,a-.47,a-.535,.033,.013,gold)
      ring(g,steel,0,0,.21,1.33,1.265,.048,.018,polish)
      for(let i=0;i<3;i++){
        const t=tau*i/3+.23
        ring(g,recess,(a-.89)*cos(t),(a-.89)*sin(t),.185,.125,0,.02,.01,polish)
      }
    }
    bolt(g,0,0,.196,Math.min(.86,r*.224),-.51,detail?heat:blackPolish)
    return g
  }

  function oscillator(regulator,upper,H,design,deck){
    const [x,y]=H
    const active=design===4
    const b=group(regulator,x,y,active?3.24:3.255),r=cal.regulator.balanceD/2
    b.name='Balance'
    b.userData.moving=true
    // The larger smooth three-arm balance and a flat hairspring are shared
    // across the studies. The regulator on the cock is illustrative.
    const bottom=active?-.16:-.149
    turn(b,0,0,0,[[r-.51,bottom],[r-.06,bottom],[r,-.09],[r,.106],[r-.064,.15],
      [r-.445,.15,1],[r-.53,.075],[r-.51,bottom]],[gold,rim],192)
    ring(b,satinGold,0,0,.12,r-.16,r-.21,.08,.015,gold)
    for(let i=0;i<3;i++){
      const arm=group(b);arm.rotation.z=i*tau/3
      cut(arm,[['M',.28,.52],['C',1.53,.15,5.53,.2,6.02,.27],['Q',6.46,.34,6.56,.74],
        ['L',6.56,-.74],['Q',6.37,-.3,6.02,-.27],['C',5.43,-.17,1.11,-.17,.28,-.52]],-.081,.145,.032,brass,gold)
    }
    ring(b,satinGold,0,0,0,1,active?.14:0,.24,.07,gold)
    ring(b,blue,0,0,.12,.67,active?.14:0,.16,.05,polish)
    const geo=new T.BufferGeometry(),N=790
    const pts=new T.BufferAttribute(new Float32Array((N+1)*6),3),ii=[]
    for(let i=0;i<N*2;i+=2)ii.push(i,i+1,i+3,i,i+3,i+2)
    geo.setAttribute('position',pts)
    geo.setIndex(ii)
    const spring=mesh(regulator,geo,new T.MeshBasicMaterial({color:0x5e82ae,side:T.DoubleSide}),x,y,3.66)
    spring.frustumCulled=false;spring.userData.moving=true
    if(active){
      spring.name='Balance spring'
      balanceSupport(st,regulator,deck,upper,H,gold,detail?.stone??ruby)
      ring(b,heat,0,0,.35,.678,.14,.30,.025,polish)
      ring(b,steel,0,0,2.605-b.position.z,1.49,.14,.21,.028,polish).name='Roller table'
      const beta=atan2(engine.a.P[1]-y,engine.a.P[0]-x)-.6
      ring(b,ruby,cal.regulator.jewelOrbit*cos(beta),cal.regulator.jewelOrbit*sin(beta),
        2.7975-b.position.z,cal.regulator.jewelRadius,0,.175,.009).name='Impulse pin'
      ring(upper,steel,x+3.74,y,3.83,.16,0,.4,.02,polish)
      bolt(upper,x+3.74,y,4.24,.218,.15,heat)
    }else{
      const jewelTop=4.13
      ring(upper,polish,x,y,jewelTop,1.44,detail ? .8 : 0,.15,.06)
      ring(upper,graphite,x,y,jewelTop+.075,1.282,detail ? .825 : 0,.10,.04,polish)
      ring(upper,bearing,x,y,jewelTop+.147,1.151,.865,.105,.048,gold)
      pivot(upper,x,y,4.21,.91)
      for(const sign of [-1,1]){
        const setting=group(upper,x,y,4.48);setting.rotation.z=sign*PI/2
        wire(setting,[[.71,.64,0],[.78,.23,0],[.59,0,0],[.78,-.23,0],[.71,-.64,0]],.044,gold)
      }
    }
    return u=>{
      b.rotation.z=-u.balance+.6
      for(let i=0;i<=N;i++){
        const k=i/N,a=-tau*12*k-u.balance*(1-k)+(active?engine.spec.studAngle:.7)
        const r=.67+3.04*k-.043*u.balance*sin(PI*k)
        for(let j=0;j<2;j++)pts.setXYZ(i*2+j,(r+j*.055)*cos(a),(r+j*.055)*sin(a),j*.014)
      }
      pts.needsUpdate=true
    }
  }
  function train(p,design,axes,wheels,regulator){
    const {B,C,D,F,E,H,P}=axes
    const angle=atan2(H[1]-P[1],H[0]-P[0])
    const spin=[]
    let coil
    if(design===4){
      // Open the underside below the winding transfer and sliding clutch.
      const main=makeShape([...arc(16.88,177,-177,180),
        ['L',-16.32,-.88],['C',-15.94,-2.31,-14.65,-2.45,-13.48,-4.26],
        ['C',-12.53,-6.91,-8.36,-6.54,-8.16,-3.64],['L',-7.71,-.81],
        ['Q',-7.19,1.05,-8.33,1.62],['L',-12.59,2.78],
        ['Q',-15.90,3.45,-16.31,.88],['L',-16.85,.88]])
      const bevel=.036
      trainSupport(st,p,wheels,regulator,main,axes,bevel)
      plate(p,main,1.26,metal(0x8a8a8c,20),bevel,.56-2*bevel)
    }else ring(p,spots,0,0,.96,16.93,0,.52,.08,polish)
    ring(p,polish,0,0,1.26,16.75,16.58,.096,.022)
    for(const [[x,y],r,hole] of [[H,7.29,1.62],[E,3.38,.36]]){
      if(design===4)ring(p,shadow,x,y,1.262,r,hole,.004,0)
      else ring(p,shadow,x,y,1.215,r,0,.086,.034,polish)
      ring(p,steel,x,y,1.25,r-.05,r-.13,.06,.02,polish)
    }
    const positions=[B,C,D,F,E]
    for(let i=0;i<positions.length;i++){
      const pos=positions[i]
      const [x,y]=pos
      const same=design<2||design===4
      const profiled=(i<4&&same)||(design===3&&i===3)
      const shape=design===4&&i===3?engine.fourth:profiled?cal.pairs[i].a:null
      const radii=design===3?[5.68,6.60*75/85,3.60,cal.pairs[3].a.r]:[5.68,5.31,4.7,4.02]
      const r=i===4?cal.regulator.escapeD/2:shape?.r??radii[i]
      const n=i===4?15:cal.pairs[i].a.n
      const z=[design===4?1.89:1.9,1.48,1.92,2.27,2.63][i]
      const shaft=design===4?(i===3?.14:i===4?.09:0):0
      const mount=i===4?regulator:wheels
      const g=gear(mount,pos,z,n,r,[0,5,5,5,4][i],i===4?steel:brass,
        i===0?.22:design===4&&i===4?.14:.16,i===4?'escape':'train',shape,shaft)
      if(shaft)g.name=i===3?'Fourth wheel':'Escape wheel'
      spin.push(g)
      if(!i&&design===4)coil=barrelSpring(st,g)
      else if(!i){
        ring(g,spiral,0,0,.52,r-.32,0,1.01,.065,gold)
        for(const d of [.53,.61,.8])ring(g,brown,0,0,1.03,r-d,r-d-.032,.014,.005)
      }
      if(i){
        const q=cal.pairs[i-1],leaf=q.b
        const resized=design===3&&(i===2||i===3)
        const pinR=resized?radii[i-1]*leaf.n/q.a.n:leaf.r
        const h=shaft?(i===3?.33:.35):q.thickness
        const pinion=gear(g,[0,0],q.z+h/2-z,leaf.n,pinR,0,steel,h,'pin',resized?null:leaf,shaft)
        // The 70/7 trial is checked at centred phase. Keep the pinion
        // clocked to the wheel even as the escape tooth decoration rotates.
        pinion.rotation.z=design===4?drivenAngle(q,positions[i-1],pos):-q.offset
        if(design===4&&i===4)pinion.rotation.z-=angle+.73
        if(design===3&&i>=2){
          const prev=positions[i-1],line=atan2(y-prev[1],x-prev[0])
          pinion.rotation.z=line+PI-(PI-q.a.n*line)/leaf.n
        }
      }
      if(shaft)continue
      ring(mount,steel,x,y,2.3,i===0?.42:i===4?.11:.18,0,2.04,.044,polish)
      ring(mount,bearing,x,y,3.04,i===4?.34:.48,0,.09,.022,polish)
    }
    const fork=group(regulator,...P,design===4?2.76:2.74)
    if(design===4){
      const {outline,bankX,bankY,stop}=engine.lever
      const shape=makeShape(outline.map(([x,y],i)=>[i?'L':'M',x,y]))
      bore(shape,[0,0],.09)
      // No bevel here. Three's extrusion bevel grows into the pin slot.
      cut(fork,shape,0,.10,0,steel,polish).name='Pallet fork'
      fork.userData.moving=true
      const banks=group(regulator,...P)
      banks.rotation.z=angle
      for(const sign of [-1,1]){
        ring(banks,steel,bankX,sign*bankY,2.065,stop,0,1.61,.012,polish).name='Banking pin'
        // The rubies mark the trial pallet reach, clear of the tooth sweep.
        ring(fork,ruby,-.46,sign*1.52,-.115,.125,0,.23,.012).name='Pallet probe'
      }
      palletBridge(st,regulator,P)
    }else{
      cut(fork,[['M',-1.32,2.17],['Q',-.46,1.37,.18,.25],['L',3.9,.2],['L',3.9,-.2],
        ['L',.18,-.25],['Q',-.46,-1.37,-1.32,-2.17],['Q',-.4,0,-1.32,2.17]],0,.073,.033,steel)
      pivot(p,...P,2.78,.43)
    }
    return u=>{
      for(let i=0;i<spin.length;i++)spin[i].rotation.z=-u.train[i]*tau+(i===4?angle+.73:0)
      fork.rotation.z=angle-u.fork
      if(coil)coil(u)
    }
  }

  function arc(r,from,to,steps=55) {
    return Array.from({length:steps+1},(_,i)=>{
      const a=(from+(to-from)*i/steps)*PI/180
      return [i?'L':'M',r*cos(a),r*sin(a)]
    })
  }
  function foot(p,x,y,z,r=.74,m=heat){
    ring(p,steel,x,y,(1.17+z)/2,r+.07,0,z-1.17,.041,polish)
    bolt(p,x,y,z,r,x*.29+y*.17,m)
  }
  function finger(p,tip,heel,width,hump,mat=light,z=3.32,edge=polish) {
    const [x,y]=tip,d=hypot(heel[0]-x,heel[1]-y)
    const arm=group(p,x,y)
    arm.rotation.z=atan2(heel[1]-y,heel[0]-x)
    const k=width,n=d*.41
    plate(arm,[['M',-.98*k,0],['C',-.98*k,.65*k,-.56*k,k,.06,k],
      ['C',n,.96*k+hump,d-.5*k,1.22*k,d,1.22*k],
      ['C',d+1.45*k,1.22*k,d+1.45*k,-1.22*k,d,-1.22*k],
      ['C',d-.5*k,-1.22*k,n,-.86*k+hump,.06,-k],
      ['C',-.56*k,-k,-.98*k,-.65*k,-.98*k,0]],z,mat,.15,.29,edge)
    pivot(p,x,y,z,width*.74)
    foot(p,...heel,z,.56)
    if(d>6.1)bolt(arm,d-1.53,0,z,.28,-.51,blackPolish)
    return arm
  }
  function windingSet(p) {
    const pair=cal.pairs[6]
    const a=winding(p,point(cal.B),3.667,pair.b.r,pair.b.n,sun,0,pair.b)
    const b=winding(p,point(cal.W),3.667,pair.a.r,pair.a.n,sun,0,pair.a)
    a.rotation.z=-pair.offset
    // Click and its return spring branch off the bridge flank.
    plate(p,[['M',5.45,10.45],['Q',6.77,9.08,7.82,9.44],
      ['C',9.74,10,9.59,7.31,8.07,7.68],['C',7.38,7.78,6.71,9.28,5.69,9.29],
      ['L',5.38,9.81]],3.74,steel,.073,.155)
    bolt(p,8.55,8.57,3.74,.43,-.68)
    plate(p,[['M',6.36,10.01],['C',8.48,10.02,10.82,9.63,11.29,7.57],
      ['Q',11.89,6.13,10.45,6.17],['Q',9.86,6.39,10.41,7.26],
      ['C',11.25,8.8,8.57,9.63,6.36,10.01]],3.66,blackPolish,.033,.08)
    bolt(p,10.76,6.82,3.65,.32,.12)
  }
  function balanceCock(p,H,broad){
    const [x,y]=H
    const g=group(p,x,y)
    g.rotation.z=broad?-1.505:-1.51
    if(!broad){
      plate(g,[['M',-.81,1.08],['C',1.72,2.0,5.7,-.41,7.64,1.02],
       ['Q',9.36,2.58,9.64,.49],['L',8.08,-2.19],
       ['C',7.32,-2.68,7.63,-.95,5.69,-.94],
       ['C',3.18,-1.03,1.8,-1.86,-.58,-1.34],['C',-1.87,-1.07,-2,.59,-.81,1.08]],
       4.055,light,.14,.19)
    }else{
      plate(g,[['M',-.56,1.45],['C',3.86,1.29,4.98,1.84,8.66,2.68],
       ['Q',10.01,2.99,9.56,1.29],['C',9.08,-.27,7.32,-3.08,6.38,-3.56],
       ['C',5.11,-4.03,4.73,-1.31,.31,-1.52],['C',-1.89,-1.72,-2.3,1.18,-.56,1.45]],
       4.045,waves,.17,.23)
      // A small leaf engraving follows the widening shoulder. Each cut
      // has a fine light-catching edge and an incised dark edge.
      printing(g,4.63,0,4.07,6.29,4.7,ctx=>{
        for(const [offset,ink] of [[.027,'#fff2dbbb'],[0,'#443324ca']]){
          ctx.save()
          ctx.translate(offset,offset)
          ctx.strokeStyle=ink;ctx.lineWidth=.039
          ctx.beginPath()
          ctx.moveTo(-2.72,-.39)
          ctx.bezierCurveTo(-1.34,-.77,-1.36,.63,.25,.24)
          ctx.bezierCurveTo(1.05,.05,.79,-.97,1.49,-1.35)
          ctx.bezierCurveTo(2.42,-1.92,3.02,-.85,2.38,-.46)
          ctx.bezierCurveTo(1.7,-.09,1.2,-1.2,2.1,-1.17)
          ctx.stroke()
          ctx.beginPath()
          ctx.moveTo(-1.74,-.37);ctx.bezierCurveTo(-.38,.26,.67,-1.16,1.89,-1.47)
          ctx.moveTo(-1.45,-.25);ctx.bezierCurveTo(-.31,.54,1.06,1.62,1.97,1.06)
          ctx.bezierCurveTo(2.58,.72,2.06,.03,1.46,.28)
          ctx.bezierCurveTo(1,.5,1.45,.94,1.72,.65)
          ctx.stroke()
          for(const [x,y,s,d] of [[-1.45,-.25,.88,1],[-1.08,-.04,.89,1],[-.62,.21,.84,1],[.05,.33,.73,1],[.55,.51,.72,1],[1.04,.81,.58,1],[-1.11,-.15,.65,-1],[-.79,-.19,.75,-1],[-.33,-.37,.77,-1],[.13,-.62,.68,-1],[.64,-.93,.55,-1]]){
            ctx.save();ctx.translate(x,y);ctx.scale(s,d*s)
            ctx.beginPath();ctx.moveTo(0,0)
            ctx.bezierCurveTo(-.63,.1,-1.07,.56,-1.48,.75)
            ctx.bezierCurveTo(-.6,.8,-.23,.56,0,0)
            ctx.moveTo(-.18,.16);ctx.quadraticCurveTo(-.69,.61,-1.15,.66)
            ctx.stroke();ctx.restore()
          }
          ctx.restore()
        }
      },1024)
    }
    foot(g,8.24,.08,4.065,.635)
    bolt(g,7.46,-1.21,4.065,.26,.66,blackPolish)
    const tail=group(g,0,0,4.15)
    tail.rotation.z=2.61
    plate(tail,[['M',.66,.33],['Q',2.25,.16,3.36,.275],['Q',4.02,.61,4.25,.06],
      ['Q',4.21,-.64,3.42,-.29],['L',.55,-.32]],.04,steel,.051,.052)
    bolt(tail,3.86,0,.045,.22,.12,blue)
    const marks=group(g,0,0,4.13)
    for(let i=-3;i<=3;i++){
      const aa=i*.096
      const t=group(marks);t.rotation.z=aa
      mesh(t,new T.BoxGeometry(i%3?.25:.42,.038,.02),graphite,2.77,0,0)
    }
    plate(marks,[['M',.89,.31],['L',2.61,.1],['L',.86,-.16]],.083,blackPolish,.026,.03)
  }
  function traditional(p,a) {
    plate(p,[...arc(16.44,166,16),
      ['C',15.96,3.16,14.24,4.15,12.62,4.48],
      ['C',8.51,5.55,6.77,2.06,1.16,2.46],
      ['C',-3.85,3.12,-5.75,1.19,-8.24,2.78],
      ['Q',-11.27,5.08,-13.82,3.31],['Q',-15.34,2.52,-15.95,3.98]],
      3.29,light,.17,.20)
    for(const [x,y] of [[-14.13,4.97],[14.16,5.52],[-7.49,12.82],[7.43,12.92]])foot(p,x,y,3.29,.59)
    finger(p,a.C,[14.93,1.43],1.36,.23)
    finger(p,a.D,[14.44,-4.73],1.3,1.06)
    finger(p,a.F,[9.69,-11.54],1.34,1.82)
    finger(p,a.E,[1.56,-15.04],1.10,.8)
    engraving(p,7.78,1.08,3.345,9.2,'J. ACKERMANN','#342e28',.815,.12,.075)
    engraving(p,6.45,-10.10,3.345,4.14,'ÉTUDE','#423723',.68,.13,-.22)
    balanceCock(p,a.H,false)
    windingSet(p)
  }
  function saxon(p,a) {
    // One broad train plate with a scallop round the entire oscillator.
    const path=[...arc(16.43,185,-109,106),
      ['C',-5.8,-15.1,-5.72,-13.47,-4.27,-12.03],
      ['C',-2.09,-10.16,-.20,-8.68,-.20,-5.05],
      ['C',-.2,-.88,-3.61,2.55,-7.785,2.55],
      ['C',-10.71,2.55,-13.2,1,-14.51,-1.58],
      ['Q',-16.04,-3.8,-16.365,-1.432]]
    plate(p,path,3.315,waves,.186,.206)
    for(const [x,y] of [[-14.93,.59],[-7.53,13.15],[7.53,13.15],[14.88,3.34],[13.06,-7.48],[5.46,-14.12]]){
      foot(p,x,y,3.32,.62)
    }
    for(const ax of [a.C,a.D,a.F])pivot(p,...ax,3.315,1.22,true)
    pivot(p,...a.E,3.315,.86)
    engraving(p,7.81,1.12,3.34,11.86,'JAN ACKERMANN','#413120',1.03,.125)
    engraving(p,7.81,-.38,3.34,9.57,'ÉTUDE   N°  03','#574329',.67,.13)
    engraving(p,5.26,-9.51,3.34,6.59,'18 000 A/h','#54422b',.69,.106)
    balanceCock(p,a.H,true)
    windingSet(p)
  }
  function twins(p,a){
    // A packaging proposal. A common winding wheel turns the two ratchets.
    // A dial-side indirect seconds drive and a torque combining stage
    // would still have to be engineered.
    const top=[...arc(16.42,171,9,73),
      ['Q',16.75,-.26,15.12,-.43],['C',10.22,-.71,9.45,3.31,4.34,2.04],
      ['C',2.81,1.66,2.04,-1.66,0,-1.66],
      ['C',-2.04,-1.66,-2.81,1.66,-4.34,2.04],
      ['C',-9.45,3.31,-10.22,-.71,-15.12,-.43],['Q',-16.75,-.26,-16.217,2.569]]
    plate(p,top,3.34,dusk,.168,.23)
    for(const d of [-1,1]){
      const left=group(p);left.scale.x=d
      plate(left,[['M',16.16,-1.35],['C',15.88,-5.01,13.61,-10.22,10.67,-12.06],
        ['Q',9.28,-13.15,8.39,-11.91],['C',7.56,-10.25,7.66,-7.4,6.81,-5.29],
        ['C',5.95,-3.21,4.01,-3.39,4.1,-2.52],
        ['C',4.19,-1.84,4.75,-1.43,5.78,-1.63],
        ['C',9.32,-2.52,9.24,.05,11.28,-.59],['Q',14.81,-1.49,15.43,-.99],
        ['Q',16.22,-.75,16.16,-1.35]],
        3.33,ruthenium,.14,.26)
      foot(left,14.54,-3.19,3.335,.53,blackPolish)
      foot(left,14.58,3.83,3.345,.52,blackPolish)
      foot(left,3.99,14.46,3.345,.50,blackPolish)
      const wheel=winding(left,[6.50,7.58],3.67,5.20,52,sun,1)
      wheel.rotation.z=d*.024
      // Paired curved click springs along the outside of each drum.
      plate(left,[['M',10.59,11.09],['Q',12.03,10.66,11.88,8.44],
        ['C',11.9,6.27,12.37,4.68,13.72,4.75],
        ['Q',12.05,5.69,12.36,8.46],['Q',12.56,10.3,10.59,11.09]],
        3.63,satinGold,.04,.08,gold)
      bolt(left,12.71,5.47,3.65,.32,.48,blackPolish)
    }
    winding(p,[0,7.58-Math.sqrt(7.2**2-6.50**2)],3.67,2,20,darkSun)
    pivot(p,0,0,3.34,1.08)
    for(const ax of [a.D,a.E,a.F])pivot(p,...ax,3.33,.835)
    engraving(p,-10.57,-4.15,3.37,5.7,'ÉTUDE','#f4ce93',.815,.22)
    engraving(p,-10.57,-5.39,3.37,5.3,'N°   03','#f4ce93',.61,.12)
    engraving(p,0,13.97,3.38,5.18,'2.5 Hz','#edcea1',.8,.098)
    const [x,y]=a.H
    for(const d of [-1,1]){
      const side=group(p,0,y);side.scale.x=d
      // A hollowed bridge with a central boss and two stepped feet.
      const s=makeShape([['M',.59,1.24],['C',3.19,.36,6.34,.61,9.42,.86],
        ['C',12.98,1.2,12.28,-2.89,9.72,-2.18],
        ['C',6.12,-1.15,3.65,-.54,.58,-1.23]])
      const slot=makeShape([['M',1.82,.03],['C',3.32,.36,7.38,.16,8.88,.33],
        ['Q',8.39,-.37,8.91,-1.36],['C',6.12,-.78,3.21,-.33,1.82,.03]])
      s.holes.push(slot)
      plate(side,s,4.04,blackPolish,.101,.22)
      ring(side,steel,10.41,-.65,3.70,1.39,0,.55,.06,polish)
      ring(side,bearing,10.41,-.65,4.04,1.12,0,.11,.04,gold)
      bolt(side,10.41,-.65,4.13,.7,.65*d,blackPolish)
    }
  }
  // The arched plate and low bridge are common to D and E.
  function archOutline(cy){
    const arcEnd=atan2(-13.2,9.78)*180/PI
    const outline=arc(16.43,180-arcEnd,arcEnd,164)
    const [xEnd,yEnd]=outline.at(-1).slice(1)
    const r=7.51
    outline.push(['C',xEnd-1.71,yEnd-1.27,r,-12.93,r,cy])
    for(let j=1;j<=112;j++){
      const theta=PI*j/112
      outline.push(['L',r*cos(theta),cy+r*sin(theta)])
    }
    outline.push(['C',-r,-12.93,-xEnd+1.71,yEnd-1.27,-xEnd,yEnd])
    return outline
  }
  function hybrid(p,a){
    const z=3.34,finish=metal(0xaaa39a,17)
    const outline=archOutline(a.H[1])
    const plates=[0,1,2].map((opening)=>{
      const s=makeShape(outline)
      if(opening){
        // Follow the edge of each ratchet. The large opening extends further
        // towards the case wall, away from the row of train bearings.
        const deep=opening===2
        for(const side of [-1,1]){
          const path=deep?[
            ['M',2.04,.17],['C',3.06,2.83,5.06,1.13,7.86,1.85],
            ['C',10.38,2.49,11.73,3.17,13.29,1.58],
            ['C',14.65,.24,14.10,-.96,12.43,-.59],
            ['C',9.81,.02,9.45,-1.65,8.32,-1.65],
            ['C',7.21,-1.65,7.60,-.22,5.86,-.39],
            ['C',4.47,-.52,4.42,-1.31,3.15,-1.25],
            ['Q',1.62,-1.19,2.04,.17]
          ]:[
            ['M',2.71,1.75],['C',3.07,2.47,4.47,1.42,6.54,1.42],
            ['C',8.90,1.42,10.47,2.79,11.43,2.39],
            ['Q',12.23,2.05,11.46,1.39],
            ['C',10.29,.38,8.60,-.09,6.54,-.09],
            ['C',4.73,-.09,2.19,.72,2.71,1.75]
          ]
          // Keep both inner bevels facing into the opening after reflection.
          const pts=makeShape(path).getPoints(24)
          for(const pt of pts)pt.x*=side
          if(T.ShapeUtils.isClockWise(pts))pts.reverse()
          s.holes.push(new T.Path(pts))
        }
      }
      const body=plate(p,s,z,finish,.153,.235)
      body.visible=opening===1
      return body
    })
    for(const sign of [-1,1]){
      const side=group(p)
      side.scale.x=sign
      foot(side,4,14.48,z,.55)
      foot(side,14.76,3.35,z,.57)
      foot(side,14.20,-4.85,z,.54)
      // Snail-finished ratchet wheels, with a restrained peripheral gold line.
      const wheel=winding(side,[6.50,7.58],3.67,5.20,52,sun)
      wheel.rotation.z=.024*sign
      ring(wheel,gold,0,0,.19,4.44,4.395,.038,.01)
      plate(side,[['M',10.64,11.05],['Q',11.84,10.64,11.91,8.37],
        ['C',11.92,6.12,12.29,4.71,13.03,4.84],
        ['Q',13.88,5.29,13.17,5.67],['C',12.2,6.02,12.59,8.58,12.26,9.85],
        ['Q',11.94,10.93,10.64,11.05]],3.64,blackPolish,.048,.087)
      bolt(side,12.98,5.33,3.65,.32,.45,heat)
    }
    winding(p,[0,7.58-Math.sqrt(7.2**2-6.50**2)],3.67,2,20,sun)
    return archedBridge(p,a,z,finish,plates,markingsD)
  }
  function markingsD(parent,z,ink){
    engraving(parent,-9.70,-2.94,z+.021,8.12,'JAN ACKERMANN',ink,.76,.09)
    engraving(parent,-9.70,-4.34,z+.021,5.56,'ÉTUDE  03',ink,.57,.11)
    engraving(parent,0,14.45,z+.021,5.58,'18 000 A/h',ink,.65,.072)
  }
  function single(p,a){
    const z=3.40,bevel=.102,finish=detail?.stripe??metal(0xaaa39a,17)
    const outline=archOutline(a.H[1])
    // The opening sweeps below the third-wheel bearing and ends above the
    // fourth. Keep the same jewel positions in all three versions.
    const apertures=[null,[
      ['M',2.17,1.11],['C',2.54,2.49,4.91,.86,7.08,1.03],
      ['C',9.37,1.21,9.52,3.28,10.96,3.69],
      ['C',12.41,4.10,13.39,2.24,12.23,.71],
      ['C',9.61,-2.51,1.65,-.84,2.17,1.11]
    ],[
      ['M',1.36,2.95],['C',2.06,5.73,4.8,4.68,5.25,2.89],
      ['C',5.81,.65,8.54,.97,9.25,2.88],
      ['C',10.32,5.75,13.32,4.47,13.14,2.31],
      ['C',12.88,-.77,10.25,-.26,9.02,-1.52],
      ['C',7.37,-3.22,6.06,-2.87,4.64,-1.80],
      ['C',3.45,-.91,.82,.76,1.36,2.95]
    ]]
    const plates=apertures.map((path,i)=>{
      const shape=makeShape(outline)
      if(path){
        const pts=makeShape(path).getPoints(24)
        if(T.ShapeUtils.isClockWise(pts))pts.reverse()
        shape.holes.push(new T.Path(pts))
      }
      trainBores(shape,a,'EF',bevel)
      const body=plate(p,shape,z,finish,bevel,.35-2*bevel)
      body.visible=i===1
      return body
    })
    upperTrainSupport(st,p,a)
    for(const [x,y] of [[-15.39,3.43],[-7.79,13.09],[5.56,14.01],
                         [14.63,3.85],[13.29,-7.48],[-13.29,-7.48]]){
      foot(p,x,y,z,.565)
    }
    const q=cal.pairs[6]
    const ratchet=winding(p,a.B,3.67,q.b.r,q.b.n,sun,0,q.b)
    ratchet.rotation.z=drivenAngle(q,a.W,a.B)
    ring(ratchet,gold,0,0,.191,4.87,4.804,.032,.009)
    const crown=winding(p,a.W,3.67,q.a.r,q.a.n,darkSun,0,q.a)
    ring(crown,steel,0,0,.192,1.39,1.32,.04,.013,polish)
    // The click sits on the inner shoulder of the barrel. A tapered
    // return spring arcs over it, leaving the rest of the plate quiet.
    const lever=group(p,...a.B)
    const click=plate(lever,[['M',3.89,4.05],['Q',4.89,4.42,5.24,3.34],
      ['C',5.49,2.62,5.81,2.12,6.45,2.16],
      ['C',7.94,2.22,7.76,4.17,6.53,4.06],
      ['Q',5.15,3.75,4.64,4.68],['Q',4.07,4.59,3.89,4.05]],
      3.79,steel,.074,.149)
    click.geometry.translate(-6.52,-3.13,0)
    click.position.x=6.52;click.position.y=3.13
    bolt(lever,6.52,3.13,3.81,.43,-.43)
    plate(lever,[['M',4.25,4.62],['C',2.54,6.82,-.65,7.13,-2.3,6.74],
      ['C',-3.76,6.38,-3.32,5.1,-2.36,5.47],
      ['C',-.77,6.12,1.74,6.71,4.25,4.62]],3.74,blackPolish,.05,.09)
    bolt(lever,-2.59,6.07,3.78,.33,.65)
    const settings=archedBridge(p,a,z,finish,plates,(parent,z,ink)=>{
      engraving(parent,6.88,8.76,z+.021,10.93,'JAN ACKERMANN',ink,.979,.129)
      engraving(parent,6.88,7.12,z+.021,7.68,'ÉTUDE  Nº 1',ink,.68,.145)
    })
    settings.wind=u=>{
      crown.rotation.z=tau*(u.transfer-engine.rw.zero)
      ratchet.rotation.z=tau*u.ratchet
      // Ideal follower lift at the tooth pitch. No contact load implied.
      const t=u.arbor*q.b.n%1
      click.rotation.z=-.071*Math.sin(PI*t)**2
    }
    return settings
  }
  function archedBridge(p,a,z,finish,plates,markings){
    const cy=a.H[1]
    // All settings follow the axes of the mounted wheels.
    pivot(p,...a.C,z,.94,true)
    pivot(p,...a.D,z,.95,true)
    const cap=a.S?z+.017:z
    pivot(p,...a.F,cap,1.025,true)
    pivot(p,...a.E,cap,.79,false)
    const mark=group(p)
    const inverseMark=group(p)
    for(const [parent,ink] of [[mark,detail?'#242830':'#372b21'],[inverseMark,'#f4d7a3']]){
      markings(parent,z,ink)
    }
    inverseMark.visible=false
    // A low, bowed bridge. Polished shoulders flank a grained central flat.
    // The bridge feet are solid, the narrow concave lands sit above the spring.
    const sweep=detail?.grain??metal(a.S?0x656973:0x797e86,18)
    for(const sign of [-1,1]){
      const side=group(p,0,cy)
      side.scale.x=sign
      // Clear the centre setting after the polished bridge bevel is added.
      const endAngle=atan2(1.15,.94)*180/PI
      const contour=makeShape([
        a.S?['M',.94,1.15]:['M',.65,1.19],['C',2.83,.33,6.05,.24,9.53,.55],
        ['C',10.75,.73,11.74,.36,11.84,-.65],
        ['C',12.02,-2.08,10.77,-2.84,9.52,-2.31],
        ['C',7.06,-1.31,3.60,-.47,...(a.S?[.94,-1.15]:[.60,-1.19])],
        ...(a.S?arc(hypot(.94,1.15),-endAngle,endAngle,36).slice(1,-1):[])
      ])
      const spec=a.S?engine.spec:null
      const height=spec?.bridgeTop??4.052
      const arm=plate(side,contour,height,sweep,spec?.bevel??.138,spec?.bridgeLand??.205)
      arm.name='Balance bridge arm'
      const postHeight=height-z
      ring(side,steel,10.32,-.93,z+postHeight/2,1.31,0,postHeight-(detail ? .036 : 0),.052,polish)
      if(!detail)ring(side,bearing,10.32,-.93,height+.008,1.12,0,.093,.026,gold)
      bolt(side,10.32,-.93,height+.048,spec ? .55 : .68,sign*.53,heat)
      const top=height+.009
      if(detail){
        detail.shoulders(side,height,sign)
      }else if(spec){
        // Frosted bridge centre with mirror-polished, tapered shoulders.
        // Leave room around the hairspring stud on the right.
        const path=[[1.39,.38],[2.46,.24],[4.05,.127],[6.15,.105],[8.14,.133],[9.57,.229]]
        wire(side,path.map(([x,y])=>[x,y,top]),.024,polish)
        wire(side,[[1.41,-.55,top],[2.58,-.57,top],[4.32,-.63,top],
          [6.09,-.88,top],[7.86,-1.31,top],[9.06,-1.75,top]],.027,gold)
      }else wire(side,[[1.36,.12,top],[2.76,.04,top],[4.70,-.084,top],
        [6.43,-.225,top],[7.83,-.37,top],[8.84,-.58,top]],.027,gold)
    }
    return {
      windows(n){plates.forEach((obj,i)=>obj.visible=i===n)},
      plateTones:detail?.plateTones,
      finish(i){
        const tint=detail?detail.plateTones[i].hex:[0xc4b29a,0xaaa39a,0x595c63][i]
        finish.uniforms.tint.value.setHex(tint)
        inverseMark.visible=!detail&&i===2
        mark.visible=!inverseMark.visible
      }
    }
  }
  for(const i of collection){
    const rotor=group(root,0,0,st.datum)
    rotor.scale.setScalar(scale)
    const deck=group(rotor),upper=group(rotor)
    const a={B:point(cal.B),C:[0,0],D:point(cal.T),F:point(cal.F),E:point(cal.E),P:point(cal.P),H:point(cal.H)}
    if(i===4)Object.assign(a,engine.a)
    if(i===2||i===3){
      const R=cal.regulator,along=([x,y],l,t)=>[x+cos(t)*l,y+sin(t)*l]
      const angle=i===3?.29:.33
      a.H=[0,i===3?-8.61:-8.35]
      a.P=along(a.H,R.leverBalance,angle)
      a.E=along(a.P,R.escapeLever,angle)
      a.F=along(a.E,R.fourthEscape,i===3?1.087:1)
      a.D=[5.30078,-2.84923]
      if(i===3){
        // Intersect pitch-centre circles to move the third jewel clear of
        // the arched rim. Preserve the 75/10 and 80/10 tooth ratios.
        const t=6.6,u=3.60*90/80,d=hypot(...a.F)
        a.D=along(a.C,t,atan2(a.F[1],a.F[0])-Math.acos((d*d+t*t-u*u)/(2*d*t)))
      }
      a.B=[6.50,7.58]
      const twin=gear(deck,[-6.50,7.58],1.9,88,5.68,0,brass,.22)
      ring(twin,spiral,0,0,.52,5.36,0,1.01,.065,gold)
      for(const d of [.53,.61,.8])ring(twin,brown,0,0,1.03,5.68-d,5.648-d,.014,.005)
      ring(twin,steel,0,0,.43,.42,0,2.04,.044,polish)
      // The left-hand cavity remains open for the winding transmission.
      const w=gear(deck,[-8.4,i===3?-.73:-.08],2.24,44,3.42,5,steel,.16,'wind')
      bolt(w,0,0,.12,.50,-.56)
    }
    // Separate mounts let the inspection view translate whole assemblies
    // without changing the local axes used by the running mechanism.
    const wheels=i===4?group(rotor):deck
    const regulator=i===4?group(rotor):deck
    const run=train(deck,i,a,wheels,regulator)
    const tick=oscillator(regulator,upper,a.H,i,deck)
    const settings=[traditional,saxon,twins,hybrid,single][i](upper,a)
    const works=i===4?dialWorks(st,rotor,engine,{gear,heat,deck}):null
    variants.push({rotor,deck,wheels,regulator,upper,settings,works,engine:works?engine:null,pose(u){
      run(u);tick(u)
      if(works){settings.wind(u);works.pose(u)}
    }})
  }
  return variants
}
