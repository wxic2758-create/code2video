import { chromium, webkit } from 'playwright';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const base=process.env.SHIPSITE_URL, engine=process.env.SHIPSITE_BROWSER;
const b=await ({chromium,webkit})[engine].launch();
const report={controls:[],downloads:[],overflow:[],consoleErrors:[],failedRequests:[]};
const check=(name,ok,detail)=>{report.controls.push({name,ok,detail});assert.ok(ok,name+': '+detail)};
const source=`function invoice(items, taxRate) {
  const lines = items.map(({name, cost, count}) => ({
    name,
    total: cost * count
  }));
  const subtotal = lines.reduce((acc, item) => acc + item.total, 0);
  const tax = Math.round(subtotal * taxRate);
  return { lines, subtotal, tax, total: subtotal + tax };
}

const order = [
  {name: 'Coffee', cost: 325, count: 2},
  {name: 'Tea', cost: 280, count: 3}
];
const receipt = invoice(order, 0.05);
console.log(receipt.total);`;
async function exercise(phone){
 const p=await b.newPage({baseURL:base,viewport:phone?{width:390,height:844}:{width:1440,height:900},hasTouch:phone,isMobile:phone});
 if(phone)await p.addInitScript(()=>{delete Navigator.prototype.gpu});
 p.setDefaultTimeout(18000);
 const local=u=>u.startsWith(new URL(base).origin+'/');
 p.on('console',msg=>{if(msg.type()==='error'&&!/\[Report Only\]|delivered in report-only mode/i.test(msg.text()))report.consoleErrors.push(msg.text())});
 p.on('pageerror',e=>report.consoleErrors.push(e.message));
 p.on('response',r=>{if(local(r.url())&&r.status()>=400)report.failedRequests.push([r.url(),r.status()])});
 p.on('requestfailed',r=>{if(local(r.url()))report.failedRequests.push([r.url(),r.failure()?.errorText])});
 const overflow=async()=>{const n=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(n>0)report.overflow.push([p.url(),n])};
 await p.goto('/');await overflow();
 const field=p.locator('#source'), start=p.locator('[data-tool-primary]'), video=p.locator('#tool video'),download=p.locator('#tool a[download]');
 await start.evaluate(el=>el.click());await p.locator('[data-shipsite-example]').click();
 check('Try an example',(await field.inputValue()).includes('numbers.map(n => n * 2)') && await p.locator('[data-shipsite-example-credit]').isVisible(),'Doubling lesson and credit');
 await field.focus();await field.fill(source);
 await start.click();await p.locator('#tool progress').waitFor();
 check('Create video',await start.getAttribute('aria-busy')==='true','Progress on invoice lesson');
 await download.waitFor({timeout:90000});await overflow();
 check('Paste your code',await field.inputValue()===source,'Preserved invoice indentation and final log');
 if(!phone)for(const control of [field,start,video,download])check('First screen',await control.evaluate(el=>{const r=el.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.width>0}),await control.evaluate(el=>el.tagName));
 await video.evaluate(v=>v.play());await p.waitForFunction(()=>document.querySelector('#tool video').currentTime>.22);
 check('Play',await video.evaluate(v=>v.controls&&!v.paused),'Native player advancing');
 await video.evaluate(v=>v.pause());const time=await video.evaluate(v=>v.currentTime);await p.waitForTimeout(180);
 check('Pause',await video.evaluate((v,t)=>v.paused&&Math.abs(v.currentTime-t)<.04,time),'Playhead stopped');
 await video.evaluate(v=>{v.currentTime=1.5});await p.waitForFunction(()=>!document.querySelector('#tool video').seeking);
 check('Seek',await video.evaluate(v=>Math.abs(v.currentTime-1.5)<.2),'1.5 seconds');
 const save=async()=>{const [d]=await Promise.all([p.waitForEvent('download'),download.click()]);const bytes=await readFile(await d.path()); const type=bytes.toString('ascii',4,8)==='ftyp'?'mp4':bytes.readUInt32BE(0)===0x1a45dfa3?'webm':'invalid';const ok=type!=='invalid'&&bytes.length>4000&&d.suggestedFilename().endsWith('.'+type);report.downloads.push({name:d.suggestedFilename(),ok,bytes:bytes.length,type});assert.ok(ok);return bytes};
 const original=await save();const revised=source.replace('0.05','0.08');await field.fill(revised);await overflow();
 check('Download previous clip',original.equals(await save()),'Old bytes retained during edits');
 await p.locator('button.restore').click();check('Restore code',await field.inputValue()===source,'Restored 5% rate');
 if(!phone){await field.fill(revised);await start.press('Enter');await p.locator('#tool progress').waitFor();await p.locator('#tool progress').waitFor({state:'hidden',timeout:90000});check('Recreate video',!(await save()).equals(original)&&await field.inputValue()===revised,'New encoding with 8% rate')}
 for(const path of ['pricing','privacy','terms','refund','contact']){await p.waitForLoadState('networkidle');await p.goto('/'+path+'/');await p.waitForLoadState('networkidle');await overflow();
  if(path==='pricing'){
    const period=p.locator('#plans button'),plans=p.locator('.price-grid');
    await period.click(); await plans.getByText(/\$108\/year/).waitFor();await overflow();
    check('Yearly billing',(await plans.innerText()).includes('$60/year'),'Creator $60, Studio $108');
    await period.press('Enter');await plans.getByText(/10\.80/).waitFor();
    check('Monthly billing',(await plans.innerText()).includes('$6/month'),'Creator renewal $6, Studio $10.80');
  }
 }
 if(!phone){const form=p.locator('[data-shipsite-contact]');await form.locator('[name=email]').fill('clip-check@example.com');await form.locator('[name=message]').fill('Code2video playback check: invoice lesson in '+engine+'. Automated test, no reply needed.');const [r]=await Promise.all([p.waitForResponse(r=>r.url().endsWith('/api/_site/contact')),form.locator('button').click()]);await p.locator('[data-shipsite-status]').filter({hasText:/\S/}).waitFor();check('Send message',r.ok()&&(await r.json()).ok&&await form.locator('textarea').inputValue()==='',await form.locator('[data-shipsite-status]').innerText())}
 await p.waitForLoadState('networkidle');await p.close();
}
try{await exercise(false);if(engine==='chromium')await exercise(true)}catch(e){report.controls.push({name:'Flow',ok:false,detail:e.message.slice(0,400)})}finally{await b.close()}
console.log('VERIFY_LIVE '+JSON.stringify(report));if(report.controls.some(c=>!c.ok)||report.consoleErrors.length||report.failedRequests.length||report.overflow.length)process.exitCode=1;
