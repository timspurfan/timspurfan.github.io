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
