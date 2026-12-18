import test from 'node:test';
import assert from 'node:assert/strict';
import {PlayTimer} from '../src/mola.ts';
test('break after five minutes, session limit after twelve, rest restarts the break only',()=>{
  const t=new PlayTimer();
  for(let i=0;i<300;i++)t.add(1);
  assert.equal(t.due,'mola');t.rested('mola');assert.equal(t.due,null);assert.equal(t.played,300);
  t.breakMinutes=0;for(let i=0;i<420;i++)t.add(1);
  assert.equal(t.due,'sinir');t.rested('sinir');assert.equal(t.played,0);
});
test('a long sleeping tab is not counted as play time; both warnings can be disabled',()=>{
  const t=new PlayTimer();t.add(3600);t.add(-5);assert.equal(t.played,1);
  t.breakMinutes=t.limitMinutes=0;for(let i=0;i<4000;i++)t.add(1);assert.equal(t.due,null);
});
