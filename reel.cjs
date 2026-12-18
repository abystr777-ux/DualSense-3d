const {boot,fs,sharp}=require('./driver.cjs');
const css=`
*,*:before,*:after{transition:none!important;animation:none!important}
#camera,#clean,.tools,#play,#restart,#hint,#angles,#reveal,#normal #chapters:after,#layerMenu{display:none!important}
header{left:0;right:0;justify-content:center;top:56px}
.brand{gap:14px}
.brand .logo{width:44px;height:40px}
.brand h1{font-size:26px;line-height:1.04}
.brand p{font-size:10px}
#chapters{left:47px;right:47px;bottom:85px}
#chapters b,.spread #chapters b{font-size:11.5px;font-weight:650}
#transport{bottom:36px;background:none;border-radius:0;box-shadow:none;padding:0;width:310px;max-width:none;gap:0}
#transport .caption{inset-inline:0;color:#505561;font-size:12px;top:4px}
#transport .line{height:2px;top:7px;left:5px;right:5px;background:#ccd0d5}
#transport .line b{box-shadow:0 0 0 2px #e9ebee;top:-4px;bottom:-4px;width:10px}
#transport #rail{height:44px}
#status{font-size:12px}
#normal{position:absolute;inset:0;transform:translateY(var(--shift,0));opacity:var(--fade,1)}
`;
function ease(l,h,x){let k=Math.max(0,Math.min(1,(x-l)/(h-l)));return k*k*(3-2*k)}
// Seconds to scroll position. Hermite interpolation with monotonic knot velocities.
const anchors=[[0,0],[.45,.005],[1.68,.084],[2.64,.144],[3.57,.217],[4.4,.28],[5.16,.313],[6.23,.389],[7.54,.449],[8.05,.48],[9.24,.586],[10.49,.674],[11.68,.76],[13.46,.937],[14.68,1],[15.33,1],[17.04,.682],[18.06,.448],[18.44,.401],[19.68,.22],[20.7,.079],[21.5,0],[21.9,0]];
function timecode(t){
 let i=anchors.findIndex(a=>a[0]>t)-1;
 if(i<0)return 0;
 const diff=k=>(anchors[k+1][1]-anchors[k][1])/(anchors[k+1][0]-anchors[k][0]);
 const vel=k=>{if(k<1||k>=anchors.length-1)return 0;let a=diff(k-1),b=diff(k);return a*b>0?2*a*b/(a+b):0};
 let [x,y]=anchors[i],[end,last]=anchors[i+1],d=end-x,u=(t-x)/d;
 return y+(last-y)*(3-2*u)*u*u+d*u*(1-u)*((1-u)*vel(i)-u*vel(i+1));
}
(async()=>{
let full=process.argv.includes('--export');
let {b,p,errors}=await boot(432,768,'lab.html',{context:{isMobile:true,hasTouch:true,deviceScaleFactor:full?2.5:1.25}});
await p.addStyleTag({content:css});
await p.evaluate(full=>{lab.view.resize(432,768,full?1.1:1);lab.st.clean=false},full);
let frames=full?Array.from({length:1314},(_,i)=>i/60):[0,1.22,2.7,3.55,4.4,4.96,5.25,5.63,6.12,7.44,8.52,9.52,10.48,11.38,12.41,13.43,14.74,16.3,18.3,19.5];
fs.mkdirSync('clip60',{recursive:true});
for(let i=0;i<frames.length;i++){
 let t=frames[i],n=timecode(t),y=ease(.115,.153,n)-ease(.193,.22,n),shift=ease(.29,.32,n)-ease(.375,.403,n);
 let f={n,y,shift,
 rx:-.022*Math.sin(t*.97)*(1-ease(10,14,t)),ry:.09*Math.sin(t*.73)*Math.sin(t/21.9*Math.PI),
 zoom:1-.065*(ease(.016,.052,n)-ease(.082,.107,n))-.218*y-.11*shift-.08*(ease(.51,.667,n)-ease(.82,.93,n))-.09*ease(.8,.96,n),
 fade:1-Math.max((ease(.133,.151,n)-ease(.216,.235,n)),ease(.296,.321,n)-ease(.371,.398,n))};
 f.ry*=1-ease(17,21,t);f.rx*=1-ease(16.55,17.1,t);
 await p.evaluate(f=>{
   const {st,view}=lab;st.panX=0;st.panY=-f.y*13-f.shift*26-14*Number(f.n>.75)*Math.min(1,Math.max(0,(f.n-.75)/.12));st.zoom=f.zoom;st.rx=f.rx;st.ry=f.ry;
   lab.display(f.n);view.draw(f.n,st);
   if(f.n<.01)document.getElementById('status').textContent='Распаковка';
   document.documentElement.style.setProperty('--fade',f.fade);
   document.querySelector('.line b').style.setProperty('--px',300*f.n+'px')
 },f);
 await p.screenshot({path:'clip60/'+(full?'f':'p')+String(i).padStart(4,'0')+'.jpg',quality:98,type:'jpeg'});
 if(i%90===0)console.log(i,new Date().toISOString());
}
console.log(errors);
await b.close()})().catch(e=>{console.log(e);process.exit(1)})
