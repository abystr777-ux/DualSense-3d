const {spawnSync}=require('node:child_process');
const fs=require('node:fs');
if(fs.existsSync('DualSense-Reel.mp4'))throw Error('В текущей папке уже есть DualSense-Reel.mp4. Сохраните его под другим именем перед повторным экспортом.');
for(let i=0;i<1314;i++){
 let name='clip60/f'+String(i).padStart(4,'0')+'.jpg';
 if(!fs.existsSync(name))throw Error('Отсутствует кадр '+name);
}
const args=[
 "-n",
 "-hide_banner",
 "-loglevel",
 "error",
 "-framerate",
 "60",
 "-start_number",
 "0",
 "-i",
 "clip60/f%04d.jpg",
 "-frames:v",
 "1314",
 "-an",
 "-vf",
 "scale=1080:1920:in_color_matrix=bt601:out_color_matrix=bt709:in_range=pc:out_range=tv,setsar=1,format=yuv420p",
 "-c:v",
 "libx264",
 "-preset",
 "slow",
 "-threads",
 "6",
 "-crf",
 "17",
 "-profile:v",
 "high",
 "-level:v",
 "4.2",
 "-g",
 "120",
 "-maxrate",
 "24M",
 "-bufsize",
 "30M",
 "-pix_fmt",
 "yuv420p",
 "-colorspace",
 "bt709",
 "-color_primaries",
 "bt709",
 "-color_trc",
 "bt709",
 "-movflags",
 "+faststart",
 "-metadata",
 "title=DualSense • 30th Anniversary Limited Edition",
 "-metadata",
 "comment=Independent fan project. Adapted geometry, materials and animation. PS5 Controller by Taohid Animation, https://sketchfab.com/3d-models/ps5-controller-b7bb9c5102a04cb0b1966c6d02bad7d6 | CC BY 4.0 https://creativecommons.org/licenses/by/4.0/",
 "DualSense-Reel.mp4"
];
const result=spawnSync(process.env.FFMPEG_PATH||'ffmpeg',args,{stdio:'inherit',windowsHide:true});
if(result.error)throw result.error;
process.exitCode=result.status??1;
