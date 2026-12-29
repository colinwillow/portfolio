import {open} from './srv.mjs';
export async function room(first='big-lug'){ const R=await open('kit.html','/home/user/colinwillow/jax'); const {p}=R; const base=new URL(p.url()).origin; await p.setViewportSize({width:360,height:360});
 await p.addInitScript(()=>{for(const [k,v] of Object.entries({'jax.alive':'ok','jax.crashes':'0','jax.god':'1','jax.char':'cyanbase','jax.twarm':'SYNC'}))try{localStorage.setItem(k,v)}catch{}});
 await p.goto(base+'/index.html?sb=showroom&go=1&piece='+first); let ok=false; for(let i=0;i<900&&!ok;i++){ok=await p.evaluate(()=>!!(window.JAX&&JAX.show&&JAX.show.S.built&&!JAX.sess.sel()&&JAX.WARMUP&&!JAX.WARMUP.hold&&!document.getElementById('load'))).catch(()=>false);if(!ok)await new Promise(r=>setTimeout(r,700));} console.log('room',ok); return R; }
