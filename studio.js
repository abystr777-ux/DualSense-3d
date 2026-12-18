import * as T from 'three';
import { unzlibSync } from 'fflate';
import geometryBytes from './geo.bin';
import rows from './geo.json';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const paints = {
 shell:[0xaeafba,.42,1],caseRear:[0xabacb4,.52,3],center:[0x636773,.44,1],pad:[0xa6a7b3,.55,2],well:[0x525562,.47], ring:[0x22232c,.4],
 grip:[0x292a32,.68,4], black:[0x10121a,.6],rim:[0x191c25,.29],key:[0x9295a1,.39,1],trigger:[0x191d29,.29,5],
 steel:[0xbec1cb,.24,10],brass:[0xe8b867,.34,10],psY:[0xffb60c,.37,7], psR:[0xfb2845,.31], psB:[0x198def,.37,7],fiber:[0x171b23,.28,6],
 face:[0x22242e,.19,11],dtop:[0x292b33,.23,12],stem:[0x242631,.37],
 abs:[0x252731,.49],edge:[0x333743,.41],rubber:[0x373a44,.66],polym:[0x464956,.55],silicon:[0xd6d9db,.63],nylon:[0xefeee5,.49],
 tin:[0x8c949d,.31,10],chrome:[0xd1d2d3,.19,10],motor:[0x575962,.26,10],screw:[0x525762,.27,10],gold:[0xffc767,.27,10],copper:[0xbd7539,.3,10],
 pcb:[0x22624b,.48,14],pcbEdge:[0x206850,.45],ic:[0x1e222b,.58],print:[0xd8dcd5,.64],padBlue:[0x4267b1,.34],foil:[0x4284c4,.34,16],
 green:[0x239687,.43],solder:[0xafb1b2,.23,10],orange:[0xdc842c,.39],blue:[0x256ad1,.4],red:[0xc33842,.42],cell:[0x777a81,.57,15],
};
export const uniform={unpack:{value:0},ink:{value:null},shadowTex:{value:null},lightVP:{value:new T.Matrix4()},shadeOn:{value:0},cellInk:{value:null},label:{value:null},marked:{value:-1},over:{value:0}};
uniform.traced={value:0};
export const shellShader=new T.ShaderMaterial({
 side:T.DoubleSide,uniforms:uniform,
 vertexShader:`
 attribute vec4 surface;
 attribute vec4 meta;
 varying vec3 vN;varying vec3 vP;varying vec3 pt;
 varying vec4 paint;varying vec4 props;
 varying vec4 shadowCoord;
 uniform mat4 lightVP;
 void main(){
   vec4 wp=modelMatrix*vec4(position,1.);
   vec4 eye=viewMatrix*wp;
   vP=-eye.xyz; pt=position;vN=normalMatrix*normal;
   paint=surface;props=meta;shadowCoord=lightVP*wp;
   gl_Position=projectionMatrix*eye;
 }`,
 fragmentShader:`
 precision highp float;
 varying vec3 vN;varying vec3 vP;varying vec3 pt;
 varying vec4 paint;varying vec4 props;
 varying vec4 shadowCoord;
 uniform float unpack,over,marked,shadeOn,traced;
 uniform sampler2D ink,shadowTex,label,cellInk;
 float noise(vec2 p){
   vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));v+=dot(v,v.yzx+33.33);
   return fract((v.x+v.y)*v.z);
 }
 float line(float d,float w){float f=max(fwidth(d)*.62,.022);return 1.-smoothstep(w-f,w+f,abs(d));}
 float bar(vec2 p,vec2 a,vec2 b,float w){
   vec2 s=b-a,t=p-a; return line(length(t-s*clamp(dot(t,s)/dot(s,s),0.,1.)),w);
 }
 float panel(vec3 r,vec3 direction,float w,float h,float blur){
   vec3 y=normalize(cross(direction,vec3(1.,0.,0.)));vec3 x=normalize(cross(direction,y));
   float d=max(abs(dot(r,x))/w,abs(dot(r,y))/h);
   return (1.-smoothstep(1.-blur,1.+blur,d))*smoothstep(.0,.4,dot(r,direction));
 }
 float shadows(vec3 n){
    if(shadeOn<.5)return 1.;
    vec3 sc=shadowCoord.xyz*.5+.5;
    if(min(sc.x,sc.y)<.0||max(sc.x,sc.y)>1.)return 1.;
    float sum=0.;
    float bias=.0011+.0017*(1.-max(dot(n,normalize(vec3(-.5,1.,.55))),0.));
    float angle=noise(floor(gl_FragCoord.xy))*6.28;
    vec2 delta=vec2(cos(angle),sin(angle))*.0007;
    for(int k=0;k<8;k++){
       float dz=sc.z-textureLod(shadowTex,sc.xy+delta*sqrt(float(k)+.4),0.).r;
       sum+=smoothstep(bias,bias+.0008,dz);
       delta=mat2(-.737,.675,-.675,-.737)*delta;
    }
    return 1.-sum*.045;
 }
 void main(){
   vec3 n=normalize(vN); if(!gl_FrontFacing)n=-n; vec3 v=normalize(vP);
   vec3 col=paint.rgb; float rough=paint.w;
   float ao=mix(props.x,props.y,unpack);
   int mat=int(floor(props.z+.5));
   float grain=noise(gl_FragCoord.xy)-.5;
   vec2 p=pt.xy, cap=vec2(0.);
   if(mat==3){
     if(abs(p.x)<28. && abs(p.y-20.)<11.5 && pt.z<0.){
       float mark=texture2D(label,(p-vec2(0.,20.))/vec2(56.,23.)+.5).r;
       col*=.36+.64*mark;
     }
     if(p.y<1. && abs(p.x)>44.){
       // Resolve the grip texture only when the projected pitch is large enough.
       vec2 uv=vec2(abs(p.x)-.24*p.y-.34*pt.z,p.y+.24*abs(p.x)-.43*pt.z)*1.43;
       vec2 grid=fract(uv)-.5;
       vec2 tile=mod(floor(uv),2.);
       float d=tile.x<.5?(tile.y<.5?length(grid)-.285:max(abs(grid.x),abs(grid.y))-.255)
          :(tile.y<.5?max(abs(grid.x)*.866+.5*grid.y,-grid.y)-.18:
             max(.707*abs(abs(grid.x)-abs(grid.y)),max(abs(grid.x),abs(grid.y))-.235));
       float cover=1.-smoothstep(.105,.4,max(fwidth(uv.x),fwidth(uv.y)));
       float relief=1.-smoothstep(.036,.105,abs(d));
       col*=.99+.09*cover*(relief-.33);
     }
   }else if(mat==1&&abs(p.x)<1.9&&p.y< -9.45&&p.y> -13.45&&pt.z>11.8){
     vec2 q=vec2(p.x,(p.y+11.38)*.94);
     float mic=bar(q,vec2(0.,-.12),vec2(0.,.77),.44);
     float outline=line(length(vec2(q.x,min(q.y+.12,0.)))-.91,.121)*(1.-smoothstep(.1,.33,q.y));
     float stand=bar(q,vec2(0.,-.98),vec2(0.,-1.42),.126);
     col=mix(col,vec3(.76,.77,.80),max(max(mic,outline),stand)*.71);
   }else if(mat==1&&p.y>41.8&&abs(p.x)>32.&&abs(p.x)<39.){
     vec2 q=vec2(abs(p.x)-35.5,p.y-44.07);
     if(p.x>0.)col*=1.-.56*line(abs(q.y),.16)*step(abs(q.x),1.22)-.56*line(abs(q.y)-.8,.14)*step(abs(q.x),1.22);
     else col*=1.-.6*max(bar(q,vec2(.02,.02),vec2(.09,1.4),.15),max(bar(q,vec2(.88,-.36),vec2(1.38,.94),.16),bar(q,vec2(-.73,.02),vec2(-1.3,1.33),.16)));
   }else if(mat==11){
     vec2 b=p-vec2(48.57,21.56);
     cap=(b-(abs(b.x)>abs(b.y)?vec2(sign(b.x)*11.42,0.):vec2(0.,sign(b.y)*11.46)))/4.91;
     float shape; vec3 c;
     if(abs(b.x)>abs(b.y)){
       if(b.x>0.){c=vec3(1.,.43,.53); shape=line(length(p-vec2(60.02,21.6))-3.01,.274);}
       else {c=vec3(.93,.65,.89);vec2 q=abs(p-vec2(37.22,21.59));shape=line(max(q.x,q.y)-2.57,.267);}
     }else{
       if(b.y>0.){c=vec3(.12,.83,.68);vec2 q=p-vec2(48.58,32.85);shape=line(max(abs(q.x)*.866+q.y*.5,-q.y)-1.74,.26);}
       else{c=vec3(.35,.68,1.);vec2 q=p-vec2(48.58,10.15);shape=line((abs(q.x)-abs(q.y))*.707,.293)*smoothstep(-2.87,-2.36,-max(abs(q.x),abs(q.y)));}
     }
     col=mix(col,c,shape);
   }else if(mat==12){
     vec2 b=p-vec2(-48.68,21.54);vec2 q=abs(b.x)>abs(b.y)?vec2(b.y,abs(b.x)):vec2(b.x,abs(b.y));
     col=mix(col,vec3(.87,.87,.91),1.-smoothstep(-.12,.12,max(abs(q.x)*.8+(q.y-10.4)*.69,8.2-q.y)));
   }else if(mat==4){
     vec2 g=vec2(abs(p.x)-24.78,p.y+.10);
     float rr=length(g);
     float k=sin(atan(g.y,g.x)*92.);
     float edge=smoothstep(7.7,9.,rr);
     col*=1.+.065*k*edge+.08*line(rr-8.42,.09)-.065*line(rr-7.9,.12);
     n.xy+=.036*k*edge*normalize(g+vec2(.0001)); n=normalize(n);
   }else if(mat==7){col=mix(col,vec3(.02,.74,.57),smoothstep(.53,1.22,p.y+.4*p.x));}
   else if(mat==14){vec2 uv=vec2(p.x/120.+.5,(p.y+21.)/72.);col=texture2D(ink,uv).rgb;}
   else if(mat==15){
     vec2 u=(p-vec2(0.,15.))/vec2(47.,31.);
     if(abs(u.x)<.49 && abs(u.y)<.49){
       vec2 uv=vec2(pt.z<0.?-u.x:u.x,u.y)+.5;
       col=mix(col,vec3(.85,.85,.82),texture2D(cellInk,uv).r*.9);
     }
   }else if(mat==16){col*=.69+.38*step(.32,fract(p.x*1.7));}
   float micro= (mat==2||mat==4||mat==3)?.044:(mat==1?.029:.011);
   float metal=mat==10?1.:0.;
   float nv=max(.0,dot(n,v)); float fres=pow(1.-nv,3.);
   vec3 r=reflect(-v,n);
   float key=clamp(dot(n,normalize(vec3(-.62,.86,.93))),0.,1.);
   float fill=clamp(dot(n,normalize(vec3(.74,.27,.68))),0.,1.);
   float rim=clamp(dot(n,normalize(vec3(.46,.79,-.67))),0.,1.);
   vec3 diff=col*(.45+.16*n.y+.463*key+.237*fill+.24*rim);
   diff*=vec3(1.0,.994,.99)+vec3(-.022,-.007,.038)*(1.-key);
   float gloss=pow(1.-rough,2.);
   float a=panel(r,normalize(vec3(-.57,.82,.22)),.65,.31,rough*1.36);
   float b=panel(r,normalize(vec3(.89,.46,-.3)),.78,.18,rough*1.27);
   float c=panel(r,normalize(vec3(.15,.83,.57)),.12,.76,rough*1.82);
   float spec=pow(max(0.,dot(r,normalize(vec3(-.65,.77,.22)))),3.+rough*2.)*.13+
    pow(max(0.,dot(r,normalize(vec3(.67,.75,-.29)))),6.)*.11;
   float shine=(a*.47+b*.5+c*.14)*gloss;
   vec3 light=diff+vec3(.97,.98,1.)*(spec*(.44+gloss)+shine*(.68+fres*.28)+fres*(.07+.32*gloss));
   if(mat==11||mat==12){
     // Broad moving studio softbox reflected by the clear button caps.
     float sweep=dot(r,vec3(-.25,.84,.09))+.43*cap.y-.081*cap.x;
     float reflection=smoothstep(.04,.129,sweep)*(1.-smoothstep(.44,.9,sweep));
     float coat=mat==11?.226:.149;
     light=mix(light,vec3(.95,.969,1.),coat*reflection*smoothstep(.27,.91,nv));
     if(mat==11)light+=line(length(cap)-.906,.022)*.15*smoothstep(.17,.79,cap.y)*nv;
   }
   if(metal>.5){
     light=mix(light,col*(.58+.39*smoothstep(-.25,.25,r.y)+.17*pow(abs(r.x),2.)-.35*exp(-abs(r.y-.13)*9.)) + shine*.74,.76);
   }
   if(mat==6)light+=vec3(.0,.015,.045)*(1.-unpack);
   float occ=.51+.49*pow(clamp(ao,0.,1.),.66);
   light*=occ*shadows(n);
   if(abs(marked-props.w)<.25)light=mix(light,vec3(.1,.45,.97),over*(.185+.48*fres));
   if(traced>.5){
     if(abs(traced-props.w)<.25)light=mix(light,vec3(.07,.36,.95),.11+.5*fres);
     else light=mix(light,vec3(.933,.939,.954),.72);
   }
   light+=micro*grain;
   gl_FragColor=vec4(light,1.);
 }`
});
const v3=(...args)=>new T.Vector3(...args);
export const parts=[], dict={}, device=new T.Group();
let current;
export function part(id,category,title,desc,layout,layoutPhone,layer,phase,turn=[0,0,0]){
  current={id,category,title,desc,layout,layoutPhone,layer,phase,turn,number:parts.length+1,prims:[]}; dict[id]=current;parts.push(current);
  return current;
}
function addGeo(g,mat,pos,rot,occ,owner=current,recipe=false){
 if(!recipe && !occ){
   const o=g.parameters;
   let high=null;
   if(g.type==='TubeGeometry'){
     high=()=>new T.TubeGeometry(o.path,3*o.tubularSegments,o.radius,22,false);
   }else if(g.type==='TorusGeometry'){
     high=()=>new T.TorusGeometry(o.radius,o.tube,22,Math.max(76,o.tubularSegments));
   }else if(g.type==='CylinderGeometry'){
     high=()=>new T.CylinderGeometry(o.radiusTop,o.radiusBottom,o.height,Math.max(o.radialSegments,68));
   }else if(g.type==='RoundedBoxGeometry'){
     high=()=>new RoundedBoxGeometry(o.width,o.height,o.depth,4,o.radius);
   }
   if(high){
      const offset=owner.prims.length;
      (owner.detail??=[]).push({offset,make:()=>{
       const temp={number:owner.number,prims:[]};
       addGeo(high(),mat,pos,rot,null,temp,true);
       return temp.prims[0];
      }});
   }
 }
 if(!paints[mat])throw new Error('material '+mat);
 if(!owner)throw new Error('part '+mat);
 if(!g.index){let a=[];for(let i=0;i<g.attributes.position.count;i++)a.push(i);g.setIndex(a)}
 for(let k in g.attributes)if(!['normal','position'].includes(k))g.deleteAttribute(k);
 if(rot)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot,'XYZ')));
 if(pos)g.translate(...pos);
 const [hex,rough,code=0]=paints[mat], count=g.attributes.position.count,S=new Float32Array(count*4),M=new Float32Array(count*4);
 const r=(hex>>>16)/255,b=(hex&255)/255,green=((hex>>>8)&255)/255;
 for(let i=0;i<count;i++){
    S[i*4]=r;S[i*4+1]=green;S[i*4+2]=b;S[i*4+3]=rough;
    M[i*4]=occ?occ[i]/255:1;M[i*4+1]=occ?occ[i+count]/255:1;M[i*4+2]=code;M[i*4+3]=owner.number;
 }
 g.setAttribute('surface',new T.BufferAttribute(S,4));g.setAttribute('meta',new T.BufferAttribute(M,4));
 owner.prims.push(g);
}
export function imported(){
 const data=unzlibSync(geometryBytes);let k=0;
 for(let [name,mat,n,m] of rows){
   let g=new T.BufferGeometry();
   let pos=new Float32Array(n*3),norm=new Float32Array(n*3);
   let v=new DataView(data.buffer,data.byteOffset+k);
   for(let i=0;i<n*3;i++){pos[i]=v.getInt16(i*2,true)/350;norm[i]=v.getInt8(6*n+i)/127;}
   k+=n*9;let occ=data.subarray(k,k+n*2);k+=n*2;
   let index=new Uint16Array(data.slice(k,k+2*m).buffer);k+=2*m;
   g.setAttribute('position',new T.BufferAttribute(pos,3));
   g.setAttribute('normal',new T.BufferAttribute(norm,3));g.setIndex(new T.BufferAttribute(index,1));
   addGeo(g,mat,null,null,occ,dict[name]);
 }
}
export function finish(){
 for(let part of parts){
  if(!part.prims.length)throw Error('empty '+part.id);
  let g=mergeGeometries(part.prims);
  const raise={bat:14.4,holder:11.2,mic2:12.4,frame:3.85,main:5.2,soc:5.2,power:5.2,imu:5.2,clip:5.2};
  if(raise[part.id])g.translate(0,0,raise[part.id]);
  if(part.id==='frame'){
   let v=g.attributes.position; for(let i=0;i<v.count;i++){
    let x=Math.abs(v.getX(i)), y=v.getY(i);
    v.setZ(i,v.getZ(i)-Math.min(11,Math.max(0,(x-37)*.41))*Math.min(1,Math.max(0,(16-y)/42)));
   }
   g.computeVertexNormals();
  }
  g.computeBoundingBox();g.computeBoundingSphere();
  part.pivot=g.boundingBox.getCenter(new T.Vector3());part.ext=g.boundingBox.getSize(new T.Vector3());
  part.mesh=new T.Mesh(g,shellShader);part.mesh.name=part.id;part.mesh.userData.part=part;
  part.radius=g.boundingSphere.radius;
  device.add(part.mesh);
  part.low=g;
  if(!part.detail||part.number<22||['frame','main','holder','mic2','bat','soc','power','clip','imu'].includes(part.id)){
    delete part.prims;delete part.detail;
  }
 }
}
let magnified=null;
export function refine(focus){
 if(magnified===focus)return;
 if(magnified){
    if(magnified.mesh.geometry!==magnified.low)magnified.mesh.geometry.dispose();
    magnified.mesh.geometry=magnified.low;
 }
 magnified=focus;
 if(!focus?.detail)return;
 const components=focus.prims.slice();
 for(let rec of focus.detail)components[rec.offset]=rec.make();
 focus.mesh.geometry=mergeGeometries(components);
}
export function use(id){current=dict[id]}
export function box(mat,pos,size,r=0,rot){let g=r?new RoundedBoxGeometry(...size,1,r):new T.BoxGeometry(...size);addGeo(g,mat,pos,rot)}
export function cyl(mat,pos,r,h,rot=[Math.PI/2,0,0],seg=20,rBot=r){addGeo(new T.CylinderGeometry(r,rBot,h,seg),mat,pos,rot)}
export function ring(mat,pos,r,t,rot,seg=28){addGeo(new T.TorusGeometry(r,t,6,seg),mat,pos,rot)}
export function wire(mat,points,r=.39,segments=12,tubes=6){
 const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>v3(x,y,z)));
 addGeo(new T.TubeGeometry(path,segments,r,tubes,false),mat)
}
export function slab(mat,outline,z,depth,holes=[],bevel=.22){
 let s=new T.Shape(outline.map(p=>new T.Vector2(...p)));
 for(let [x,y,r] of holes){let hh=new T.Path();hh.absarc(x,y,r,0,Math.PI*2,true);s.holes.push(hh)}
 let g=new T.ExtrudeGeometry(s,{depth:depth-2*bevel,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,curveSegments:12});
 addGeo(g,mat,[0,0,z+bevel])
}
export function spring(mat,pos,r,t,count,len,tilt=0,ends=false){
 let pts=[];
 if(ends)pts.push([pos[0]-len*.5,pos[1]-r*2,pos[2]+r*2]);
 for(let j=0;j<=count*20;j++){let a=j*.31415926;let x=(j/(count*20)-.5)*len,y=Math.sin(a)*r;pts.push([pos[0]+x*Math.cos(tilt)-y*Math.sin(tilt),pos[1]+x*Math.sin(tilt)+y*Math.cos(tilt),pos[2]+Math.cos(a)*r]);}
 if(ends)pts.push([pos[0]+len*.5+1,pos[1]+r*2,pos[2]+r*2]);
 wire(mat,pts,t,count*15,5)
}
