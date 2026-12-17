// Run with Node and playwright-core installed. Uses local Chrome.
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
 try{
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(pathToFileURL(__dirname+'/index.html').href);
  await page.click('#play');
  await page.click('#settings');
  await page.locator('#angle').fill('44');
  assert.equal(await page.getAttribute('#auto','aria-pressed'),'false');
  await page.click('#defaults');
  await page.click('#settings');
  await page.locator('#seek').fill('20');
  await page.waitForFunction(()=>document.querySelector('#title').textContent==='Closest approach');
  await page.evaluate(()=>{
   for(const q of [3.1,4,5.8]){
    if(Math.abs(Math.hypot(...centre(q,0))-q)>1e-6)throw Error('Incorrect pericentre');
    for(const tau of [-38,-12,0,25]){
     particles(q,tau);
     if(!orbit.every(Number.isFinite))throw Error('Non-finite debris');
     const expected=world(...centre(q,tau));
     const error=Math.hypot(...expected.map((p,i)=>p-(orbit[255*4+i]+orbit[256*4+i])/2));
     if(error>.01)throw Error('Central particle diverged from analytic orbit: '+error);
    }
   }
   if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL error');
  });
  await page.setViewportSize({width:390,height:844});
  await page.click('#reset');
  await page.waitForFunction(()=>document.querySelector('#title').textContent==='Stellar approach');
  assert.deepEqual(errors,[]);console.log('Orbit, rendering and controls passed.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
