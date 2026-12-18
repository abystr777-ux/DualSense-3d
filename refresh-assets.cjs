const {boot,fs,sharp}=require('./driver.cjs');
(async()=>{
 const {b,p,errors}=await boot(980,850);
 try{
  const pictures={};
  for(let n of [0,.082,.14,.22,.295,.33,.442,.565,.655,.748,.841,1]){
    let png=await p.evaluate(n=>lab.capture(n,true,'image/png'),n);
    let s=await sharp(Buffer.from(png.split(',')[1],'base64')).trim({threshold:6}).resize({width:830,height:660,fit:'inside',withoutEnlargement:true}).webp({quality:79,alphaQuality:82}).toBuffer();
    pictures[n]='data:image/webp;base64,'+s.toString('base64');
  }
  fs.writeFileSync('src/posters.json',JSON.stringify(pictures));
  const count=await p.evaluate(()=>{
    lab.view.resize(192,192,1);lab.st.clean=true;
    return lab.parts.length;
  });
  const stack=[];
  for(let i=0;i<count;i++){
    let frame=await p.evaluate(i=>{
      const {st,view,parts}=lab;
      let part=parts[i];st.focus=part;
      view.draw(1,st);let cam=view.camera;
      cam.clearViewOffset();cam.fov=360/Math.PI*Math.atan(part.radius*1.1/cam.position.z);cam.updateProjectionMatrix();view.renderer.render(view.scene,cam);
      return document.getElementById('scene').toDataURL('image/png').split(',')[1];
    },i);
    stack.push({input:await sharp(Buffer.from(frame,'base64')).resize(116).png().toBuffer(),left:i%12*116,top:Math.floor(i/12)*116})
  }
  await sharp({create:{width:116*12,height:116*Math.ceil(count/12),channels:4,background:'#0000'}}).composite(stack).webp({quality:89}).toFile('src/thumbs.webp');
  if(errors.length)throw Error(errors.join(', '));
  console.log(count+' thumbnails and '+Object.keys(pictures).length+' fallback renders');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
