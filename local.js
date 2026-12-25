// Yozuvlarni shu qurilmaning o'zida (IndexedDB) saqlaydi. Hech narsa internetga yuborilmaydi.
{
const opened=new Promise((ok,no)=>{const r=indexedDB.open('reja-va-hisob',1);r.onupgradeneeded=()=>r.result.createObjectStore('docs');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const docs=new Map,subs=new Set,meta={fromCache:false,hasPendingWrites:false};
const loaded=opened.then(db=>new Promise((ok,no)=>{const c=db.transaction('docs').objectStore('docs').openCursor();c.onsuccess=()=>{const x=c.result;if(x){docs.set(x.key,x.value);x.continue()}else ok()};c.onerror=()=>no(c.error)}));
const save=async(path,v)=>{await loaded;const db=await opened;
 await new Promise((ok,no)=>{const t=db.transaction('docs','readwrite'),o=t.objectStore('docs');v===undefined?o.delete(path):o.put(v,path);t.oncomplete=ok;t.onabort=t.onerror=()=>no({code:t.error?.name==='QuotaExceededError'?'quota_exceeded':'unavailable'})});
 v===undefined?docs.delete(path):docs.set(path,v);subs.forEach(f=>f())};
const plain=x=>x&&typeof x==='object'&&!Array.isArray(x);
const merge=(a,b)=>{const o={...a};for(const k in b)o[k]=plain(b[k])?merge(plain(o[k])?o[k]:{},b[k]):b[k];return o};
const snap=(path)=>({id:path.split('/').pop(),exists:docs.has(path),data:()=>docs.get(path),metadata:meta});
const listen=(make,next,err)=>{let on=true;const f=()=>on&&next(make());loaded.then(()=>{if(on){subs.add(f);f()}},()=>err?.({code:'unavailable'}));return()=>{on=false;subs.delete(f)}};
const doc=path=>({id:path.split('/').pop(),path,get:async()=>{await loaded;return snap(path)},set:d=>save(path,JSON.parse(JSON.stringify(d))),
 update:async d=>{await loaded;if(!docs.has(path))throw{code:'invalid_argument'};return save(path,merge(docs.get(path),JSON.parse(JSON.stringify(d))))},delete:()=>save(path),onSnapshot:(n,e)=>listen(()=>snap(path),n,e)});
const ops={'==':(a,b)=>a===b,'>=':(a,b)=>a>=b,'<=':(a,b)=>a<=b};
const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>x.toString(16).padStart(2,'0')).join('');
const col=(path,w=[])=>{const make=()=>({metadata:meta,docs:[...docs.keys()].filter(k=>k.startsWith(path+'/')&&!k.slice(path.length+1).includes('/')&&w.every(([f,o,v])=>ops[o](docs.get(k)[f],v))).sort().map(snap)});
 return{doc:id=>doc(path+'/'+(id||uid())),where:(...x)=>col(path,[...w,x]),get:async()=>{await loaded;return make()},onSnapshot:(n,e)=>listen(make,n,e)}};
const types={csv:'text/csv',json:'application/json',ics:'text/calendar'};
async function saveFile({filename,data}){
 const file=new File([data],filename,{type:types[filename.split('.').pop()]});
 if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]});return{status:'saved'}}catch(e){if(e.name==='AbortError')throw{code:'declined'}}}
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);return{status:'saved'}}
const caps={db:{doc,collection:p=>col(p)},user:{id:async()=>'me'},downloads:{save:saveFile}};
window.claude={use:async n=>caps[n]||null};
let info;const say=()=>{let t;try{t=+localStorage.getItem('rvh-backup')}catch{}if(info)info.textContent='Yozuvlar faqat shu telefonda turadi. Haftada bir marta nusxa olib, Fayllar yoki Telegram’ga saqlab qo‘ying. '+(t?'Oxirgi nusxa: '+new Date(t).toLocaleDateString('ru-RU')+'.':'Hali nusxa olinmagan.')};
window.LOCAL={info:e=>{info=e;say()},backedUp:()=>{try{localStorage.setItem('rvh-backup',Date.now())}catch{}say()}};
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
