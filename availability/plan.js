// Only public, curated labels. Do not include private list metadata here.
export const places = [
  ['uovo','UOVO','Pasta · NoMad · Walk-ins only','13 W 28th St, New York'],
  ['horsemen','The Four Horsemen','Wine & small plates · Williamsburg','295 Grand St, Brooklyn'],
  ['muje','Mūje','Asian tasting menu · Midtown','151 W 30th St, New York'],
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

export function draft(labels,place,who){
  const when=new Intl.ListFormat('en-US',{type:'disjunction'}).format(labels);
  const intro=who==='tiff'?'Hey Tiff! ':who==='both'?'Hey you two! ':'';
  return intro+'How about '+(place?'dinner at '+place[1]:'getting together')+' on '+when+'?';
}
export function requestUrl(base,date,slot,place,who="andy"){
  if (!date || !slot || !['andy','both'].includes(who)) return null;
  const params=new URLSearchParams({month:date.slice(0,7),date,slot});
  const notes=[];
  if (who==='both') notes.push('For Andy and Tiff. Please confirm with both.');
  if (place) notes.push('Dinner idea: '+place[1]+' · '+place[3]);
  if (notes.length) params.set('notes',notes.join(' '));
  return base+'?'+params;
}
