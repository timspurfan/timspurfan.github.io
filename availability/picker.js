import {places,findPlaces} from './places.js?v=try1';
import {retiredPlaces,days,normalize,matches,draft,requestUrl,whoFrom,smsUrl,numberFrom,textTo} from './plan.js?v=hang1';
import {suggestions,available} from './people.js';
import {booking,horizon,slotsFor,dayNY,iso} from './slots.js';

const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{
  const node=document.createElement(tag);
  if(text!==undefined) node.textContent=text;
  if(cls) node.className=cls;
  return node;
};
const act=(text,onclick)=>Object.assign(el('button',text),{onclick});
// Phones and Macs can open a written message; other computers copy it.
const phone=matchMedia('(pointer:coarse)').matches;
const mac=!phone&&/Mac/.test(navigator.platform);
const texts=phone||mac;
const format=options=>new Intl.DateTimeFormat('en-US',{...options,timeZone:'UTC'});
const monthTitle=format({month:'long',year:'numeric'});
const long=format({weekday:'short',month:'short',day:'numeric'});
const dayName=format({weekday:'long'});
const period=horizon(new Date());
// Add the year only where this month and the same month next year could be confused.
const label=d=>long.format(new Date(d))+(d.slice(0,7)===period.end.slice(0,7)?', '+d.slice(0,4):'');

const query=new URLSearchParams(location.search);
let who=whoFrom(query);
let place=[...places,...retiredPlaces].find(p=>p[0]===query.get('place'));
let filter=normalize(query.get('days'));
const incoming=[...new Set((query.get('dates')||'').split(',').filter(Boolean))];
const months=[];
for(let d=new Date(period.start.slice(0,7)+'-01');iso(d)<=period.end;d.setUTCMonth(d.getUTCMonth()+1)) months.push(iso(d).slice(0,7));
let shown=3;
const reveal=month=>{shown=Math.max(shown,months.indexOf(month)+1);};
[...incoming.map(d=>d.slice(0,7)),query.get('month')].forEach(reveal);

const picks=new Set();
const selected=()=>[...picks].sort();
let replying=incoming.length>0,answer='';
let open=new Map(),andy,tiff,checked=0,loading=false,first=true;

function link(dates){
  const url=new URL(location.pathname,location.origin),p=url.searchParams;
  if(filter) p.set('days',filter);
  if(dates.length) p.set('dates',dates.join(','));
  if(place) p.set('place',place[0]);
  if(who!=='both'||p.toString()) p.set('who',who);
  return url.href.replaceAll('%2C',',');
}

function calendar(month){
  const box=el('section',undefined,'month');
  const date=new Date(month+'-01');
  box.append(el('h2',monthTitle.format(date)),...['Su','Mo','Tu','We','Th','Fr','Sa'].map(d=>el('span',d,'wd')));
  // Start at this week, not the first of the month.
  if(month===period.start.slice(0,7)){
    const today=new Date(period.start);
    date.setUTCDate(Math.max(1,today.getUTCDate()-today.getUTCDay()));
  }
  for(let i=date.getUTCDay();i--;) box.append(el('span'));
  for(;iso(date).startsWith(month);date.setUTCDate(date.getUTCDate()+1)){
    const d=iso(date),text=String(date.getUTCDate()).padStart(2);
    if(!open.has(d)||!matches(d,filter)){box.append(el('span',text));continue;}
    const b=act(undefined,()=>pick(d));
    b.append(el('b',text.trim()));
    b.dataset.date=d;
    b.setAttribute('aria-label',label(d));
    box.append(b);
  }
  return box;
}
function draw(){
  $('months').replaceChildren(...months.slice(0,shown).map(calendar));
  $('more').parentElement.hidden=shown>=months.length;
  $('only').hidden=!filter;
  if(filter) $('only').replaceChildren('Only showing '+new Intl.ListFormat('en-US').format(filter.split(',').map(d=>dayName.format(new Date(Date.UTC(2026,1,1+days.indexOf(d))))+'s'))+'. ',act('Show every night',()=>{filter='';draw();}));
  update();
}
const people={both:'both of us',andy:'just Andy',tiff:'just Tiff'};
function describe(){
  const [a,b]=Object.keys(people).filter(k=>k!==who).map(k=>act(people[k],()=>change(k)));
  $('who').replaceChildren('These nights work for '+(who==='both'?'both of us':who==='andy'?'Andy':'Tiff')+'. See ',a,' or ',b,'.');
}
function change(next){
  who=next;replying=false;answer='';
  show(selected());
  $('who').querySelector('button')?.focus({preventScroll:true});
  if(Date.now()-checked>=300000) refresh();
}
function pick(d){
  if(!ready()) return;
  if(replying){
    // Tapping a proposed night accepts it; any other night starts a new message.
    if(picks.has(d)){answer=answer===d?'':d;return update();}
    replying=false;answer='';picks.clear();
  }
  if(!picks.delete(d)) picks.add(d);
  update();
  // Keep the night just tapped clear of the message.
  const cell=document.querySelector(`[data-date="${d}"]`).getBoundingClientRect();
  const hidden=$('note').hidden?0:cell.bottom+12-$('note').getBoundingClientRect().top;
  if(hidden>0) scrollBy({top:hidden,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
}
const text=()=>replying?label(answer)+(place?' at '+place[1]:'')+' works for me!':draft(selected().map(label),place,who);
// Type out only what changed, like editing a line.
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
let typed='',typing;
function type(full){
  if(full===typed) return;
  let at=0;
  while(at<full.length&&full[at]===typed[at]) at++;
  typed=full;
  $('spoken').textContent=full;
  // Keep dates whole when the line wraps.
  const line=full.replace(/(\w{3}), (\w{3}) (?=\d)/g,'$1,\u00a0$2\u00a0');
  const box=$('message'),done=document.createTextNode(''),rest=el('i');
  box.setAttribute('aria-hidden','true');
  box.replaceChildren(done,el('u'),rest);
  const step=Math.max(1,Math.ceil((line.length-at)/45));
  const tick=()=>{
    at=still?line.length:Math.min(line.length,at+step);
    done.data=line.slice(0,at);rest.textContent=line.slice(at);
    box.classList.toggle('typing',at<line.length);
    if(at===line.length) clearInterval(typing);
  };
  clearInterval(typing);
  typing=setInterval(tick,14);
  tick();
}
function update(){
  const dates=selected();
  if(replying&&dates.length===1) answer=dates[0];
  const waiting=replying&&!answer;
  // Keep a private number in this visitor's address, never in links they copy.
  history.replaceState(null,'',link(dates)+(numberFrom(location.hash)?location.hash:''));
  document.querySelectorAll('[data-date]').forEach(b=>b.setAttribute('aria-pressed',waiting||!replying?picks.has(b.dataset.date):b.dataset.date===answer));
  $('note').hidden=!dates.length;
  if(!dates.length) typed='';
  if(dates.length){
    if(waiting) typed='',clearInterval(typing),$('message').removeAttribute('aria-hidden'),$('message').replaceChildren('Which night works?',el('br'),...dates.map(d=>Object.assign(act(label(d),()=>pick(d)),{className:'night'})));
    else type(text());
    $('to').textContent='Your text to '+(who==='both'?'us':who==='andy'?'Andy':'Tiff')+':';
    $('to').hidden=waiting;
  }
  $('send').hidden=$('extras').hidden=waiting;
  $('send').textContent=texts?'Text '+(who==='both'?'us':who==='andy'?'Andy':'Tiff'):'Copy message';
  $('where').textContent=place?'Change restaurant':'Add a restaurant';
  $('invite').hidden=who==='tiff';
  const one=answer||(dates.length===1?dates[0]:'');
  $('request').href=requestUrl(booking,one,open.get(one),place,who)||booking;
}

$('more').onclick=()=>{
  const next=shown;
  shown+=3;draw();
  $('months').children[next]?.querySelector('button')?.focus({preventScroll:true});
};

let map,pointed;
function pointAt(p,move){
  pointed=p;
  map?.point(p?.[0],move);
  $('pointed').replaceChildren(...(p?[p[1]+', '+p[2]+'. ',act('Pick it',()=>choose(p))]:['Drag to look around. Pick a square to see what it is.']));
}
async function openMap(){
  if(map===undefined){
    map=null;
    $('mapped').hidden=false;
    try{
      const {drawMap}=await import('./map.js?v=hang1');
      map=await drawMap($('map'),places,p=>pointAt(p));
    }catch{$('mapped').hidden=true;return;}
  }
  map?.resize();
  map?.show(findPlaces($('search').value));
  pointAt(place&&places.includes(place)?place:undefined,true);
}
$('closer').onclick=()=>map?.zoom(1);
$('farther').onclick=()=>map?.zoom(-1);
function choose(value){place=value;$('places').close();update();}
function venues(){
  const results=findPlaces($('search').value);
  map?.show(results);
  $('none').textContent=results.length?'':'Nothing matches. Try another name or area.';
  $('venues').replaceChildren(...results.map(p=>{
    const row=el('li'),b=act(undefined,()=>choose(p));
    b.append(el('b',p[1]),el('small',p[2]));
    b.setAttribute('aria-pressed',place===p);
    // Real movement only, so a list changing under a still mouse doesn't count.
    row.onmousemove=e=>{if(!phone&&(e.movementX||e.movementY)&&pointed!==p) pointAt(p,true);};
    row.append(b);
    return row;
  }));
}
$('search').oninput=()=>{venues();map?.fit(findPlaces($('search').value));};
$('where').onclick=()=>{
  $('search').value='';
  $('skip').textContent=place?'No restaurant':'Never mind';
  venues();
  $('places').showModal();
  $('places').scrollTop=0;
  openMap();
};
$('surprise').onclick=()=>{const others=places.filter(p=>p!==place);choose(others[Math.floor(Math.random()*others.length)]);};
$('skip').onclick=()=>choose(undefined);

// Left and right step through open nights; up and down stay on the same weekday.
document.addEventListener('keydown',e=>{
  const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];
  if(!step||e.metaKey||e.ctrlKey||e.altKey||document.querySelector('dialog[open]')) return;
  const nights=[...document.querySelectorAll('[data-date]')],from=document.activeElement?.dataset?.date;
  if(!nights.length||!from&&Math.abs(step)===7) return;
  if(step<0) nights.reverse();
  const next=from?nights.find(b=>{
    const gap=(Date.parse(b.dataset.date)-Date.parse(from))/86400000;
    return gap*step>0&&(Math.abs(step)===1||gap%7===0);
  }):nights[0];
  if(from||next) e.preventDefault();
  next?.focus();
});

let timer;
function flash(button,message){
  clearTimeout(timer);
  button.textContent=message;
  timer=setTimeout(()=>{$('copyLink').textContent='Copy link';$('copyText').textContent='Copy message';update();},2200);
}
async function copy(button,value,message){
  try{await navigator.clipboard.writeText(value);flash(button,message);}
  catch{
    const area=$('manual').querySelector('textarea');
    area.value=value;$('manual').showModal();area.select();
  }
}
$('send').onclick=()=>{
  if(!ready()) return;
  if(texts) location.href=smsUrl(text(),/Android/i.test(navigator.userAgent),who==='tiff'?'':numberFrom(location.hash)||textTo);
  else copy($('send'),text(),'Copied. Now text it.');
};
$('copyText').hidden=!mac;
$('copyText').onclick=()=>{if(ready()) copy($('copyText'),text(),'Copied');};
$('copyLink').onclick=()=>{if(ready()) copy($('copyLink'),link(answer?[answer]:selected()),'Link copied');};
$('request').onclick=e=>{if(!ready()) e.preventDefault();};

// Dates older than five minutes are checked again before anyone acts on them.
function ready(){
  if(!loading&&Date.now()-checked<300000&&dayNY(new Date())===period.start) return true;
  if(!$('note').hidden) flash($('send'),'Checking dates, try again…');
  refresh();
  return false;
}
function show(requested){
  const matching=available(who,andy,tiff);
  $('notice').hidden=true;
  open=matching||new Map();
  picks.clear();
  requested.filter(d=>open.has(d)).forEach(d=>picks.add(d));
  if(answer&&!picks.has(answer)) answer='';
  if(!picks.size) replying=false;
  if(matching){
    describe();
    if(requested.length>picks.size){
      $('notice').textContent='Some of those nights are taken now.';
      $('notice').hidden=false;
    }
  }else{
    // Offer the other calendar openly; never switch people silently.
    const other=who==='both'?(andy?'andy':tiff?'tiff':''):available('both',andy,tiff)?'both':who==='andy'&&tiff?'tiff':who==='tiff'&&andy?'andy':'';
    const missing=who!=='both'?(who==='andy'?'Andy’s calendar':'Tiff’s calendar'):other==='andy'?'Tiff’s calendar':other==='tiff'?'Andy’s calendar':'Our calendar';
    $('who').replaceChildren(missing+' isn’t loading. ',act('Try again',refresh),...(other?[' or see ',act(people[other],()=>change(other))]:[]),'.');
  }
  draw();
  if(first&&matching){
    first=false;
    const target=selected()[0];
    if(target) document.querySelector(`[data-date="${target}"]`)?.scrollIntoView({block:'center'});
  }
}
async function refresh(){
  if(loading) return;
  if(dayNY(new Date())!==period.start) return location.reload();
  loading=true;
  try{
    [andy,tiff]=await Promise.all([
      slotsFor(period).catch(()=>null),
      fetch(new URL('./tiff.json',import.meta.url),{cache:'no-store',signal:AbortSignal.timeout(15000)})
        .then(r=>{if(!r.ok) throw Error();return r.json();})
        .then(feed=>suggestions(feed,period)).catch(()=>null)
    ]);
    checked=Date.now();
  }finally{loading=false;}
  show(first?incoming:selected());
}
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&Date.now()-checked>=300000) refresh();
});
// Set the page out while dates load, so nothing moves when they arrive.
$('months').replaceChildren(...months.slice(0,shown).map(calendar));
refresh();
