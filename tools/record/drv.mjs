// node drv.mjs id out size "name:sec:loop:MOVE@t,MOVE@t;..."   one piece, its real moves
import {pack} from '../gt/pack_rec.mjs'; const [,,id,out,size,plan]=process.argv; const ask=b=>fetch('http://localhost:9777',{method:'POST',body:b}).then(r=>r.text());
const src=(await import('fs')).readFileSync(new URL('./rec2.js',import.meta.url),'utf8'); await ask('(()=>{'+src.replace(/window\.JX = \{\};/,'window.JX=window.JX||{};')+';return 1})()');
const clips=plan.split(';').map(c=>{const [n,s,l,m]=c.split(':');return {n,s:+s,l:l==='1',m:(m||'').split(',').filter(Boolean).map(x=>{const [k,t]=x.split('@');return [k,+t||0]})}});
const js=`(async()=>{const X=await MAKE(${JSON.stringify(id)}),{P,T}=X; const go=(s)=>{for(let t=0;t<s;t+=1/60)P.tick(1/60);X.fit()}; P.play('UNFOLD'); go(9); let q=[],t=0; const step=dt=>{t+=dt; while(q.length&&t>=q[0][1]-1e-6)P.play(q.shift()[0]); P.tick(dt); X.fit();};
 const C=${JSON.stringify(clips)}.map(c=>[c.n,c.s,()=>{t=0;q=c.m.slice().map(x=>x.slice()); while(q.length&&q[0][1]<=0)P.play(q.shift()[0]); if(c.l&&c.m.length)go(2); X.fit();},step,c.l]);
 return REC(T,P.root,X.list,C,20)})()`;
const t0=Date.now(),r=await ask(js); if(r[0]!=='{'){console.log(id,r.slice(0,600));process.exit(1)} const o=JSON.parse(r); const sz={}; console.log(id,'rec',((Date.now()-t0)/1000).toFixed(1)+'s','bones',o.bones.length,'tex',o.texs.length); process.env.NOZ??=''; const R=await pack(o,out,{size:+size}); console.log(JSON.stringify(R));
