// A two-tone street map. The library loads only when someone opens the restaurant list.
import {spots} from './spots.js';

const dark=matchMedia('(prefers-color-scheme:dark)');
function style(){
  const [land,water,park,street,avenue,name]=dark.matches
    ?['#000','#1d1d1d','#0f0f0f','#303030','#565656','#8a8a8a']
    :['#fff','#e8e8e8','#f5f5f5','#dcdcdc','#b4b4b4','#707070'];
  const line=(id,classes,color,width)=>({id,type:'line',source:'city','source-layer':'transportation',
    filter:['in',['get','class'],['literal',classes]],layout:{'line-cap':'round','line-join':'round'},
    paint:{'line-color':color,'line-width':['interpolate',['exponential',1.5],['zoom'],11,width*.3,14,width,17,width*5]}});
  const fill=(id,layer,color)=>({id,type:'fill',source:'city','source-layer':layer,paint:{'fill-color':color}});
  return {version:8,
    glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources:{city:{type:'vector',url:'https://tiles.openfreemap.org/planet'}},
    layers:[
      {id:'land',type:'background',paint:{'background-color':land}},
      fill('park','park',park),fill('water','water',water),
      line('streets',['minor','service'],street,1),
      line('avenues',['tertiary','secondary','primary','trunk','motorway'],avenue,1.3),
      {id:'names',type:'symbol',source:'city','source-layer':'transportation_name',minzoom:14,
        layout:{'text-field':['get','name'],'text-font':['Noto Sans Regular'],'text-size':12,'symbol-placement':'line'},
        paint:{'text-color':name,'text-halo-color':land,'text-halo-width':1.5}}
    ]};
}
const load=()=>new Promise((done,fail)=>{
  const script=document.createElement('script');
  script.src=new URL('./maplibre-gl.js',import.meta.url);
  script.onload=()=>done(window.maplibregl);script.onerror=fail;
  document.head.append(script);
});

export async function drawMap(box,places,onpoint){
  const lib=await load();
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const map=new lib.Map({container:box,style:style(),attributionControl:false,dragRotate:false,pitchWithRotate:false,
    touchPitch:false,maxZoom:17.5,minZoom:10,maxBounds:[[-74.2,40.58],[-73.75,40.9]],fadeDuration:0,
    bounds:box.clientWidth<500?[[-74.011,40.7185],[-73.981,40.7405]]:[[-74.012,40.7125],[-73.968,40.7655]],fitBoundsOptions:{padding:24}});
  map.touchZoomRotate.disableRotation();
  map.keyboard.disable();
  dark.addEventListener('change',()=>map.setStyle(style()));
  const pins=new Map(places.filter(p=>spots[p[0]]).map(p=>{
    // The list beside the map offers the same places to keyboards and screen readers.
    const pin=Object.assign(document.createElement('button'),{type:'button',className:'pin',tabIndex:-1});
    const name=document.createElement('span');
    name.textContent=p[1];
    pin.append(name);
    pin.onclick=e=>{e.stopPropagation();onpoint(p);};
    new lib.Marker({element:pin}).setLngLat(spots[p[0]]).addTo(map);
    return [p[0],pin];
  }));
  const point=(id,move)=>{
    for(const [key,pin] of pins) pin.classList.toggle('on',key===id);
    if(move&&spots[id]&&!map.getBounds().contains(spots[id])) map.easeTo({center:spots[id],animate:!still});
  };
  return {
    point,
    show(found){
      const ids=new Set(found.map(p=>p[0]));
      for(const [key,pin] of pins) pin.hidden=!ids.has(key);
    },
    fit(found){
      const at=found.map(p=>spots[p[0]]).filter(Boolean);
      if(!at.length) return;
      const box=at.reduce((b,c)=>b.extend(c),new lib.LngLatBounds(at[0],at[0]));
      map.fitBounds(box,{padding:50,maxZoom:15,animate:!still,duration:500});
    },
    zoom:by=>map.zoomTo(map.getZoom()+by,{animate:!still}),
    resize:()=>map.resize()
  };
}
