import * as T from 'three';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
const $=id=>document.getElementById(id);
const renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
const scene=new T.Scene(), camera=new T.PerspectiveCamera(49,1,.1,720);
scene.background=new T.Color(0xe1a893);scene.fog=new T.FogExp2(0xd3a79e,.0105);
const landscapeManager=new T.LoadingManager();
landscapeManager.onLoad=()=>{document.body.dataset.scenery='ready';enableStart()};
const landscapeLoader=new T.TextureLoader(landscapeManager);
const paintedSky=landscapeLoader.load('./assets/market-sunset.webp');
paintedSky.colorSpace=T.SRGBColorSpace;paintedSky.wrapS=T.MirroredRepeatWrapping;
const skyProjection=`vec2 skyUV(vec3 d){
 return vec2(.61+atan(-d.x,d.z)*.63662,clamp(.105+asin(clamp(d.y,-1.,1.))*2.15,0.002,.998));
}`;
const skyDome=new T.Mesh(new T.SphereGeometry(110,48,24),new T.ShaderMaterial({
 uniforms:{paint:{value:paintedSky}},side:T.BackSide,depthTest:false,depthWrite:false,
 vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D paint;varying vec3 ray;${skyProjection}
 void main(){gl_FragColor=texture2D(paint,skyUV(normalize(ray)));
 #include <colorspace_fragment>
 }`
}));
skyDome.renderOrder=-100;skyDome.frustumCulled=false;scene.add(skyDome);
scene.add(new T.HemisphereLight(0xffecdd,0xada1b8,1.9));
const sun=new T.DirectionalLight(0xffddae,2.25);sun.position.set(-24,21,19);scene.add(sun);
const geo={box:new T.BoxGeometry(),ball:new T.SphereGeometry(.5,12,9),cyl:new T.CylinderGeometry(.5,.5,1,12),cone:new T.ConeGeometry(.5,1,12),robe:new T.CylinderGeometry(.31,.5,1,10),ring:new T.TorusGeometry(.43,.075,6,18)};
const batches=new Map(),mats=new Map();
function group(parent=scene){let o=new T.Group();parent.add(o);return o}
function part(shape,color,x,y,z,sx,sy,sz,parent,rx=0,ry=0,rz=0){
 const key=shape+color;if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.88}));
 const o=parent?new T.Mesh(geo[shape],mats.get(color)):new T.Object3D();
 o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);
 if(parent)parent.add(o);else{if(!batches.has(key))batches.set(key,{geo:geo[shape],mat:mats.get(color),list:[]});o.updateMatrix();batches.get(key).list.push(o.matrix)}
 return o;
}
function box(...args){return part('box',...args)}
function oval(...args){return part('ball',...args)}
const timber=0x55352e,red=0xa84232,roof=0x28424d,teal=0x307068,paper=0xf3cf97,gold=0xe7a541;
let seed=122;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const words=['米','酒','茶','布','藥','魚'],labels=new Map();
function label(word,bg,fg,x,y,z,width,height,angle=0){
 const key=[word,bg,fg].join('/');if(!labels.has(key)){const c=document.createElement('canvas');c.width=256;c.height=256;const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,256,256);ctx.strokeStyle=fg;ctx.lineWidth=6;ctx.strokeRect(10,10,236,236);ctx.fillStyle=fg;ctx.font='bold 168px "Batang",serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(word,128,132);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;labels.set(key,new T.MeshBasicMaterial({map,side:T.DoubleSide}))}
 const o=new T.Mesh(new T.PlaneGeometry(width,height),labels.get(key));o.position.set(x,y,z);o.rotation.y=angle;scene.add(o);return o;
}
function roofline(x,y,z,w,d){
 // Curved tiled roof slopes, flaring at all four corners.
 const verts=[],idx=[];for(const side of [-1,1]){const start=verts.length/3;
 for(let i=0;i<=8;i++)for(let j=0;j<=4;j++){const u=i/4-1,v=j/4;verts.push(x+u*w*.5*(.83+.17*v),y+(1-v)*(1-v)*1.55+Math.pow(Math.abs(u),4)*(.22+.42*v),z+side*v*d/2)}
 for(let i=0;i<8;i++)for(let j=0;j<4;j++){let a=start+i*5+j;idx.push(a,a+1,a+5,a+1,a+6,a+5)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();
 const m=new T.Mesh(g,new T.MeshStandardMaterial({color:roof,side:T.DoubleSide,flatShading:true}));scene.add(m);
 box(0x40585a,x,y+1.55,z,w*.85,.17,.2);
 for(const s of [-1,1])for(let i=-4;i<=4;i++){const u=i/4;box(0x456169,x+u*w*.50,y+Math.pow(Math.abs(u),4)*.55+.02,z+s*(d*.49),w*.116,.12,.19,undefined,0,0,u*u*u*.23)}
}
function lamp(x,y,z){
 box(timber,x,y+.73,z,.035,.72,.035);oval(0xffab51,x,y,z,.55,.7,.55);for(const v of [-1,1])part('cyl',red,x,y+v*.32,z,.30,.08,.30);
 for(const v of [-.15,.15])part('cyl',0xf19848,x,y+v,z,.51,.025,.51);
 box(gold,x,y-.48,z,.07,.32,.07);
}
function gate(z){
 for(const s of [-1,1]){box(0x8d796a,s*5.18,1.8,z,1.65,3.6,2.5);box(red,s*5.0,4.65,z,.65,2.7,.65);lamp(s*4.9,4.42,z-.45)}
 box(red,0,5.3,z,11.5,.63,1);box(teal,0,5.8,z,12.0,.42,2.3);roofline(0,6,z,13.4,4.7);
 label('門','#223c3c','#edc57c',0,5.34,z-.52,1.3,.85,Math.PI);
}
const finish=302;
const laneWidth=2.85;
const earthMap=landscapeLoader.load('./assets/market-earth.webp');
earthMap.colorSpace=T.SRGBColorSpace;earthMap.wrapS=earthMap.wrapT=T.MirroredRepeatWrapping;
earthMap.repeat.set(6.6,132);earthMap.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
const earth=new T.MeshStandardMaterial({map:earthMap,color:0xffecdb,roughness:.88});
earth.onBeforeCompile=shader=>{
 shader.uniforms.paintSky={value:paintedSky};
 shader.vertexShader='varying vec3 roadAt;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
  '#include <worldpos_vertex>\nroadAt=(modelMatrix*vec4(transformed,1.)).xyz;');
 shader.fragmentShader='uniform sampler2D paintSky;varying vec3 roadAt;\n'+skyProjection+'\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  vec2 p=roadAt.xz;
  float rut=abs(mod(p.x+1.425,2.85)-1.425);
  float grooves=1.-smoothstep(.05,.19,abs(rut-.77+.04*sin(.83*p.y)));
  float wetField=sin(p.x*3.0+.31*p.y)+.80*sin(p.y*.76-p.x*1.9)+.47*sin(6.2*p.x+.53*p.y)+.24*sin(p.y*3.9+p.x*7.3);
  float water=smoothstep(.98,1.43,wetField+.55*grooves);
  vec3 incident=normalize(roadAt-cameraPosition);
  vec3 puddleNormal=normalize(vec3(.026*sin(.97*p.y+3.*p.x),1.,.019*sin(6.2*p.y+.7*p.x)));
  vec3 bounce=reflect(incident,puddleNormal);
  vec3 reflection=texture2D(paintSky,skyUV(bounce)).rgb;
  float fresnel=pow(1.-abs(incident.y),2.);
  outgoingLight*=1.-.15*grooves;
  outgoingLight*=1.-.18*smoothstep(3.3,6.6,abs(p.x)+.45*sin(.8*p.y));
  outgoingLight=mix(outgoingLight,reflection*(.62+.22*fresnel),water*(.15+.34*fresnel));
  #include <opaque_fragment>`);
};
const street=new T.Mesh(new T.PlaneGeometry(48,960),earth);
street.rotation.x=-Math.PI/2;street.position.set(0,-.025,380);scene.add(street);
// Coordinates in the matching 1536 × 1024 architectural paintings. Each surface
// has its own projection so the ends, eaves and facade change with the viewpoint.
function shopGeometry(){
 const pos=[],uv=[];
 function point(world,pixel){pos.push(...world);uv.push(pixel[0]/1536,1-pixel[1]/1024)}
 function quad(world,pixels){for(const i of [0,1,2,0,2,3])point(world[i],pixels[i])}
 const front=[[145,842],[1182,862],[1171,481],[158,501]];
 const wall=[[1208,851],[1388,808],[1386,453],[1207,481]];
 for(const sign of [-1,1]){
  quad([[-3,0,sign*1.8],[3,0,sign*1.8],[3,2.68,sign*1.8],[-3,2.68,sign*1.8]],sign===1?front:wall);
  quad([[sign*3,0,1.8],[sign*3,0,-1.8],[sign*3,2.68,-1.8],[sign*3,2.68,1.8]],wall);
  for(const [w,p] of [[[sign*3,2.65,2.0],[1216,441]],[[sign*3,2.65,-2.0],[1462,438]],[[sign*3,4.18,0],[1366,192]]])point(w,p);
  function tile(i,j){
   const u=i/20,v=j/7,edge=Math.pow(Math.abs(2*u-1),4);
   const fromX=368+974*u,fromY=183-65*u+71*4*u*(1-u);
   const toX=46+1130*u,toY=446-42*u+26*4*u*(1-u);
   return [[(u-.5)*(6.8+.48*v),2.72+1.43*(1-v)**1.7+edge*(.29+.11*v),sign*v*2.28],
    [fromX*(1-v)+toX*v,fromY*(1-v)+toY*v+.10*(toY-fromY)*v*(1-v)]];
  }
  for(let i=0;i<20;i++)for(let j=0;j<7;j++){
   const corners=[tile(i,j),tile(i+1,j),tile(i+1,j+1),tile(i,j+1)];
   quad(corners.map(c=>c[0]),corners.map(c=>c[1]));
  }
  for(let i=0;i<20;i++){
   const [a,ta]=tile(i,7),[b,tb]=tile(i+1,7);
   quad([a,b,[b[0],b[1]-.17,b[2]],[a[0],a[1]-.17,a[2]]],[ta,tb,[tb[0],tb[1]+28],[ta[0],ta[1]+28]]);
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
}
const shopForm=shopGeometry();
const storefronts=['./assets/dye-shop.webp','./assets/book-shop.webp'].map((path)=>{
 const map=landscapeLoader.load(path);map.colorSpace=T.SRGBColorSpace;
 map.anisotropy=earthMap.anisotropy;
 return new T.MeshBasicMaterial({map,side:T.DoubleSide,color:0xfff3e7});
});
for(const s of [-1,1]){
 for(let k=-52;k<331;k+=2)box(k%4===0?0xe8bc70:0x934c39,s*4.67,.035,k,.40,.15,2.0);
 for(let row=-5;row<41;row++){
 const z=row*8-8+(s===1?1.4:0),x=s*(9.35+rand()*.38),y=2.85+rand()*.8;
 const slot=((row+(s>0?4:0))%9+9)%9;
 const streetStall=slot===1||slot===3||slot===4||slot===7;
 const house=new T.Mesh(shopForm,storefronts[[1,2,4,6,8].includes(slot)?1:0]);
 house.position.set(s*((streetStall?9.8:8.35)+.28*Math.cos(row)),0,z);
 house.rotation.y=-s*(Math.PI/2+(streetStall?.12:.34)+.13*Math.sin(row*1.7));
 house.scale.set(.97+.05*Math.cos(row),1+.09*Math.sin(row*2),1);
 scene.add(house);
 if(!streetStall)continue;
 const stall=x-s*2.85,cloth=[red,teal,0xc69631][(Math.floor(row/8)+(s+1)/2+3)%3];
 box(cloth,stall,2.5,z,2.5,.13,4.95,undefined,0,0,-s*.16);
 for(let k=-3;k<=3;k++)box(k%2===0?cloth:0xe7bb85,stall-s*1.17,2.14,z+k*.66,.13,.51,.66);
 for(const t of [-1,1])box(timber,stall-s*1.08,1.15,z+t*2.33,.09,2.3,.09);
 box(timber,stall,.76,z,1.5,.22,4.2);for(let k=-2;k<=2;k++){part('robe',0xb47c49,stall,1,z+k*.73,.62,.32,.66);oval([0xdd8939,0xc25639,0x54794f][((row+k+3)%3+3)%3],stall,1.19,z+k*.73,.5,.38,.53)}
 lamp(stall-s*1.3,2.02,z-2.15);
 if(row%2===0)label(words[(row/2+6)%6|0],'#edd19d','#743d32',stall-s*.35,2.91,z-2.53,.84,1.12,Math.PI);
 }
}
gate(finish);
label('穀','#24483d','#ffe298',0,5.37,finish-.59,1.7,.97,Math.PI);
for(const {geo:g,mat,list} of batches.values()){const o=new T.InstancedMesh(g,mat,list.length);list.forEach((mx,i)=>o.setMatrixAt(i,mx));scene.add(o)}

const shade=document.createElement('canvas');shade.width=shade.height=64;
const shadeCtx=shade.getContext('2d'),fade=shadeCtx.createRadialGradient(32,32,1,32,32,31);
fade.addColorStop(0,'rgba(54,34,52,.42)');fade.addColorStop(.55,'rgba(54,34,52,.26)');fade.addColorStop(1,'rgba(54,34,52,0)');
shadeCtx.fillStyle=fade;shadeCtx.fillRect(0,0,64,64);
const shadeMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
const shadePlane=new T.PlaneGeometry();
function shadow(parent,w,d){
 const o=new T.Mesh(shadePlane,shadeMat);o.rotation.x=-Math.PI/2;o.scale.set(w*1.35,d*1.45,1);o.position.set(.12,.012,-.06);parent.add(o);return o;
}
function person(role,color){
 const root=group(),body=group(root);shadow(root,.92,.66);const guard=role==='guard',hero=role==='hero';const black=0x302d35;
 const legs=[],arms=[];for(const s of [-1,1]){
 const leg=group(body);leg.position.set(s*.17,.77,0);part('robe',0x454558,0,-.27,0,.29,.56,.3,leg);oval(black,0,-.53,.055,.3,.18,.46,leg);legs.push(leg);
 const arm=group(body);arm.position.set(s*.33,1.47,0);part('robe',color,0,-.23,0,.32,.48,.34,arm);oval(0xcd996e,0,-.49,0,.19,.2,.2,arm);arms.push(arm)}
 part('robe',color,0,1.08,0,.88,.81,.64,body);box(hero?red:0x57434b,0,.98,0,.64,.12,.52,body);
 box(0xeacba3,-.05,1.38,.20,.09,.42,.12,body,0,0,-.56);
 oval(0xe4ae81,0,1.76,0,.48,.51,.43,body);oval(black,0,1.9,-.03,.49,.32,.45,body);
 for(const s of [-1,1]){oval(black,s*.094,1.78,.199,.043,.037,.024,body);box(black,s*.093,1.82,.188,.079,.018,.025,body,0,0,s*.13)}
 if(guard||hero){part('cyl',black,0,1.99,0,.85,.06,.85,body);part('robe',black,0,2.15,0,.46,.32,.46,body);if(guard){part('cyl',red,0,2.04,0,.47,.08,.47,body);oval(red,.18,2.28,0,.14,.36,.15,body)}}
 else oval(black,0,2.03,0,.21,.21,.21,body);
 if(hero){box(red,0,1.54,-.01,.52,.15,.43,body);box(red,-.19,1.26,-.32,.22,.81,.09,body,-.55,0,-.14)}
 if(guard)box(0xa17948,.41,1.27,.08,.07,2.65,.07,body,-.16);
 return {root,body,legs,arms};
}
function animatePerson(p,t,run){if(p.cast){
 const wave=Math.sin(t)*run;
 p.cast.position.y=Math.abs(wave)*.085;
 for(const m of p.animated){m.morphTargetInfluences[0]=Math.max(0,-wave);m.morphTargetInfluences[1]=Math.max(0,wave)}
 return;
}p.body.position.y=Math.abs(Math.sin(t))*.065*run;for(let i=0;i<2;i++){const wave=Math.sin(t+i*Math.PI);p.legs[i].rotation.x=wave*.82*run;p.arms[i].rotation.x=-wave*.68*run}}
const hero=person('hero',0x388886),cart=group(),wheels=[],sacks=[];
const cartOwner=person('guard',0x395471);
cartOwner.root.visible=false;
let takeover=-1;
const takeoverDuration=3.5;
function playTakeover(t,back,portrait){
 const ease=(n,a,b)=>T.MathUtils.smoothstep(n,a,b);
 const approach=ease(t,.29,1.31),grab=ease(t,1.20,1.63),recoil=ease(t,1.47,1.99);
 const launch=ease(t,1.85,3.5),pullback=ease(t,1.95,3.5);
 const cartZ=-2.7+.32*ease(t,0,1.2)+2.38*launch;
 cart.position.set(0,.026*Math.sin(launch*12),cartZ);cart.rotation.z=.046*Math.sin(grab*Math.PI);
 wheels.forEach(w=>w.rotation.x=(cartZ+2.7)*1.57);
 const handZ=cartZ+2.63;
 hero.root.position.set(-2.20*(1-approach)-.29*(1-grab),0,handZ-.52*(1-grab));
 hero.root.rotation.set(-.20*Math.sin(grab*Math.PI)-.14*Math.sin(launch*Math.PI),.97*(1-grab),.16*Math.sin(grab*Math.PI));
 animatePerson(hero,approach*11+launch*20,t<1.32?.86:launch);
 cartOwner.root.visible=true;
 cartOwner.root.position.set(.20+1.3*recoil,.11*Math.sin(recoil*Math.PI),.52+.25*ease(t,0,1.2)-1.92*recoil);
 cartOwner.root.rotation.set(-.10+.29*Math.sin(recoil*Math.PI),.12-1.3*recoil,-.19*Math.sin(recoil*Math.PI));
 animatePerson(cartOwner,t*5,.27+.50*Math.sin(recoil*Math.PI));
 const from=new T.Vector3(-4.7+1.15*grab,1.56+.03*grab,2.66-.87*grab);
 const target=new T.Vector3(-.36+.27*grab,1.04,cartZ+2.13);
 camera.position.copy(from).lerp(new T.Vector3(0,portrait?5.9:5.4,-back),pullback);
 target.lerp(new T.Vector3(0,1.05,9),pullback);camera.lookAt(target);
 for(const m of hero.animated||[])m.morphTargetInfluences[2]=ease(t,.65,1.33)*(1-.25*launch);
 for(const m of cartOwner.animated||[])m.morphTargetInfluences[2]=1-recoil;
}
shadow(cart,2.7,3.7);
box(0x9c352b,0,1.1,-1.52,.87,.65,.055,cart);box(gold,0,1.1,-1.558,.36,.36,.04,cart,0,0,Math.PI/4);
for(const s of [-1,1]){box(timber,s*.82,.79,2,.12,.12,2.8,cart,-.07);
 const gripStart=new T.Vector3(s*.82,.87,2.34),gripEnd=new T.Vector3(s*.54,1.08,2.91);
 const gripDir=gripEnd.clone().sub(gripStart),grip=part('cyl',0xaa7848,0,0,0,.15,gripDir.length(),.15,cart);
 grip.position.copy(gripStart).lerp(gripEnd,.5);grip.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),gripDir.normalize());
 const wheel=group(cart);wheel.position.set(s*1.26,.65,-.12);const tire=part('ring',0x443635,0,0,0,1.49,1.49,1.49,wheel,0,Math.PI/2);
 for(let i=0;i<6;i++)box(0x865831,0,0,0,.105,.09,1.19,wheel,i*Math.PI/6);
 part('cyl',gold,0,0,0,.27,.23,.27,wheel,0,0,Math.PI/2);wheels.push(wheel)}
function sack(parent,i){const g=group(parent);oval(i%2?0xd8a65b:0xeac27c,0,0,0,1.01,.82,1.15,g);
 for(const s of [-1,1]){part('ring',0x9f793e,0,0,s*.27,.91,.70,.22,g)}
 part('robe',0xc39a58,.07,.43,.12,.30,.22,.24,g);part('cyl',0x845a36,.07,.37,.12,.22,.06,.20,g);return g}
for(let i=0;i<6;i++){let g=sack(cart,i);g.position.set((i%2-.5)*.94,1.54+Math.floor(i/4)*.53,(Math.floor(i/2)%2-.5)*1.04);g.rotation.y=(i%3-1)*.14;sacks.push(g)}
const guards=Array.from({length:8},()=>person('guard',0x395471));
const people=[{side:1,depth:11,color:0xc2644e},{side:-1,depth:103,color:0x588a82},{side:1,depth:265,color:0xcd8f50}].map(({side,depth,color})=>{
 const p=person('civilian',color);p.side=side;p.root.position.set(side*4.95,0,depth);p.root.rotation.y=-side*2.15;return p;
});
function deliveryTexture(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const c=canvas.getContext('2d');c.shadowBlur=12;c.shadowColor='#fff2a2';
 c.fillStyle='#006653';c.beginPath();c.arc(128,128,112,0,Math.PI*2);c.fill();c.shadowBlur=0;
 c.strokeStyle='#ffe28c';c.lineWidth=10;c.stroke();
 c.fillStyle='#fff6c9';c.textAlign='center';c.textBaseline='middle';c.font='bold 90px "Malgun Gothic",sans-serif';c.fillText('배달',128,130);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide});
}
const padMaterial=deliveryTexture(),padShape=new T.PlaneGeometry(3.2,3.2);
for(const p of people){
 p.pad=new T.Mesh(padShape,padMaterial);p.pad.position.set(p.side*laneWidth,.065,p.root.position.z);
 p.pad.rotation.set(-Math.PI/2,0,Math.PI);scene.add(p.pad);
 // The cloth pennant belongs to the waiting resident and matches the delivery pad.
 p.flag=group();p.flag.position.set(p.side*5.08,0,p.root.position.z);
 box(timber,0,1.85,0,.10,3.7,.10,p.flag);
 box(0x167862,-p.side*.4,3.12,0,.82,.87,.07,p.flag);
 const badge=new T.Mesh(new T.PlaneGeometry(.84,.84),padMaterial);badge.rotation.y=Math.PI;badge.position.set(-p.side*.4,3.12,-.055);p.flag.add(badge);
}
const obstacles=[{x:-2.75,z:31},{x:2.8,z:56},{x:-1.5,z:78},{x:1.8,z:98},{x:-2.5,z:130},{x:2.45,z:168},{x:0,z:207},{x:-2.5,z:241},{x:2.3,z:277}];
for(const h of obstacles){const g=group();h.prop=g;g.position.set(Math.sign(h.x||1)*5.95,0,h.z);for(let i=0;i<3;i++){const x=(i%2-.5)*.83;box(0xb37e50,x,.39+Math.floor(i/2)*.7,0,.79,.73,.8,g);for(const s of [-1,1])box(timber,x+s*.27,.39+Math.floor(i/2)*.7,-.405,.09,.73,.05,g)}}
const maxHearts=3;
let targetLane=0,decoysLeft=1,lured=0,decoyAge=2,decoySide=1,decoyFrom=0,decoyDepth=0;
let decoyTarget=null;
const double=person('hero',teal);double.root.visible=false;
const trail=Array.from({length:9},()=>{
 const spark=new T.Mesh(new T.SphereGeometry(.1,8,5),new T.MeshBasicMaterial({color:0xadffe4}));
 scene.add(spark);spark.visible=false;return spark;
});
function moveLane(dir){if(playing)targetLane=T.MathUtils.clamp(targetLane+dir,-1,1)}
function useDecoy(){
 if(!playing||decoysLeft===0)return;
 const front=guards.filter(p=>p.root.visible&&!p.resolved&&!p.diverting&&p.depth-z>3&&p.depth-z<=24);
 front.sort((a,b)=>Math.abs(a.lane-x)-Math.abs(b.lane-x)||a.depth-b.depth);
 const p=front[0];
 if(!p){note('앞에 포졸이 올 때 쓰세요');return}
 decoysLeft=0;decoyAge=0;decoyTarget=p;decoyFrom=x;decoyDepth=z+2.68;
 decoySide=p.lane<0?-1:p.lane>0?1:x>0?-1:1;
 p.diverting=decoySide;p.lureOrigin=p.lane;p.marker.visible=false;
 double.root.visible=true;playSound('lure');hud();
}
function ghostPosition(time,out){
 const reach=T.MathUtils.smoothstep(time,0,.62);
 const turn=T.MathUtils.smoothstep(time,.35,1.65);
 out.set(T.MathUtils.lerp(T.MathUtils.lerp(decoyFrom,decoyTarget.lureOrigin,reach),decoySide*6.0,turn),
     .13+.33*Math.sin(Math.PI*reach),T.MathUtils.lerp(decoyDepth,decoyTarget.depth-1.6,reach));
}
function updateDecoy(dt){
 decoyAge+=dt;double.root.visible=Boolean(decoyTarget)&&decoyAge<1.78;
 for(let i=0;i<trail.length;i++){
  const mark=trail[i],age=decoyAge-(i+1)*.035;
  mark.visible=double.root.visible&&age>0;
  if(mark.visible){ghostPosition(age,mark.position);mark.position.y+=.73;mark.scale.setScalar(1.2-i*.09)}
 }
 if(!double.root.visible)return;
 ghostPosition(decoyAge,double.root.position);
 double.root.rotation.y=decoySide*Math.PI/2*T.MathUtils.smoothstep(decoyAge,.35,.8);
 animatePerson(double,decoyAge*16,1);
 double.root.scale.setScalar(1.08*(1-T.MathUtils.smoothstep(decoyAge,1.48,1.78)));
}
let playing=false,x=0,cartX=0,z=0,elapsed=0,score=0,hits=0,hearts=maxHearts;
let noteTime=0,flight=null,ready=false,points=0,displayPoints=0,speed=0,dodges=0,won=false;
let waveIndex=0,impactAge=10,impactSide=1,breakAge=-1;
const sounds={pad:new Audio('./assets/pad.wav'),coins:new Audio('./assets/coins.wav'),impact:new Audio('./assets/crate.wav'),lure:new Audio('./assets/lure.wav')};
const music=new Audio('./assets/market-chase.ogg');music.id='chaseMusic';music.hidden=true;
document.body.append(music);music.loop=true;music.volume=.30;
let musicOn=true;
try{musicOn=localStorage.getItem('market-music')!=='off'}catch{}
function syncMusic(){
 const btn=$('musicBtn');btn.setAttribute('aria-pressed',String(musicOn));
 btn.setAttribute('aria-label',musicOn?'음악 끄기':'음악 켜기');
 if(musicOn&&playing&&!document.hidden)music.play().catch(()=>{});else music.pause();
}
$('musicBtn').onclick=()=>{musicOn=!musicOn;try{localStorage.setItem('market-music',musicOn?'on':'off')}catch{}syncMusic()};
document.addEventListener('visibilitychange',syncMusic);syncMusic();
function playSound(id){const a=sounds[id];a.currentTime=0;a.volume=id==='impact'?.55:.48;a.play().catch(()=>{})}
const roadblock=[-1,0,1];
const waveLanes=[[0],[1],[-1],[0,1],roadblock,[0],[-1,1],[0],[1],roadblock,[1],[-1,1],[0],[1,0],[-1],roadblock];
const markerMaterial=new T.MeshBasicMaterial({color:0xb33021,side:T.DoubleSide,transparent:true,opacity:.95,depthWrite:false});
for(const p of guards){
 p.root.visible=false;p.marker=group();p.marker.visible=false;
 const strip=new T.Mesh(new T.PlaneGeometry(1.6,4.5),new T.MeshBasicMaterial({color:0xc04a36,transparent:true,opacity:.23,depthWrite:false}));
 strip.rotation.x=-Math.PI/2;strip.position.set(0,.06,-2.2);p.marker.add(strip);
 p.feedback=document.createElement('div');p.feedback.className='passCue';p.feedback.hidden=true;$('hud').append(p.feedback);
 for(let i=0;i<3;i++){
  const arrow=new T.Shape();arrow.moveTo(-.42,0);arrow.lineTo(0,-.37);arrow.lineTo(.42,0);arrow.lineTo(.42,.17);arrow.lineTo(0,-.16);arrow.lineTo(-.42,.17);arrow.closePath();
  const m=new T.Mesh(new T.ShapeGeometry(arrow),markerMaterial);m.rotation.x=Math.PI/2;m.position.set(0,.08,-.9-i*.95);p.marker.add(m);
 }
}
const wheelOrigins=wheels.map(w=>w.position.clone());
const wreck=[];
function wreckCart(){
 breakAge=0;playing=false;speed=0;syncMusic();
 for(const [i,w] of wheels.entries()){
  wreck.push({obj:w,origin:w.position.clone(),dx:(i?1:-1)*2.25,dz:-.85+i*.5,lift:.44,floor:.52,spin:i?2.7:-2.7});
 }
 for(const [i,bag] of sacks.entries())if(bag.parent===cart&&bag.visible){
  wreck.push({obj:bag,origin:bag.position.clone(),dx:(i%2?1:-1)*(1.3+i*.16),dz:-1.5-i*.17,lift:.9+i*.06,floor:.38,spin:(i%2?1:-1)*2.1});
 }
}
function animateWreck(dt){
 if(breakAge<0)return;
 const previous=breakAge;breakAge+=dt;const u=Math.min(1,breakAge/1.05),travel=1-(1-u)**2;
 cart.rotation.z=impactSide*.29*travel;cart.position.y-=.34*travel;
 for(const d of wreck){
  d.obj.position.set(d.origin.x+d.dx*travel,T.MathUtils.lerp(d.origin.y,d.floor,u)+Math.sin(Math.PI*u)*d.lift,d.origin.z+d.dz*travel);
  d.obj.rotation.z=d.spin*travel;
 }
 if(previous<1.42&&breakAge>=1.42)end(false);
}
let pulseAge=2,cheer=null,gateLift=0,visualTime=0;
const pulse=new T.Mesh(new T.RingGeometry(.93,1.08,42),new T.MeshBasicMaterial({color:0xffdc52,transparent:true,side:T.DoubleSide,depthWrite:false}));
pulse.rotation.x=-Math.PI/2;scene.add(pulse);
const doors=group();doors.position.z=finish;
for(const side of [-1,1]){
 box(0x984b34,side*2.32,2,0,4.61,4,.4,doors);
 box(gold,side*2.32,2.2,-.25,4.61,.22,.16,doors);
}
const helpers=[-1,1,1].map((side,i)=>{const p=person('civilian',[0xb95c50,0x487d74,0xe0ac55][i]);p.root.position.set(side*(3.6+i*.2),0,finish-2-i*.45);return p});
const stores=group();stores.position.z=finish+7;
for(let i=0;i<20;i++){const bag=sack(stores,i);bag.position.set((i%5-2)*1.15,.55+Math.floor(i/10)*.63,(Math.floor(i/5)%2)*1.16)}
function note(text){$('msg').textContent=text;noteTime=1.1}
const stops=people.map(()=>{
 const mark=document.createElement('i');
 mark.className='stop';
 $('stops').append(mark);return mark;
});
function hud(){
 $('decoyState').textContent=decoysLeft?'분신 보내기':'분신 사용함';$('decoyBtn').disabled=!decoysLeft;
 $('decoyBtn').setAttribute('aria-label',decoysLeft?'분신 보내기, 포졸 한 명 유인':'분신 사용함');
 $('rice').textContent='쌀 '+(6-score)+'자루';$('pursuit').textContent=dodges;
 $('deliveryCount').textContent=score+' / '+people.length;
 const heartsEl=$('hearts');heartsEl.setAttribute('aria-label','수레 체력 '+hearts+' / '+maxHearts);
 [...heartsEl.children].forEach((slot,i)=>slot.classList.toggle('empty',i>=hearts));
}
function signal(p,hit){
 if(!hit&&!p.diverting)return;
 p.feedback.textContent=hit?'충돌 −♥':'유인 성공';p.feedback.classList.toggle('bad',hit);
 p.cueUntil=visualTime+.68;p.cueLane=p.lane;p.cueDepth=p.depth-z;
}
function hitGuard(p){
 if(p.resolved)return;
 p.resolved=true;p.marker.visible=false;
 hits++;hearts--;impactAge=0;impactSide=cartX>=p.lane?1:-1;
 signal(p,true);playSound('impact');hud();if(!hearts)note('수레 파손');
 if(!hearts)wreckCart();
}
function advanceGuards(dt,prevZ,prevX,prevCart){
 while(waveIndex<waveLanes.length&&z>=waveIndex*18.35){
  const slots=waveLanes[waveIndex];
  const formation=slots===roadblock?{hit:false}:null;
  for(const lane of slots){
   const p=guards.find(actor=>!actor.root.visible);
   if(!p)continue;
   // A solitary lookout can cover the cart's current line. The warning and runner stay on that line.
   p.lane=(slots.length===1&&waveIndex%3===1?targetLane:lane)*laneWidth;p.diverting=0;
   p.formation=formation;
   const stagger=!formation&&lane===slots[1]?8:0;
   p.depth=z+26+stagger;p.resolved=false;p.root.visible=true;p.marker.visible=true;
   p.pace=4.4+.12*waveIndex;p.root.rotation.set(0,Math.PI,0);
  }
  waveIndex++;
 }
 for(const p of guards){
  if(!p.root.visible)continue;
  const before=p.depth-prevZ;p.depth-=p.pace*dt;const after=p.depth-z;
  if(p.diverting){
   const turn=T.MathUtils.smoothstep(decoyAge,.56,1.76);
   p.lane=T.MathUtils.lerp(p.lureOrigin,p.diverting*5.9,turn);
   p.root.rotation.y=Math.PI-p.diverting*1.42*T.MathUtils.smoothstep(decoyAge,.30,.88);
   if(!p.resolved&&Math.abs(p.lane)>4.18){p.resolved=true;lured++;dodges++;signal(p,false);hud()}
   if(Math.abs(p.lane)>5.65){p.root.visible=false;continue}
  }
  p.root.position.set(p.lane,0,p.depth);p.marker.position.set(p.lane,0,p.depth);
  animatePerson(p,elapsed*12+p.lane,1);
  if(!p.resolved&&!p.diverting){
   // Sweep each body through the interval so a dropped frame cannot skip contact.
   const touches=(depth,tolerance,lateral,from,to)=>{
    if(before<depth-tolerance||after>depth+tolerance)return false;
    const span=Math.max(.0001,before-after);
    const t0=T.MathUtils.clamp((before-depth-tolerance)/span,0,1),t1=T.MathUtils.clamp((before-depth+tolerance)/span,0,1);
    const x0=T.MathUtils.lerp(from,to,t0),x1=T.MathUtils.lerp(from,to,t1);
    return p.lane>=Math.min(x0,x1)-lateral&&p.lane<=Math.max(x0,x1)+lateral;
   };
   const cartRadius=p.formation?laneWidth/2+.01:1.24;
   if(!p.formation?.hit&&(touches(2.6,.53,.64,prevX,x)||touches(0,1.37,cartRadius,prevCart,cartX))){
    if(p.formation)p.formation.hit=true;
    hitGuard(p);if(!hearts)break;
   }
   else if(after < -1.55){p.resolved=true;p.marker.visible=false;dodges++;if(p.diverting)lured++;signal(p,false);hud()}
  }
  if(after < -6&&!p.diverting){p.root.visible=p.marker.visible=false}
 }
}
function give(target){
 if(!playing||flight||score>=people.length)return;
 const bag=sacks[5-score];scene.attach(bag);target.served=true;score++;flight={bag,target,from:bag.position.clone(),t:0};pulse.position.copy(target.pad.position);pulse.position.y=.095;pulseAge=0;playSound('pad');hud();
}
function start(){
 if(!ready)return;
 document.body.classList.remove('attract','finished');
 $('credit').open=false;$('cover').setAttribute('aria-labelledby','gameTitle');
 document.querySelector('.result-heading').hidden=true;
 x=cartX=z=elapsed=score=hits=points=displayPoints=dodges=waveIndex=gateLift=noteTime=0;
 targetLane=0;decoysLeft=1;lured=0;decoyAge=2;decoyTarget=null;double.root.visible=false;hearts=maxHearts;breakAge=-1;impactAge=10;wreck.length=0;flight=null;
 cart.rotation.set(0,0,0);wheels.forEach((w,i)=>{w.position.copy(wheelOrigins[i]);w.rotation.set(0,0,0)});
 people.forEach(p=>{p.served=false;p.received=-10;p.root.position.y=0});
 stores.children.forEach((bag,i)=>{bag.position.set((i%5-2)*1.15,.55+Math.floor(i/10)*.63,(Math.floor(i/5)%2)*1.16);bag.rotation.x=0});
 sacks.forEach((g,i)=>{cart.add(g);g.visible=true;g.scale.setScalar(1);g.rotation.set(0,(i%3-1)*.14,0);g.position.set((i%2-.5)*.94,1.54+Math.floor(i/4)*.53,(Math.floor(i/2)%2-.5)*1.04)});
 speed=11.6;won=false;cheer=null;pulseAge=2;
 guards.forEach(p=>{p.root.visible=p.marker.visible=false;p.feedback.hidden=true;p.cueUntil=0});takeover=0;document.body.classList.add('takeover');playing=true;$('cover').hidden=true;hud();music.currentTime=0;syncMusic();
}
function end(success){
 won=success;playing=false;syncMusic();speed=0;$('cover').hidden=false;
 document.body.classList.add('finished');$('cover').setAttribute('aria-labelledby','resultTitle');
 document.querySelector('.result-heading').hidden=false;
 $('outcome').textContent=success?'곳간 개방':hearts===0?'수레 파손':'배달 미완료';
 $('resultTitle').textContent=success?'곳간이 열렸다':hearts===0?'곳간까지 '+Math.max(0,Math.ceil(finish-z))+'m':'빗장이 잠겼다';
 $('resultLead').textContent=success?'쌀을 받은 세 집이 빗장을 들었다.':hearts===0?'마지막 바퀴가 빠졌다.':'세 집에 쌀을 전해야 곳간이 열린다.';
 $('resultHomes').textContent=score+' / '+people.length;$('resultDodges').textContent=dodges+'명';
 $('resultPoints').textContent=points+'점';$('startLabel').textContent='다시 달리기';
 $('start').focus({preventScroll:true});
}
$('start').onclick=()=>{
 for(const a of Object.values(sounds)){a.muted=true;a.play().then(()=>{a.pause();a.currentTime=0;a.muted=false}).catch(()=>{a.muted=false})}
 start();
};
function input(code){
 if(takeover>=0)return;
 if(code==='Space')useDecoy();else moveLane(code==='ArrowLeft'||code==='KeyA'?1:-1);
}
addEventListener('keydown',e=>{
 if(!['ArrowLeft','ArrowRight','KeyA','KeyD','Space'].includes(e.code)||!playing)return;
 if(e.code==='Space'&&e.target===$('musicBtn'))return;
 e.preventDefault();if(!e.repeat)input(e.code);
});
document.querySelectorAll('[data-key]').forEach(b=>b.addEventListener('click',()=>input(b.dataset.key)));
const loader=new GLTFLoader();let modelsLoaded=0;
function enableStart(){if(modelsLoaded===4&&document.body.dataset.scenery==='ready'){ready=true;document.body.dataset.models='4';$('start').disabled=false;$('startLabel').textContent='장터로 출발';hud()}}
function modelReady(){modelsLoaded++;enableStart()}
function modelError(){$('startLabel').textContent='모델을 불러오지 못했어요'}
for(const [path,actors] of [['./assets/hero.glb',[hero,double]],['./assets/guard.glb',[...guards,cartOwner]],['./assets/resident.glb',[...people,...helpers]]]){
 loader.load(path,({scene:model})=>{
  for(const actor of actors){
   actor.body.visible=false;actor.cast=model.clone(true);actor.root.add(actor.cast);actor.animated=[];
   actor.cast.traverse(m=>{
    if((actor===hero||actor===cartOwner)&&m.morphTargetInfluences){
     const g=m.geometry.clone(),p=g.getAttribute('position'),delta=new Float32Array(p.count*3);
     const smooth=T.MathUtils.smoothstep;
     for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),h=y/(actor===hero?2.73:2.82);
      const hand=smooth(Math.abs(x),.22,.41)*smooth(h,.29,.40)*(1-smooth(h,.49,.70));
      delta[i*3]=Math.sign(x)*.04*hand;
      delta[i*3+1]=-.07*hand;delta[i*3+2]=.12*hand;
     }
     g.morphAttributes.position.push(new T.Float32BufferAttribute(delta,3));m.geometry=g;m.updateMorphTargets();
    }
    if(m.morphTargetInfluences)actor.animated.push(m);
    if(m.isMesh&&people.includes(actor)){
     const variant=people.indexOf(actor);
     if(variant){m.material=m.material.clone();m.material.onBeforeCompile=shader=>{
      const shift=variant===1?'vec3(base.g*.70,base.r*.82,base.r*.87)':'vec3(base.r*.87,base.r*.67,base.g*.63)';
      shader.vertexShader='varying vec3 folkPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfolkPosition=position;');
      shader.fragmentShader='varying vec3 folkPosition;\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nvec3 base=diffuseColor.rgb;float h=folkPosition.y/2.26;float sleeve=1.-smoothstep(.28,.49,abs(folkPosition.x))*smoothstep(.40,.45,h)*(1.-smoothstep(.58,.65,h));float cloth=smoothstep(.065,.13,h)*(1.-smoothstep(.70,.78,h))*sleeve;diffuseColor.rgb=mix(base,'+shift+',cloth*.82);');
     };m.material.customProgramCacheKey=()=>String(variant)}
    }
    if(actor===double&&m.isMesh)m.material=new T.MeshBasicMaterial({color:0x66efca,transparent:true,opacity:.68,depthWrite:false});
   });
  }
  modelReady();
 },undefined,modelError);
}
loader.load('./assets/rice-cart.glb',({scene:model})=>{
 model.traverse(o=>{if(o.isMesh){
 const geom=o.geometry;geom.computeVertexNormals();const pos=geom.getAttribute('position'),colors=[],c=new T.Color();
 for(let n=0;n<pos.count;n++){const h=pos.getY(n),a=pos.getX(n),b=pos.getZ(n);c.set(h<-.19?0x74472f:0xb77b4d);c.multiplyScalar(.92+.07*Math.sin(h*89+Math.sin(a*6+b*3))+.04*Math.sin(a*46+b*2+h*25));colors.push(c.r,c.g,c.b)}
 geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));o.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.94})}});
 let bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3());const frame=group(cart);frame.add(model);
 if(size.x>size.z)model.rotation.y=Math.PI/2;
 bounds.setFromObject(model);bounds.getSize(size);const center=bounds.getCenter(new T.Vector3());model.position.sub(center);
 frame.scale.set(2.34/size.x,.88/size.y,3.05/size.z);frame.position.y=1.06;
 modelReady();
},undefined,modelError);
let last=performance.now();function frame(now){
 const realDt=Math.min(Math.max((now-last)/1000,0),.10);
 const dt=realDt*(double.root.visible?.45+.55*T.MathUtils.smoothstep(decoyAge,.85,1.55):1);
 last=now;visualTime+=dt;impactAge+=dt;
 if(takeover>=0){
  takeover+=realDt;
  if(takeover>=takeoverDuration){takeover=-1;hero.root.rotation.set(0,0,0);document.body.classList.remove('takeover')}
 }
 if(playing&&takeover<0){
  const prevZ=z,prevX=x,prevCart=cartX;
  elapsed+=dt;
  const cruise=11.6+Math.min(5,z*.023)+score*.19;
  speed=T.MathUtils.lerp(speed,cruise*(impactAge<.35?.68:1),1-Math.exp(-dt*7));z+=speed*dt;
  const lateral=targetLane*laneWidth-x;
  x+=Math.sign(lateral)*Math.min(Math.abs(lateral),13.4*dt);
  cartX=T.MathUtils.lerp(cartX,x,1-Math.exp(-dt*10.8));
  cart.rotation.y=(x-cartX)*.19;
  advanceGuards(dt,prevZ,prevX,prevCart);
  if(playing){
   const pad=people.find(p=>!p.served&&Math.hypot(cartX-p.pad.position.x,z-p.pad.position.z)<1.63);
   if(pad)give(pad);
   if(z>=finish)end(points>=300);
  }
 }
 if(takeover<0&&cartOwner.root.visible){
  cartOwner.root.position.z+=dt*2.7;cartOwner.root.rotation.set(0,0,0);animatePerson(cartOwner,visualTime*10,1);
  if(z-cartOwner.root.position.z>18)cartOwner.root.visible=false;
 }
 const t=elapsed,step=z*1.55;
 cart.position.set(cartX,Math.sin(step*2)*.027,z);
 cart.rotation.z=impactAge<.42?Math.sin(impactAge*27)*Math.exp(-impactAge*6)*.19*impactSide:0;
 wheels.forEach(w=>w.rotation.x=z*1.57);
 hero.root.position.set(x,0,z+2.68);animatePerson(hero,step,playing?1:0);animateWreck(dt);updateDecoy(realDt);
 for(const p of people){p.flag.visible=p.pad.visible=!p.served&&p.pad.position.z>z-4&&p.pad.position.z<z+48;p.pad.scale.setScalar(1+.065*Math.sin(t*5));}
 people.forEach((p,i)=>{const near=Math.abs(p.root.position.z-z)<9;p.arms[0].rotation.z=near?-.93:0;p.arms[1].rotation.z=near?.86:0;if(near)p.arms[0].rotation.x=Math.sin(t*6+i)*.51;if(!near)p.root.position.y=0});
 if(flight){flight.t+=dt*1.65;let u=Math.min(1,flight.t),dst=flight.target.root.position.clone().add(new T.Vector3(-flight.target.side*.5,1.3,0));flight.bag.position.lerpVectors(flight.from,dst,u);flight.bag.position.y+=Math.sin(u*Math.PI)*2.35;flight.bag.rotation.x=u*4;if(u===1){cheer=flight.target;cheer.received=visualTime;points+=100;playSound('coins');flight=null}}
 pulseAge+=dt;pulse.visible=pulseAge<.56;pulse.scale.setScalar(1.1+pulseAge*3.5);pulse.material.opacity=Math.max(0,1-pulseAge/.56);
 if(cheer&&visualTime-cheer.received<1.35){const a=visualTime-cheer.received;cheer.root.position.y=.55*Math.abs(Math.sin(a*8));cheer.arms.forEach((arm,i)=>{arm.rotation.z=(i?1:-1)*2.65;arm.rotation.x=-.25})}
 for(const p of [...people,...helpers]){
  if(!p.cast)continue;
  const age=visualTime-(p.received??-10),happy=age>=0&&age<1.45;
  const isHelper=helpers.includes(p);const wave=happy?Math.sin(Math.PI*age/1.45):isHelper&&gateLift>.2?.48+.12*Math.sin(visualTime*5):0;
  p.cast.rotation.x=happy?Math.sin(age*5.5)*.09:0;
  for(const m of p.animated){m.morphTargetInfluences[0]=0;m.morphTargetInfluences[1]=wave}
  if(isHelper)p.root.rotation.y=Math.PI;
 }
 if(points>=300)gateLift=Math.min(1,gateLift+dt*1.15);
 doors.position.y=gateLift*4.2;helpers.forEach((p,i)=>{p.root.visible=points>i*100;p.arms.forEach((arm,j)=>arm.rotation.z=(j?1:-1)*(gateLift?2.65:1.05))});
 if(won)stores.children.forEach((bag,i)=>{const target=(i%2?-1:1)*(3.5+i%3*.45);bag.position.x=T.MathUtils.lerp(bag.position.x,target,dt*1.25);bag.position.z=Math.max(-6-i%3,bag.position.z-dt*(4+i%4));bag.rotation.x+=dt});
 displayPoints=Math.min(points,displayPoints+dt*320);$('points').textContent=Math.round(displayPoints);
 $('distance').textContent='곳간까지 '+Math.max(0,Math.ceil(finish-z))+'m';$('speed').textContent=Math.round(speed*3.6)+' km/h';
 const nextHouse=people.find(p=>!p.served&&p.pad.position.z>z-1.6);
 stops.forEach((mark,i)=>{mark.classList.toggle('served',Boolean(people[i].served));mark.classList.toggle('missed',!people[i].served&&people[i].pad.position.z<z-1.65)});
 $('hud').classList.toggle('impact',impactAge<.38); noteTime=Math.max(0,noteTime-dt);$('msg').style.opacity=Math.min(1,noteTime*4);
 if(innerWidth!==camera.userData.w||innerHeight!==camera.userData.h){
  camera.userData.w=innerWidth;camera.userData.h=innerHeight;renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<1?64:47;camera.updateProjectionMatrix();
 }
 const portrait=camera.aspect<1;
 const back=portrait?Math.max(13.5,7.88/camera.aspect):11.7;
 // Keep the viewing direction parallel to the street, including at the outermost wheel position.
 const cameraX=0;
 camera.position.set(cameraX,portrait?5.9:5.4,z-back);
 camera.lookAt(cameraX,1.05,z+9);
 if(document.body.classList.contains('attract')){
  const orbit=.32+.12*Math.sin(visualTime*.4),d=portrait?3.85:5.1;
  camera.position.set(Math.sin(orbit)*d,2.05,2.68+Math.cos(orbit)*d);
  camera.lookAt(portrait?-.13:-1.15,portrait?1.06:1.28,2.68);
 }
 if(takeover>=0)playTakeover(takeover,back,portrait);
 camera.updateMatrixWorld();
 skyDome.position.copy(camera.position);
 const ownerCall=$('ownerCall');
 ownerCall.hidden=takeover<1.65||takeover>3.16;
 if(!ownerCall.hidden){
  const at=cartOwner.root.position.clone().add(new T.Vector3(0,2.98,0)).project(camera);
  ownerCall.style.left=T.MathUtils.clamp((at.x+1)*50,10,88)+'%';
  ownerCall.style.top=T.MathUtils.clamp((1-at.y)*50,7,76)+'%';
 }
 const waypoint=$('danger');
 waypoint.hidden=double.root.visible||points>=300||!nextHouse||nextHouse.pad.position.z-z>=34;
 if(!waypoint.hidden){
  const at=nextHouse.pad.position.clone();at.y+=3.0;at.project(camera);
  waypoint.textContent=nextHouse.side>0?'← 쌀 받는 집':'쌀 받는 집 →';
  waypoint.style.left=T.MathUtils.clamp((at.x+1)*50,18,82)+'%';
  waypoint.style.top=T.MathUtils.clamp((1-at.y)*50,22,75)+'%';
 }
 const ghostTag=$('ghostTag');ghostTag.hidden=!double.root.visible||decoyAge>1.46;
 if(!ghostTag.hidden){
  const at=double.root.position.clone();at.y+=2.9;at.project(camera);
  ghostTag.style.left=((at.x+1)*50)+'%';ghostTag.style.top=((1-at.y)*50)+'%';
 }
 const guardCall=$('guardCall');
 guardCall.hidden=!double.root.visible||decoyAge<.73||decoyAge>1.36;
 if(!guardCall.hidden){
  const at=decoyTarget.root.position.clone();at.y+=2.25;at.project(camera);
  const side=decoySide>0?1:-1;
  guardCall.style.left=T.MathUtils.clamp((at.x+1)*innerWidth/2+side*32,30,innerWidth-30)+'px';
  guardCall.style.top=((1-at.y)*innerHeight/2+8)+'px';
 }
 $('gain').hidden=!cheer||visualTime-cheer.received>=1.1;
 if(!$('gain').hidden){const at=cheer.root.position.clone();at.y+=2.7+(visualTime-cheer.received)*.75;at.project(camera);$('gain').style.left=((at.x+1)*innerWidth/2)+'px';$('gain').style.top=((1-at.y)*innerHeight/2)+'px'}
 for(const p of guards){
  const left=(p.cueUntil||0)-visualTime;
  p.feedback.hidden=left<=0;
  if(left<=0)continue;
  const at=new T.Vector3(p.cueLane,2.95+(.68-left)*.5,z+p.cueDepth).project(camera);
  p.feedback.style.left=Math.max(8,Math.min(92,50+50*at.x))+'%';p.feedback.style.top=(50-50*at.y)+'%';
  p.feedback.style.opacity=Math.min(1,left*6);
 }
 renderer.render(scene,camera);requestAnimationFrame(frame)
}requestAnimationFrame(frame);
