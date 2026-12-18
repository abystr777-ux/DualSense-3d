import * as T from 'three';
import {parts,dict,uniform,device,refine} from './studio.js';
import {carton,artwork,clamp,mix,ease} from './package.js';
const pi=Math.PI;
const v=new T.Vector3(),w=new T.Vector3(),q=new T.Quaternion(),k=new T.Quaternion(),e=new T.Euler();
const blackList=new Set(['back','front','trim','touch','diffuser','home','mute','options','create','dpad','tri','sqr','cross','circle','capL','capR','L1','L2','R1','R2','usb','jack']);
export async function makeView(canvas,invalidate){
 const art=await artwork(),ctx=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance',preserveDrawingBuffer:false});
 if(!ctx)throw Error('WebGL2 unavailable');
 let renderer=new T.WebGLRenderer({canvas,context:ctx,antialias:true,alpha:true});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.setClearColor(0,0);
 let camera=new T.PerspectiveCamera(20,1,1,3000),scene=new T.Scene(),rig=new T.Group(),orbit=new T.Group(),packs=new T.Group();
 scene.add(orbit);orbit.add(rig);rig.add(device,packs);
 let pack=carton(packs,art);
 camera.position.set(0,0,1200);
 const shade=document.getElementById('shadow'),locator=document.getElementById('locator');
 const bounds=new T.Box3(),projectModel=new T.Matrix4();
 let W=0,H=0,mobile=false,portrait=false,point=new T.Vector2(),ray=new T.Raycaster(),dpr=1;
 const shadowScene=new T.OrthographicCamera(-1,1,1,-1,10,1100);
 const rt=new T.WebGLRenderTarget(1024,1024,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});
 rt.depthTexture=new T.DepthTexture(1024,1024,T.UnsignedIntType);
 const cast=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide});
 let shadowState='';
 function resize(width,height,quality=1){
    W=width;H=height;portrait=W/H<.92;mobile=W<700||portrait;
    let desired=Math.min(mobile?2.45:1.75,Math.max(1,window.devicePixelRatio));
    dpr=Math.max(.85,Math.min(desired,Math.sqrt((mobile?1740000:3100000)/(W*H)))*quality);
    renderer.setPixelRatio(dpr);renderer.setSize(W,H,false);camera.aspect=W/H;
    shadowState='';invalidate()
 }
 function castShadow(p,extent,cache){
   if(shadowState!==cache){
    let light=shadowScene;light.left=-extent;light.right=extent;light.bottom=-extent;light.top=extent;
    light.position.set(-260,412,389);light.lookAt(0,0,0);light.updateMatrixWorld();light.updateProjectionMatrix();
    uniform.lightVP.value.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse);
    scene.overrideMaterial=cast;
    renderer.setRenderTarget(rt);renderer.render(scene,light);renderer.setRenderTarget(null);
    scene.overrideMaterial=null;
    shadowState=cache;
   }
   uniform.shadowTex.value=rt.depthTexture;uniform.shadeOn.value=1;
 }
 function draw(p,state){
   const {focus,rx,ry,zoom,clean}=state;
   uniform.traced.value=state.target?.number||0;
   refine(focus);
   let short=H<560&&W>H;
   let padTop=clean?H*.042:short?57:mobile?117:94;
   let padBottom=clean?H*.05:short?66:mobile?153:114;
   if(focus||state.target)padBottom=state.detailPad||(short?98:mobile?213:196);
   if(state.target){
     padTop=short?58:(state.detailTop||151);
     padBottom=Math.max(padBottom,short?123:mobile?(W<380?217:193):221);
   }
   let usable=Math.max(H-padTop-padBottom,H*((focus||state.target)? .30:.38)),capW=clean?.951:short?.76:portrait?.95:.82;
   let width=W*capW;
   const fit=(x,y)=>Math.max(x*H/width,y*H/usable);
   let a=ease(0,.098,p), b=ease(.087,.211,p),c=ease(.195,.31,p),
    d=ease(.283,.399,p),f=ease(.357,.477,p),g=ease(.46,.656,p),z=ease(.665,.997,p);
   let sx=.224+.27*a-.29*b-.26*c-.18*d+.36*f-(portrait?1.12:.71)*g+(portrait?.98:.56)*z;
   let sy=.425+.18*a-.31*b+.24*c-.94*d+.49*f-(portrait?.37:.89)*g+(portrait?.29:.75)*z;
   let sz=-.038+.106*a-.078*b-.04*c+.154*d-.12*f-.09*g+.074*z;
   let high=fit(portrait?248:288,short?282:244);
   high=mix(high,fit(portrait?268:300,359),a);high=mix(high,fit(portrait?264:240,268),b);high=mix(high,fit(portrait?268:243,298),c);
   high=mix(high,fit(portrait?176:199,145),d);
   high=mix(high,fit(portrait?167:186,139),f);
   high=mix(high,fit(portrait?255:340,portrait?350:240),g);
   high=mix(high,fit(portrait?354:622,portrait?531:322),z);
   high+=fit(portrait?78:7,0)*(ease(.23,.268,p)-ease(.286,.339,p));
   const flapMargin=portrait?clamp((776-H)/129)*(ease(.017,.056,p)-ease(.092,.132,p)):0;
   high*=1+.125*flapMargin;
   let yBox=(ease(.073,.141,p)-ease(.141,.215,p))*54-16*flapMargin;
   high+=fit(7,70)*(ease(.11,.141,p)-ease(.15,.202,p));
   high+=fit(14,32)*(ease(.261,.296,p)-ease(.304,.342,p));
   let hold=7*(ease(.27,.34,p)-ease(.34,.415,p));
   let lift=-(ease(.278,.34,p)-ease(.34,.399,p))*11;
   rig.rotation.set(sx,sy,sz,'XYZ');rig.position.set((portrait?-31:-23)*(ease(.22,.273,p)-ease(.29,.335,p)),yBox+hold+lift,0);
   orbit.rotation.set(rx,ry,0,'YXZ');
   device.visible=p>=.225||!!focus;
   pack.pose(p,portrait);packs.visible=p<.399&&!focus;
   pack.key.castShadow=!state.fast&&!focus&&p<.396;
   renderer.shadowMap.enabled=pack.key.castShadow;
   pack.insert.position.z-=ease(.284,.336,p)*120;
   uniform.unpack.value=ease(.485,.565,p);
   uniform.shadeOn.value=0;
   
   if(focus){
      rig.rotation.set(0,0,0);rig.position.set(0,0,0);
      let rot=focus.turn;let mr=focus.id==='back'?3.09:rot[1];
      q.setFromEuler(e.set(rot[0],mr,rot[2]));
      for(let piece of parts){
        let mesh=piece.mesh;mesh.scale.setScalar(1);
        mesh.visible=piece===focus;
        if(!mesh.visible)continue;
        mesh.quaternion.copy(q);
        mesh.position.copy(piece.pivot).applyQuaternion(q).multiplyScalar(-1);
      }
      high=fit(focus.radius*(portrait?2.25:3.46),focus.radius*2.48);
      uniform.unpack.value=1;
   }else if(p<.46){
      for(let piece of parts){
        piece.mesh.visible=state.hidden?.size?!state.hidden.has(piece.category):blackList.has(piece.id);
        piece.mesh.castShadow=p<.345;
        piece.mesh.scale.setScalar(1);piece.mesh.rotation.set(0,0,0);piece.mesh.position.set(0,0,0);
      }
   }else{
      const inv=k.copy(rig.quaternion).invert();
      for(let t of parts){
        let m=t.mesh; m.visible=!state.hidden?.has(t.category);
        const stagger=t.phase;
        let u=ease(.463+stagger*.236,.626+stagger*.231,p);
        if(t.id.startsWith('cap'))u=ease(.461,.59,p);
        if(t.id==='trim')u=ease(.482,.664,p);
        if(t.id==='touch')u=ease(.476,.618,p);
        let release=ease(.616+stagger*.152,.902+stagger*.118,p);
        let dest=portrait?t.layoutPhone:t.layout;
        let wing=t.id=='trim'||t.id=='frame'?-1:t.id=='front'||t.id=='back'?1:0;
        let layer=t.layer;
        if(t.id.startsWith('cap'))layer+=20;
        if(t.id==='back')layer-=8;
        let arc=Math.sin(release*pi);
        let s=clamp(t.pivot.x/40,-1,1);
        let x=t.pivot.x*(1+u*(.18+stagger*.48))+u*(t.category===3?s*29:0);
        let y=t.pivot.y*(1+u*(.17+stagger*.31))+u*(wing*(portrait?15:34)+(t.category===3?17:0));
        v.set(x,y,t.pivot.z+layer*u);
        v.lerp(w.set(...dest).applyQuaternion(inv),release);
        v.x+=s*arc*(portrait?7:13);v.y+=arc*wing*(portrait?7:13);
        let angle=t.turn,spin=t.category===6?u*3*pi*2:0;
        q.setFromEuler(e.set(angle[0],angle[1],angle[2]));
        q.premultiply(inv);m.quaternion.setFromEuler(e.set(-.1*wing*u,.13*s*u,.05*s*u));
        m.quaternion.slerp(q,release);
        if(spin)m.rotateZ(spin);
        // A mild magnification keeps surface-mount parts pickable at overview size.
        const micro=t.id.startsWith('smd'),tiny=t.id.startsWith('wiper')||t.id.startsWith('trace');
        const size=micro?1+release*(portrait?.6:.4):tiny?1+release*(portrait?.35:.15):1;
        m.scale.setScalar(size);
        m.position.copy(v).sub(w.copy(t.pivot).multiplyScalar(size).applyQuaternion(m.quaternion));
      }
   }
   if(state.angle){
     const targets={front:[0,0],rear:[0,Math.PI],side:[0,-Math.PI/2],top:[Math.PI*.5,0]};
     let [x,y]=targets[state.angle];
     orbit.rotation.set(rx,ry,0,'YXZ');
     let b=q.setFromEuler(e.set(x,y,0));
     if(focus)b.multiply(k.copy(focus.mesh.quaternion).invert());
     else if(p<.87)b.multiply(k.copy(rig.quaternion).invert());
     orbit.quaternion.multiply(b);
   }
   if(!focus&&p>.475&&p<.90&&!state.fast){
      castShadow(p,119+58*g+147*z,[p,rx,ry,state.angle,state.mask].join(','));
   }else {shadowState=''}
   if(portrait&&!focus)high+=fit(24,0)*(ease(.685,.766,p)-ease(.788,.876,p));
   let dyn=focus?Math.max(focus.radius*13,110):1200;
   camera.position.z=dyn;camera.near=Math.max(.5,dyn-(focus?4*focus.radius:810));camera.far=dyn+(focus?4*focus.radius:840);camera.fov=2*Math.atan(high/(2*dyn*zoom))*180/pi;
   let centerShift=(padTop-padBottom)*.5;
   if(state.panX||state.panY)centerShift+=state.panY;
   camera.setViewOffset(W,H,-state.panX||0,-centerShift,W,H);
   camera.updateProjectionMatrix();
   renderer.render(scene,camera);
   if(state.target){
     const mesh=state.target.mesh;
     // Use the rotated silhouette instead of projecting a loose local AABB.
     projectModel.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld);
     const positions=mesh.geometry.attributes.position;
     bounds.makeEmpty();
     for(let i=0;i<positions.count;i++)bounds.expandByPoint(v.fromBufferAttribute(positions,i).applyMatrix4(projectModel));
     const {min,max}=bounds;
     const px=W*(.5+(min.x+max.x)*.25),py=H*(.5-(min.y+max.y)*.25);
     const dx=Math.max(26,W*(max.x-min.x)*.5+14),dy=Math.max(26,H*(max.y-min.y)*.5+14);
     locator.style.width=dx+'px';locator.style.height=dy+'px';
     locator.style.transform='translate3d('+(px-dx*.5)+'px,'+(py-dy*.5)+'px,0)';
   }
   let dims=W>H?Math.min(width,usable*1.35):width;
   let yGround=Math.min(usable*.5,(p<.27?106:57)*H/high);
   let bottom=H*.5+(padTop-padBottom)*.5+yGround;
   let opacity=focus?0:(1-ease(.476,.626,p))*(1-ease(1.05,1.42,zoom))*(1-.64*(a-b));
   shade.style.opacity=focus?.45:opacity;
   if(focus)bottom=H*.5+(padTop-padBottom)*.5+Math.min(H*.19,focus.radius*H/high*.91);
   shade.style.transform='translate3d('+Math.round(W*.5+state.panX)+'px,'+Math.round(bottom+state.panY+12)+'px,0) translate(-50%,-50%) scale('+Math.min(1.3,zoom)*(dims/500)*(.67+d*.11)+')';
   
 }
 function project(t){
   let p=t.pivot.clone().applyMatrix4(t.mesh.matrixWorld).project(camera);
   return [(1+p.x)*W/2,(1-p.y)*H/2,p.z]
 }
 function pick(x,y,pointType,p){
   if(p<.296)return null;
   point.set(x/W*2-1,-y/H*2+1);
   ray.setFromCamera(point,camera);
   let hits=ray.intersectObjects(parts.filter(o=>o.mesh.visible).map(o=>o.mesh),false);
   if(hits.length)return hits[0].object.userData.part;
   if(p<.61)return null;
   let min=pointType==='touch'?22:7,best=null;
   for(let part of parts){
     if(!part.mesh.visible||part.radius>17)continue;
     let [cx,cy]=project(part);let d=Math.hypot(cx-x,cy-y);
     if(d<min){min=d;best=part}
   }
   return best;
 }
 // Touch all material and depth variants before the scroll starts.
 async function prepare(){
   if(renderer.compileAsync)await renderer.compileAsync(scene,camera);
   const initial={rx:0,ry:0,zoom:1,clean:false,focus:null,panX:0,panY:0};
   const width=W,height=H,ratio=dpr;
   renderer.setPixelRatio(1);renderer.setSize(72,72,false);
   draw(.104,initial);draw(.302,initial);draw(.64,initial);draw(.41,initial);
   renderer.setPixelRatio(ratio);renderer.setSize(width,height,false);
   shadowState='';
 }
 return {resize,draw,pick,project,renderer,camera,scene,prepare};
}
