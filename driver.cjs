const {chromium}=require('playwright');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
async function boot(width,height,file='lab.html',opts={}){
 if(!fs.existsSync(file))throw Error('Сначала выполните node build.cjs --debug из корня проекта.');
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
  const p=await b.newPage({viewport:{width,height},isMobile:width<750,hasTouch:width<750,...opts.context});
  const errors=[];
  p.on('pageerror',err=>errors.push(err.message));
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,320))});
  await p.context().setOffline(true);
  await p.goto(pathToFileURL(file).href);
  await p.waitForSelector('body.ready',{timeout:30000});
  if(!await p.evaluate(()=>!!window.lab?.view))throw Error('Требуется отладочная сборка и доступ к WebGL 2.');
  await p.evaluate(()=>document.fonts.ready);
  await p.waitForTimeout(380);
  return {p,b,errors};
 } catch(e){await b.close();throw e}
}
module.exports={boot,fs,get sharp(){return require('sharp')}};

