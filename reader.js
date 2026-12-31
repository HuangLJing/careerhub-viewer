const el=id=>document.getElementById(id),esc=v=>String(v||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const choices=['生物信息','单细胞','AI应用','AI产品经理','智能体','数据工程师','自动化工具','开发者关系','科研数据','公共技术','产品工程师']
for(const t of choices)el('marketRole').add(new Option(t,t))
function market(){
 const gz=el('marketCity').value==='广州',term=encodeURIComponent(el('marketRole').value)
 const links=[
 ['BOSS 直聘','https://www.zhipin.com/web/geek/job?city='+(gz?'101280100':'101280600')+'&query='+term],
 ['猎聘','https://www.liepin.com/zhaopin/?city='+(gz?'050020':'050090')+'&key='+term],
 ['智联招聘','https://www.zhaopin.com/sou/jl'+(gz?'763':'765')+'/p1?kw='+term],
 ['前程无忧','https://we.51job.com/pc/search?jobArea='+(gz?'030200':'040000')+'&keyword='+term]]
 el('marketLinks').replaceChildren()
 for(const [name,url] of links){
 const a=document.createElement('a');a.href=url;a.textContent=name+' ↗';a.target='_blank';a.rel='noopener noreferrer';el('marketLinks').append(a)
 }
}
el('marketCity').onchange=el('marketRole').onchange=market
market()
if(navigator.standalone||window.webkit?.messageHandlers?.reader)el('install').hidden=true
function refineTranslation(r){
 if(!r.zh?.title)return
 if(/^MPhil-PhD in /i.test(r.title)){
 const subject=r.zh.title.replace(/(?:中的|的)?\s*(?:研究型硕士／博士|MPhil\s*-\s*PhD)\s*$/i,'').trim()
 if(subject&&subject!==r.zh.title)r.zh.title=subject+'（研究型硕士／博士）'
 }
 if(/^PhD student: Programmable optomechanical networks as microscopic machines$/i.test(r.title.trim()))
 r.zh.title='博士生岗位：将可编程光力学网络用作微型机器'
}
function show(records){
const counts=new Map()
for(const r of records.rows)if(r.type==='就业')counts.set(r.source,(counts.get(r.source)||0)+1)
el('origins').innerText='就业清单 · 含缓存及扩展搜索，非全市场'+String.fromCharCode(10)+Array.from(counts,([k,v])=>k+' '+v+' 条').join('　')+String.fromCharCode(10)+'云端固定来源'+String.fromCharCode(10)+(records.coverage||[]).map(s=>s.kind+' · '+s.name+'　'+(s.ok?s.count+' 条':'未更新')).join(String.fromCharCode(10))
el('companies').replaceChildren()
let sourceFilter=''
const employers=records.employers||[]
if(!employers.length)el('companies').textContent='暂无企业采集状态，请联网刷新。'
for(const company of employers){
 const wrap=document.createElement('div'),button=document.createElement('button'),stat=document.createElement('small'),link=document.createElement('a')
 button.textContent=company.name+' · 收录 '+company.count
 button.onclick=()=>{
  const tab=[...el('tabs').children].find(t=>t.textContent==='全部就业')
  tab.click();sourceFilter=company.name;el('query').value=company.name;el('channels').open=false;render()
  el('query').scrollIntoView({block:'center'})
 }
 stat.textContent=[company.state,company.scanned==null?'关键词检索':'列表 '+company.scanned+' 条',company.failed?'详情未读取 '+company.failed+' 条':''].filter(Boolean).join(' · ')
 wrap.append(button)
 if(/^https:\/\//.test(company.url)){
  link.href=company.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='官网 ↗';wrap.append(link)
 }
 wrap.append(stat);el('companies').append(wrap)
}
const translated=new Set()

el('tabs').replaceChildren()
const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Shanghai'})
for(const x of records.rows){
 refineTranslation(x)
 if(x.due&&x.due<today)x.old=true
 if(x.extra&&records.searchDate&&Date.parse(today)-Date.parse(records.searchDate)>172800000)x.old=true
 if(records.searchDate!==today)x.fresh=false
}
let tab=records.rows.some(x=>x.fresh&&!x.old)?'匹配':'就业',limit=12
function render(reset=true){
 if(reset)limit=12
 const q=el('query').value.trim().toLowerCase()
 const rows=records.rows.filter(r=>(!sourceFilter||r.source===sourceFilter)&&(tab==='匹配'?r.fit&&!r.old:tab==='全部就业'?r.type==='就业':r.type===tab&&(tab!=='就业'||r.job.ok))&&(!el('place').value||r.region.includes(el('place').value))&&[r.title,r.source,r.region,r.req,r.duties,r.job?.track,...Object.values(r.zh||{})].join(' ').toLowerCase().includes(q))
 rows.sort((a,b)=>Number(!!b.fresh)-Number(!!a.fresh)||Number(a.old)-Number(b.old)||(/广州/.test(b.region)?2:/深圳/.test(b.region)?1:0)-(/广州/.test(a.region)?2:/深圳/.test(a.region)?1:0)||(b.job?.points||0)-(a.job?.points||0)||(b.pub||'').localeCompare(a.pub||''))
 el('total').textContent=rows.length+' 条 · 仅供初筛，余缺和资格请查原文'
 document.querySelector('main').innerHTML=rows.slice(0,limit).map((raw,i)=>{const cn=translated.has(raw),x=cn?{...raw,...raw.zh}:raw;return `<article><small>${esc([x.region,x.source].filter(Boolean).join('　'))}</small><h2>${esc(x.title)}</h2>
 ${x.zh?`<button class="translate" data-translate="${i}">${cn?'查看英文原文':'译成中文'}</button> ${cn?'<small>机器翻译 · 以原文为准</small>':''}`:''}
 <b>${esc([x.fresh&&!x.old?'新增匹配':x.fit&&!x.old?'匹配':x.extra?'扩展搜索':'',x.old?'历史或缓存':'',x.job?.grade,x.type.includes('就业')?x.salary||'薪资未披露':'',x.due?'截止 '+x.due:x.pub].filter(Boolean).join('　'))}</b>
 <p>${esc(x.duties?.slice(0,110)||x.req?.slice(0,110))}</p>
 ${x.job?`<p>${esc(x.job.why[1])}</p>`:''}
 <details><summary>条件与详情</summary><p>${esc([x.status,x.req,x.duties,x.job?.risk,x.apply].filter(Boolean).join('\n\n')||'请打开原文核对')}</p></details>
 <footer><button data-share="${i}">复制链接</button><a target="_blank" rel="noopener noreferrer" href="${esc(x.url)}">查看原文 ↗</a></footer></article>`}).join('')+(limit<rows.length?'<button id="more">加载更多</button>':'')
 document.querySelectorAll('[data-translate]').forEach(b=>b.onclick=()=>{
 const row=rows[b.dataset.translate],old=b.closest('article'),top=old.getBoundingClientRect().top,opened=old.querySelector('details').open
 if(translated.has(row))translated.delete(row);else translated.add(row)
 render(false)
 const next=document.querySelector('[data-translate="'+b.dataset.translate+'"]').closest('article')
 next.querySelector('details').open=opened
 window.scrollBy(0,next.getBoundingClientRect().top-top)
 })
 if(el('more'))el('more').onclick=()=>{limit+=20;render(false)}
 document.querySelectorAll('[data-share]').forEach(b=>b.onclick=()=>{const x=rows[b.dataset.share];const t=document.createElement('textarea');document.body.append(t);t.value=x.title+' '+x.url;t.select();if(document.execCommand('copy'))b.textContent='已复制';else prompt('复制岗位信息',t.value);t.remove()})
}
for(const name of ['就业','匹配','考公考编','申博','考证','导师','职位表','全部就业']){
 const b=document.createElement('button');b.textContent=name;b.className=name===tab?'on':''
 b.onclick=()=>{sourceFilter='';tab=name;el('tabs').querySelector('.on').className='';b.className='on';el('place').value='';el('query').value='';render()};el('tabs').append(b)
}
el('query').oninput=()=>{sourceFilter='';render()}
el('place').onchange=()=>render()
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
const from64=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0))
const decrypt=(key,bytes)=>crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12))
async function decode(bytes,cloud){
 let raw
 if(cloud){
 const envelope=JSON.parse(new TextDecoder().decode(bytes))
 const rsa={name:'RSA-OAEP',hash:'SHA-256'}
 const privateKey=await crypto.subtle.importKey('pkcs8',await decrypt(secret,from64(envelope.wrapped)),rsa,false,['unwrapKey'])
 const key=await crypto.subtle.unwrapKey('raw',from64(envelope.box),privateKey,{name:'RSA-OAEP'},'AES-GCM',false,['decrypt'])
 raw=await decrypt(key,from64(envelope.data))
 }else raw=await decrypt(secret,bytes)
 const records=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
 if(!records.updated||!records.rows?.length||records.rows.some(x=>!/^https?:\/\//i.test(x.url)))throw Error()
 return records
}
async function load(){
 if(busy)return
 busy=true
 el('refresh').disabled=true
 const status=el('gate').hidden?el('stamp'):el('msg')
 status.textContent='正在读取加密快照…'
 try{
 let cache
 try{cache=await caches.open(cacheName)}catch{}
 async function read(file,online){
 const c=new AbortController(),timer=setTimeout(()=>c.abort(),10000)
 try{
 const r=online?await fetch(file,{cache:'no-store',signal:c.signal,credentials:'omit'}):await cache?.match(file)
 if(!r?.ok)return
 const bytes=await r.arrayBuffer(),cloud=file==='./cloud.bin'
 const records=await decode(bytes,cloud)
 return {file,records,bytes,cloud,online}
 }catch{}finally{clearTimeout(timer)}
 }
 const files=['./cloud.bin','./data.bin']
 const all=(await Promise.all(files.flatMap(f=>[read(f,true),read(f,false)]))).filter(Boolean)
 all.sort((a,b)=>b.records.updated.localeCompare(a.records.updated)||b.online-a.online||b.cloud-a.cloud)
 if(!all.length)throw Error()
 const best=all[0],records=best.records
 let mode=best.online?'在线 · 未离线保存':'离线缓存'
 if(cache){
 for(const f of files){
 const latest=all.find(x=>x.file===f)
 if(latest?.online)try{
 await cache.put(f,new Response(latest.bytes))
 if(latest===best&&await Promise.race([shell,new Promise(r=>setTimeout(r,4000))]))mode='已离线保存'
 }catch{}
 }
 }
 const cloud=all.find(x=>x.cloud)
 if(cloud&&cloud!==best){
 const id=x=>x.url+'|'+x.title
 const byID=new Map(records.rows.map(x=>[id(x),x]))
 for(const x of cloud.records.rows){
 if(x.zh&&byID.has(id(x))){const dest=byID.get(id(x));dest.zh=Object.fromEntries(Object.entries(x.zh).filter(([k])=>x[k]===dest[k]));if(!Object.keys(dest.zh).length)delete dest.zh}
 if(!x.fit&&!x.extra)continue
 if(!byID.has(id(x)))records.rows.push(x)
 else if(x.fit)Object.assign(byID.get(id(x)),{fit:true,fresh:x.fresh})
 }
 }
 records.employers=cloud?.records.employers
 records.coverage=cloud?.records.coverage
 records.searchDate=cloud?.records.searchDate
 const missing=Object.entries(cloud?.records.health||{}).filter(([,n])=>!n).map(([k])=>k)
 const hint=missing.length?' · 云端未更新：'+missing.join('、'):''
 show(records)
 el('gate').hidden=true;el('tools').hidden=false;document.querySelector('section').hidden=false
 el('stamp').textContent=(best.cloud?'云端 ':'Mac ')+records.updated.replace('T',' ')+' 采集 · '+mode+(records.searchDate?' · 扩展搜索 '+records.searchDate:'')+hint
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
