import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const calc = createRequire(import.meta.url)('../app.js');

test('two identical groceries remain separate, and stale tabs cannot revive cleared rows', () => {
  const pair = calc.identifyTape([{expr:'1 + 2', result:'3'}, {expr:'1 + 2', result:'3'}]);
  assert.notEqual(pair[0].id, pair[1].id);
  const fresh = {id:'new', expr:'1 + 2', result:'3'};
  assert.deepEqual(calc.mergeTape(pair, [...pair, fresh], []), [fresh]);
  assert.deepEqual(calc.mergeTape(pair, [], [...pair, fresh]), [fresh]);
  assert.deepEqual(calc.mergeTape([], [fresh], [fresh]), [fresh]);
});

test('parallel additions keep the newest sixty tape entries', () => {
  const base = Array.from({length:60}, (_, i) => ({id:String(i)}));
  const result = calc.mergeTape(base, [...base.slice(1), {id:'a'}], [...base.slice(1), {id:'b'}]);
  assert.equal(result.length, 60);
  assert.deepEqual(result.slice(-2), [{id:'b'},{id:'a'}]);
});

const run=(keys,initial=calc.createInitialState()) => [...keys].reduce((state,k)=>{
  const type=k==='='?'equals':k==='.'?'dot':k==='<'?'backspace':calc.OPS[k]?'op':'digit';
  return calc.stepCalculator(state,{type,value:k});
},initial);
const restore=state=>calc.restoreState(JSON.stringify(state));

test('a billionth stays nonzero on the tape, after reload and on continuation',()=>{
  const s=run('1/1000000000=');
  assert.equal(s.tokens[0],'0.000000001');
  assert.equal(restore(s).tape[0].result,'0.000000001');
  assert.equal(run('*1000000000=',restore(s)).tokens[0],'1');
  assert.equal(run('0-1/1000000000=*1000000000=').tokens[0],'-1');
});
test('a repeating decimal reuses the exact rational even mid-expression',()=>{
  const s=run('1/3=');
  assert.match(s.tape[0].result,/^≈0\.33333333$/);
  assert.equal(run('*3=',restore(s)).tokens[0],'1');
  assert.equal(run('3=',restore(run('*',s))).tokens[0],'1');
  assert.equal(run('1/3=+1/3=+1/3=').tokens[0],'1');
  assert.equal(run('1/3=*<*3=').tokens[0],'1');
});
test('new entry, decimal point, division by zero and clear never leak an earlier result',()=>{
  assert.equal(run('1/3=2+3=').tokens[0],'5');
  assert.equal(run('1/3=.5*2=').tokens[0],'1');
  assert.equal(run('1/3=/0=').error,'divideByZero');
  assert.equal(run('1/3=/0=4+2=').tokens[0],'6');
  assert.deepEqual(calc.stepCalculator(run('1/3='),{type:'clearAll'}),calc.createInitialState());
});
test('legacy and damaged saves do not override a valid displayed operand',()=>{
  const s=run('1/3=');delete s.carry;
  assert.equal(run('*3=',restore(s)).tokens[0],'0.99999999');
  for (const carry of [{num:'1',den:'0'},{num:'4',den:'3'},{num:1,den:3}]) {
    assert.equal(restore({...s,carry}).carry,null);
  }
});

test('standalone equals cannot attach a previous calculation, even after reloading',()=>{
  const first=run('7+8=');
  assert.equal(restore(first).showEquation,true);
  for(const key of ['4=', '15=', '4+=']){
    const s=restore(run(key,first));
    assert.equal(s.showEquation,false);
    assert.equal(s.tape.length,1);
    assert.equal(s.tape[0].result,'15');
  }
  assert.equal(restore({...first,tokens:['4']}).showEquation,false);
  const blank=calc.createInitialState();
  assert.equal(run('=',blank),blank);
});
