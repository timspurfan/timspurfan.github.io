// Resolve older shared links without suggesting retired places.
export const retiredPlaces = [
  ['uovo','UOVO','Pasta · NoMad · Walk-ins only','13 W 28th St, New York'],
  ['smithereens','Smithereens','Seafood · East Village','414 E 9th St, New York'],
  ['ambassadors','Ambassadors Clubhouse','Northern Indian · NoMad','1245 Broadway, New York'],
  ['mamas','Mama’s TOO!','Pizza · West Village','West Village, New York']
];
export const days=['sun','mon','tue','wed','thu','fri','sat'];
export function normalize(input){
  const values=(input||'').toLowerCase().split(',');
  const matches=[...days.slice(1),'sun'].filter(d=>values.includes(d));
  return matches.length===7?'':matches.join(',');
}
export const matches=(date,filter)=>!filter||filter.split(',').includes(days[new Date(date).getUTCDay()]);

// Say the page already showed these nights as open, so the reader needn't check again.
export function draft(labels,place,who){
  const nights=new Intl.ListFormat('en-US').format(labels);
  const free=who==='both'?'you’re both free':'you’re free';
  const ask=place?'Dinner at '+place[1]:'Dinner';
  return 'Your calendar says '+free+' '+nights+'. '+ask+(labels.length>1?' one of those nights?':'?');
}
// Links without a person predate the "both" default and meant Andy.
export function whoFrom(query){
  const who=query.get('who');
  if(['andy','both','tiff'].includes(who)) return who;
  return ['dates','days','month','place'].some(k=>query.has(k))?'andy':'both';
}
// The page is public, so it holds no phone number. A link sent privately can carry
// one after the #, which browsers never send to the server: /availability/#2015550123
export function numberFrom(hash){
  const digits=(hash||'').replace(/^#/,'');
  if(!/^\+?\d{10,15}$/.test(digits)) return '';
  return digits[0]==='+'?digits:digits.length===10?'+1'+digits:'+'+digits;
}
// Set this to address every text by default. Anyone can read it here.
export const textTo='';
export const smsUrl=(text,android,to='')=>'sms:'+to+(android?'?body=':'?&body=')+encodeURIComponent(text);
export function requestUrl(base,date,slot,place,who="andy"){
  if (!date || !slot || !['andy','both'].includes(who)) return null;
  const params=new URLSearchParams({month:date.slice(0,7),date,slot});
  const notes=[];
  if (who==='both') notes.push('For Andy and Tiff. Please confirm with both.');
  if (place) notes.push('Dinner idea: '+place[1]+' · '+place[3]);
  if (notes.length) params.set('notes',notes.join(' '));
  return base+'?'+params;
}
