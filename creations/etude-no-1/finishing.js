// Detail parts in the existing pivot / screw coordinate frames. All work
// stays inside the original heights. No change to the bearing centres.
export function finishesE(st){
  const {turn,ring,group,mesh,cut,printing,metal,polish,black,graphite}=st
  const {PI,cos,sin}=Math
  const bevel=metal(0xf0f1f4,21),bezel=metal(0xffcb80,28)
  const steel=metal(0x303541,25),heat=metal(0x1b4286,25)
  const stone=metal(0xb40840,27),seat=metal(0x550827,27)
  const plateTones=[
    {name:'Ice blue',hex:0xb6d5ea},
    {name:'Silver',hex:0xe3e6e9},
    {name:'Champagne',hex:0xefd6b0}
  ]
  const stripe=metal(plateTones[0].hex,23),grain=metal(0x72777c,26)
  const ratchet=metal(0xe2e1df,24),crown=metal(0xb4bac4,24,.86)
  const screwBlank=new Map()
  function splitHead(g,r,face){
    // A polished chamfer runs around both sides of the milled slot.
    // The two caps share a recessed, darkened slot floor.
    ring(g,black,0,0,.114*r,.97*r,0,.079*r,.018*r)
    const start=Math.asin(.143/.928)
    for(let k=0;k<2;k++){
      const cap=group(g)
      cap.rotation.z=k*PI
      if(screwBlank.has(r)){
        mesh(cap,screwBlank.get(r),[face,bevel],0,0,r*.18)
        continue
      }
      const path=Array.from({length:49},(_,j)=>{
        const a=start+(PI-2*start)*j/48
        return [j?'L':'M',r*.928*cos(a),r*.928*sin(a)]
      })
      const part=cut(cap,path,r*.18,r*.071,r*.049,face,bevel,2)
      screwBlank.set(r,part.geometry)
    }
  }
  function screw(parent,x,y,z,r=.095,angle=0,m=heat){
    const g=group(parent,x,y,z)
    g.rotation.z=angle
    turn(g,0,0,0,[[0,.012*r],[r*1.268,.012*r],[r*1.268,r*.083,1],
      [r*1.22,r*.135,1],[r*1.16,r*.131,2],[r*1.052,.036*r,1],[0,.036*r]],
      [black,bevel,graphite],80)
    splitHead(g,r,m===st.blue||m===heat?heat:steel)
    return g
  }
  function jewel(parent,x,y,z,k=1){
    const g=group(parent,x,y,z)
    g.scale.setScalar(k)
    turn(g,0,0,0,[[.087,-.01],[.188,-.01],[.188,.011],[.175,.022,1],
      [.164,.023],[.143,.008,1],[.136,.008,2],[.123,.02,1],[.096,.022]], [bezel,bevel,black],80)
    // The rim sinks into a polished ruby oil cup around the steel pivot.
    turn(g,0,0,.003,[[.02,0],[.125,0],[.125,.019,1],[.11,.036],
      [.09,.047],[.067,.047],[.058,.044],[.046,.035],[.031,.03],[.02,.03,1]], [stone,seat],80)
    ring(g,black,0,0,.034,.031,0,.006,.001)
    ring(g,polish,0,0,.042,.019,0,.018,.005)
    return g
  }
  function chaton(p,x,y,z,r){
    turn(p,x,y,z,[[.8*r,0],[1.129*r,0],[1.129*r,.022,1],[1.09*r,.064,1],
      [1.03*r,.061],[1.005*r,.1,2],[.937*r,.111,2],[.89*r,.092,2],
      [.84*r,.062,1],[.8*r,.062]], [black,bevel,bezel],100)
  }
  function shoulders(side,top,sign){
    // A small recessed gold washer with a raised polished outer lip.
    turn(side,10.32,-.93,top,[
      [.66,-.018],[1.128,-.018],[1.128,.014,1],[1.081,.062,2],
      [1.055,.069],[1.015,.074],[.986,.050,2],[.831,.050],
      [.771,.015,2],[.675,.015,1],[.66,-.018,1]
    ],[bezel,black,bevel],112)
    // Fine paired tapered cuts fan out from the central setting. The
    // negative space around the right-hand stud is deliberately left clear.
    const mark=printing(side,5.57,-.57,top+.003,8.42,2.54,c=>{
      c.translate(-5.57,-.57)
      c.lineCap='round'
      const stroke=(d,w,ink)=>{
        c.lineWidth=w;c.strokeStyle=ink;c.stroke(new Path2D(d))
      }
      for(const [shift,ink] of [[.028,'#ece5c5ba'],[0,'#252525']]){
        c.save()
        c.translate(0,shift)
        const line=(path,w=.036)=>stroke(path,w,ink)
        line('M1.51 .34 C3.46 -.32 5.52 .17 8.56 1.22 Q8.95 1.36 9.15 1.62',.042)
        line('M5.06 .29 C5.98 .07 6.77 -.08 8.13 .065 Q8.81 .15 8.69 .63 C8.58 1.01 7.89 .99 7.96 .56 Q8.01 .3 8.26 .46')
        line('M5.84 .26 Q6.86 .13 7.82 .32')
        line('M6.29 .49 C7.59 1.43 8.43 1.21 8.83 1.98')
        line('M7.32 .82 Q7.81 1.31 7.72 1.57')
        line('M4.56 .205 Q6.21 1.04 6.89 1.11')
        line('M7.03 .18 Q7.45 .58 7.88 .56')
        line('M1.58 -.28 Q2.31 -.052 2.94 .084')
        if(sign<0)line('M2.48 -.12 Q3.53 .14 4.1 .116')
        c.restore()
      }
    },1300)
    mark.name='Bridge scroll engraving'
  }
  return {bevel,bezel,heat,steel,stone,stripe,plateTones,grain,ratchet,crown,screw,jewel,chaton,shoulders}
}
