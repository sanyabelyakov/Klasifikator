/* Классификатор 3223р — PWA. Данные: window.CLF_DATA */
(function(){
'use strict';
const D = window.CLF_DATA;
const NODES = {}; D.nodes.forEach(n=>NODES[n.k]=n);
const CHILDREN = {}; D.nodes.forEach(n=>{
  if(n.p){ (CHILDREN[n.p]=CHILDREN[n.p]||[]).push(n.k); }
});
const SEQPOS = {}; D.seq.forEach((k,i)=>SEQPOS[k]=i);
const rootOrder = D.roots.slice();
D.nodes.forEach((n,i)=>{ if(!rootOrder.includes(n.k)) {} });

const TERMS = ['Наблюдение / устранение не требуется','Согласно плану ремонта','До следующего планового обследования','До следующего периодического осмотра','В минимально возможные сроки'];

/* ---------- состояние ---------- */
let S = load();
function load(){
  try{ const s = JSON.parse(localStorage.getItem('clf3223')); if(s) return s; }catch(e){}
  return {objects:[], current:null, ledgers:{}, seqc:1};
}
function save(){ localStorage.setItem('clf3223', JSON.stringify(S)); }
function obj(){ return S.objects.find(o=>o.id===S.current) || null; }
function ledger(){ const o=obj(); return (S.ledgers[S.current]=S.ledgers[S.current]||[]); }

/* ---------- области (scope) ---------- */
const SCOPES = {
  mp: k => k.startsWith('Пролетное строение. Мостовое полотно') || k.startsWith('Опора. Мостовое полотно'),
  ps: k => k.startsWith('Пролетное строение'),
  op: k => k.startsWith('Опора'),
  eo: k => k.startsWith('Эксплуатационные обустройства')
};
let scopeCache = {};
function scopeNodes(type){
  if(scopeCache[type]) return scopeCache[type];
  const set = new Set(D.nodes.filter(n=>SCOPES[type](n.k)).map(n=>n.k));
  const groups = D.seq.filter(k=>set.has(k));
  return scopeCache[type] = {set, groups};
}

/* конструктивы объекта */
function konstrs(){
  const o = obj();
  const a = [{id:'mp', label:'Мостовое полотно'}, {id:'eo', label:'Эксплуатационные обустройства'}];
  for(let i=1;i<=o.nOp;i++) a.push({id:'op'+i, label:'Опора '+i});
  for(let i=1;i<=o.nPs;i++) a.push({id:'ps'+i, label:'ПС '+i+' и опорные части'});
  return a;
}

/* ---------- навигация ---------- */
const app = document.getElementById('app');
let stack = [];
function go(name, params, replace){
  const f = {name, params: params||{}};
  if(!replace) stack.push(f); else stack[stack.length-1]=f;
  render(f);
  window.scrollTo(0,0);
}
function back(){ if(stack.length>1){ stack.pop(); render(stack[stack.length-1]); } }
function cur(){ return stack[stack.length-1]; }

const btnBack = document.getElementById('btnBack');
const btnHome = document.getElementById('btnHome');
btnBack.onclick = back;
btnHome.onclick = ()=>{ go('objects', {}, true); };

/* ---------- рендер ---------- */
function render(f){
  document.getElementById('ttl').textContent = titleFor(f);
  btnBack.hidden = (f.name==='objects');
  btnHome.hidden = !(f.name && f.name!=='objects' && obj());
  if(f.name==='objects') return scrObjects();
  if(f.name==='setup') return scrSetup();
  if(f.name==='main') return scrMain();
  if(f.name==='klist') return scrKList(f.params);
  if(f.name==='tree') return scrTree(f.params);
  if(f.name==='ledger') return scrLedger();
}

function titleFor(f){
  const o = obj();
  switch(f.name){
    case 'objects': return 'Классификатор 3223р';
    case 'setup': return 'Железнодорожный мост';
    case 'main': return (o? o.name : 'Объект');
    case 'klist': return f.params.title;
    case 'tree': return f.params.nodeLabel || 'Классификатор';
    case 'ledger': return 'Дефектная ведомость';
  }
  return '';
}

/* ---------- ЭКРАН 1: объекты ---------- */
function scrObjects(){
  const TYPES = [
    {t:'zhd', ic:'🌉', tt:'Железнодорожный мост', dd:'Классификатор дефектов, п.11.1'},
    {t:'ped', ic:'🚶', tt:'Пешеходный мост', dd:'В разработке'},
    {t:'truba', ic:'🌀', tt:'Водопропускная труба', dd:'В разработке'},
    {t:'tonnel', ic:'🚇', tt:'Железнодорожный тоннель', dd:'В разработке'}
  ];
  app.innerHTML = '<div class="wrap"></div>';
  const w = app.firstChild;
  w.innerHTML = '<div class="card"><div class="h-title">Выбор объекта</div><div class="muted">Выберите тип сооружения для осмотра</div></div>';
  TYPES.forEach(t=>{
    const el = document.createElement('div');
    el.className = 'item' + (t.t==='zhd'?'':' disabled');
    el.innerHTML = '<div class="ic">'+t.ic+'</div><div class="tx"><div class="tt">'+t.tt+'</div><div class="dd">'+t.dd+'</div></div>'+(t.t==='zhd'?'<div class="arr">›</div>':'');
    if(t.t==='zhd') el.onclick = ()=> go('setup');
    w.appendChild(el);
  });
  // сохранённые объекты
  if(S.objects.length){
    const h = document.createElement('div');
    h.className='grhead'; h.textContent='Сохранённые объекты';
    w.appendChild(h);
    S.objects.forEach(o=>{
      const n = (S.ledgers[o.id]||[]).length;
      const el = document.createElement('div');
      el.className='item';
      el.innerHTML = '<div class="ic">🛤️</div><div class="tx"><div class="tt">'+o.name+'</div><div class="dd">опор: '+o.nOp+' · ПС: '+o.nPs+' · записей: '+n+'</div></div><div class="del" data-id="'+o.id+'">Удалить</div>';
      el.onclick = (ev)=>{ if(ev.target.dataset.id){ if(confirm('Удалить объект и все его записи?')){ S.objects=S.objects.filter(x=>x.id!==o.id); delete S.ledgers[o.id]; if(S.current===o.id)S.current=null; save(); scrObjects(); } return; } S.current=o.id; save(); go('main'); };
      w.appendChild(el);
    });
  }
}

/* ---------- ЭКРАН 2: параметры ЖД моста ---------- */
function scrSetup(){
  const o = obj();
  app.innerHTML = '<div class="wrap"><div class="card">'+
    '<div class="h-title">Параметры моста</div>'+
    '<div class="field"><label>Количество опор</label><input id="nOp" type="number" inputmode="numeric" min="1" max="200" value="'+(o?o.nOp:2)+'"></div>'+
    '<div class="field"><label>Количество пролетных строений</label><input id="nPs" type="number" inputmode="numeric" min="1" max="100" value="'+(o?o.nPs:2)+'"></div>'+
    '<button class="btn" id="btnOk">Принять</button></div></div>';
  document.getElementById('btnOk').onclick = ()=>{
    const nOp = parseInt(document.getElementById('nOp').value,10);
    const nPs = parseInt(document.getElementById('nPs').value,10);
    if(!(nOp>=1 && nOp<=200) || !(nPs>=1 && nPs<=100)){ toast('Введите количество опор и ПС (от 1)'); return; }
    if(obj()){
      const oo = obj(); oo.nOp=nOp; oo.nPs=nPs; save();
    } else {
      const id = 'o'+(++S.seqc);
      const nm = 'ЖД мост · '+new Date().toLocaleDateString('ru-RU');
      S.objects.push({id, type:'zhd', name:nm, nOp, nPs}); S.current=id; save();
    }
    go('main', {}, true);
  };
}

/* ---------- ЭКРАН 3: главная ---------- */
function scrMain(){
  const o = obj();
  const nLed = (S.ledgers[S.current]||[]).length;
  const ITEMS = [
    {sc:'mp', ic:'🛣️', tt:'Мостовое полотно', dd:'Дефекты мостового полотна (ПС и опор)'},
    {sc:'ps', ic:'🏗️', tt:'Пролетные строения и опорные части', dd:'Ветвь «Пролетное строение»', cnt:o.nPs},
    {sc:'op', ic:'🏛️', tt:'Опоры', dd:'Ветвь «Опора»', cnt:o.nOp},
    {sc:'eo', ic:'🔧', tt:'Эксплуатационные обустройства', dd:'Освещение, сигнализация, КГУ и др.'}
  ];
  app.innerHTML = '<div class="wrap"></div>';
  const w = app.firstChild;
  ITEMS.forEach(t=>{
    const el = document.createElement('div');
    el.className='item';
    el.innerHTML = '<div class="ic">'+t.ic+'</div><div class="tx"><div class="tt">'+t.tt+'</div><div class="dd">'+t.dd+'</div></div>'+(t.cnt?'<div class="badge">'+t.cnt+'</div>':'<div class="arr">›</div>');
    el.onclick = ()=>{ if(t.cnt) go('klist', t); else openScope(t.sc, t.tt, t.sc); };
    w.appendChild(el);
  });
  const led = document.createElement('div');
  led.className='item';
  led.innerHTML = '<div class="ic">📋</div><div class="tx"><div class="tt">Дефектная ведомость</div><div class="dd">Записей: '+nLed+' · экспорт в Excel (CSV)</div></div><div class="arr">›</div>';
  led.onclick = ()=> go('ledger');
  w.appendChild(led);
}

function openScope(sc, label, konstr){
  const node = (sc==='ps')?'Пролетное строение':(sc==='op')?'Опора':(sc==='eo')?'Эксплуатационные обустройства':null;
  go('tree', {scope:sc, node:node, nodeLabel:label, konstr:konstr||null, konstrLabel:label});
}

/* ---------- ЭКРАН: список конструктивов ---------- */
function scrKList(p){
  const o = obj();
  app.innerHTML = '<div class="wrap"></div>';
  const w = app.firstChild;
  const n = p.cnt, sc = p.sc;
  for(let i=1;i<=n;i++){
    const el = document.createElement('div');
    el.className='item';
    el.innerHTML = '<div class="ic">'+p.ic+'</div><div class="tx"><div class="tt">'+(sc==='ps'?'Пролетное строение ':'Опора ')+i+' и опорные части</div><div class="dd">Открыть ветвь классификатора</div></div><div class="arr">›</div>';
    if(sc==='ps'){ el.querySelector('.tt').textContent='Пролетное строение '+i+' и опорные части'; }
    el.onclick = ()=> go('tree', {scope:sc, node:null, nodeLabel:(sc==='ps'?'Пролетное строение ':'Опора ')+i, konstr: sc+i});
    w.appendChild(el);
  }
}

/* ---------- ЭКРАН: дерево классификатора ---------- */
function scrTree(p){
  const sc = p.scope;
  const {set} = scopeNodes(sc);
  const node = p.node;
  const searchKey = 'q_'+sc+'_'+(node||'root');
  app.innerHTML = '<div class="wrap"></div>';
  const w = app.firstChild;

  // хлебные крошки
  let crumb = '<b>'+(p.konstrLabel||p.nodeLabel||'Классификатор')+'</b>';
  if(node){ crumb += ' · ' + esc(node.split('. ').slice(-1)[0]); }
  const cb = document.createElement('div');
  cb.className='crumb'; cb.innerHTML = crumb;
  w.appendChild(cb);

  // поиск
  const sw = document.createElement('div');
  sw.className='search';
  sw.innerHTML = '<input type="search" id="q" placeholder="Поиск дефекта (мин. 3 символа)" value="'+esc(p.q||'')+'">';
  w.appendChild(sw);
  const res = document.createElement('div'); res.id='res'; w.appendChild(res);

  const q = (p.q||'').trim();
  if(q.length>=3){
    renderSearch(res, sc, q);
  } else {
    renderNode(res, sc, node);
  }
  document.getElementById('q').addEventListener('input', function(){
    const v = this.value;
    clearTimeout(window.__qt); window.__qt = setTimeout(()=>{
      const c = cur(); c.params.q = v;
      if(v.trim().length>=3) renderSearch(res, sc, v.trim());
      else renderNode(res, sc, node);
    }, 250);
  });
}

function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

function renderNode(res, sc, node){
  const {set} = scopeNodes(sc);
  const kids = node ? (CHILDREN[node]||[]).filter(k=>set.has(k)) : D.roots.filter(k=>set.has(k));
  kids.sort((a,b)=>(SEQPOS[a]||0)-(SEQPOS[b]||0));
  res.innerHTML='';
  if(node && D.defects[node]){
    const h = document.createElement('div');
    h.className='grhead'; h.textContent='Дефекты ('+D.defects[node].length+')';
    res.appendChild(h);
    D.defects[node].forEach((d,i)=> res.appendChild(drow(node, d, i)));
  }
  if(!kids.length && !D.defects[node]){
    res.innerHTML = '<div class="empty">В этой ветви нет элементов</div>';
    return;
  }
  kids.forEach(k=>{
    const n = NODES[k];
    const dc = countDefectsInScope(sc, k);
    const kc = (CHILDREN[k]||[]).filter(x=>set.has(x)).length;
    const el = document.createElement('div');
    el.className='item';
    el.innerHTML = '<div class="ic">📁</div><div class="tx"><div class="tt">'+esc(n.l)+'</div><div class="dd">'+
      (dc? 'дефектов: '+dc : '')+(kc? (dc? ' · ':'')+'подразделов: '+kc:'')+'</div></div><div class="arr">›</div>';
    el.onclick = ()=> go('tree', {scope:sc, node:k, nodeLabel:n.l, konstr: cur().params.konstr, konstrLabel: cur().params.konstrLabel});
    res.appendChild(el);
  });
}

function countDefectsInScope(sc, root){
  const {set} = scopeNodes(sc);
  let c = (D.defects[root]||[]).length;
  // потомки в области
  const stack=[root];
  while(stack.length){
    const k=stack.pop();
    (CHILDREN[k]||[]).forEach(ch=>{ if(set.has(ch)){ c+=(D.defects[ch]||[]).length; stack.push(ch);} });
  }
  return c;
}

function renderSearch(res, sc, q){
  const {groups} = scopeNodes(sc);
  const ql = q.toLowerCase();
  let out=[], stop=0;
  for(const g of groups){
    const arr = D.defects[g];
    if(!arr) continue;
    for(let i=0;i<arr.length;i++){
      const d = arr[i];
      if((d[1]&&d[1].toLowerCase().indexOf(ql)>=0) || (d[2]&&d[2].toLowerCase().indexOf(ql)>=0) || (d[0]&&String(d[0]).indexOf(q)===0)){
        out.push([g,d,i]);
        if(++stop>=200) break;
      }
    }
    if(stop>=200) break;
  }
  res.innerHTML='';
  const h = document.createElement('div');
  h.className='grhead';
  h.textContent = 'Найдено: '+out.length+(stop>=200?'+':'');
  res.appendChild(h);
  if(!out.length){ res.insertAdjacentHTML('beforeend','<div class="empty">Ничего не найдено</div>'); return; }
  out.forEach(([g,d,i])=> res.appendChild(drow(g,d,i)));
}

function drow(g, d, i){
  const el = document.createElement('div');
  el.className='drow';
  el.innerHTML = '<div><span class="idx">'+esc(d[0])+'</span><span class="nm">'+esc(d[1])+'</span></div>'+
    (d[2]? '<div class="pm">'+esc(d[2])+'</div>':'')+
    '<div class="dots">'+['Б','Д','Р','Г','С'].map((L,j)=>'<span class="dot s'+(d[6+j]??0)+'">'+L+'</span>').join('')+'</div>';
  el.onclick = ()=> openSheet(g, d);
  return el;
}

/* ---------- карточка дефекта ---------- */
function openSheet(g, d){
  const o = obj();
  const ks = konstrs();
  const defK = cur().params.konstr || null;
  const pan = document.getElementById('pan');
  pan.innerHTML =
    '<div class="grip"></div>'+
    '<div style="font-size:12.5px;color:var(--sub);margin-bottom:4px">'+esc(g)+'</div>'+
    '<div style="font-weight:700;font-size:17px">'+esc(d[1])+'</div>'+
    (d[2]? '<div class="muted" style="margin:4px 0 2px">'+esc(d[2])+'</div>':'')+
    '<div class="scorebox">'+['Б','Д','Р','Г','С'].map((L,j)=>'<span class="dot s'+(d[6+j]??0)+'">'+L+'='+ (d[6+j]??0)+'</span>').join('')+'</div>'+
    '<div class="field"><label>Конструктив (можно несколько)</label><div class="chips" id="kchips">'+
      ks.map(k=>'<span class="chip'+(k.id===defK?' on':'')+'" data-k="'+k.id+'">'+esc(k.label)+'</span>').join('')+
    '</div></div>'+
    '<div class="field"><label>Местоположение</label><input id="fLoc" placeholder="Например: опора 2, узел левого конца"></div>'+
    '<div class="field"><label>Описание дефекта</label><textarea id="fDesc" placeholder="Что обнаружено"></textarea></div>'+
    '<div class="field"><label>Размер / объём</label><input id="fSize" placeholder="Например: 0,3 × 0,5 м"></div>'+
    '<div class="field"><label>Примечание</label><input id="fNote"></div>'+
    '<div class="field"><label>Срок устранения</label><select id="fTerm">'+TERMS.map((t,i)=>'<option value="'+i+'">'+t+'</option>').join('')+'</select></div>'+
    '<label style="display:flex;align-items:center;gap:10px;margin:0 0 16px;font-size:15px"><input type="checkbox" id="fDone" style="width:22px;height:22px"> Устранён</label>'+
    '<button class="btn" id="fAdd">Добавить в ведомость</button>';
  pan.querySelectorAll('.chip').forEach(ch=> ch.onclick=()=> ch.classList.toggle('on'));
  document.getElementById('fTerm').value = Math.max(0, Math.min(4, d[10]??0));
  document.getElementById('sheet').classList.add('open');
  document.getElementById('fAdd').onclick = ()=>{
    const sel = [...pan.querySelectorAll('.chip.on')].map(c=>c.dataset.k);
    if(!sel.length){ toast('Выберите конструктив'); return; }
    const rec = {
      id: 'r'+Date.now()+Math.floor(Math.random()*999),
      g, idx:d[0], name:d[1], param:d[2], unit:d[3]||'',
      frm:d[4], to:d[5], B:d[6], Dd:d[7], R:d[8], G:d[9], C:d[10],
      konstr: sel,
      loc: v('fLoc'), desc: v('fDesc'), size: v('fSize'), note: v('fNote'),
      term: +v('fTerm'), done: document.getElementById('fDone').checked,
      ts: Date.now()
    };
    ledger().push(rec); save();
    closeSheet(); toast('Добавлено: '+rec.konstr.map(idToLabel).join(', '));
    if(cur().name==='ledger') render(cur());
  };
  function v(id){ return (document.getElementById(id).value||'').trim(); }
}
function idToLabel(id){
  if(id==='mp') return 'Мостовое полотно';
  if(id==='eo') return 'Экспл. обустройства';
  return id;
}
function closeSheet(){ document.getElementById('sheet').classList.remove('open'); }

/* ---------- ЭКРАН: ведомость ---------- */
function scrLedger(){
  const L = ledger();
  app.innerHTML = '<div class="wrap"></div>';
  const w = app.firstChild;
  const t = document.createElement('div'); t.className='tabs';
  t.innerHTML = '<button id="tAll" class="on">Все записи ('+L.length+')</button><button id="tExp">Экспорт CSV</button>';
  w.appendChild(t);
  document.getElementById('tExp').onclick = exportCsv;
  if(!L.length){ w.insertAdjacentHTML('beforeend','<div class="empty">Записей пока нет.<br>Откройте раздел классификатора и добавьте дефект.</div>'); return; }
  let lastK = null;
  L.forEach(r=>{
    const names = (r.konstr||[]).map(idToLabel).join(', ');
    if(r.konstr && r.konstr.length && r.konstr[0]!==lastK){
      const h = document.createElement('div'); h.className='grhead'; h.textContent = names;
      w.appendChild(h); lastK = r.konstr[0];
    }
    const el = document.createElement('div'); el.className='lrow';
    el.innerHTML = '<div class="hd"><div class="nm">'+esc(r.name)+'</div><div class="k">'+esc(r.idx||'')+'</div>'+
      '<button class="del">✕</button></div>'+
      (r.param? '<div class="pm">'+esc(r.param)+'</div>':'')+
      '<div class="kv"><b>Конструктив:</b> '+esc(names)+'</div>'+
      (r.loc? '<div class="kv"><b>Место:</b> '+esc(r.loc)+'</div>':'')+
      (r.desc? '<div class="kv"><b>Описание:</b> '+esc(r.desc)+'</div>':'')+
      (r.size? '<div class="kv"><b>Размер:</b> '+esc(r.size)+'</div>':'')+
      (r.note? '<div class="kv"><b>Примечание:</b> '+esc(r.note)+'</div>':'')+
      '<div class="kv"><b>С:</b> '+(r.C??0)+' · <b>Срок:</b> '+esc(TERMS[r.term||0])+
      ' · <span class="'+(r.done?'done':'notdone')+'">'+(r.done?'✓ устранён':'● не устранён')+'</span></div>';
    el.querySelector('.del').onclick = ()=>{ if(confirm('Удалить запись?')){ const i=L.indexOf(r); L.splice(i,1); save(); scrLedger(); } };
    w.appendChild(el);
  });
}

function exportCsv(){
  const L = ledger();
  if(!L.length){ toast('Ведомость пуста'); return; }
  const rows = [['№','Конструктив','Индекс','Дефект','Параметр','Ед.изм.','От','До','Б','Д','Р','Г','С','Срок устранения','Местоположение','Описание','Размер','Примечание','Устранён','Дата']];
  L.forEach((r,i)=>{
    rows.push([i+1, (r.konstr||[]).map(idToLabel).join('; '), r.idx, r.name, r.param, r.unit,
      r.frm??'', r.to??'', r.B??'', r.Dd??'', r.R??'', r.G??'', r.C??'',
      TERMS[r.term||0], r.loc, r.desc, r.size, r.note, r.done?'да':'нет',
      new Date(r.ts).toLocaleString('ru-RU')]);
  });
  const csv = '\uFEFF' + rows.map(r=>r.map(c=>'"'+String(c==null?'':c).replace(/"/g,'""')+'"').join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  a.download = 'Дефектная_ведомость.csv'; a.click();
  URL.revokeObjectURL(a.href);
}

/* ---------- toast ---------- */
let tt;
function toast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(tt); tt = setTimeout(()=>t.classList.remove('show'), 2200);
}

/* ---------- старт ---------- */
if('serviceWorker' in navigator && location.protocol.startsWith('http')){
  navigator.serviceWorker.register('sw.js').catch(()=>{});
}
go('objects', {}, true);
window.addEventListener('keydown', e=>{ if(e.key==='Escape') closeSheet(); });
})();
