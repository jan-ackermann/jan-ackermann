import * as T from '../vendor/three.module.min.js'

// Layout in millimetres along the staff axis, with the dial at the bottom.
// The two case mounts live in scene units, the others in the movement frame.
export function inspection(st,watch){
  const layers=[
    {title:'Exhibition back',part:st.caseback,travel:39,z:5,size:39},
    {title:'Bridges & winding',part:watch.upper,travel:27,z:3.4,size:34},
    {title:'Balance & escapement',part:watch.regulator,travel:17,x:2.1,y:-8.6,z:2.7,size:21},
    {title:'Barrel & gear train',part:watch.wheels,travel:6,y:2.2,z:2,size:32},
    {title:'Mainplate',part:watch.deck,travel:-4,z:1,size:34},
    {title:'Dial-side works',part:watch.works.lower,travel:-14,x:-3.4,y:-3.4,z:.5,size:35,front:true},
    {title:'Case & crown',part:st.back,travel:-28,z:2,size:47},
    {title:'Dial & hands',part:watch.works.face.dial,travel:-41,z:-1,size:39,front:true}
  ]
  for(const layer of layers){
    layer.home=layer.part.position.z
    layer.offset=layer.travel*(layer.part.parent===st.root?st.scale:1)
    layer.centre=new T.Vector3(layer.x??0,layer.y??0,layer.z+layer.travel)
      .multiplyScalar(st.scale)
    layer.centre.z+=st.datum
  }

  function pose(spread,focus){
    st.exterior.separate(Math.min(1,spread*2.5))
    for(const layer of layers){
      layer.part.position.z=layer.home+layer.offset*spread
      layer.part.visible=!focus||focus===layer
    }
  }

  // Only pick visible solids, so a click through sapphire can reach a gear.
  const ray=new T.Raycaster()
  function pick(camera,x,y){
    ray.setFromCamera({x,y},camera)
    let nearest=Infinity,selected=null
    const hits=[]
    for(const layer of layers){
      layer.part.traverseVisible(o=>{
        if(!o.isMesh||o.material.transparent) return
        hits.length=0
        ray.intersectObject(o,false,hits)
        if(hits.length&&hits[0].distance<nearest){
          selected=layer
          nearest=hits[0].distance
        }
      })
    }
    return selected
  }
  return {layers,pose,pick}
}
