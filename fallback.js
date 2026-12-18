import pictures from './posters.json';
import thumbs from './thumbs.webp';
let visible='';
export default {
 draw(p,part){
  let poster=document.getElementById('poster');
  let key=part?'part'+part.id:Object.keys(pictures).reduce((a,b)=>Math.abs(+a-p)<Math.abs(+b-p)?a:b);
  if(visible===key)return;visible=key;
  if(part){
    poster.style.backgroundImage='url("'+thumbs+'")';
    poster.style.backgroundSize='1200% 1100%';
    poster.style.backgroundPosition=((part.number-1)%12/11*100)+'% '+(Math.floor((part.number-1)/12)*10)+'%';
    poster.style.width=poster.style.height='min(44vw,32svh,240px)';
    poster.style.margin='auto';poster.style.bottom='112px';
  }else{
    poster.style.cssText='';
    poster.style.backgroundImage="url("+pictures[key]+")";
  }
 }
}
