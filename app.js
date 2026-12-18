import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {makeView} from './scene.js';
import {assembly} from './modules.js';
import {groups} from './controller.js';
import {parts,dict,uniform} from './studio.js';
import {clamp} from './package.js';
import thumbs from './thumbs.webp';
import fallback from './fallback.js';
gsap.registerPlugin(ScrollTrigger);
const $=id=>document.getElementById(id);
const stage=$('stage'),body=document.body,canvas=$('scene'),rail=$('rail'),range=$('timeline'),tip=$('tip'),sceneUI=$('interface'),cards=$('items'),query=$('query'),catalog=$('catalog'),about=$('about'),colors=[...$('chapters').querySelectorAll('button')];
const stops=colors.map(b=>+b.dataset.spot);
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),coarse=matchMedia('(pointer:coarse)');
const st={focus:null,rx:0,ry:0,zoom:1,panX:0,panY:0,clean:false,fast:false,angle:'',hidden:new Set(),mask:0};
const defaultView={rx:0,ry:0,panX:0,panY:0,zoom:1,angle:''};
let view,p=0,goal=0,maxY=0,tween=null,playing=false,frame=0,last=0,hot=null,filter=-1,inspected=null,legacy=false,drag=null,prevNav=null,resizeJob=0,hideTimer=0,hoverFrame=0,pinch=null,focusedSet=[],returnTo,fastFrames=0,zoomTween;
let stageWidth=0,stageHeight=0,trackWidth=0,phaseText='',jumping=false;
let dirty=true,ready=false,locating=false,lastHint='';
const pauses=[0,.077,.146,.219,.291,.32,.383,.448,.537,.621,.691,.78,.877,1];
const icon=(b,id)=>b.querySelector('use').setAttribute('href','#i-'+id);
function title(b,label){b.setAttribute('aria-label',label);b.title=label}
function clip(n){return Math.max(0,Math.min(1,n))}
function mark(){dirty=true;if(!frame)frame=requestAnimationFrame(tick)}
function tick(time){
 frame=0;if(!ready||document.hidden)return;
 let dt=last?Math.max(.001,Math.min((time-last)/1000,.083)):.016;last=time;
 let diff=goal-p;
 if(reduce.matches||jumping||tween||Math.abs(diff)<.00015){p=goal}
 else p+=diff*(1-Math.exp(-dt*(coarse.matches?23:18)));
 if(diff||dirty){
   dirty=false;
   let pose=p;
   if(reduce.matches)pose=pauses.reduce((a,b)=>Math.abs(a-p)<Math.abs(b-p)?a:b);
   draw(pose);display(p);
   if(dt>.043&&Math.abs(diff)>.002&&p>.46&&p<.92)fastFrames++;
   if(fastFrames>8&&!st.fast&&!legacy){st.fast=true;view.resize(stageWidth,stageHeight,.83)}
 }
 if(Math.abs(p-goal)>.00001)mark();else last=0;
}
function draw(pose){
 if(pose<.34&&st.hidden.size){st.hidden.clear();layersSync()}
 const controlsHidden=legacy||pose<.34||!!st.focus;
 if($('layers').hidden!==controlsHidden){
   $('layers').hidden=controlsHidden;
   if(controlsHidden)shutLayers();
 }
 if(legacy){fallback.draw(pose,st.focus);return}
 if(locating&&st.focus)view.draw(1,{...defaultView,target:st.focus,detailPad:st.detailPad,detailTop:st.detailTop,fast:st.fast});
 else view.draw(pose,st)
}
function fitDetail(){
 if(!st.focus)return;
 let pad=Math.ceil(stageHeight-$('readout').getBoundingClientRect().top)+12;
 let top=Math.ceil($('dismiss').getBoundingClientRect().bottom)+13;
 if(st.detailPad!==pad||st.detailTop!==top){st.detailPad=pad;st.detailTop=top;mark()}
}
function position(){
 maxY=Math.max(1,$('travel').offsetHeight-innerHeight);
 trackWidth=Math.max(20,rail.clientWidth-10);
 stageWidth=stage.clientWidth;stageHeight=stage.clientHeight;
 let keep=goal;
 if(view)view.resize(stageWidth,stageHeight,st.fast?.82:1);
 fitDetail();
 if(ready&&Math.abs(scrollY/maxY-keep)>.0002)window.scrollTo(0,keep*maxY);
 mark()
}
function navAt(p){return p<.304?0:p<.49?1:p<.87?2:3}
function display(t){
 const at=navAt(t);
 if(at!==prevNav){
   prevNav=at;colors.forEach((b,i)=>{if(i===at)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
 }
 let intro=t<.007,small=coarse.matches||stageWidth<=950;
 let guidance=intro?'scroll':at?'hand':'orbit';
 if(guidance!==lastHint){
   lastHint=guidance;
   $('hint').querySelector('span').textContent=intro?'Прокрутите вниз, чтобы открыть':at?'Наведите на деталь':'Вращайте мышью';
   icon($('hint'),guidance);
 }
 let percent=Math.round(t*100),val=Math.round(t*1000);
 range.value=val;
 rail.style.setProperty('--progress',t);
 rail.style.setProperty('--px',trackWidth*t+'px');
 body.classList.toggle('spread',t>=.59);
 body.classList.toggle('passing',t>=.131&&t<.235||t>=.306&&t<.395);
 body.classList.toggle('laid',t>.919&&!st.focus&&!st.fast);
 if(reduce.matches)title($('play'),'Следующий этап');
 $('percent').textContent=percent+'%';
 let phase=t<.21?'Распаковка':t<.34?'Внутри коробки':t<.481?'DualSense':t<.603?'Корпус и кнопки':t<.77?'Механизмы':t<.97?'Мелкие детали':'Все детали';
 let caption=intro&&small?(coarse.matches?'Смахните вверх':'Листайте вниз'):phase;
 if(caption!==phaseText){$('status').textContent=caption;phaseText=caption}
 range.setAttribute('aria-valuetext',phase+', '+percent+'%');
 $('minus').disabled=st.zoom<=.57;$('plus').disabled=st.zoom>=3.999;
}
function stop(){
 if(tween){tween.kill();tween=null}
 playing=false;
 title($('play'),p>.999?'Повторить показ':'Воспроизвести');icon($('play'),'play')
}
function resetCamera(animate=false){
 st.angle=''; zoomTween?.kill();
 if(animate&& !reduce.matches){
   const b={...defaultView};delete b.angle;
   zoomTween=gsap.to(st,{...b,duration:.38,ease:'power3.out',onUpdate:mark})
 }else{Object.assign(st,defaultView);mark()}
}
function move(t,lock=true){
 jumping=lock;
 goal=clip(t);
 const y=Math.round(goal*maxY);
 if(!st.focus&&Math.abs(scrollY-y)>.1)window.scrollTo(0,y);
 mark()
}
function run(to,show=false){
 if(st.focus)closePiece(false);
 hideTip();stop();closeAngles();
 resetCamera(true);
 let a=p;
 if(show&&p>.997){a=0;move(0);p=0}
 if(reduce.matches||Math.abs(to-a)<.0005){move(to);return}
 let t={v:a};
 playing=show;
 if(show){icon($('play'),'pause');title($('play'),'Пауза')}
 tween=gsap.to(t,{v:to,duration:show?Math.max(.6,(to-a)*21):Math.min(2.4,.48+1.9*Math.abs(to-a)),ease:show?'none':'power2.inOut',
   onUpdate:()=>move(t.v),onComplete(){stop();move(to)}
 })
}
function play(){
 if(playing){stop();return}
 if(reduce.matches){run(pauses.find(t=>t>p+.002)??0);return}
 run(1,true)
}
function nativeStart(){
 if(st.focus||catalog.open||about.open)return;
 if(tween)stop();
 if(st.angle||st.zoom!==1||st.rx||st.ry||st.panX||st.panY)resetCamera(true);
 hideTip();closeAngles();jumping=false;
}
function handleScroll(progress){
 if(st.focus||catalog.open||about.open||tween)return;
 if(jumping&&Math.abs(progress-goal)<.0005)return;
 if(Math.abs(progress-goal)>.000025){jumping=false;goal=clip(progress);hideTip();mark()}
}
function gotoOther(sign){
 const next=sign>0?stops.find(t=>t>p+.015):[...stops].reverse().find(t=>t<p-.015);
 run(next??(sign>0?1:0))
}
function showAngle(name){
 stop();closeAngles();hideTip();resetCamera();
 st.angle=name;
 mark()
}
function layersSync(){
 const visible=parts.filter(t=>!st.hidden.has(t.category)).length;
 $('visibleCount').textContent=visible+' из '+parts.length;
 $('showAll').disabled=st.hidden.size===0;
 $('layers').classList.toggle('active',!!st.hidden.size);
 st.mask=0;
 for(let b of $('toggles').children){
    const checked=!st.hidden.has(+b.dataset.category);
    b.setAttribute('aria-checked',checked);
    b.disabled=checked&&st.hidden.size===groups.length-1;
    if(!checked)st.mask|=1<<(+b.dataset.category);
 }
 mark()
}
function shutLayers(){
 $('layers').setAttribute('aria-expanded','false');$('layerMenu').hidden=true
}
function initLayers(){
 for(let [i,name] of groups.entries()){
    const b=document.createElement('button');b.dataset.category=i;
    b.setAttribute('role','switch');b.setAttribute('aria-label',name);
    b.textContent=name;
    const count=document.createElement('em');count.textContent=parts.filter(t=>t.category===i).length;
    b.append(count,document.createElement('i'));
    b.onclick=()=>{
      if(st.hidden.has(i))st.hidden.delete(i);
      else if(st.hidden.size<groups.length-1)st.hidden.add(i);
      layersSync()
    };
    $('toggles').appendChild(b)
 }
 $('closeLayers').onclick=()=>{shutLayers();$('layers').focus()};
 $('showAll').onclick=()=>{st.hidden.clear();layersSync()};
 $('layers').onclick=()=>{
  stop();hideTip();closeAngles();
  const show=$('layerMenu').hidden;
  $('layers').setAttribute('aria-expanded',String(show));$('layerMenu').hidden=!show;
  if(show&&$('layers').matches(':focus-visible'))$('toggles').querySelector('button').focus();
 };
 layersSync();
}
function closeAngles(){
 $('view').setAttribute('aria-expanded','false');$('angles').hidden=true
}
function zoomBy(f){
 if(legacy||locating)return;
 stop();hideTip();zoomTween?.kill();
 let to=clamp(st.zoom*f,.56,4);
 if(reduce.matches){st.zoom=to;mark();return}
 zoomTween=gsap.to(st,{zoom:to,duration:.22,ease:'power3.out',onUpdate:mark})
}
function toastPiece(part,x,y){
 if(!part){hideTip();return}
 if(hot!==part){
  hot=part;uniform.marked.value=part.number;uniform.over.value=1;mark();
  tip.querySelector('.group').textContent=groups[part.category];
  tip.querySelector('strong').textContent=part.title;tip.querySelector('p').textContent=part.desc;
  tip.hidden=false;
  tip.dimensions=[tip.offsetWidth,tip.offsetHeight];
  canvas.classList.add('pick')
 }
 const [w,h]=tip.dimensions,gap=19;
 let X=x+w+gap<stageWidth-12?x+gap:x-w-gap;
 let Y=y-h-gap>12?y-h-gap:y+gap;
 tip.style.transform='translate3d('+Math.round(clamp(X,12,stageWidth-w-12))+'px,'+Math.round(clamp(Y,12,stageHeight-h-12))+'px,0)'
}
function hideTip(){
 if(hoverFrame)cancelAnimationFrame(hoverFrame);hoverFrame=0;
 if(!hot)return;
 hot=null;uniform.marked.value=-1;uniform.over.value=0;mark();
 canvas.classList.remove('pick');tip.hidden=true
}
function cleanMode(show){
 if(st.focus||catalog.open||about.open)return;
 hideTip();closeAngles();shutLayers();
 st.clean=show;sceneUI.inert=show;
 $('reveal').hidden=!show;
 mark();
 if(show){$('reveal').focus({preventScroll:true});$('reveal').blur();wakeControl()}
 else{clearTimeout(hideTimer);$('clean').focus({preventScroll:true})}
}
function wakeControl(){
 if(!st.clean)return;
 $('reveal').classList.remove('quiet');
 clearTimeout(hideTimer);hideTimer=setTimeout(()=>$('reveal').classList.add('quiet'),1350)
}
function setLocate(active){
 locating=!!active&&!!st.focus&&!legacy;
 body.classList.toggle('locating',locating);
 $('locator').hidden=!locating;
 const btn=$('locate');
 btn.querySelector('span').textContent=locating?'Крупно':'На схеме';
 btn.title=locating?'Рассмотреть только эту деталь':'Показать деталь на общей схеме';
 icon(btn,locating?'cube':'locate');
 closeAngles();hideTip();mark();
}
function switchLocate(){
 if(!st.focus||legacy)return;
 zoomTween?.kill();
 setLocate(!locating);
 if(!reduce.matches){
   canvas.animate([{opacity:.55},{opacity:1}],{duration:225,easing:'ease-out'});
 }
}
function openPiece(piece,list){
 if(!piece)return;
 shutLayers();stop();hideTip();closeAngles();
 if(!st.focus){
  inspected={rx:st.rx,ry:st.ry,zoom:st.zoom,panX:st.panX,panY:st.panY,angle:st.angle};
  returnTo=catalog.open?$('find'):document.activeElement;

 }
 if(catalog.open){setLocate(false);catalog.close()}
 if(st.clean)cleanMode(false);
 if(list?.length>1)focusedSet=list;
 else if(!st.focus||!focusedSet.includes(piece))focusedSet=parts.filter(t=>t.category===piece.category);
 st.focus=piece;resetCamera();
 if(!reduce.matches&&!legacy&&!locating){
  st.ry=-.24;st.zoom=.84;
  zoomTween=gsap.to(st,{ry:0,zoom:1,duration:.395,ease:'power3.out',onUpdate:mark})
 }
 $('normal').hidden=true;$('detail').hidden=false;
 body.classList.add('inspected');
 $('pieceTitle').textContent=piece.title;$('pieceCopy').textContent=piece.desc;
 $('category').textContent=groups[piece.category];
 if(focusedSet.every(p=>p.category===piece.category)){
   const pos=document.createElement('span');pos.textContent=' / '+(focusedSet.indexOf(piece)+1)+' из '+focusedSet.length;
   $('category').appendChild(pos)
 }
 fitDetail();
 if(![ $('next'),$('prev'),$('locate')].includes(document.activeElement))$('dismiss').focus({preventScroll:true});
 if(!reduce.matches)$('readout').animate([{opacity:.55},{opacity:1}],{duration:186});
 mark()
}
function cycle(dir){
 if(!st.focus)return;
 let p=focusedSet.indexOf(st.focus);
 openPiece(focusedSet[(p+dir+focusedSet.length)%focusedSet.length],focusedSet)
}
function closePiece(focus=true){
 if(!st.focus)return;
 if(locating)setLocate(false);
 st.focus=null;
 body.classList.remove('inspected');
 $('normal').hidden=false;$('detail').hidden=true;
 zoomTween?.kill();Object.assign(st,inspected||defaultView);
 trackWidth=rail.clientWidth-10;
 if(ready)window.scrollTo(0,Math.round(goal*maxY));
 if(focus)(returnTo&&returnTo!==body&&returnTo.isConnected?returnTo:$('find')).focus({preventScroll:true});
 mark();
}
const searchKey=t=>t.toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/[^a-zа-я0-9△□×○]/gu,'');
const aliases={back:'задняяпанелькрышка',front:'передняяпанелькрышка',touch:'тачпадtouchpadтрекпад',home:'playstationпс',bat:'батареябатарейка',jack:'миниджекнаушникиаудио35мм',main:'материнкаглавнаяплатапечатнаяплатаpcb',imu:'гироскопакселерометр',soc:'процессорчип',dpad:'dpadстрелки',create:'createshare',options:'options',usb:'typecюсбзарядка',mute:'muteзвукотключение',tri:'треугольникtriangle',cross:'икскрестикcrossxх',sqr:'square',circle:'кружокcircle'};
const roots=word=>{
 let s=searchKey(word);
 if(!/^[а-я]{4,}$/.test(s))return s;
 const form=s.replace(/(иями|ами|ого|ему|ыми|ий|ый|ое|ие|ая|ям|ом|ов|ей|ам|ях|ок|ек|ы|ь|я|а|у|е|и|о|ю)$/u,'');
 return form.length>=3?form:s
};
function refresh(){
 const words=query.value.trim().split(/\s+/).map(roots);
 const matched=parts.filter(a=>(filter===-1||a.category===filter)&&words.every(w=>a.search.includes(w)));
 cards.replaceChildren();cards.scrollTop=0;$('count').textContent=matched.length;
 document.querySelectorAll('.filters button').forEach(button=>button.setAttribute('aria-pressed',String(+button.dataset.key===filter)));
 if(!matched.length){
   let s=document.createElement('p');s.textContent='Ничего не найдено. Попробуйте другое название или снимите фильтр.';
   let btn=document.createElement('button');btn.textContent='Сбросить поиск';btn.onclick=()=>{query.value='';filter=-1;refresh();query.focus()};
   cards.append(s,btn);return;
 }
 for(let a of matched){
   let b=document.createElement('button'),thumb=document.createElement('span'),txt=document.createElement('span');
   b.dataset.id=a.id;
   thumb.className='thumb';thumb.style.backgroundPosition=((a.number-1)%12/11*100)+'% '+(Math.floor((a.number-1)/12)*10)+'%';
   txt.textContent=a.title;
   b.append(thumb,txt);b.insertAdjacentHTML('beforeend','<svg aria-hidden="true"><use href="#i-next"/></svg>');
   b.onclick=()=>openPiece(a,matched);cards.appendChild(b)
 }
}
function initSearch(){
 document.documentElement.style.setProperty('--thumb','url("'+thumbs+'")');
 for(let a of parts){
  a.search=searchKey(a.title+' '+(aliases[a.id]||'')+' '+groups[a.category]+' '+(
   a.id.includes('haptic')?'вибромоторвибрациявиброотдачагаптика':a.category===3?'триггерtriggerкуркикурок':a.category===2?'джойстиканалоговыйстик':a.category===6?'шурупболтвинтик':a.id.includes('mic')?'микрофон':'' )+' '+(/^(pot|wiper|trace)/.test(a.id)?'потенциометр':'')+' '+(a.id.startsWith('cap')?'колпачки':'')+' '+(a.id.startsWith('gimbal')?'модуль':'')+' '+(a.id.startsWith('motor')?'мотордвигатель':'')+' '+(a.id.startsWith('gear')?'шестерёнка':'')+' '+(a.id.startsWith('torsion')?'курок':'')); 
 }
 ['Все',...groups].forEach((name,i)=>{
  let b=document.createElement('button');b.textContent=name;b.dataset.key=i-1;
  b.onclick=()=>{filter=i-1;refresh()};catalog.querySelector('.filters').appendChild(b)
 });
 query.oninput=refresh;
 query.onkeydown=e=>{
   if(e.key==='ArrowDown'){e.preventDefault();cards.firstElementChild?.focus()}
   if(e.key==='Enter'){e.preventDefault();cards.querySelector('button[data-id]')?.click()}
 };
 cards.onkeydown=e=>{
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault();(e.key==='ArrowDown'?document.activeElement.nextElementSibling:document.activeElement.previousElementSibling??query)?.focus();
  }
 };
}
function dialogOpen(d){
 if(d.open||catalog.open||about.open)return;
 stop();hideTip();closeAngles();
 if(st.clean)cleanMode(false);
 shutLayers();
 if(d===catalog){filter=-1;query.value='';refresh()}
 d.showModal();if(d===catalog)query.focus({preventScroll:true});
 else d.querySelector('.infoBody').scrollTop=0
}
function events(){
 new ResizeObserver(fitDetail).observe($('readout'));
 for(let [b,fn] of Object.entries({
  guide:()=>dialogOpen(about),find:()=>dialogOpen(catalog),play,homeView:()=>resetCamera(true),restart:()=>run(0),plus:()=>zoomBy(1.25),minus:()=>zoomBy(.8),
  clean:()=>cleanMode(true),reveal:()=>cleanMode(false),prev:()=>cycle(-1),next:()=>cycle(1),dismiss:()=>closePiece(),locate:switchLocate,
  view:()=>{let open=$('angles').hidden;$('angles').hidden=!open;$('view').setAttribute('aria-expanded',String(open))}
 }))$(b).onclick=fn;
 for(let b of colors)b.onclick=()=>run(+b.dataset.spot);
 for(let b of $('angles').querySelectorAll('button'))b.onclick=()=>showAngle(b.dataset.angle);
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('#angles,#view'))closeAngles();if(!e.target.closest('#layerMenu,#layers'))shutLayers()});
 for(let d of [about,catalog]){
   d.querySelector('.close').onclick=()=>d.close();
   d.addEventListener('click',e=>{if(e.target===d){let r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}})
 }
 range.oninput=()=>{stop();hideTip();move(+range.value/1000)};
 $('poster').addEventListener('click',()=>{if(st.clean)cleanMode(false)});
 range.addEventListener('pointerdown',()=>{stop();resetCamera(true)});
 range.addEventListener('keydown',e=>{
   if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault();stop();move(p+(e.key==='ArrowRight'||e.key==='ArrowUp'?.02:-.02))
   }
 });
 addEventListener('keydown',e=>{
  if(catalog.open||about.open||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
  if(e.key==='Escape'){
     if(!$('layerMenu').hidden){shutLayers();$('layers').focus()}
     else if(!$('angles').hidden){closeAngles();$('view').focus()}
     else if(st.focus)closePiece();else if(st.clean)cleanMode(false);else resetCamera(true);return;
  }
  if(e.code==='Slash'||e.key==='/'){e.preventDefault();dialogOpen(catalog)}
  if(e.code==='KeyH')cleanMode(!st.clean);
  if(e.key==='+'||e.key==='=')zoomBy(1.25);
  if(e.key==='-'||e.key==='_')zoomBy(.8);
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();let dir=e.key==='ArrowLeft'?-1:1;
    st.focus?cycle(dir):gotoOther(dir);
  }
  if(e.key===' '&&!st.focus&&e.target.tagName!=='BUTTON'){e.preventDefault();play()}
  if(['PageUp','PageDown','ArrowUp','ArrowDown','Home','End'].includes(e.key)&&!st.focus)nativeStart();
 });
 addEventListener('wheel',e=>{
   if(about.open||catalog.open||e.target.closest?.('#layerMenu'))return;
   if(st.focus){if(e.ctrlKey||!e.deltaY)return;e.preventDefault();zoomBy(e.deltaY<0?1.15:.87)}
   else nativeStart()
 },{passive:false});
 canvas.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||legacy||!ready)return;
   if(st.clean)wakeControl();
   stop();hideTip();zoomTween?.kill();
   drag={x:e.clientX,y:e.clientY,rx:st.rx,ry:st.ry,dx:st.panX,dy:st.panY,id:e.pointerId,pan:e.shiftKey,active:false};
 });
 addEventListener('pointermove',e=>{
   if(legacy)return;
   if(drag&&e.pointerId===drag.id&&!pinch){
     let dx=e.clientX-drag.x,dy=e.clientY-drag.y;
     if(!drag.active&&Math.abs(dx)+Math.abs(dy)<6)return;
     if(locating){drag.active=true;return}
     if(!drag.active&&e.pointerType==='touch'&&!st.focus&&Math.abs(dy)>Math.abs(dx)){drag=null;nativeStart();return}
     drag.active=true;canvas.classList.add('drag');
     if(drag.pan){
        st.panX=clamp(drag.dx+dx,-stageWidth*.65,stageWidth*.65);st.panY=clamp(drag.dy+dy,-stageHeight*.65,stageHeight*.65);
     }else{
       st.rx=drag.rx+dy*.008;st.ry=drag.ry+dx*.008;
     }
     mark();return
   }
   if(e.target!==canvas||e.pointerType==='touch'||tween||st.clean||st.focus||!ready||drag||catalog.open||about.open||Math.abs(p-goal)>.0005){hideTip();return}
   if(hoverFrame)cancelAnimationFrame(hoverFrame);
   hoverFrame=requestAnimationFrame(()=>{hoverFrame=0;toastPiece(view.pick(e.clientX,e.clientY,e.pointerType,p),e.clientX,e.clientY)});
 });
 function endDrag(e){
   if(!drag||drag.id!==e.pointerId)return;
   let d=drag;drag=null;
   canvas.classList.remove('drag');
   if(e.type==='pointerup'&&!d.active&&!pinch&&(!st.focus||locating)&&!legacy&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<7){
     if(st.clean){cleanMode(false);return}
     let selected=view.pick(e.clientX,e.clientY,e.pointerType,locating?1:p);
     if(locating&&selected===st.focus)switchLocate();
     else openPiece(selected)
   }
 }
 canvas.addEventListener('pointerleave',hideTip);
 addEventListener('pointerup',endDrag);addEventListener('pointercancel',endDrag);
 function gesture(touches){let [a,b]=touches;return {x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,d:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))}}
 canvas.addEventListener('touchstart',e=>{
  if(e.touches.length===2&&!legacy&&!locating){
    e.preventDefault();drag=null;pinch={...gesture(e.touches),zoom:st.zoom,px:st.panX,py:st.panY}
  }
 },{passive:false});
 canvas.addEventListener('touchmove',e=>{
  if(pinch&&e.touches.length==2){
    e.preventDefault();
    let b=gesture(e.touches);st.zoom=clamp(pinch.zoom*b.d/pinch.d,.56,4);
    st.panX=clamp(pinch.px+b.x-pinch.x,-stageWidth*.6,stageWidth*.6);
    st.panY=clamp(pinch.py+b.y-pinch.y,-stageHeight*.6,stageHeight*.6);mark()
  }else if(!st.focus&&(!drag||!drag.active)&&!e.defaultPrevented&&e.touches.length===1){jumping=false;if(tween)stop()}
 },{passive:false});
 for(let type of ['touchend','touchcancel'])canvas.addEventListener(type,e=>{if(e.touches.length<2)pinch=null},{passive:true});
 addEventListener('resize',()=>{cancelAnimationFrame(resizeJob);resizeJob=requestAnimationFrame(()=>{hideTip();position()})});
 addEventListener('blur',()=>{hideTip();drag=pinch=null;canvas.classList.remove('drag')});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();hideTip()}else mark()});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();setFallback()});
 canvas.addEventListener('webglcontextrestored',()=>{if(view){legacy=false;body.classList.remove('legacy');canvas.hidden=false;$('poster').hidden=true;$('simpleNote').hidden=true;mark()}});
 reduce.addEventListener('change',()=>{stop();mark()})
}
function setFallback(){
 if(locating)setLocate(false);
 legacy=true;body.classList.add('legacy');$('simpleNote').hidden=false;canvas.hidden=true;$('poster').hidden=false;mark();
}
async function start(){
 assembly();
 initLayers();initSearch();
 position();events();
 try{view=await makeView(canvas,mark)}catch(e){console.warn('Упрощённый режим',e);setFallback()}
 position();
 if(view)await view.prepare().catch(e=>console.warn(e));
 p=goal=clip(scrollY/maxY);
 ScrollTrigger.config({ignoreMobileResize:true});
 ScrollTrigger.create({trigger:$('travel'),start:'top top',end:'bottom bottom',invalidateOnRefresh:true,onUpdate:self=>handleScroll(self.progress)});
 ready=true;
 if(reduce.matches)title($('play'),'Следующий этап');
 mark();requestAnimationFrame(()=>{body.classList.add('ready');$('splash').setAttribute('aria-hidden','true')});
 /*DEBUG*/
}
start();
