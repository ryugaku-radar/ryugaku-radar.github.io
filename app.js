const $=id=>document.getElementById(id);
// 反馈表单和访问统计。留空则页面上不显示、不统计
const FEEDBACK_URL='https://docs.google.com/forms/d/e/1FAIpQLSeajuQJtFX-ORppkRsgGum04gxHqfBVTuPhRkToZyrQoiFvRQ/viewform', GOATCOUNTER='scholarship-radar';
const paths={
 search:'<circle cx="10.5" cy="10.5" r="7.4"/><path d="m16 16 5 5"/>',
 help:'<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9a2.8 2.8 0 1 1 4 2.5Q12 12 12 14M12 17h.01"/>',
 mark:'<path d="M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4.5L5 21Z"/>',
 school:'<path d="M2 9 12 3l10 6H2Zm3 3v6m5-6v6m4-6v6m5-6v6M2 21h20"/>',
 cap:'<path d="m1 9 11-5 11 5-11 5L1 9Zm4 2v6q7 5 14 0v-6m3-1v6"/>',
 file:'<path d="M5 3h9l5 5v13H5zM14 3v6h5M8 13h8m-8 4h5"/>',
 globe:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M3 12h18"/>',
 clock:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
 reset:'<path d="M3 4v6h6M3.6 10a8.5 8.5 0 1 1 .6 6.5"/>',
 sort:'<path d="M7 3v18m-4-4 4 4 4-4m6 4V3m-4 4 4-4 4 4"/>',
 cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>'
};
function icon(k){return '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+paths[k]+'</svg>'}
document.querySelectorAll('[data-i]').forEach(i=>i.innerHTML=icon(i.dataset.i));
schoolList.forEach(s=>$('school').add(new Option(s,s)));
const key='jp-radar:saved:1',fields=['query','school','source','kind','nationality','mode','status','order'];
const pick={stage:'',degree:''};
for(const g of Object.keys(pick))$(g).onclick=e=>{const b=e.target.closest('button');if(b){setPick(g,b.dataset.v);render()}};
function setPick(g,v){pick[g]=v;$(g).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v))}
let saved=new Set(),onlySaved=false,timer,active;
function readSaved(){try{saved=new Set(JSON.parse(localStorage.getItem(key)||'[]').filter(id=>records.some(r=>r.id===id)))}catch{}}
readSaved();
function message(t){clearTimeout(timer);$('toast').textContent=t;timer=setTimeout(()=>$('toast').textContent='',2100)}
function toggle(id){
 if(saved.has(id))saved.delete(id);else saved.add(id);
 let ok=true;try{localStorage.setItem(key,JSON.stringify([...saved]))}catch{ok=false}
 message(ok?(saved.has(id)?'已加入我的收藏':'已取消收藏'):'当前浏览器仅支持本次临时收藏');
 render();const b=$('mark-'+id);if(b)b.focus({preventScroll:true});
}
function badge(r){return '<span class="badge '+(({[S.end]:'expired',[S.open]:'',[S.soon]:'soon'})[r.status]??'check')+'">'+r.badge+'</span>'}
function amount(r){return r.amount?'<div class="amount">'+r.amount.map(n=>n/10000).join('–')+'<span>万日元 / 月</span></div>':'<div class="amount words">'+r.pay+'</div>'}
function tags(r){return '<dl class="meta"><div><dt>谁能申请</dt><dd>'+r.level.join('、')+(r.cn===false?'（'+(r.no||'中国籍不可')+'）':'')+'</dd></div><div><dt>怎么申请</dt><dd>'+r.mode+(r.school===DES?'，限指定学校':'')+'</dd></div></dl>'}
const chip=r=>'<span class="chip '+({[S.open]:'go',[S.soon]:'soon',[S.ask]:'ask',[S.end]:'end'}[r.status]||'info')+'">'+({[S.ask]:'要问学校'}[r.status]||r.status)+'</span>';
const org=r=>r.school===ALL||r.school===DES?SRC[r.src]:r.school;
const days=r=>Math.ceil((at(r.loc?r.loc[0]:r.date,r.loc?r.loc[1]:r.time)-Date.now())/864e5);
function dateCell(r){
 const d=r.loc?r.loc[0]:r.date;
 if(!d||r.status===S.end)return '<div class="date">'+chip(r)+'<small>'+(r.next||r.when)+'</small></div>';
 const n=days(r),[,m,x]=d.split('-');
 return '<div class="date'+(n<=30?' near':'')+'">'+chip(r)+'<b>'+(+m)+'月'+(+x)+'日截止</b><small>'+(r.status===S.soon?(+r.start.slice(5,7))+'月'+(+r.start.slice(8))+'日开始申请':r.status===S.ask?'学校内部会更早':'还有 '+n+' 天')+'</small></div>';
}
function card(r){return `<article class="${r.status===S.end?'over':''}">${dateCell(r)}
<div class="what"><small>${org(r)}</small><h3 lang="ja"><button data-open="${r.id}">${r.name}</button></h3>${tags(r)}</div>
${amount(r)}
<button class="bookmark ${saved.has(r.id)?'on':''}" aria-label="${saved.has(r.id)?'取消收藏':'收藏'}${r.name}" aria-pressed="${saved.has(r.id)}" data-save="${r.id}" id="mark-${r.id}"><i>${icon('mark')}</i></button></article>`}
$('next').innerHTML=records.map(r=>assess(r,'')).filter(r=>r.date&&(r.status===S.open||r.status===S.soon)).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,6).map(r=>{const [,m,x]=r.date.split('-');return `<button data-open="${r.id}"><b>${+m}月${+x}日</b><span lang="ja">${r.name.replace(/（.*?）/g,'')}</span><small>还有 ${days(r)} 天</small></button>`}).join('');
$('next').onclick=e=>{const b=e.target.closest('button');if(b)details(b.dataset.open)};
if(matchMedia('(max-width:860px)').matches)$('side').open=false;
// 合作表单。留空则不显示
const COOP_URL='https://docs.google.com/forms/d/e/1FAIpQLSd-WPE1JZW_uXNsHR28htXW446ljxK75o2sViDcQ41chYReiA/viewform';
if(COOP_URL)for(const k of ['coop','navCoop']){$(k).href=COOP_URL;$(k).hidden=false}
const coopBar=COOP_URL?'<aside class="ask-bar coop-bar"><p><b>想让赴日留学生看到你？</b><span>租房、手机卡、语言学校等，欢迎赞助或投放广告。</span></p>'+link('合作联系',COOP_URL)+'</aside>':'';
const askBar=FEEDBACK_URL?'<aside class="ask-bar"><p><b>没找到你的学校，或者哪里写错了？</b><span>不用登录，不留姓名邮箱，一分钟填完。</span></p>'+link('告诉我们',FEEDBACK_URL)+'</aside>':'';
function render(){
 const f={...pick,...Object.fromEntries(fields.map(k=>[k,$(k).value]))};
 const rows=filterRows(onlySaved?records.filter(r=>saved.has(r.id)):records,f);
 $('home').setAttribute('aria-pressed',!onlySaved);$('saved').setAttribute('aria-pressed',onlySaved);
 $('count').textContent=saved.size;$('listname').textContent=onlySaved?'我的收藏':Object.keys(f).some(k=>k!=='order'&&f[k])?'筛选结果':'全部奖学金';$('total').textContent='共 '+rows.length+' 项';
 document.querySelectorAll('#filters label').forEach(l=>l.classList.toggle('chosen',!!l.querySelector('select').value));
 const none=f.school&&!records.some(r=>r.school===f.school),tip=[schoolNotes[f.school],none?f.school+'的校内奖学金还没有收录，下面是全国通用和指定学校的项目。':''].filter(Boolean).join('');
 $('note').hidden=!tip;$('note').textContent=tip;
 const emptyFav=onlySaved&&!saved.size;
 $('cards').innerHTML=rows.length?rows.map((r,i)=>card(r)+(i===Math.min(5,rows.length)-1?askBar:i===9?coopBar:'')).join(''):'<div class="empty">'+(emptyFav?'还没有收藏。点击奖学金右上角的书签即可保存。':'没有找到符合条件的奖学金。想查某所学校，请用上面的「学校」筛选；也可以减少条件再试。')+'<button id="emptyAction">'+(emptyFav?'浏览奖学金库':'清除全部筛选')+'</button></div>'+(emptyFav?'':askBar);
}
function reset(){setPick('stage','');setPick('degree','');fields.forEach(k=>$(k).value=k==='order'?'default':'');render()}
function switchView(fav){onlySaved=fav;reset();window.scrollTo(0,0)}
$('home').onclick=()=>switchView(false);$('saved').onclick=()=>switchView(true);
$('reset').onclick=reset;$('filters').addEventListener('change',render);$('order').onchange=render;$('query').oninput=render;
$('search').onsubmit=e=>{e.preventDefault();$('query').blur();render();$('stage').scrollIntoView({block:'start'})};
$('cards').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='emptyAction')return onlySaved&&!saved.size?switchView(false):reset();if(b.dataset.save)toggle(b.dataset.save);if(b.dataset.open)details(b.dataset.open)};
function dialog(html){$('content').innerHTML=html;$('info').showModal();$('info').scrollTop=0}
$('close').onclick=()=>$('info').close();$('info').onclick=e=>{if(e.target===$('info'))$('info').close()};
function link(title,url,cls=''){return '<a target="_blank" rel="noopener noreferrer" class="'+cls+'" href="'+url+'">'+title+'</a>'}
function details(id){
 const school=$('school').value,r=assess(records.find(v=>v.id===id),school);
 const due=r.date?(r.start?dot(r.start)+' 至 ':'')+dot(r.date)+(r.time?' '+r.time:'')+'（'+r.dl+'）':(r.when||'没有统一公布，请向学校确认');
 const locals=Object.entries(r.local||{}).map(([s,[d,t]])=>s+'校内截止：'+dot(d)+' '+t);
 const lines=[due,...locals,r.next||'',r.mode==='学校推荐'&&!r.ownDeadline&&r.status!==S.end?'校内截止一般更早，以学校通知为准。':''].filter(Boolean);
 const notes=Object.values(r.notes||{});
 dialog(`${badge(r)}<h2 id="dialogTitle" lang="ja">${r.name}</h2><small>${SRC[r.src]} · ${r.kind}</small>${amount(r)}${tags(r)}
 <h4>申请时间（日本时间）</h4><p>${lines.join('<br>')}</p>
 <h4>可以申请的人</h4><p>${r.school===DES?'仅限财团指定的学校，请先确认你的学校在不在名单里。':r.school===ALL?'':'仅限'+r.school+'。'}${r.region}</p>
 <h4>内容和条件</h4><p>${r.details}</p>
 ${notes.length?'<h4>各校情况</h4><p>'+notes.join('<br>')+'</p>':''}
 <h4>资助期间</h4><p>${r.duration}</p><h4>推荐信</h4><p>${r.letter}</p>
 <div class="links">${link('查看官方公告',r.url,'action')}<button class="saveText" id="saveText"></button></div>${r.extra?'<div class="links">'+r.extra.map(([t,u])=>link(t,u)).join('')+'</div>':''}${FEEDBACK_URL?'<p class="report">'+link('这条有错？告诉我们',FEEDBACK_URL)+'</p>':''}`);
 function update(){ $('saveText').innerHTML='<i>'+icon('mark')+'</i>'+(saved.has(id)?'取消收藏':'加入收藏');$('saveText').setAttribute('aria-pressed',saved.has(id)) }
 update();$('saveText').onclick=()=>{toggle(id);update()};
}
$('help').onclick=()=>dialog(`<h2 id="dialogTitle">使用指南</h2><h4>先选阶段</h4><p>正在备考、报名或刚拿到录取，选「还没入学」。已经在日本的学校就读，选「已经在读」。</p><h4>选学校时会显示什么？</h4><p>该校自己的奖学金，加上全国通用和指定学校的项目。指定学校的项目，请先确认你的学校在不在名单里。</p><h4>状态是什么意思？</h4><p>「待确认校内截止」：要由学校推荐，校内截止通常比财团早，请问学校。「时间看公告」：没有统一日期，或随入试决定。「本期已截止」：可以参考这一期的时间，准备下一期。</p><h4>收藏保存在哪里？</h4><p>保存在当前浏览器，换设备或清除浏览器数据后会消失。</p>${GOATCOUNTER?'<h4>访问统计</h4><p>用 GoatCounter 统计访问人数，不使用 cookie，也不记录你的姓名或联系方式。</p>':''}<h4>数据来源</h4><p>根据大学、财团、JASSO 和文部科学省的公告人工整理，核对于 2026 年 12 月 22 日。没有收录所有学校和项目，申请前请看官方原文。</p><div class="links">${link('JASSO 奖学金信息','https://www.jasso.go.jp/ryugaku/scholarship_j/index.html')}${link('日本留学情報サイト：按学校查奖学金（1000 多项）','https://www.studyinjapan.go.jp/ja/search-for-scholarships/tuition-reduction_search.php?lang=ja')}</div>`);
window.addEventListener('storage',()=>{readSaved();render()});window.addEventListener('pageshow',render);render();
$('sum').textContent=records.length+' 项，'+new Set(records.map(r=>r.school).filter(x=>x!==ALL&&x!==DES)).size+' 所大学。从备考到博士，日期和条件依据官方公告整理。';
$('brand').onclick=e=>{e.preventDefault();switchView(false)};
// 页面更新重新载入时，保留访客已选的条件
const hot=window.claude?.hot;
hot?.snapshot?.(()=>({pick:{...pick},onlySaved,f:Object.fromEntries(fields.map(k=>[k,$(k).value]))}));
hot?.ready?.(d=>{if(!d?.f)return;for(const g in pick)setPick(g,d.pick?.[g]||'');onlySaved=!!d.onlySaved;fields.forEach(k=>{if(k in d.f)$(k).value=d.f[k]});render()});
if(FEEDBACK_URL)for(const k of ['report','navReport']){$(k).href=FEEDBACK_URL;$(k).hidden=false}
if(GOATCOUNTER&&location.hostname.endsWith('github.io')){const s=document.createElement('script');s.async=true;s.src='https://gc.zgo.at/count.js';s.dataset.goatcounter='https://'+GOATCOUNTER+'.goatcounter.com/count';document.head.append(s)}
