import {places,findPlaces} from './places.js?v=try1';
import {retiredPlaces,days,normalize,matches,draft,requestUrl,whoFrom,smsUrl} from './plan.js?v=clean1';
import {suggestions, available} from './people.js';
import {booking, horizon, slotsFor, dayNY, iso} from './slots.js';

const phone=matchMedia('(pointer:coarse)').matches;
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

const period = horizon(new Date());
const query = new URLSearchParams(location.search);
const modes={andy:'Andy only',both:'Andy & Tiff',tiff:'Tiff only'};
let who=whoFrom(query);
let place=[...places,...retiredPlaces].find(p=>p[0]===query.get('place'));
let filter=normalize(query.get('days'));
const months=[];
for(let d=new Date(period.start.slice(0,7)+'-01');iso(d)<=period.end;d.setUTCMonth(d.getUTCMonth()+1)){
  const key=iso(d).slice(0,7);
  months.push(key);
  $('month').add(new Option(monthTitle.format(d),key));
}
const incoming=[...new Set((query.get('dates')||'').split(',').filter(Boolean))];
let month=months.includes(query.get('month'))?query.get('month'):months[0];
const picks=new Set();
let replying=incoming.length>0;
let answer='';
const selected=()=>[...picks].sort();
let slots=new Map(),andy,tiff,checked=0,loading=false;
const drafts=new Map();
let draftKey;
const presets=['','mon,tue,wed,thu','fri,sat'];
const dayLabel=value=>value?value.split(',').map(d=>weekdays[days.indexOf(d)]).join(', '):'Any night';
function link(kind){
  const url=new URL(location.pathname,location.origin);
  const p=url.searchParams;
  if(kind==='view'||kind==='current'){
    if(filter) p.set('days',filter);
    if(month!==months[0]||kind==='view') p.set('month',month);
  }
  if(kind!=='view'){
    if(picks.size) p.set('dates',kind==='reply'&&answer?answer:selected().join(','));
    if(place) p.set('place',place[0]);
  }
  if(who!=='both'||p.toString()) p.set('who',who);
  return url.href.replaceAll('%2C',',');
}
function describe(){
  for(const b of $('people').children) b.setAttribute('aria-pressed',b.dataset.who===who);
  document.querySelector('footer').hidden=who==='tiff';
  const name=who==='both'?'us':who==='andy'?'Andy':'Tiff';
  document.querySelectorAll('.send span').forEach(n=>n.textContent=phone?'Text '+name:'Copy message');
  $('upcoming').firstElementChild.textContent=who==='andy'?'Next open nights':'Next possible nights';
}
function dateButton(d,small){
  const b=el('button',small?Number(d.slice(-2)):withYear(d));
  b.dataset.date=d;
  b.setAttribute('aria-label',label(d)+', '+d.slice(0,4));
  b.onclick=()=>{
    if(!ready())return;
    replying=false;answer='';
    if(picks.has(d)) picks.delete(d); else picks.add(d);
    update();
  };
  return b;
}
function drawWindows(){
  const grid=$('grid');
  let lit=0;
  grid.replaceChildren(...weekdays.map(w=>el('span',w[0],'wd')));
  const date=new Date(month+'-01');
  // Phones omit whole past weeks so the first available choices stay in thumb reach.
  let gone=0;
  if(month===period.start.slice(0,7)){
    const today=new Date(period.start);
    gone=Math.max(0,today.getUTCDate()-today.getUTCDay()-1);
  }
  const blanks=date.getUTCDay();
  for(let i=0;i<blanks;i++) grid.append(el('span','',gone?'gone':''));
  while(iso(date).startsWith(month)){
    const d=iso(date);
    if(d<period.start||d>period.end) grid.append(el('span',date.getUTCDate(),date.getUTCDate()<=gone?'past gone':'past'));
    else if(!slots.has(d)) grid.append(el('span',date.getUTCDate(),'busy'));
    else if(!matches(d,filter)) grid.append(el('span',date.getUTCDate(),'filtered'));
    else{
      const b=dateButton(d,true);
      b.style.setProperty('--i',lit++);
      grid.append(b);
    }
    date.setUTCDate(date.getUTCDate()+1);
  }
}
function render(){
  describe();
  const custom=!presets.includes(filter);
  for(const b of $('filters').children) b.setAttribute('aria-pressed',b.id==='more'?custom:b.dataset.days===filter);
  $('custom').hidden=!custom;
  $('custom').textContent='Showing '+dayLabel(filter);
  $('month').value=month;
  $('title').textContent=monthTitle.format(new Date(month+'-01'));
  $('prev').disabled=month===months[0];
  $('next').disabled=month===months.at(-1);
  const open=[...slots.keys()].filter(d=>matches(d,filter));
  drawWindows();
  const next=open.find(d=>d.slice(0,7)>month)||open[0];
  $('jump').hidden=open.some(d=>d.startsWith(month));
  $('jump').textContent=next?'See '+label(next)+' →':filter?'No matching nights · Reset days':'No nights currently available';
  $('jump').disabled=!next&&!filter;
  $('jump').onclick=()=>{if(next)month=next.slice(0,7);else filter='';render();};
  $('soonest').replaceChildren(...open.slice(0,3).map(d=>dateButton(d,false)));
  $('upcoming').hidden=!open.length;
  update();
}
function change(step){
  month=months[months.indexOf(month)+step]||month;
  render();
}
$('prev').onclick=()=>change(-1);
$('next').onclick=()=>change(1);
$('month').onchange=e=>{month=e.target.value;render();};
let touch;
$('grid').ontouchstart=e=>{touch=e.touches.length===1?e.touches[0]:null;};
$('grid').ontouchend=e=>{
  if(!touch)return;
  const t=e.changedTouches[0],dx=t.clientX-touch.clientX;
  if(Math.abs(dx)>55 && Math.abs(dx)>2*Math.abs(t.clientY-touch.clientY)) change(dx>0?-1:1);
  touch=null;
};
const dlg=id=>{if(!$(id).open)$(id).showModal();};
document.querySelectorAll('dialog').forEach(d=>{
  const close=d.querySelector('.close');
  if(close)close.onclick=()=>d.close();
  d.onclick=e=>{
    if(e.target!==d)return;
    const r=d.getBoundingClientRect();
    if(e.clientY<r.top||e.clientX<r.left||e.clientX>r.right||e.clientY>r.bottom)d.close();
  };
});
$('filters').onclick=e=>{
  if(e.target.dataset.days===undefined)return;
  filter=e.target.dataset.days;
  render();
};
let pending;
function dayOptions(){
  const controls=[...days.slice(1),'sun'].map(d=>{
    const b=el('button',weekdays[days.indexOf(d)]);
    b.setAttribute('aria-pressed',pending.has(d));
    b.onclick=()=>{if(pending.has(d))pending.delete(d);else pending.add(d);dayOptions();$('individual').children[controls.indexOf(b)].focus();};
    return b;
  });
  $('individual').replaceChildren(...controls);
  $('apply').disabled=!pending.size;
  $('presets').replaceChildren(...[['Any night',days.join(',')],['Mon–Fri','mon,tue,wed,thu,fri'],['Thu–Sun','thu,fri,sat,sun'],['Fri–Sun','fri,sat,sun'],['Saturdays','sat'],['Sundays','sun']].map(([name,value])=>{
    const b=el('button',name);
    b.setAttribute('aria-pressed',pending.size>0&&normalize(value)===normalize([...pending].join(',')));
    b.onclick=()=>{pending=new Set(value.split(','));dayOptions();};
    return b;
  }));
}
$('more').onclick=()=>{pending=new Set(filter?filter.split(','):[]);dayOptions();dlg('week');};
$('apply').onclick=()=>{filter=normalize([...pending].join(','));$('week').close();render();};
function choose(value){
  place=value;
  $('places').close();
  update();
}
function renderVenues(){
  const results=findPlaces($('venueSearch').value);
  $('venueCount').textContent=results.length ? results.length+(results.length===1?' place':' places') : 'No matches. Try another name or area.';
  $('venues').replaceChildren(...results.map(p=>{
    const row=el('div',''),b=el('button',p[1]),a=el('a','Map ↗');
    a.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p[1]+' '+p[3]);
    a.target='_blank';a.rel='noreferrer';a.setAttribute('aria-label','Map for '+p[1]);
    b.append(el('small',p[2]));
    b.setAttribute('aria-pressed',place===p);
    b.onclick=()=>choose(p);
    row.append(b,a);
    return row;
  }));
  $('venues').scrollTop=0;
}
$('venueSearch').oninput=renderVenues;
document.querySelectorAll('.placeRow').forEach(button=>button.onclick=()=>{
  $('venueSearch').value='';
  renderVenues();
  dlg('places');
  $('venues').scrollTop=0;
  $('venues').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
});
$('skip').onclick=()=>choose(undefined);
function update(){
  const dates=selected();
  history.replaceState(null,'',link('current'));
  document.querySelectorAll('[data-date]').forEach(b=>b.setAttribute('aria-pressed',picks.has(b.dataset.date)));
  $('tray').hidden=!dates.length;
  $('count').firstElementChild.textContent=dates.length===1?label(dates[0]):dates.length+' nights';
  $('count').lastElementChild.textContent=place?.[1]||'Edit or add dinner';
  document.querySelector('main .placeRow strong').textContent=place?.[1]||'Add a restaurant';
  document.querySelector('main .placeRow small').textContent=place?.[2]||'Optional';
  document.querySelector('#plan .placeRow strong').textContent=place?.[1]||'Pick a place';
  if(answer&&!picks.has(answer))answer='';
  if(replying&&dates.length===1)answer=dates[0];
  const waiting=replying&&!answer;
  for(const id of ['message','share','copyText']) $(id).disabled=waiting;
  document.querySelector('#plan .send').disabled=waiting;
  $('message').placeholder=waiting?'Pick a date above to draft your reply.':'';
  $('reply').hidden=!replying;
  $('choices').hidden=replying;
  $('planTitle').textContent=replying?'Proposed nights':'Your plan';
  $('options').replaceChildren(...(replying?dates:[]).map(d=>{
    const b=el('button',withYear(d));
    b.setAttribute('aria-pressed',answer===d);
    b.onclick=()=>{answer=answer===d?'':d;update();};
    return b;
  }));
  if(!dates.length){$('plan').close();return;}
  $('choices').replaceChildren(...dates.map(d=>{
    const b=el('button',withYear(d)+' ×');
    b.setAttribute('aria-label','Remove '+label(d));
    b.onclick=()=>{picks.delete(d);update();};
    return b;
  }));
  draftKey=link('plan')+'|'+answer+'|'+replying;
  const suggestion=draft(dates.map(withYear),place,who);
  const response=answer?withYear(answer)+(place?' at '+place[1]:'')+' works for me!':'';
  $('message').value=drafts.get(draftKey)??(replying?response:suggestion);
  bookingLink(answer||(dates.length===1?dates[0]:''));
  $('fine').textContent='Not set until '+(who==='both'?'we confirm.':who==='andy'?'Andy confirms.':'Tiff confirms.')+(place?' This doesn’t reserve a table.':'');
}
function bookingLink(d){
  const url=picks.has(d)&&requestUrl(booking,d,slots.get(d),place,who);
  $('request').hidden=!url;
  if(url)$('request').href=url;else $('request').removeAttribute('href');
}
$('request').onclick=e=>{if(!ready())e.preventDefault();};
$('message').oninput=()=>drafts.set(draftKey,$('message').value);
$('clear').onclick=()=>{replying=false;answer='';picks.clear();update();};
$('editDates').onclick=()=>{$('clear').click();$('grid').scrollIntoView({block:'center'});};
$('count').onclick=()=>{if(ready())dlg('plan');};
let timer;
function toast(msg){
  const node=$('feedback');
  (document.querySelector('dialog[open]')||document.body).append(node);
  node.textContent=msg;
  clearTimeout(timer);
  timer=setTimeout(()=>node.textContent='',2600);
}
async function copy(value,msg){
  try{await navigator.clipboard.writeText(value);toast(msg);}
  catch{
    const area=$('manual').querySelector('textarea');
    area.value=value;dlg('manual');area.select();
  }
}
async function share(text,url){
  if(navigator.share){
    try{await navigator.share({text,url});return;}
    catch(e){if(e.name==='AbortError')return;}
  }
  await copy([text,url].filter(Boolean).join('\n'),'Copied to share');
}
$('viewLink').onclick=()=>{
  $('summary').textContent=[modes[who],$('title').textContent,dayLabel(filter)].join(' · ');
  $('toPlan').hidden=!picks.size;
  dlg('view');
};
$('copyView').onclick=()=>copy(link('view'),'Calendar link copied');
$('sendView').onclick=()=>share($('summary').textContent,link('view'));
$('toPlan').onclick=()=>{$('view').close();$('count').click();};
$('share').onclick=()=>ready()&&share($('message').value,link('reply'));
$('copyText').onclick=()=>ready()&&copy($('message').value,'Text copied');
document.querySelectorAll('.send').forEach(b=>b.onclick=()=>{
  if(!ready())return;
  if(replying&&!answer)return dlg('plan');
  const text=$('message').value;
  if(phone)location.href=smsUrl(text,/Android/i.test(navigator.userAgent));
  else copy(text,'Message copied');
});

let first=true;
function ready(){
  if(!loading&&Date.now()-checked<300000&&dayNY(new Date())===period.start)return true;
  toast('Checking dates again. Please try again in a moment.');
  refresh();
  return false;
}
function show(requested){
  describe();
  const matching=available(who,andy,tiff);
  $('notice').hidden=true;
  if(!matching){
    if($('places').open)$('places').close();
    slots=new Map();
    $('status').className='';
    $('results').hidden=$('tray').hidden=true;
    $('status').hidden=false;
    $('plan').close();
    const retry=el('button','Try again');
    retry.onclick=refresh;
    $('status').replaceChildren('Couldn’t check these nights. Try again, or just text. ',retry);
    // Offer the other calendar openly; never switch people silently.
    if(who==='both'&&(andy||tiff)){
      const solo=andy?'andy':'tiff',name=andy?'Andy':'Tiff';
      const b=el('button','See '+name+'’s nights');
      b.onclick=()=>$('people').querySelector(`[data-who=${solo}]`).click();
      $('status').replaceChildren((andy?'Tiff':'Andy')+'’s dates aren’t available right now. ',b,retry);
    }
    return;
  }
  slots=matching;
  picks.clear();
  requested.filter(d=>slots.has(d)).forEach(d=>picks.add(d));
  if(!picks.size)replying=false;
  if(requested.length>picks.size){
    if($('places').open)$('places').close();
    $('notice').textContent='Some dates no longer match. Only possible nights were kept.';
    $('notice').hidden=false;
    $('plan').close();
  }
  $('status').hidden=true;
  $('results').hidden=$('results').inert=false;
  $('results').classList.remove('loading');
  if(first&&!months.includes(query.get('month'))){
    const start=selected()[0]||[...slots.keys()].find(d=>matches(d,filter));
    if(start)month=start.slice(0,7);
  }
  render();
  if(first&&picks.size&&$('notice').hidden)dlg('plan');
  first=false;
}
$('people').onclick=e=>{
  const next=e.target.dataset.who;
  if(!next||next===who)return;
  replying=false;answer='';who=next;describe();
  history.replaceState(null,'',link('current'));
  if(!loading){
    show(first?incoming:selected());
    if(Date.now()-checked>=300000)refresh();
  }
};
async function refresh(){
  if(loading)return;
  if(dayNY(new Date())!==period.start)return location.reload();
  loading=true;
  try{
    [andy,tiff]=await Promise.all([
      slotsFor(period).catch(()=>null),
      fetch('./tiff.json',{cache:'no-store',signal:AbortSignal.timeout(15000)})
        .then(r=>{if(!r.ok)throw Error();return r.json();})
        .then(feed=>suggestions(feed,period)).catch(()=>null)
    ]);
    checked=Date.now();
    show(first?incoming:selected());
  }finally{loading=false;}
}
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&Date.now()-checked>=300000)refresh();
});
// Draw the month with its lights off while dates load.
describe();
$('copyText').hidden=!phone; // The main button already copies on computers.
for(const b of $('filters').children) b.setAttribute('aria-pressed',b.dataset.days===filter);
if(!query.has('month')&&months.includes(incoming[0]?.slice(0,7))) month=incoming[0].slice(0,7);
$('title').textContent=monthTitle.format(new Date(month+'-01'));
drawWindows();
refresh();
