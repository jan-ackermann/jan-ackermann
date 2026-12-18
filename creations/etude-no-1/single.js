// Study E. Viewed from the back, +Y points to twelve. Distances in mm.
// A dial-side idler connects the fourth wheel to the hand at six.
export function singleLayout(cal){
  const {PI,cos,sin,hypot,acos,atan2,sqrt}=Math
  const at=([x,y],d,t)=>[x+d*cos(t),y+d*sin(t)]
  const deg=PI/180,r=cal.regulator
  const C=[0,0],H=[0,-8.61]
  const B=at(C,cal.pairs[0].d,146*deg)
  const W=[B[0]-sqrt(cal.pairs[6].d**2-(B[1]-cal.W.y)**2),cal.W.y]
  const P=at(H,r.leverBalance,16*deg),E=at(P,r.escapeLever,16*deg)
  const F=at(E,r.fourthEscape,52*deg)
  // Intersect the centre and fourth wheel pitch-distance circles.
  const d=hypot(...F),t=cal.pairs[1].d,u=cal.pairs[2].d
  const D=at(C,t,atan2(F[1],F[0])+acos((d*d+t*t-u*u)/(2*d*t)))
  const S=[cal.F.x,-cal.F.y],M=[cal.M.x,-cal.M.y]
  const delta=[S[0]-F[0],S[1]-F[1]],span=hypot(...delta)
  const reach=(44+64)*.12/2
  const I=at([(S[0]+F[0])/2,(S[1]+F[1])/2],sqrt(reach**2-(span/2)**2),
    atan2(delta[1],delta[0])+PI/2)
  // A coaxial transfer on W brings the winding input below the barrel.
  const R=[W[0]-sqrt((40*.11)**2-W[1]**2),0]
  const K=[M[0]-(30+45)*.11/2,0]
  return {B,C,D,F,E,P,H,W,M,S,I,R,K}
}

// The JA-01 B fourth-to-escape trial uses centred phase. The other pairs
// retain the original 03 flank allowance.
export function drivenAngle(pair,from,to){
  const line=Math.atan2(to[1]-from[1],to[0]-from[0])
  const allowance=pair.isCycloid?0:pair.offset-pair.baseOffset
  return line+Math.PI-(Math.PI-pair.a.n*line)/pair.b.n-allowance
}
