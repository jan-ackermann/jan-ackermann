// JA-01 B. Geometry shared by the rendered lever and the motion calculation.
// Trial dimensions in mm, with a circular impulse pin and sharp horn corners.
// This prescribes contact at the roller only. The pallets do not drive the train.
export function leverTrial({leverBalance:span,jewelOrbit:orbit,jewelRadius:pin}){
  const rad=Math.PI/180,bank=6*rad
  const slot=.14,horn=3.94,neck=.13,stop=.10,bankX=1.20
  const bankY=(neck+stop+bankX*Math.sin(bank))/Math.cos(bank)
  const edge=[[3.57,-slot],[horn,-slot],[horn,-.295],[3.78,-.34],[3.14,-neck],
    [.55,-neck],[.19,-.34],[-.28,-1.72],[-.69,-1.72],[-.24,-.19]]
  const outline=edge.concat(edge.slice().reverse().map(([x,y])=>[x,-y]))
  const corner=Math.hypot(horn,slot),cornerAngle=Math.atan2(slot,horn)
  function contact(theta,side){
    const x=span-orbit*Math.cos(theta),y=-orbit*Math.sin(theta)
    const r=Math.hypot(x,y),gap=slot-pin
    // Beyond the end of the flat wall, use circle/corner tangency.
    const delta=r*r-gap*gap<=horn*horn?Math.asin(gap/r):
      cornerAngle-Math.acos((r*r+corner*corner-pin*pin)/(2*r*corner))
    return Math.atan2(y,x)+side*delta
  }
  // Solve once for the point at which the pin first touches the banked fork.
  let lo=0,hi=25*rad
  for(let i=0;i<44;i++){
    const mid=(lo+hi)/2
    if(contact(-mid,1)>bank)hi=mid
    else lo=mid
  }
  const limit=(lo+hi)/2
  function angle(balance,direction){
    if(Math.abs(balance)>=limit)return -Math.sign(balance)*bank
    // Mirror the same crossing on the return stroke. Transfer between faces
    // from -18 to -15 degrees as in the CAD trial, without inferring torque.
    const theta=balance*direction
    const transfer=Math.max(0,Math.min(1,(theta+18*rad)/(3*rad)))
    return direction*contact(theta,1-2*transfer)
  }
  return {outline,stop,bankX,bankY,bank,limit,angle}
}
