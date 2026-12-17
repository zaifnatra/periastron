const {sin,cos,sqrt,hypot,asinh,sinh,atan,PI}=Math;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rad=PI/180;
let t=0,playing=true,director=true,speed=1,az=0,el=15,zoom=14,pan=[0,0];
const renderMode=location.search.includes('render');
$('mark').append($('logo').cloneNode(true));
const orbit=new Float32Array(512*4);
// Barker's equation in units of Schwarzschild radii and light crossing times (GM=1/2).
function centre(q,tau){let d=2*sinh(asinh(.75*tau/q**1.5)/3);return [2*q*d,q*(1-d*d)]}
function world(x,z){let u=x*cos(.4)+z*sin(.4);return [u*.939693,-u*.34202,z*cos(.4)-x*sin(.4)]}
function particles(q,tau){
 const d=-sqrt(9/q-1),release=2*q**1.5*(d+d**3/3),elapsed=Math.max(0,tau-release);
 const count=Math.ceil(elapsed/.12),h=elapsed/(count||1);
 const [x0,z0]=centre(q,Math.min(tau,release)),r=hypot(x0,z0);
 const spread=clamp(elapsed/24,0,1);
 for(let i=0;i<512;i++){
  const delta=(i/511*2-1)*(1.52-.87*clamp((release-tau)/12,0,1));
  let x=x0*(1+delta/r),z=z0*(1+delta/r),vx=sqrt(q)/9,vz=-d*vx;
  // Kick-drift-kick, frozen-in velocity at disruption.
  let k=-.25*h/(x*x+z*z)**1.5;
  for(let j=0;j<count;j++){
   vx+=k*x;vz+=k*z;x+=vx*h;z+=vz*h;k=-.25*h/(x*x+z*z)**1.5;vx+=k*x;vz+=k*z;
  }
  orbit.set(world(x,z),i*4);
 }
 gl.activeTexture(gl.TEXTURE2);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,512,1,gl.RGBA,gl.FLOAT,orbit);
 return spread;
}
// The last column blends between the shadow centre and the lensed stellar centre.
const keys=[[0,-38,-.18,13,15,.39],[7,-23,.03,18,13,.43],[14,-9,.16,25,10.8,.32],[20,0,.14,17,9.4,.25],[26,8,.02,11,10.4,.32],[31,16,-.22,22,12.6,.32],[36,25,-.45,30,16,.3]];
function track(s){let i=0;while(i<keys.length-2&&keys[i+1][0]<s)i++;const a=keys[Math.max(0,i-1)],b=keys[i],c=keys[i+1],d=keys[Math.min(i+2,keys.length-1)],h=c[0]-b[0],u=(s-b[0])/h;return b.map((v,j)=>v+(c[j]-v)*u*u*(3-2*u)+h*u*(1-u)*((1-u)*(c[j]-a[j])/(c[0]-a[0])-u*(d[j]-v)/(d[0]-b[0])))}
function use(p,view,scale,time,spread){gl.useProgram(p);const at=k=>gl.getUniformLocation(p,k);gl.uniform2f(at('size'),canvas.width,canvas.height);gl.uniform2fv(at('focus'),pan);gl.uniformMatrix3fv(at('basis'),false,view);gl.uniform1f(at('time'),time);gl.uniform1f(at('amount'),+$('disk').value);gl.uniform1f(at('scale'),scale);gl.uniform1f(at('spread'),spread);gl.uniform1i(at('grain'),1);gl.uniform1i(at('orbit'),2);gl.uniform1i(at('image'),0)}
function frame(s){
 const [,tau,yaw,pitch,span,follow]=track(s),q=+$('peri').value;
 if(director){az=yaw;el=pitch;zoom=span;$('angle').value=el;outputs()}
 const e=el*rad,view=[cos(az),0,-sin(az),-sin(az)*sin(e),cos(e),-cos(az)*sin(e),sin(az)*cos(e),sin(e),cos(az)*cos(e)];
 const pos=world(...centre(q,tau)),r=hypot(...pos),dot=i=>view[i]*pos[0]+view[i+1]*pos[1]+view[i+2]*pos[2];
 const x=dot(0),y=dot(3),mu=dot(6)/r,ca=mu+(1-mu)/r,b=r*sqrt((1-ca*ca)/(1-1/r));
 const aspect=canvas.width/canvas.height,weight=director?follow:0;
 pan=[x,y].map(v=>v*b/Math.max(.001,hypot(x,y))*weight);
 const scale=zoom*Math.max(1,1.22/aspect),spread=particles(q,tau);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);use(scene,view,scale,tau,spread);gl.drawArrays(gl.TRIANGLES,0,3);
 use(star,view,scale,tau,spread);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.POINTS,0,74000);gl.disable(gl.BLEND);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE0);gl.generateMipmap(gl.TEXTURE_2D);use(post,view,scale,tau,spread);gl.drawArrays(gl.TRIANGLES,0,3);
 let phase=tau<0&&r>9?0:tau< -5?1:tau<5?2:3;
 const labels=['Stellar approach','Tidal disruption','Closest approach','Debris stream'];
 $('phase').textContent=$('chapter').textContent=`0${phase+1}  /  Tidal encounter`;
 $('title').textContent=$('heading').textContent=labels[phase];
 $('radius').textContent=$('range').textContent=r.toFixed(2)+' Rₛ';$('velocity').textContent=$('rate').textContent=(1/sqrt(r)).toFixed(3)+' c';
 $('seek').value=s;$('clock').textContent='00:'+String(Math.floor(s)).padStart(2,'0');
 $('play').innerHTML=playing?'❚❚':'▶';$('play').setAttribute('aria-label',playing?'Pause':'Play');
 if(renderMode){$('progress').style.width=s/36*100+'%';$('shade').style.opacity=clamp(Math.max(1-s/.7,(s-34.7)/1.26),0,1);$('caption').style.opacity=clamp(Math.min(Math.abs(r-9)+(tau>0?2:0),Math.abs(tau+5),Math.abs(tau-5))*2,0,1)}
}
function outputs(){for(const [i,id] of ['peri','disk','angle'].entries())$(id).previousElementSibling.value=$(id).value+[' Rₛ','×','°'][i]}
function direct(value){director=value;$('auto').setAttribute('aria-pressed',value)}
function pause(){if(t>=36)t=0;playing=!playing}
$('play').onclick=pause;$('reset').onclick=()=>{t=0;playing=true;direct(true)};
$('auto').onclick=()=>direct(!director);
$('seek').oninput=()=>{t=+$('seek').value;playing=false};
$('speed').onclick=()=>{speed=speed===2?.25:speed*2;$('speed').textContent=speed+'×'};
$('settings').onclick=()=>{$('panel').hidden=!$('panel').hidden;$('settings').setAttribute('aria-expanded',!$('panel').hidden)};
$('defaults').onclick=()=>{for(let id of ['peri','disk','angle'])$(id).value=$(id).defaultValue;direct(true);outputs()};
$('panel').oninput=ev=>{if(ev.target.id==='angle'){direct(false);el=+ev.target.value}outputs()};
addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!$('panel').hidden)$('settings').click();if(ev.code==='Space'&&ev.target.tagName!=='BUTTON'){ev.preventDefault();pause()}});
const touches=new Map();function distance(){const [a,b]=touches.values();return hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
canvas.onpointerdown=ev=>{canvas.setPointerCapture(ev.pointerId);touches.set(ev.pointerId,ev)};
canvas.onlostpointercapture=ev=>touches.delete(ev.pointerId);
canvas.onpointermove=ev=>{const last=touches.get(ev.pointerId);if(!last)return;direct(false);const prev=touches.size===2?distance():0;touches.set(ev.pointerId,ev);if(prev){zoom=clamp(zoom*prev/Math.max(1,distance()),5,40);return}az-=(ev.clientX-last.clientX)*.005;el=clamp(el+(ev.clientY-last.clientY)*.2,4,86);$('angle').value=el;outputs()};
canvas.onwheel=ev=>{ev.preventDefault();direct(false);zoom=clamp(zoom*Math.exp(.001*ev.deltaY),5,40)};
let stamp=performance.now(),lastState='';function tick(now){if(playing){t=Math.min(36,t+clamp((now-stamp)*.001,0,.1)*speed);if(t===36)playing=false}stamp=now;const state=[t,playing,az,el,zoom,director,canvas.width,canvas.height,$('peri').value,$('disk').value].join();if(state!==lastState){frame(t);lastState=state}requestAnimationFrame(tick)}
if(renderMode){document.body.className='movie';window.renderFrame=frame;frame(1)}else requestAnimationFrame(tick);
