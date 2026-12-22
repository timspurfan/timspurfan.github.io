import {test} from 'node:test';
import assert from 'node:assert/strict';
import {horizon, slotsFor} from '../../availability/slots.js';

test('New York midnight, leap day and inclusive anniversary',()=>{
  assert.deepEqual(horizon(new Date('2028-03-01T04:58Z')), {start:'2028-02-29',end:'2029-02-28'});
  assert.deepEqual(horizon(new Date('2026-12-13T04:00Z')), {start:'2026-12-12',end:'2027-12-12'});
});
const range={start:'2026-12-12',end:'2027-12-12'};
const reply=data=>async url=>{
  assert.equal(new URL(url).searchParams.get('end'),'2027-12-13');
  return {ok:true,json:async()=>({status:'success',data})};
};
test('keep only valid public dates in range, discard metadata', async()=>{
  const actual=await slotsFor(range,reply({
    '2027-12-12':[{start:'2027-12-12T18:00:00-05:00',extra:'ignore'}],
    '2026-12-12':[],
    '2027-12-13':[{start:'2027-12-13T18:00:00-05:00'}],
    '2027-05-10':[{start:'2027-05-10T18:00:00-04:00'}]
  }));
  assert.deepEqual([...actual],[['2027-05-10','2027-05-10T22:00:00.000Z'],['2027-12-12','2027-12-12T23:00:00.000Z']]);
});
test('reject failures instead of reporting no availability',async()=>{
  for(const request of [reply([]), reply({'2026-12-12':[{}]}),async()=>({ok:false})])
    await assert.rejects(slotsFor(range,request));
});

import {suggestions,available} from '../../availability/people.js';
test('solo ignores the other person, both requires the same date',()=>{
  const a=new Map([['a',1],['b',2]]),t=new Map([['b',null],['c',null]]);
  assert.equal(available('andy',a,null),a);
  assert.equal(available('tiff',null,t),t);
  assert.deepEqual([...available('both',a,t).keys()],['b']);
  assert.equal(available('both',a,null),null);
  assert.equal(available('both',null,t),null);
});
test('no stale, past or malformed suggestions',()=>{
  const now=new Date('2026-12-13T02:30Z');
  const feed={timezone:'America/New_York',confirmation_required:true,
    as_of:'2026-12-12T23:00Z',possible_dates:['2026-12-12','2026-12-13']};
  assert.deepEqual([...suggestions(feed,range,now).keys()],['2026-12-13']);
  assert.throws(()=>suggestions({...feed,as_of:'2026-12-01'},range,now));
  assert.throws(()=>suggestions({...feed,possible_dates:['bad']},range,now));
});

import {places,findPlaces} from '../../availability/places.js';
import {normalize,matches,draft,retiredPlaces,requestUrl,whoFrom,smsUrl,numberFrom} from '../../availability/plan.js';
test('weeknights exclude Friday while old weekday links and custom days still work',()=>{
  assert.equal(matches('2026-12-18','mon,tue,wed,thu'),false);
  assert.equal(matches('2026-12-18',normalize('mon,tue,wed,thu,fri')),true);
  assert.equal(normalize('SUN,wed,wed,other'),'wed,sun');
  assert.equal(normalize('mon,tue,wed,thu,fri,sat,sun'),'');
});
test('date ideas and restaurant carry into the request without making a reservation',()=>{
  assert.equal(draft(['Dec 21','Dec 22'],places[0],'andy'),'Your calendar says you’re free Dec 21 and Dec 22. Dinner at Cleo one of those nights?');
  const url=new URL(requestUrl('https://cal.com/example','2026-12-21','2026-12-21T23:00:00Z',places[0]));
  assert.equal(url.searchParams.get('date'),'2026-12-21');
  assert.match(url.searchParams.get('notes'),/Cleo/);
  assert.equal(requestUrl('https://cal.com/example','2026-12-21',null,places[0]),null);
});
test('Try Next keeps old links distinct and searches accents, cuisine and area',()=>{
  const ids=[...places,...retiredPlaces].map(p=>p[0]);
  assert.equal(new Set(ids).size,ids.length);
  assert.deepEqual(findPlaces(' '),places);
  assert.deepEqual(findPlaces('UOVO'),[]);
  assert.ok(retiredPlaces.some(p=>p[0]==='uovo'));
  assert.ok(findPlaces('pizza village').some(p=>p[0]==='tamaki'));
  assert.deepEqual(findPlaces('cesar').map(p=>p[1]),['César']);
  assert.deepEqual(findPlaces("or'esh").map(p=>p[0]),['oresh']);
  for(const p of places){
    assert.ok(p.length===4 && p.every(Boolean));
    assert.ok(findPlaces(p[1]).includes(p));
    const link=new URL(requestUrl('https://cal.com/example','2026-12-21','2026-12-21T23:00:00Z',p,'both'));
    assert.ok(link.searchParams.get('notes').includes(p[1]+' · '+p[3]));
  }
});
test('new visits mean both, older links without a person still mean Andy',()=>{
  const who=q=>whoFrom(new URLSearchParams(q));
  assert.equal(who(''),'both');
  assert.equal(who('utm_source=x'),'both');
  assert.equal(who('dates=2026-12-21'),'andy');
  assert.equal(who('dates=2026-12-21&who=both'),'both');
  assert.equal(who('who=nobody'),'both');
});
test('text message body survives encoding',()=>{
  const text=draft(['Dec 21'],places[0],'both');
  assert.equal(text,'Your calendar says you’re both free Dec 21. Dinner at Cleo?');
  for(const android of [true,false])
    assert.equal(new URLSearchParams(smsUrl(text+' & more',android).split('?')[1]).get('body'),text+' & more');
});
test('only a plain phone number in a private link becomes the recipient',()=>{
  assert.equal(numberFrom('#2015550123'),'+12015550123');
  assert.equal(numberFrom('#+442079460000'),'+442079460000');
  for(const bad of ['','#','#january','#201555','#2015550123?body=x']) assert.equal(numberFrom(bad),'');
  assert.equal(smsUrl('Hi',false,'+12015550123'),'sms:+12015550123?&body=Hi');
});
import {spots} from '../../availability/spots.js';
test('every place is on the map, in the city',()=>{
  assert.deepEqual(Object.keys(spots).sort(),places.map(p=>p[0]).sort());
  for(const [lng,lat] of Object.values(spots)) assert.ok(lng>-74.03&&lng<-73.9&&lat>40.68&&lat<40.82);
});
