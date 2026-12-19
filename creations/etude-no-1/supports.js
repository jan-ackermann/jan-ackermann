import * as T from '../vendor/three.module.min.js'

// JA-01 B trial seats. Axial coordinates are in mm from the dial back.
// Draw the fitted parts and their running spaces, omitting threads and stock.
export function bore(shape,[x,y],radius){
  const hole=new T.Path()
  hole.absarc(x,y,radius,0,2*Math.PI,true)
  shape.holes.push(hole)
}

function stepped(st,parent,axis,name,pivot,body,start,lower,upper,end){
  st.turn(parent,...axis,0,[[0,start],[pivot,start],[pivot,lower],[body,lower],
    [body,upper],[pivot,upper],[pivot,end],[0,end]],st.steel,40).name=name
}

export function secondsSupport(st,parent,{S,I},heat){
  const {ring,cut,turn,makeShape,brass,ruby,polish,steel}=st
  const shape=makeShape([['M',-4.21,-10.30],['L',-4.21,-9.34],['L',-.9,-8.1],
    ['L',6.25,-6.40],['L',12,-7.30],['L',12,-8.47],['L',6.6,-8.07],
    ['L',4.61,-12.31],['L',3.43,-12.31],['L',3.06,-9.06],['L',.37,-9.58]])
  for(const pt of [[-3.60,-9.80],[4,-11.70],[11.38,-7.90]]){
    bore(shape,pt,.395)
    ring(parent,brass,...pt,.46,.53,.21,.48,.008)
    ring(parent,brass,...pt,.1775,.395,.21,.085,.004)
    turn(parent,...pt,0,[[0,.035],[.34,.035],[.37,.06],[.37,.135],
      [.20,.135],[.20,.70],[0,.70]],heat,40)
  }
  bore(shape,S,.45)
  bore(shape,I,.39)
  cut(parent,shape,.025,.195,0,brass).name='Seconds bar'
  ring(parent,ruby,...S,.1225,.45,.091,.195,.014).name='Front seconds jewel'
  ring(parent,ruby,...I,.1225,.39,.096,.195,.014)
  ring(parent,steel,...I,.6175,.09,0,1.225,.009)
  // The rear jewel is seated in a blind boss. Its tip relief ends at 0.70.
  turn(parent,...S,0,[[.45,.475],[.84,.475],[.84,.70],[.29,.70],
    [.29,.630],[.45,.630],[.45,.475]],brass).name='Seconds jewel seat'
  ring(parent,ruby,...S,.5525,.45,.091,.155,.014).name='Rear seconds jewel'
  stepped(st,parent,S,'Seconds arbor',.084,.15,-.71,.235,.460,.65)
}

const seats={P:[.37,.058],E:[.36,.057],F:[.42,.092],I:[.39,.096]}
// ExtrudeGeometry offsets each hole inward by the bevel on the side wall.
export function trainBores(shape,a,keys,bevel){
  for(const id of keys)bore(shape,a[id],seats[id][0]+bevel)
}
function jewels(st,parent,a,keys,lo,hi){
  for(const id of keys){
    const [r,hole]=seats[id]
    st.ring(parent,st.ruby,...a[id],(lo+hi)/2,r,hole,hi-lo,.012).name=id+' jewel'
  }
}
export function upperTrainSupport(st,parent,a){
  jewels(st,parent,a,'EF',3.05,3.40)
}
export function trainSupport(st,parent,wheels,regulator,main,a,bevel){
  trainBores(main,a,'PEFI',bevel)
  jewels(st,parent,a,'PEFI',.70,1.26)
  stepped(st,wheels,a.F,'Fourth arbor',.09,.14,.225,1.27,3.04,3.38)
  stepped(st,regulator,a.E,'Escape arbor',.055,.09,.82,1.27,3.04,3.38)
  stepped(st,regulator,a.P,'Pallet arbor',.055,.09,.81,1.27,2.88,2.99)
  // The offset seconds pivot sits underneath this continuous plate web.
  bore(main,a.H,1.62+bevel)
  st.ring(parent,st.brass,...a.H,.785,1.62,0,.17,0).name='Bearing web'
  st.ring(parent,st.steel,...a.H,1.32,1.62,1.40,.90,.012)
}

export function palletBridge(st,parent,P){
  const {makeShape,ring,cut,steel,polish,brass,ruby}=st
  const shape=makeShape([['M',2.67,-8.55],['L',4.15,-6.69],['L',5.17,-6.68],
    ['L',5.60,-8.70],['L',5.96,-10.34],['L',5.15,-10.52],['L',4.45,-8.25],['L',3.24,-9.20]])
  const [r,hole]=seats.P
  bore(shape,P,r)
  cut(parent,shape,2.89,.145,0,steel,polish).name='Pallet bridge'
  ring(parent,ruby,...P,2.9625,r,hole,.145,.016,brass)
  for(const pt of [[3.27,-8.58],[5.47,-10.04]]){
    ring(parent,steel,...pt,2.075,.365,0,1.63,.012,polish)
    ring(parent,steel,...pt,.615,.29,0,.17,.02,polish)
  }
}

export function balanceSupport(st,regulator,deck,upper,H,gold,stone){
  const {ring,turn,steel,polish,graphite,wire}=st
  stepped(st,regulator,H,'Balance staff',.06,.14,1.26,1.82,3.85,4.28)
  // Separate the hole jewels from the closed endstones. Each pivot has
  // 0.015 of end room. The rear setting leaves 0.190 beneath the sapphire.
  ring(deck,steel,...H,1.3525,1.40,.78,.835,.012)
  ring(deck,gold,...H,1.09,.78,.675,.31,.012)
  ring(deck,stone,...H,1.5075,.78,.066,.525,.016)
  ring(deck,stone,...H,1.09,.675,0,.31,.025).name='Lower endstone'
  ring(deck,graphite,...H,.9025,1.40,0,.065,.01)
  const setting=st.group(upper,...H)
  setting.name='Upper balance setting'
  // Keep the grained bridge and polished, stepped gold bezel of Étude E.
  turn(setting,0,0,0,[[1.40,3.93],[1.62,3.93],[1.62,4.185],[1.565,4.24,1],
    [1.40,4.24],[1.40,3.93]],[steel,polish])
  turn(setting,0,0,0,[[.78,3.93],[1.40,3.93],[1.40,4.39],[1.36,4.46,1],
    [1.27,4.46],[1.245,4.52,2],[1.15,4.52,2],[1.12,4.57,1],
    [.99,4.605,3],[.81,4.605,3],[.755,4.55,1],[.675,4.55,2],
    [.675,4.295],[.78,4.295],[.78,3.93]],[steel,polish,graphite,gold])
  ring(setting,stone,0,0,4.1125,.78,.066,.365,.015)
  turn(setting,0,0,0,[[0,4.295],[.675,4.295],[.675,4.54],[.62,4.59],
    [.45,4.605],[0,4.605]],stone).name='Upper endstone'
  for(const sign of [-1,1]){
    const clip=st.group(setting,0,0,4.6375)
    clip.rotation.z=sign*Math.PI/2
    wire(clip,[[.71,.64,0],[.78,.23,0],[.59,0,0],[.78,-.23,0],[.71,-.64,0]],.0325,gold)
  }
}
