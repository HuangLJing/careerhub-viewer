const el=id=>document.getElementById(id),esc=v=>String(v||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function show(records){
el('tabs').replaceChildren()
const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Shanghai'})
for(const x of records.rows)if(x.due&&x.due<today)x.old=true
let tab='就业',limit=12
function render(reset=true){
 if(reset)limit=12
 const q=el('query').value.trim().toLowerCase()
 const rows=records.rows.filter(r=>(tab==='全部就业'?r.type==='就业':r.type===tab&&(tab!=='就业'||r.job.ok))&&(!el('place').value||r.region.includes(el('place').value))&&[r.title,r.source,r.region,r.req,r.duties,r.job?.track].join(' ').toLowerCase().includes(q))
 rows.sort((a,b)=>Number(a.old)-Number(b.old)||(/广州/.test(b.region)?2:/深圳/.test(b.region)?1:0)-(/广州/.test(a.region)?2:/深圳/.test(a.region)?1:0)||(b.job?.points||0)-(a.job?.points||0)||(b.pub||'').localeCompare(a.pub||''))
 el('total').textContent=rows.length+' 条 · 仅供初筛，余缺和资格请查原文'
 document.querySelector('main').innerHTML=rows.slice(0,limit).map((x,i)=>`<article><small>${esc([x.region,x.source].filter(Boolean).join('　'))}</small><h2>${esc(x.title)}</h2>
 <b>${esc([x.old?'历史或缓存':'',x.job?.grade,x.type.includes('就业')?x.salary||'薪资未披露':'',x.due?'截止 '+x.due:x.pub].filter(Boolean).join('　'))}</b>
 <p>${esc(x.duties?.slice(0,110)||x.req?.slice(0,110))}</p>
 ${x.job?`<p>${esc(x.job.why[1])}</p>`:''}
 <details><summary>条件与详情</summary><p>${esc([x.status,x.req,x.duties,x.job?.risk,x.apply].filter(Boolean).join('\n\n')||'请打开原文核对')}</p></details>
 <footer><button data-share="${i}">复制链接</button><a target="_blank" rel="noopener noreferrer" href="${esc(x.url)}">查看原文 ↗</a></footer></article>`).join('')+(limit<rows.length?'<button id="more">加载更多</button>':'')
 if(el('more'))el('more').onclick=()=>{limit+=20;render(false)}
 document.querySelectorAll('[data-share]').forEach(b=>b.onclick=()=>{const x=rows[b.dataset.share];const t=document.createElement('textarea');document.body.append(t);t.value=x.title+' '+x.url;t.select();if(document.execCommand('copy'))b.textContent='已复制';else prompt('复制岗位信息',t.value);t.remove()})
}
for(const name of ['就业','考公考编','申博','考证','导师','职位表','全部就业']){
 const b=document.createElement('button');b.textContent=name;b.className=name===tab?'on':''
 b.onclick=()=>{tab=name;el('tabs').querySelector('.on').className='';b.className='on';el('place').value='';el('query').value='';render()};el('tabs').append(b)
}
el('query').oninput=el('place').onchange=()=>render()
render()
}
const shell=navigator.serviceWorker?.register('./sw.js').then(()=>navigator.serviceWorker.ready).catch(()=>null)
const cacheName='xy-locked-v1'
let secret,hiddenAt,timer,busy=false
function lock(){location.reload()}
el('lock').onclick=lock
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){hiddenAt=Date.now();timer=setTimeout(lock,300000)}
 else{clearTimeout(timer);if(hiddenAt&&Date.now()-hiddenAt>=300000)lock()}
})
window.onpageshow=e=>{if(e.persisted)lock()}
el('erase').onclick=async()=>{await caches.delete(cacheName);el('key').value='';el('msg').textContent='已清除离线快照。系统密码请另行管理。'}
async function decode(bytes){
 const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},secret,bytes.slice(12))
 return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
}
async function load(){
 if(busy)return
 busy=true
 el('refresh').disabled=true
 const status=el('gate').hidden?el('stamp'):el('msg')
 status.textContent='正在读取加密快照…'
 try{
 let cache,records,mode='在线 · 未离线保存',bytes
 try{cache=await caches.open(cacheName)}catch{}
 const c=new AbortController(),timeout=setTimeout(()=>c.abort(),8500)
 try{
 const r=await fetch('./data.bin',{cache:'no-store',signal:c.signal,credentials:'omit'})
 if(!r.ok)throw Error()
 bytes=await r.arrayBuffer()
 records=await decode(bytes)
 }catch{
 const saved=await cache?.match('./data.bin')
 if(!saved)throw Error()
 records=await decode(await saved.arrayBuffer())
 mode='缓存 · 未能获取新版'
 }finally{clearTimeout(timeout)}
 if(bytes&&mode.startsWith('在线')&&cache){
 try{await cache.put('./data.bin',new Response(bytes));if(await Promise.race([shell,new Promise(r=>setTimeout(r,4000))]))mode='已离线保存'}catch{}
 }
 show(records)
 el('gate').hidden=true;el('tools').hidden=false;document.querySelector('section').hidden=false
 el('stamp').textContent=records.updated.replace('T',' ')+' 采集 · '+mode
 el('key').value=''
 }catch{status.textContent='无法解锁，请核对密钥、网络和首次同步状态。'}
 finally{busy=false;el('refresh').disabled=false}
}
document.querySelector('form').onsubmit=async e=>{
 e.preventDefault()
 if(busy)return
 try{
 const text=el('key').value.trim().replaceAll('-','+').replaceAll('_','/')
 secret=await crypto.subtle.importKey('raw',Uint8Array.from(atob(text),c=>c.charCodeAt(0)),'AES-GCM',false,['decrypt'])
 await load()
 }catch{el('msg').textContent='请复制完整的私人密钥。'}
}
el('refresh').onclick=load
