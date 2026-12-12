import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
const browser=await chromium.launch();
function measure(name,value,unit,detail,ok){console.log('MEASURE '+JSON.stringify({name,value,unit,detail,ok}));if(!ok)process.exitCode=1}
try{
const p=await browser.newPage();await p.goto(process.env.SHIPSITE_URL);
await p.fill('#source',`def median(values):
    ordered = sorted(values)
    mid = len(ordered) // 2
    if len(ordered) % 2:
        return ordered[mid]
    return (ordered[mid - 1] + ordered[mid]) / 2

print(median([5, 3, 4, 1]))`);
await p.click('[data-tool-primary]');await p.waitForSelector('#tool a[download]',{timeout:60000});
const [download]=await Promise.all([p.waitForEvent('download'),p.click('#tool a[download]')]);
const file=await readFile(await download.path());
const result=await p.evaluate(async base64=>{
 const v=document.createElement('video');v.muted=true;v.src=URL.createObjectURL(new Blob([Uint8Array.from(atob(base64),c=>c.charCodeAt(0))]));
 const c=document.createElement('canvas');c.width=480;c.height=270;const ctx=c.getContext('2d',{willReadFrequently:true});
 function frame(){ctx.drawImage(v,0,0,c.width,c.height);return ctx.getImageData(0,0,c.width,c.height).data}
 const ended=new Promise((resolve,reject)=>{v.onended=resolve;v.onerror=reject;setTimeout(()=>reject(new Error('decode timeout')),40000)});
 await v.play();const start=frame();await ended;const last=frame();let changed=0;for(let i=0;i<start.length;i+=4)if(Math.abs(start[i+1]-last[i+1])>35)changed++;
 return {seconds:v.currentTime,width:v.videoWidth,height:v.videoHeight,changed};
},file.toString('base64'));
measure('Independent playback',result.seconds,'seconds','2–40 seconds',result.seconds>=2&&result.seconds<40);
measure('Video aspect ratio',result.width/result.height,'ratio','16:9',Math.abs(result.width/result.height-16/9)<.01);
measure('Motion from first to final frame',result.changed,'pixels','>100 pixels changed in reduced frames',result.changed>100);
}finally{await browser.close()}
