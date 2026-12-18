import * as T from 'three';
import printed from './art.webp';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const pi=Math.PI;
export const clamp=(n,min=0,max=1)=>Math.min(max,Math.max(min,n)),mix=(a,b,k)=>a+(b-a)*k;
export function ease(a,b,p){let t=clamp((p-a)/(b-a));return t*t*(3-2*t)}
export const logoShapes=[
 ['#009f9f','M54 62l25-9c4-1 6-1 8 0 2 1 1 2-2 3L54 68v8l40-15c12-5 8-11-3-14-10-3-22-3-32 1l-5 2z'],
 ['#2868cd','M54 62l22-8v6l-22 8zm0 6 22-8v8l-22 8z'],
 ['#ffbc08','M32 43 7 52c-11 5-9 10 5 14 7 2 14 3 21 3v-8l-10 1c-4-.2-7-2-2-4l11-4z'],
 ['#eb252d','M36 0v70l15 5V17c0-3 2-4 4-3 3 1 4 3 4 6v23c12 6 20-1 20-13C79 16 74 9 56 5z']
];
function logo(ctx,x,y,w){ctx.save();ctx.translate(x,y);ctx.scale(w/100,w/100);for(let [color,d] of logoShapes){ctx.fillStyle=color;ctx.fill(new Path2D(d))}ctx.restore()}
function icons(a,x,y,w,col,lw=3){
 a.save();a.translate(x,y);a.strokeStyle=col;a.lineWidth=lw;a.lineCap='round';
 a.beginPath();a.moveTo(-2.95*w,.42*w);a.lineTo(-2.4*w,-.52*w);a.lineTo(-1.85*w,.42*w);a.closePath();a.stroke();
 a.beginPath();a.arc(-.8*w,0,w*.5,0,Math.PI*2);a.stroke();
 a.beginPath();a.moveTo(.36*w,-.44*w);a.lineTo(1.24*w,.44*w);a.moveTo(.36*w,.44*w);a.lineTo(1.24*w,-.44*w);a.stroke();
 a.strokeRect(1.95*w,-.45*w,.9*w,.9*w);a.restore();
}
export async function artwork(){
 let art=new Image();art.src=printed;await art.decode();return art
}
function texture(w,h,draw){
 let c=document.createElement('canvas');c.width=w;c.height=h;let a=c.getContext('2d');
 function fit(t,f,x,y,width,color='#fff',align=0){
  a.save();a.font=f;a.fillStyle=color;a.translate(x-width*align,y);
  a.scale(width/a.measureText(t).width,1);a.fillText(t,0,0);a.restore();
 }
 function grain(amount){
  let pic=a.getImageData(0,0,w,h),d=pic.data;
  let seed=127;
  for(let i=0;i<d.length;i+=4){seed=(seed*16807)%2147483647;let k=amount*(seed/2147483647-.5);d[i]+=k;d[i+1]+=k;d[i+2]+=k}a.putImageData(pic,0,0)
 }
 draw(a,fit,grain);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function pattern(a,w,h,base,ink,cell){
 a.fillStyle=base;a.fillRect(0,0,w,h);
 a.save();a.translate(w/2,h/2);a.rotate(-.43);
 for(let i=-16;i<=16;i++)for(let j=-5;j<=5;j++)icons(a,(j*6.4+(i%2)*1.6)*cell,i*1.6*cell,cell,ink,.094*cell);
 a.restore();
}
export function carton(scene,art){
 let root=new T.Group(),sleeve=new T.Group(),insert=new T.Group();
 scene.add(root);root.add(sleeve,insert);
 const cardboard=(hex,map=null,light=.8)=>new T.MeshStandardMaterial({color:hex,map,roughness:light,metalness:.015});
 const front=texture(1400,1400,(a,fit,grain)=>{
   let g=a.createRadialGradient(690,332,20,660,384,908);g.addColorStop(0,'#939ba8');g.addColorStop(.28,'#4e5560');g.addColorStop(.68,'#131922');g.addColorStop(1,'#04050a');a.fillStyle=g;a.fillRect(0,0,1400,1400);
   a.save();a.translate(665,618);a.rotate(-.04);a.filter='brightness(.87)';a.drawImage(art,-651,-492,1405,917);a.restore();
   let g2=a.createLinearGradient(0,759,0,1260);g2.addColorStop(0,'rgba(2,3,7,0)');g2.addColorStop(1,'rgba(2,3,7,1)');a.fillStyle=g2;a.fillRect(0,730,1400,670);
   fit('SONY','bold 83px "Times New Roman"',60,111,279);
   a.fillStyle='#09090b';a.fillRect(1106,54,236,266);a.strokeStyle='#ccc';a.lineWidth=2.6;a.strokeRect(1106,54,236,266);
   logo(a,1132,83,182);fit('PlayStation','bold 30px Arial',1124,278,198);a.fillStyle='#c89121';a.fillRect(1122,295,205,5);
   fit('L I M I T E D   E D I T I O N','bold 25px Arial',66,927,285);
   fit('DualSense®','bold 52px Arial',63,994,299);
   fit('Wireless Controller','bold 30px Arial',66,1043,282);
   fit('Manette de jeu sans fil   |   Mando inalámbrico','22px Arial',66,1082,493,'#e1e3e7');
   fit('PlayStation','bold 220px "Arial"',50,1306,1299);
   a.fillStyle='#fff';a.font='23px Arial';a.fillText('®',1352,1303);
   grain(6);
 });
 const side=texture(576,1400,(a,fit,grain)=>{
   a.fillStyle='#ffdc03';a.fillRect(0,0,576,1400);let ink='#201d12';
   fit('SONY','bold 68px "Times New Roman"',46,104,235,ink);
   icons(a,290,397,63,'#e9c700',8);
   fit('DualSense®','bold 46px Arial',47,688,245,ink);
   fit('Wireless Controller','32px Arial',47,737,281,ink);
   fit('30th Anniversary Limited Edition','bold 26px Arial',47,796,384,ink);
   fit('Manette de jeu sans fil','26px Arial',47,837,261,ink);
   a.fillStyle='#11151b';a.fillRect(46,1004,164,179);logo(a,64,1023,127);
   fit('PlayStation','bold 21px Arial',58,1159,141);
   fit('PlayStation®5','bold 32px Arial',46,1254,205,ink);
   fit('1994     2024','bold 20px Arial',46,1307,136,ink);grain(7)
 });
 const rear=texture(900,900,(a,fit,grain)=>{
  a.fillStyle='#121722';a.fillRect(0,0,900,900);fit('SONY','bold 44px Georgia',37,67,161);
  fit('DualSense®','bold 53px Arial',39,184,282);
  fit('30th Anniversary Limited Edition','24px Arial',40,226,341);
  a.drawImage(art,169,218,600,392);
  for(let j=0;j<3;j++){fit(['Haptic feedback','Adaptive triggers','Built-in microphone'][j],'bold 22px Arial',46+284*j,674,202)}
  icons(a,450,785,40,'#b3b8c2',4);grain(5)
 });
 const top=texture(900,380,(a,fit)=>{a.fillStyle='#131822';a.fillRect(0,0,900,380);fit('SONY','bold 52px Georgia',39,77,171);icons(a,450,189,42,'#e6e9ea',4);logo(a,768,44,86)});
 const lid=texture(1024,1024,(a,fit,grain)=>{
   pattern(a,1024,1024,'#afb1b9','#9ea0aa',38);
   a.fillStyle='#b8bac2';a.beginPath();a.arc(512,512,218,0,pi*2);a.fill();
   a.strokeStyle='#8c909b';a.lineWidth=1.6;a.stroke();
   logo(a,420,361,186);fit('PlayStation','bold 49px Arial',512,572,302,'#343842',.5);
   fit('30th Anniversary','bold 27px Arial',512,630,203,'#454857',.5);
   fit('1994     2024','bold 18px Arial',512,667,108,'#454857',.5);grain(9)
 });
 const symbols=texture(768,768,(a,fit,grain)=>{pattern(a,768,768,'#c7c8cd','#adb0b9',29);grain(7)});
 const innerLid=texture(800,800,(a,fit,grain)=>{
   let grad=a.createLinearGradient(0,0,0,800);
   grad.addColorStop(0,'#a9aab0');grad.addColorStop(.055,'#cacbd0');grad.addColorStop(.48,'#d3d4d8');grad.addColorStop(.98,'#cbccd0');grad.addColorStop(1,'#b3b3bb');
   a.fillStyle=grad;a.fillRect(0,0,800,800);
   icons(a,400,401.6,68,'#acafb8',5);icons(a,400,400,68,'#f1f2f4',5);
   for(let y of [11,787]){a.fillStyle='#a5a6ab';a.fillRect(18,y,764,1.35);a.fillStyle='#ececee';a.fillRect(18,y+2,764,1.25)}
   grain(10)
 });
 const black=cardboard(0x171a22),yellow=cardboard(0xf8cf06),paper=cardboard(0xcbcbd1),edge=cardboard(0x999ba4);
 const print=t=>cardboard(0xffffff,t,.58),patterned=print(symbols);
 function cube(group,pos,sizes,material,r=0){
    let g=r?new RoundedBoxGeometry(...sizes,1,r):new T.BoxGeometry(...sizes);
    let b=new T.Mesh(g,material);b.castShadow=b.receiveShadow=true;group.add(b);b.position.set(...pos);return b
 }
 function hinge(group,x,y,z){let a=new T.Group();a.position.set(x,y,z);group.add(a);return a}
 const OUT=40,bw=185,H=91;
 cube(sleeve,[0,0,OUT],[bw,182,1.05],[black,black,black,black,print(front),patterned]);
 cube(sleeve,[0,0,-OUT],[bw,182,1.05],[black,black,black,black,patterned,print(rear)]);
 cube(sleeve,[-92,0,0],[1.16,182,78.95],[patterned,print(side),yellow,yellow,yellow,yellow]);
 cube(sleeve,[92,0,0],[1.16,182,78.95],[print(side),patterned,yellow,yellow,yellow,yellow]);
 cube(sleeve,[0,-90.5,0],[183,1,79],black);
 let flap=hinge(sleeve,0,H,-39.55);
 cube(flap,[0,0,39.65],[184.8,.84,79.7],[black,black,print(top),patterned,black,black]);
 let tongue=hinge(flap,0,-.05,78.39);
 cube(tongue,[0,-8,0],[173,16,.68],black,.26);
 let tabs=[-1,1].map(s=>{
 let b=hinge(sleeve,91.46*s,90,0);
 cube(b,[-s*19,0,0],[38.1,.74,76],yellow,.28);return b});
 cube(insert,[0,0,-36.1],[180,177,1.92],paper,.56);
 for(let s of [-1,1]){
    cube(insert,[s*89,0,-.3],[2,176,72],edge,.35);
    cube(insert,[s*88.9,0,35.42],[2,176,1.1],paper,.34);
    cube(insert,[0,s*87.5,-.4],[176.7,2,72.4],paper,.42);
 }
 let cover=hinge(insert,0,88.6,36.16);
 cube(cover,[0,-88.48,0],[179.8,177.1,1.64],[edge,edge,edge,edge,print(lid),print(innerLid)]);
 let fold=hinge(cover,0,-176.21,-.5);
 cube(fold,[0,0,-10.51],[163,1.08,21.02],edge,.32);
 // Die-cut paper cradle surrounding the grips.
 let shape=new T.Shape();shape.moveTo(-87,-85);shape.lineTo(-87,85);shape.lineTo(87,85);shape.lineTo(87,-85);shape.closePath();
 let hole=new T.Path();hole.moveTo(0,53);hole.lineTo(-51,53);hole.bezierCurveTo(-72,52,-85,-5,-82,-36);hole.quadraticCurveTo(-77,-62,-52,-53);hole.lineTo(-35,-29);hole.quadraticCurveTo(0,-38,35,-29);hole.lineTo(52,-53);hole.quadraticCurveTo(77,-62,82,-36);hole.bezierCurveTo(85,-5,72,52,51,53);hole.closePath();shape.holes.push(hole);
 let g=new T.ExtrudeGeometry(shape,{depth:29,bevelSegments:2,bevelSize:1.04,bevelThickness:1.04,curveSegments:18});
 const insetPrint=texture(768,768,(a,fit,grain)=>{
   a.fillStyle='#f6f5f2';a.fillRect(0,0,768,768);
   // Flecked paper, folded returns and recessed contact edges.
   for(let i=0;i<4;i++){
     a.save();a.translate(384,384);a.rotate(i*pi/2);
     let edge=a.createLinearGradient(0,-384,0,-311);
     edge.addColorStop(0,'#35344161');edge.addColorStop(.17,'#41445032');edge.addColorStop(.58,'#4144500b');edge.addColorStop(1,'#41445000');
     a.fillStyle=edge;a.fillRect(-384,-384,768,73);a.restore()
   }
   a.save();a.translate(384,384);a.scale(768/176,-768/176);
   a.beginPath();for(let point of hole.getPoints(32))a.lineTo(point.x,point.y);a.closePath();
   a.strokeStyle='#c2c0bb';a.lineWidth=1.35;a.shadowColor='#27242d4a';a.shadowBlur=15;a.stroke();
   a.restore();
   for(let i=0;i<2;i++){
     a.save();a.translate(384,384);a.rotate(i*pi);
     a.strokeStyle='#c5c6c7';a.lineWidth=1.6;a.beginPath();
     a.moveTo(-382,-379);a.lineTo(-290,-305);a.lineTo(-236,-305);
     a.moveTo(382,-379);a.lineTo(290,-305);a.lineTo(236,-305);a.stroke();
     a.translate(0,2);a.strokeStyle='#fff';a.stroke();a.restore()
   }
   grain(13);
 });
 const {position,uv}=g.attributes;
 for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/176,.5+position.getY(i)/176);
 let tray=new T.Mesh(g,[cardboard(0xffffff,insetPrint),paper]);tray.receiveShadow=tray.castShadow=true;tray.position.z=-34;insert.add(tray);
 for(let s of [-1,1]){
  cube(insert,[s*68,70,-3.96],[33,.67,.42],paper);cube(insert,[s*68,-70,-3.96],[33,.67,.42],paper)
 }
 cube(insert,[0,72,-3.91],[34,.58,.54],edge,.12);
 let ambient=new T.HemisphereLight(0xfffefa,0xc5c5d0,1.72);
 let key=new T.DirectionalLight(0xfffcf4,2.1);key.position.set(-255,360,470);
 key.castShadow=true;key.shadow.mapSize.set(1024,1024);
 Object.assign(key.shadow.camera,{left:-171,right:171,top:201,bottom:-201,near:100,far:1130});
 key.shadow.normalBias=.24;key.shadow.bias=-.0002;key.shadow.intensity=.68;key.shadow.camera.updateProjectionMatrix();
 let fill=new T.DirectionalLight(0xe6eaff,.88);fill.position.set(6,2,4);
 scene.add(ambient,key,fill);
 function pose(p,mobile){
   const f=ease(.006,.091,p),slide=ease(.081,.223,p),lower=ease(.285,.396,p);
   root.visible=p<.399; sleeve.visible=p<.258; insert.visible=p<.396;
   if(!root.visible)return;
   flap.rotation.x=-2.08*f; tongue.rotation.x=1.45*ease(.001,.043,p);
   tabs.forEach((b,i)=>b.rotation.z=(i?-1:1)*2.16*ease(.049,.099,p));
   sleeve.position.y=-slide*347-ease(.19,.254,p)*239;
   let sw=ease(.216,.318,p);
   cover.rotation.x=-sw*2.15;
   fold.rotation.x=1.47*ease(.207,.257,p);
   insert.position.set(0,-lower*(mobile?607:441),-lower*97);
   insert.rotation.x=-.44*lower;
 }
 return {root,insert,sleeve,cover,pose,key};
}
