// 学校列表：有校内条目的学校 + 常见学校（没有校内条目时会提示）
const schoolList=["北海道大学", "東北大学", "筑波大学", "千葉大学", "東京大学", "東京科学大学", "一橋大学", "東京都立大学", "東京外国語大学", "お茶の水女子大学", "東京農工大学", "電気通信大学", "横浜国立大学", "金沢大学", "北陸先端科学技術大学院大学", "名古屋大学", "京都大学", "大阪大学", "神戸大学", "奈良先端科学技術大学院大学", "岡山大学", "広島大学", "九州大学", "沖縄科学技術大学院大学", "早稲田大学", "慶應義塾大学", "上智大学", "国際基督教大学", "東京理科大学", "明治大学", "青山学院大学", "立教大学", "中央大学", "法政大学", "学習院大学", "芝浦工業大学", "明治学院大学", "東洋大学", "専修大学", "駒澤大学", "日本大学", "南山大学", "同志社大学", "立命館大学", "関西大学", "関西学院大学", "近畿大学", "龍谷大学", "京都産業大学", "立命館アジア太平洋大学"];
const S={open:'申请中',soon:'即将开始',ask:'待确认校内截止',info:'时间看公告',end:'本期已截止'};
const at=(d,t)=>Date.parse(d+'T'+(t||'23:59:59.999')+'+09:00');
const dot=d=>d.replaceAll('-','.');
function assess(r,school,now=Date.now()){
 const loc=r.local&&r.local[school];
 const date=loc?loc[0]:r.date, time=loc?loc[1]:r.time;
 const past=!!date&&now>=at(date,time);
 let status;
 if(past)status=S.end;
 else if(r.start&&now<at(r.start,'00:00'))status=S.soon;
 else if(r.mode==='学校推荐'&&!loc&&!r.ownDeadline)status=S.ask;
 else status=date?S.open:S.info;
 const badge=loc?(past?'校内已截止':'校内申请中'):status;
 let when;
 if(status===S.soon)when=dot(r.start)+' 开始，'+dot(r.date).slice(5)+' 截止';
 else if(date)when=(loc?'校内截止':past?'已于':'截止')+' '+dot(date)+(time?' '+time:'')+(past&&!loc?' 截止':'');
 else when=r.when||'向学校确认';
 return {...r,status,badge,when,loc,sortDate:past?'9999':date||'9998'};
}
const plain=s=>s.normalize('NFKC').toLowerCase()
 .replaceAll('硕士','修士').replaceAll('本科','学部').replaceAll('東','东').replaceAll('獎','奖').replaceAll('奨','奖').replaceAll('學','学').replaceAll('際','际').replaceAll('財団','财团').replaceAll('財','财').replaceAll('団','团').replaceAll('済','济').replaceAll('業','业').replaceAll('館','馆').replaceAll('沢','泽').replaceAll('稲','稻').replaceAll('東大','东大').replaceAll('東京','东京').replaceAll('慶應','庆应').replaceAll('関','关').replaceAll('記念','纪念').replaceAll('記','记').replaceAll('農','农').replaceAll('亜','亚').replaceAll('橋','桥').replaceAll('減','减').replaceAll('慶応','庆应').replaceAll('應','应').replaceAll('慶','庆').replaceAll('澤','泽').replaceAll('龍','龙').replaceAll('専','专').replaceAll('広','广').replaceAll('産','产').replaceAll('習','习').replaceAll('横浜','横滨').replaceAll('沖縄','冲绳').replaceAll('駒','驹');
const text=r=>plain([r.name,r.zh,r.level.join(' '),r.school,r.mode,SRC[r.src],r.kind,r.stage.join(' '),r.region,r.details,r.pay||'',Object.values(r.notes||{}).join(' ')].join(' '));
function filterRows(rows,f,now=Date.now()){
 const terms=plain(f.query||'').trim().split(/\s+/).filter(Boolean);
 return rows.filter(r=>(!f.stage||r.stage.includes(f.stage))
  &&(!f.degree||r.level.includes(f.degree))
  &&(!f.school||r.school===ALL||r.school===DES||r.school===f.school)
  &&(!f.source||r.src===f.source)&&(!f.kind||r.kind===f.kind)
  &&(!f.nationality||(f.nationality==='cn'?r.cn!==false:r.cn===false))
  &&(!f.mode||r.mode===f.mode)
  &&(!terms.length||(t=>terms.every(w=>w==='中国籍'?r.cn!==false:t.includes(w)))(text(r))))
 .map(r=>assess(r,f.school,now)).filter(r=>!f.status||r.status===f.status)
 .sort((a,b)=>Number(a.status===S.end)-Number(b.status===S.end)
  ||(f.order==='money'?(b.amount?b.amount.at(-1):0)-(a.amount?a.amount.at(-1):0):0)
  ||(f.school?Number(b.school===f.school)-Number(a.school===f.school):0)
  ||a.sortDate.localeCompare(b.sortDate));
}
