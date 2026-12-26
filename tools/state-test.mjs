import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const {
  createInitialState,
  restoreState,
  stepCalculator,
  evaluateTokens
} = require('../app.js');

// Deterministic PRNG state-machine walk & roundtrip invariants
let seed = 0x51a7e123;
function nextRand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

const actions = [
  { type: 'digit', value: '1' },
  { type: 'digit', value: '2' },
  { type: 'digit', value: '5' },
  { type: 'digit', value: '0' },
  { type: 'dot' },
  { type: 'op', value: '+' },
  { type: 'op', value: '-' },
  { type: 'op', value: '*' },
  { type: 'op', value: '/' },
  { type: 'backspace' },
  { type: 'equals' }
];

let state = createInitialState();
for (let step = 0; step < 300; step++) {
  const act = actions[Math.floor(nextRand() * actions.length)];
  state = stepCalculator(state, act);
  assert.ok(Array.isArray(state.tokens) && state.tokens.length >= 1);
  assert.ok(Array.isArray(state.tape) && state.tape.length <= 60);
  for (let i = 0; i < state.tokens.length; i++) {
    if (i % 2 === 0) assert.match(state.tokens[i], /^-?\d+(?:\.\d*)?$/);
    else assert.ok(['+', '-', '*', '/'].includes(state.tokens[i]));
  }
  const restored = restoreState(JSON.stringify(state));
  assert.deepEqual(restored, { ...state, error: null });
  const check = evaluateTokens(state.tokens);
  assert.ok(typeof check.ok === 'boolean');
}

state = stepCalculator(state, { type: 'clearAll' });
assert.deepEqual(state, createInitialState());
console.log('PASS state-test: 300 randomized transitions, invariants, and JSON roundtrips ok');
