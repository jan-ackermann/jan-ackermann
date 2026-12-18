import * as T from '../vendor/three.module.min.js'
import {bore} from './supports.js'

// Outlines for the dial inscription, with a common cap height of 100.
// Keep the hairlines, flared serifs and letter spacing independent of the
// fonts installed on the machine displaying the watch.
function romanName(c,text,width,spacing,y){
  const letters={
    J:[45,'M5 0H45V4Q32 4 32 9V76Q32 105 8 105Q-1 105 -1 97Q-1 91 5 91C14 91 9 101 15 100Q19 99 19 82V9Q19 4 5 4Z'],
    A:[88,'M0 100V96Q9 96 13 86L46 -2H50L82 91Q84 96 91 96V100H55V96Q70 96 66 87L59 67H26L19 87Q16 96 31 96V100Z M28 61H57L43 21Z'],
    N:[92,'M1 100V96Q14 96 14 86V12Q9 4 0 4V0H24L77 76V14Q77 4 63 4V0H94V4Q83 4 83 14V102H79L20 19V86Q20 96 34 96V100Z'],
    C:[85,'M81 27H76C73 11 62 3 47 3C26 3 17 23 17 49C17 78 30 97 50 97Q73 97 81 73H86Q78 102 48 102C19 102 2 80 2 51C2 22 20 -2 49 -2C65 -2 73 7 76 0H80Z'],
    K:[92,'M0 0H38V4Q25 4 25 10V51L65 11Q73 4 57 4V0H90V4Q82 4 74 11L41 43L80 91Q85 96 94 96V100H55V96Q68 96 62 89L32 52L25 59V90Q25 96 38 96V100H0V96Q12 96 12 90V10Q12 4 0 4Z'],
    E:[76,'M0 0H72L73 22H69Q67 5 53 5H25V46H46Q56 46 56 34H61V64H56Q56 51 46 51H25V89Q25 95 32 95H53Q67 95 73 76H77L72 100H0V96Q12 96 12 90V10Q12 4 0 4Z'],
    R:[87,'M0 0H42C86 0 86 44 51 51C65 56 71 94 90 97V101C61 104 59 86 43 61Q39 54 25 54V90Q25 96 38 96V100H0V96Q12 96 12 90V10Q12 4 0 4Z M25 5V49H34C69 49 68 5 39 5Z'],
    M:[112,'M0 100V96Q12 96 12 86V11Q12 4 0 4V0H27L58 78L88 0H112V4Q100 4 100 11V90Q100 96 112 96V100H74V96Q87 96 87 90V16L54 101H50L18 17V86Q18 96 31 96V100Z'],
    ' ':[32,'']
  }
  const glyphs=Array.from(text,ch=>letters[ch])
  const length=glyphs.reduce((sum,[w])=>sum+w+spacing,-spacing)
  const scale=width/length
  c.save()
  c.translate(-width/2,y-50*scale)
  c.scale(scale,scale)
  for(const [w,d] of glyphs){
    if(d)c.fill(new Path2D(d),'evenodd')
    c.translate(w+spacing,0)
  }
  c.restore()
}

// Reuse the pen signature and blued leaf outlines from Étude 02.
// The dial-side datum is zero. Positive local Z points out through the dial.
export function buildDialE(st,rotor,engine){
  const {group,ring,cut,metal,printing,polish,steel,graphite,crystal,turn,rose}=st
  const {PI,cos,sin}=Math,tau=2*PI
  const dial=group(rotor)
  dial.rotation.y=PI
  const navy=metal(0x132e54),silver=metal(0xeeeae0,10),ink='#172335'
  const sy=engine.a.S[1]
  const blank=new T.Shape()
  blank.absarc(0,0,17.81,0,tau)
  bore(blank,[0,0],.60)
  bore(blank,[0,sy],.23)
  cut(dial,blank,0,.40,0,silver,polish).name='Dial blank'
  ring(dial,polish,0,0,.405,11.19,11.05,.02,.005)
  ring(dial,metal(0xe9e6de,7),0,0,.411,17.35,15.46,.025,.01)
  ring(dial,polish,0,sy,.428,4.90,4.74,.096,.026)
  ring(dial,metal(0xe4e0d7,7),0,sy,.438,4.75,.23,.042,.01)
  // JA-01 B, in dial-facing coordinates. The locator enters the case
  // groove, the dial sits under the shoulder and the crystal has its own seat.
  turn(dial,0,0,0,[[17.94,.26],[18.10,.26],[18.10,.12],[18.60,.12],[18.60,.26],
    [19.21,.26],[19.21,.93],[18.89,1.19],[18.81,1.22,1],[18.81,1.67],
    [18.30,2.13],[17.43,2.13,1],[17.32,2.02],[17.32,1.68,2],[16.97,1.68,2],
    [16.97,1.49],[17.18,1.28],[17.18,.48,2],[17.94,.48],[17.94,.26]],
    [polish,steel,graphite],256).name='Stepped bezel'
  ring(dial,graphite,0,0,.44,17.70,17.38,.08,.005)
  turn(dial,0,0,0,[[0,1.75],[17.2,1.75],[17.2,2.59],[16.9,2.80],[0,2.80]],
    crystal,256).name='Front crystal'

function circle(c,r,width){
  c.lineWidth=width
  c.beginPath()
  c.arc(0,0,r,0,tau)
  c.stroke()
}
function track(c,r,length,width,rail=false){
  if(rail){
    circle(c,r+width*.5,width*.65)
    circle(c,r-length,width*.6)
  }
  for(let i=0;i<60;i++){
    const w=i%5?width:width*1.8
    c.fillRect(-w*.5,-r,w,i%5||rail?length:length*1.52)
    c.rotate(tau/60)
  }
}
  printing(dial,0,0,.446,35,35,c=>{
    c.scale(6.24,6.24)
    c.fillStyle=c.strokeStyle=ink
    // Keep the full minute rail visible under the narrower crystal lip.
    track(c,2.631,.136,.013,true)
    c.font='italic .503px Georgia'
    for(let j=0;j<12;j++){
      const a=tau*j/12
      if(j!==6)c.fillText(String(j||12),2.184*sin(a),-2.184*cos(a)+.012)
      c.beginPath();c.arc(2.558*sin(a),-2.558*cos(a),.036,0,tau);c.fill()
    }
  },3072)
function scriptName(c){
  c.scale(.00302,.00312)
  c.translate(-323,24)
  c.transform(1,0,-.32,1,0,0)
  c.lineWidth=2.85
  c.lineCap=c.lineJoin='round'
  const hair=d=>c.stroke(new Path2D(d))
  const shade=d=>c.fill(new Path2D(d))
  const next=x=>c.translate(x,0)
  function a(){
    hair('M30 -31 C25 -49 1 -35 1 -12 C1 12 28 -4 32 -38 M35 -10 Q36 13 48 -21')
    shade('M20 -39 C-2 -39 -8 1 8 1 C0 -4 8 -34 20 -39 M30 -38 L38 -40 L38 -11 Q38 0 42 -4 Q30 8 30 -10Z')
    next(48)
  }
  function arches(count,terminal=false){
    hair('M0 -21 Q9 -47 9 -33')
    for(let i=0;i<count;i++){
      shade('M4 -32 Q5 -40 9 -39 Q12 -38 12 -32 L12 0 L4 1Z')
      hair('M10 -7 C17 -42 36 -49 36 -31')
      next(28)
    }
    shade('M2 -40 C13 -41 12 -32 12 -25 L12 -10 Q12 1 18 -6 Q4 9 4 -9 L4 -29 Q4 -39 2 -40')
    hair(terminal?'M9 -9 C10 8 23 -3 30 -16':'M9 -9 Q12 11 21 -21')
    next(21)
  }
  // Jan
  hair('M5 -43 C-12 -37 -9 -72 26 -72 Q45 -72 53 -77 M36 -63 Q37 26 11 26 C-16 26 3 -8 46 -21')
  shade('M40 -75 C37 -47 51 14 15 26 C36 17 32 -30 32 -70Z')
  next(46)
  a()
  arches(1)
  next(54)
  // A, c, k, e, r
  hair('M-20 -9 C-24 7 -6 3 5 -15 L39 -73 M0 -22 Q20 -29 51 -24 M49 -10 Q54 13 65 -21')
  shade('M38 -72 L41 -74 L53 -11 Q55 1 60 -6 Q48 9 45 -9 L36 -65Z')
  next(65)
  hair('M25 -29 C34 -48 2 -41 2 -13 C2 9 25 2 39 -21')
  shade('M20 -40 C-2 -37 -9 2 12 1 C2 -2 7 -33 20 -40 M28 -34 Q26 -24 20 -28 Q17 -34 28 -34')
  next(39)
  hair('M0 -21 C19 -45 31 -74 20 -74 Q8 -74 8 -43 M9 -7 C18 -40 38 -46 35 -34 Q34 -23 16 -19 M31 -12 Q34 13 46 -21')
  shade('M21 -75 Q12 -72 12 -43 L12 0 L4 1 L4 -39 Q4 -75 21 -75 M16 -19 C42 -26 30 1 39 -5 C26 10 30 -19 16 -19')
  next(46)
  hair('M4 -15 C31 -27 27 -48 12 -36 C-10 -18 2 24 37 -21')
  shade('M16 -40 C-3 -34 -7 1 10 1 C1 -4 9 -35 16 -40')
  next(37)
  hair('M0 -21 C5 -30 14 -44 9 -44 C2 -44 -2 -28 25 -33 M21 -11 Q24 14 42 -21')
  shade('M25 -35 C18 -22 13 7 29 -2 Q19 -2 33 -36Z')
  next(42)
  arches(2)
  a()
  arches(1)
  arches(1,true)
}


  const nameSeat=group(dial,0,7.22,.447)
  const names=[
    {label:'Roman',paint:c=>romanName(c,'JAN ACKERMANN',11.68,15,0)},
    {label:'Two lines',paint(c){
      romanName(c,'JAN',2.87,50,-.82)
      romanName(c,'ACKERMANN',9.9,17,.50)
    }},
    {label:'Cartouche',border:[[-5.34,-1.10],[5.34,-1.10],[5.84,-.60],[5.84,.60],
      [5.34,1.10],[-5.34,1.10],[-5.84,.60],[-5.84,-.60]],paint(c){
      c.scale(5.02,5.02)
      scriptName(c)
    }},
    {label:'Original',paint(c){
      c.scale(6.24,6.24)
      scriptName(c)
    }}
  ]
  for(const option of names){
    const mark=option.node=group(nameSeat)
    mark.name=option.label+' inscription'
    if(option.border){
      // A slim silver reserve with clipped ends, just above the engine turning.
      cut(mark,option.border.map(([x,y],i)=>[i?'L':'M',x,y]),
        -.028,.052,.034,metal(0xe9e6de,7),metal(0xe2dfd6,21))
    }
    printing(mark,0,0,option.border?.065:0,14,3.2,c=>{
      c.fillStyle=c.strokeStyle=ink
      option.paint(c)
    },1792)
  }
  printing(dial,0,sy,.48,9.52,9.52,c=>{
    c.scale(6.24,6.24)
    c.fillStyle=c.strokeStyle=ink
    track(c,.694,.052,.011)
    c.font='.134px Georgia'
    for(let j=0;j<4;j++)c.fillText(String(j*15||60),.506*sin(j*PI/2),-.506*cos(j*PI/2))
  },1024)
  function leaf(len,w,z){
    const g=group(dial,0,0,z)
    cut(g,[['M',0,-1.12],['Q',-w,.16,-w*.45,len*.23],
      ['C',-w*.57,len*.47,-w*1.32,len*.54,0,len],
      ['C',w*1.32,len*.54,w*.57,len*.47,w*.45,len*.23],['Q',w,.16,0,-1.12]],
      -.052,.104,.024,navy,polish)
    ring(g,navy,0,0,0,.72,0,.20,.035,polish)
    return g
  }
  const hour=leaf(9.65,.565,1),minute=leaf(14.9,.355,1.32)
  ring(dial,rose,0,0,1.459,.35,0,.072,.02)
  ring(dial,navy,0,0,1.50,.186)
  const seconds=group(dial,0,sy,.62)
  seconds.name='Small seconds hand'
  // Each outline uses the same arbor. Keep the open tail clear of the
  // quarter labels, and place each point inside the outer seconds scale.
  const hands=[
    {label:'Ring',path:[['M',-.069,-.97],['L',-.079,.26],['L',-.021,4.23],
      ['L',.021,4.23],['L',.079,.26],['L',.069,-.97]],tail:[-1.35,.422,.255]},
    {label:'Leaf',path:[['M',0,-1.55],['C',-.26,-1.14,-.075,-.84,-.069,-.26],
      ['C',-.054,1.15,-.36,1.72,0,4.24],['C',.36,1.72,.054,1.15,.069,-.26],
      ['C',.075,-.84,.26,-1.14,0,-1.55]]},
    {label:'Lance',path:[['M',0,-1.59],['L',-.187,-1.08],['L',-.069,-.57],
      ['L',-.056,2.1],['L',-.19,2.53],['L',0,4.23],['L',.19,2.53],
      ['L',.056,2.1],['L',.069,-.57],['L',.187,-1.08]]},
    {label:'Original',path:[['M',-.085,-1.12],['L',.085,-1.12],['L',.03,4.18],['L',-.03,4.18]]}
  ]
  for(const [i,option] of hands.entries()){
    const hand=option.node=group(seconds)
    hand.name=option.label+' seconds'
    const shape=st.makeShape(option.path)
    cut(hand,shape,-.034,.068,.01,navy,navy)
    if(option.tail){
      const [y,r,hole]=option.tail
      ring(hand,navy,0,y,0,r,hole,.088,.016,polish)
    }
    const hub=i===3?.33:.275,pin=i===3?.16:.115
    ring(hand,navy,0,0,.008,hub,0,.14,.032,polish)
    ring(hand,rose,0,0,.096,pin)
    option.paint=c=>{
      c.rotate(PI/2)
      c.beginPath()
      for(const [x,y] of shape.getPoints(30))c.lineTo(-x,-y)
      c.fill()
      if(option.tail){
        const [y,r,hole]=option.tail
        c.beginPath();c.arc(0,-y,r,0,tau);c.arc(0,-y,hole,0,tau);c.fill('evenodd')
      }
      c.beginPath();c.arc(0,0,hub,0,tau);c.fill()
      c.fillStyle='#cb9457'
      c.beginPath();c.arc(0,0,pin,0,tau);c.fill()
    }
  }
  function select(options,index){
    options.forEach((item,i)=>item.node.visible=i===index)
  }
  select(names,0)
  select(hands,0)
  return {dial,names,hands,nameSeat,seconds,select,pose(u){
    hour.rotation.z=-tau*u.hands[0]
    minute.rotation.z=-tau*u.hands[1]
    seconds.rotation.z=-tau*u.hands[2]
  }}
}
