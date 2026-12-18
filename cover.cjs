const {boot,fs}=require('./driver.cjs');
(async()=>{
 const {b,p,errors}=await boot(432,768,'lab.html',{context:{isMobile:true,hasTouch:true,deviceScaleFactor:2.5}});
 try{
  await p.addStyleTag({content:`
    *,*::before,*::after{transition:none!important;animation:none!important}
    #normal,#camera,.tools,#reveal{display:none!important}
    header{top:147px;left:0;right:0;justify-content:center}
    .brand{gap:15px;align-items:center}
    h1{font-size:41px;letter-spacing:-.05em;line-height:1.04}
    .brand .logo{width:63px;height:53px}
    .brand p{font-size:12px;letter-spacing:0;font-weight:600;margin-top:6px}
    #symbols{position:absolute;display:flex;justify-content:center;bottom:146px;left:0;right:0;gap:14px}
    #symbols svg{height:16px;width:16px;stroke-width:2.35;stroke-linejoin:miter;stroke-linecap:square}
  `});
  await p.evaluate(()=>{
    let symbols=document.createElement('div');symbols.id='symbols';
    for(let b of document.querySelectorAll('#chapters button')){
      const s=b.querySelector('svg').cloneNode(true);s.style.color=getComputedStyle(b).getPropertyValue('--sign');symbols.appendChild(s)
    }
    document.getElementById('stage').appendChild(symbols);
    lab.view.resize(432,768,1.08)
  });
  const poses=[[.416,-.045,.060,.968,44],[.585,.12,.17,.89,41],[.642,.14,.12,.868,46],[.555,.02,-.102,.928,42]];
  const sample=process.argv.includes('--preview');
  const ids=sample?[0,1,2,3]:[0];
  for(let i of ids){
    await p.evaluate(([n,rx,ry,zoom,panY])=>{
       const {st,view}=lab;Object.assign(st,{rx,ry,zoom,panY});view.draw(n,st)
    },poses[i]);
    await p.screenshot({path:sample?'cover-'+i+'.jpg':'DualSense-Cover.jpg',quality:98,type:'jpeg'});
  }
  if(errors.length)throw Error(errors.join(', '));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
