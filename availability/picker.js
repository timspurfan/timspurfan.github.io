import {suggestions, available} from './people.js';
import {booking, horizon, slotsFor, dayNY, iso} from './slots.js';

const $ = id => document.getElementById(id);
const el = (tag, text, cls) => {
  const node = document.createElement(tag);
  node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
const weekdays = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const format = options => new Intl.DateTimeFormat('en-US',{...options,timeZone:'UTC'});
const monthTitle = format({month:'long',year:'numeric'});
const short = format({month:'short',day:'numeric'});
const long = format({weekday:'short',month:'short',day:'numeric'});
const label = d => long.format(new Date(d));
const withYear = d => label(d)+(d.slice(0,7)===period.end.slice(0,7)?', '+d.slice(0,4):'');
const weekday = d => weekdays[new Date(d).getUTCDay()].toLowerCase();
const period = horizon(new Date());
const query = new URLSearchParams(location.search);
const modes = {
  andy: ['Andy only', 'Showing Andy’s open nights. Text your picks or request one on Cal.com.'],
  tiff: ['Tiff only', 'Possible nights for Tiff. Her calendar is partial, so check with her before making plans.'],
  both: ['Andy & Tiff', 'Nights that look possible for both of us. Please text us to confirm, especially with Tiff.']
};
let who = Object.hasOwn(modes, query.get('who')) ? query.get('who') : 'andy';
let andy, tiff;
function describe() {
  for (const b of $('people').children) b.setAttribute('aria-pressed', b.dataset.who===who);
  $('about').textContent=modes[who][1];
  document.querySelector('footer').hidden=who!=='andy';
}
describe();
const days = new Set((query.get('days') || '').toLowerCase().split(','));
let filter = weekdays.map(w=>w.toLowerCase()).filter(w=>days.has(w)).join(',');
const keys = value => value.split(',').sort().join();
const preset = [...$('filters').children].find(b=>keys(b.dataset.days ?? '-')===keys(filter));
if (preset) filter = preset.dataset.days;
else {
  $('custom').hidden = false;
  $('custom').dataset.days = filter;
  $('custom').textContent = weekdays.filter(w=>days.has(w.toLowerCase())).join(', ');
}
const months = [];
for (let d = new Date(period.start.slice(0,7)+'-01'); iso(d)<=period.end; d.setUTCMonth(d.getUTCMonth()+1)) {
  const key = iso(d).slice(0,7);
  months.push(key);
  $('month').add(new Option(monthTitle.format(d),key));
}
if (months.includes(query.get('month'))) $('month').value=query.get('month');
const picks = new Set();
let slots = new Map();
const selected = () => [...picks].sort();
function link(withDates) {
  const url = new URL(location.pathname, location.origin);
  if (who !== 'andy') url.searchParams.set('who',who);
  if (withDates && picks.size) url.searchParams.set('dates',selected().join(','));
  else {
    if (filter) url.searchParams.set('days',filter);
    if ($('month').value) url.searchParams.set('month',$('month').value);
  }
  return url.href.replaceAll('%2C', ',');
}
function night(d, small) {
  const b = el('button','',small?'cell':'');
  b.dataset.date = d;
  b.setAttribute('aria-label',label(d)+', '+d.slice(0,4));
  if (small) b.textContent=Number(d.slice(-2));
  else b.append(el('span',weekdays[new Date(d).getUTCDay()],'dow'),el('span',short.format(new Date(d)),'day'));
  b.onclick=()=>{
    if (!ready()) return;
    if (picks.has(d)) picks.delete(d);
    else picks.add(d);
    update();
  };
  return b;
}
function card(month, open) {
  const section = el('section','','month');
  const grid = el('div','','grid');
  weekdays.forEach(w=>grid.append(el('div',w[0],'wd')));
  const date = new Date(month+'-01');
  for(let i=0;i<date.getUTCDay();i++) grid.append(el('div',''));
  let count=0;
  while(iso(date).startsWith(month)) {
    const d=iso(date);
    if (open.has(d)) {
      grid.append(night(d,true));
      count++;
    } else {
      const outside=d<period.start || d>period.end;
      grid.append(el('span',date.getUTCDate(),outside?'cell past':'cell'));
    }
    date.setUTCDate(date.getUTCDate()+1);
  }
  const header=el('header','');
  header.append(el('h3',monthTitle.format(new Date(month+'-01'))),el('span',count+' possible','count'));
  section.append(header,grid);
  return section;
}
function render() {
  const month=$('month').value;
  for (const b of $('filters').children) b.setAttribute('aria-pressed',b.dataset.days===filter);
  const open=[...slots.keys()].filter(d=>d.startsWith(month) && (!filter || filter.split(',').includes(weekday(d))));
  $('heading').textContent=month?'Open in '+monthTitle.format(new Date(month+'-01')):'Soonest for '+modes[who][0];
  $('none').hidden=!!open.length;
  $('soonest').replaceChildren(...open.slice(0,6).map(d=>night(d,false)));
  $('range').textContent=month?'Month view':'Next 12 months';
  const set=new Set(open);
  $('months').replaceChildren(...(month?[month]:months).map(m=>card(m,set)));
  update();
}
function update() {
  const dates=selected();
  const url=new URL(link(false));
  if (dates.length) url.searchParams.set('dates',dates.join(','));
  history.replaceState(null,'',url.href.replaceAll('%2C',','));
  document.querySelectorAll('[data-date]').forEach(b=>b.setAttribute('aria-pressed',picks.has(b.dataset.date)));
  $('tray').hidden=!dates.length;
  $('count').textContent=dates.length+(dates.length===1?' night':' nights')+' selected';
  $('choices').replaceChildren(...dates.map(d=>{
    const b=el('button',withYear(d)+' ×');
    b.setAttribute('aria-label','Remove '+label(d));
    b.onclick=()=>{picks.delete(d);update();};
    return b;
  }));
  $('request').hidden=who!=='andy' || dates.length!==1;
  $('request').removeAttribute('href');
  if (who==='andy' && dates.length===1) {
    const date=dates[0];
    $('request').href=booking+'?'+new URLSearchParams({month:date.slice(0,7),date,slot:slots.get(date)});
  }
}
$('filters').onclick=e=>{
  if (!e.target.matches('button')) return;
  filter=e.target.dataset.days;
  render();
};
$('month').onchange=render;
$('clear').onclick=()=>{picks.clear();update();};
let timer;
function toast(msg) {
  $('feedback').textContent=msg;
  clearTimeout(timer);
  timer=setTimeout(()=>$('feedback').textContent='',3000);
}
const text=()=>{
  const list=new Intl.ListFormat('en-US',{type:'disjunction'}).format(selected().map(withYear));
  if (who==='both') return 'I could do '+list+'. Would that work for both of you?';
  if (who==='tiff') return 'Hey Tiff! Would '+list+' work for you?';
  return 'I could do '+list+'. '+(picks.size===1?'Does that work for you?':'Any preference?');
};
async function copy(value,msg) {
  try { await navigator.clipboard.writeText(value); toast(msg); }
  catch {
    const area=$('manual').querySelector('textarea');
    area.value=value;
    $('manual').showModal();
    area.select();
  }
}
$('viewLink').onclick=()=>copy(link(false),'View link copied');
$('copyText').onclick=()=>ready() && copy(text(),'Text copied');
$('copyLink').onclick=()=>ready() && copy(link(true),'Date link copied');
$('share').onclick=async()=>{
  if (!ready()) return;
  const message=text(), url=link(true);
  if (navigator.share) {
    try { await navigator.share({text:message,url}); return; }
    catch (e) { if (e.name==='AbortError') return; }
  }
  await copy(message+'\n'+url,'Dates and link copied');
};

let checked=0, loading=false;
function ready() {
  if (loading) return false;
  if (Date.now()-checked<300000 && dayNY(new Date())===period.start) return true;
  toast('Checking dates again. Please try again in a moment.');
  refresh();
  return false;
}
function show(requested) {
  describe();
  const matching=available(who,andy,tiff);
  picks.clear();
  $('notice').hidden=true;
  if (!matching) {
    slots=new Map();
    $('results').hidden=$('tray').hidden=true;
    $('status').hidden=false;
    const retry=el('button','Try again');
    retry.onclick=refresh;
    $('status').replaceChildren('Couldn’t verify these nights. Please check directly. ',retry);
    return;
  }
  slots=matching;
  requested.filter(d=>slots.has(d)).forEach(d=>picks.add(d));
  if (requested.length>picks.size) {
    $('notice').textContent='Some selected nights no longer match. Only possible dates have been kept.';
    $('notice').hidden=false;
  }
  $('status').hidden=true;
  $('results').hidden=false;
  render();
}
$('people').onclick=e=>{
  const next=e.target.dataset.who;
  if (!next || next===who) return;
  who=next;
  describe();
  const url=new URL(location.href);
  if (who==='andy') url.searchParams.delete('who');
  else url.searchParams.set('who',who);
  history.replaceState(null,'',url);
  if (!loading) {
    show(selected());
    if (Date.now()-checked>=300000) refresh();
  }
};
async function refresh() {
  if (loading) return;
  if (dayNY(new Date())!==period.start) return location.reload();
  loading=true;
  try {
    const requested=[...new Set((new URL(location.href).searchParams.get('dates')||'').split(',').filter(Boolean))];
    [andy,tiff]=await Promise.all([
      slotsFor(period).catch(()=>null),
      fetch('./tiff.json',{cache:'no-store',signal:AbortSignal.timeout(15000)})
        .then(r=>{if (!r.ok) throw Error(); return r.json();})
        .then(feed=>suggestions(feed,period)).catch(()=>null)
    ]);
    checked=Date.now();
    show(requested);
  } finally { loading=false; }
}
document.addEventListener('visibilitychange',()=>{
  if (!document.hidden && Date.now()-checked>=300000) refresh();
});
refresh();
