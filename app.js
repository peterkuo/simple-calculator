'use strict';

const SCHEMA_VERSION = 1;
const MAX_DIGITS = 12;
const MAX_TAPE = 60;
const OPS = Object.freeze({ '+': '+', '-': '−', '*': '×', '/': '÷' });

function gcd(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b !== 0n) {
    const t = a % b;
    a = b;
    b = t;
  }
  return a;
}

function makeRat(num, den = 1n) {
  if (den === 0n) return null;
  if (num === 0n) return { num: 0n, den: 1n };
  if (den < 0n) { num = -num; den = -den; }
  const g = gcd(num, den);
  return { num: num / g, den: den / g };
}

function parseDecimalToRat(str) {
  const s = String(str).trim();
  if (!/^-?\d+(?:\.\d*)?$/.test(s)) return null;
  const neg = s.startsWith('-');
  const clean = neg ? s.slice(1) : s;
  const dot = clean.indexOf('.');
  if (dot === -1) return makeRat(BigInt((neg ? '-' : '') + clean), 1n);
  const intPart = clean.slice(0, dot) || '0';
  const fracPart = clean.slice(dot + 1);
  const digits = (neg ? '-' : '') + intPart + fracPart;
  const den = 10n ** BigInt(fracPart.length);
  return makeRat(BigInt(digits), den);
}

function ratToString(rat, maxDecimals = 8) {
  if (!rat) return null;
  let { num, den } = rat;
  if (num === 0n) return '0';
  const neg = num < 0n;
  if (neg) num = -num;

  // Check if exact terminating decimal within maxDecimals
  let d = den;
  let twos = 0;
  let fives = 0;
  while (d % 2n === 0n) { d /= 2n; twos++; }
  while (d % 5n === 0n) { d /= 5n; fives++; }
  const exactPlaces = d === 1n ? Math.max(twos, fives) : Infinity;
  const places = Math.min(maxDecimals, exactPlaces);

  const scale = 10n ** BigInt(places);
  const scaled = (num * scale + den / 2n) / den;
  if (scaled === 0n) {
    // No scientific notation on this keypad. Extend a tiny nonzero
    // decimal through its first significant digits, never print it as 0.
    return ratToString(rat, String(den).length - String(num).length + 4);
  }

  const intPart = scaled / scale;
  let fracPart = places > 0 ? String(scaled % scale).padStart(places, '0').replace(/0+$/, '') : '';
  const sign = neg ? '-' : '';
  return fracPart ? `${sign}${intPart}.${fracPart}` : `${sign}${intPart}`;
}

function formatDisplayNumber(raw) {
  if (raw === null || raw === undefined) return '0';
  const s = String(raw);
  if (!/^-?\d+(?:\.\d*)?$/.test(s)) return s;
  const neg = s.startsWith('-');
  const body = neg ? s.slice(1) : s;
  const dot = body.indexOf('.');
  const intStr = dot === -1 ? body : body.slice(0, dot);
  const grouped = intStr.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const frac = dot === -1 ? '' : body.slice(dot);
  return (neg ? '-' : '') + grouped + frac;
}

// A rounded display token must never replace the exact first operand.
function parseCarry(carry) {
  if (!carry || typeof carry.num !== 'string' || typeof carry.den !== 'string' ||
      !/^-?\d{1,4096}$/.test(carry.num) || !/^[1-9]\d{0,4095}$/.test(carry.den)) return null;
  return makeRat(BigInt(carry.num), BigInt(carry.den));
}

function displayValue(value, carry) {
  return (carry ? '≈' : '') + formatDisplayNumber(value);
}

function evaluateTokens(tokens, carry = null) {
  if (!Array.isArray(tokens) || !tokens.length) return { ok: true, value: '0' };
  const list = tokens.slice();
  if (OPS[list[list.length - 1]]) list.pop();
  if (!list.length) return { ok: true, value: '0' };

  const values = [];
  const ops = [];
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    if (i % 2 === 0) {
      const r = i === 0 && carry ? parseCarry(carry) : parseDecimalToRat(item);
      if (!r) return { ok: false, error: 'invalid' };
      values.push(r);
    } else {
      ops.push(item);
    }
  }

  // First pass: * and /
  const addValues = [values[0]];
  const addOps = [];
  for (let i = 0; i < ops.length; i++) {
    const op = ops[i];
    const rhs = values[i + 1];
    if (op === '*' || op === '/') {
      const lhs = addValues.pop();
      if (op === '/' && rhs.num === 0n) return { ok: false, error: 'divideByZero' };
      const next = op === '*'
        ? makeRat(lhs.num * rhs.num, lhs.den * rhs.den)
        : makeRat(lhs.num * rhs.den, lhs.den * rhs.num);
      addValues.push(next);
    } else {
      addOps.push(op);
      addValues.push(rhs);
    }
  }

  // Second pass: + and -
  let total = addValues[0];
  for (let i = 0; i < addOps.length; i++) {
    const op = addOps[i];
    const rhs = addValues[i + 1];
    total = op === '+'
      ? makeRat(total.num * rhs.den + rhs.num * total.den, total.den * rhs.den)
      : makeRat(total.num * rhs.den - rhs.num * total.den, total.den * rhs.den);
  }
  const value = ratToString(total);
  const rounded = parseDecimalToRat(value);
  const exact = total.num === rounded.num && total.den === rounded.den;
  const remainder = exact ? null : { num: String(total.num), den: String(total.den) };
  return { ok: true, value, carry: remainder };
}

function formatExpression(tokens, carry = null) {
  return tokens.map((tok, i) => OPS[tok] || displayValue(tok, i === 0 && carry)).join(' ');
}

function createInitialState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    tokens: ['0'],
    carry: null,
    justEvaluated: false,
    showEquation: false,
    error: null,
    tape: []
  };
}

function isInitialTokens(tokens) {
  return tokens.length === 1 && tokens[0] === '0';
}

function restoreState(raw) {
  if (!raw) return createInitialState();
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return createInitialState();
    if (data.schemaVersion !== undefined && data.schemaVersion !== SCHEMA_VERSION) return createInitialState();
    const valid = Array.isArray(data.tokens) && data.tokens.length &&
      data.tokens.every((t,i) => typeof t === 'string' && (i % 2 === 0
        ? t.length <= 8192 && /^-?\d+(?:\.\d*)?$/.test(t) : Object.hasOwn(OPS,t)));
    const validTokens = valid ? data.tokens : ['0'];
    const exact = valid ? parseCarry(data.carry) : null;
    const carry = exact && ratToString(exact) === validTokens[0]
      ? { num: String(exact.num), den: String(exact.den) } : null;
    const tape = Array.isArray(data.tape)
      ? data.tape
          .filter(row => row && typeof row.expr === 'string' && typeof row.result === 'string' && row.expr.length <= 16384 && row.result.length <= 8192)
          .slice(-MAX_TAPE)
      : [];
    return {
      schemaVersion: SCHEMA_VERSION,
      tokens: validTokens,
      carry,
      justEvaluated: Boolean(data.justEvaluated) && validTokens.length === 1,
      showEquation: data.showEquation === true && Boolean(data.justEvaluated) && validTokens.length === 1 &&
        tape.length > 0 && tape.at(-1).result === displayValue(validTokens[0], carry),
      error: null,
      tape
    };
  } catch {
    return createInitialState();
  }
}

function normalizeTrailingDot(numStr) {
  return numStr.endsWith('.') ? numStr.slice(0, -1) : numStr;
}

function stepCalculator(state, action) {
  const next = {
    schemaVersion: SCHEMA_VERSION,
    tokens: state.tokens.slice(),
    carry: state.carry || null,
    justEvaluated: state.justEvaluated,
    showEquation: false,
    error: null,
    tape: state.tape.slice()
  };

  if (action.type === 'digit') {
    const d = String(action.value);
    if (!/^\d$/.test(d)) return state;
    if (next.justEvaluated || state.error) {
      next.tokens = [d];
      next.carry = null;
      next.justEvaluated = false;
      return next;
    }
    const last = next.tokens[next.tokens.length - 1];
    if (OPS[last]) {
      next.tokens.push(d);
      return next;
    }
    const rawDigits = last.replace(/[-.]/g, '');
    if (rawDigits.length >= MAX_DIGITS) return state;
    if (last === '0') next.tokens[next.tokens.length - 1] = d;
    else if (last === '-0') next.tokens[next.tokens.length - 1] = '-' + d;
    else next.tokens[next.tokens.length - 1] = last + d;
    return next;
  }

  if (action.type === 'dot') {
    if (next.justEvaluated || state.error) {
      next.tokens = ['0.'];
      next.carry = null;
      next.justEvaluated = false;
      return next;
    }
    const last = next.tokens[next.tokens.length - 1];
    if (OPS[last]) {
      next.tokens.push('0.');
      return next;
    }
    if (last.includes('.')) return state;
    next.tokens[next.tokens.length - 1] = last + '.';
    return next;
  }

  if (action.type === 'op') {
    const op = action.value;
    if (!OPS[op]) return state;
    if (state.error) return state;
    next.justEvaluated = false;
    const last = next.tokens[next.tokens.length - 1];
    if (OPS[last]) {
      next.tokens[next.tokens.length - 1] = op;
      return next;
    }
    next.tokens[next.tokens.length - 1] = normalizeTrailingDot(last);
    next.tokens.push(op);
    return next;
  }

  if (action.type === 'backspace') {
    if (state.error) {
      next.tokens = ['0'];
      next.carry = null;
      next.justEvaluated = false;
      return next;
    }
    if (next.justEvaluated) return state;
    const last = next.tokens[next.tokens.length - 1];
    if (OPS[last]) {
      next.tokens.pop();
      if (next.tokens.length === 1 && next.carry) next.justEvaluated = true;
      return next;
    }
    if (last.length > 1) {
      const trimmed = last.slice(0, -1);
      next.tokens[next.tokens.length - 1] = trimmed === '-' ? '0' : trimmed;
      return next;
    }
    if (next.tokens.length > 1) {
      next.tokens.pop();
      return next;
    }
    if (last === '0') return state;
    next.tokens = ['0'];
    return next;
  }

  if (action.type === 'equals') {
    if (state.error) return state;
    if (next.justEvaluated) return state;
    if (next.tokens.length === 1 && next.tokens[0] === '0') return state;
    const cleanTokens = next.tokens.slice();
    if (OPS[cleanTokens[cleanTokens.length - 1]]) cleanTokens.pop();
    if (!cleanTokens.length) return state;
    cleanTokens[cleanTokens.length - 1] = normalizeTrailingDot(cleanTokens[cleanTokens.length - 1]);
    const res = evaluateTokens(cleanTokens, next.carry);
    if (!res.ok) {
      next.error = res.error;
      next.justEvaluated = false;
      return next;
    }
    const exprText = formatExpression(cleanTokens, next.carry);
    const resText = displayValue(res.value, res.carry);
    if (cleanTokens.length >= 3) {
      next.tape.push({ expr: exprText, result: resText });
      next.showEquation = true;
      if (next.tape.length > MAX_TAPE) next.tape = next.tape.slice(-MAX_TAPE);
    }
    next.tokens = [res.value];
    next.carry = res.carry;
    next.justEvaluated = true;
    return next;
  }

  if (action.type === 'clearAll') {
    return createInitialState();
  }

  return state;
}

// Legacy tapes have no IDs. Preserve repeated, equal-priced entries by position.
function identifyTape(rows) {
  return rows.map((row, index) => row.id && typeof row.id === 'string' ? row :
    { ...row, id: 'legacy-' + index });
}

function mergeTape(base, changes, current) {
  const kept = new Set(changes.map(row => row.id));
  const known = new Set(base.map(row => row.id));
  const visible = current.filter(row => !known.has(row.id) || kept.has(row.id));
  const present = new Set(visible.map(row => row.id));
  for (const row of changes) {
    if (!known.has(row.id) && !present.has(row.id)) {
      visible.push(row);
      present.add(row.id);
    }
  }
  return visible.slice(-MAX_TAPE);
}

if (typeof module !== 'undefined') {
  module.exports = {
    SCHEMA_VERSION,
    OPS,
    makeRat,
    parseDecimalToRat,
    ratToString,
    formatDisplayNumber,
    evaluateTokens,
    formatExpression,
    createInitialState,
    isInitialTokens,
    restoreState,
    mergeTape,
    identifyTape,
    stepCalculator
  };
}

function setRichText(node, text) {
  if (!text || !text.includes('**')) {
    node.textContent = text || '';
    return;
  }
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  const nodes = [];
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      const strong = document.createElement('strong');
      strong.textContent = part.slice(2, -2);
      nodes.push(strong);
    } else {
      nodes.push(document.createTextNode(part));
    }
  }
  node.replaceChildren(...nodes);
}

let calcState = createInitialState();

if (typeof document !== 'undefined') {
  const el = id => document.getElementById(id);
  const langStorageKey = 'simpleCalculator.language';
  const stateStorageKey = 'simpleCalculator.state.v1' + (location.protocol === 'file:' ? location.pathname : '');
  const voiceStorageKey = 'simpleCalculator.voice';
  const language = el('language');
  const dialog = document.querySelector('dialog');
  const toast = el('toast');
  const shareStatus = el('shareStatus');
  const errorBanner = el('errorBanner');
  const tapeList = el('tapeList');
  const tapeEmpty = el('tapeEmpty');
  const exprLine = el('exprLine');
  const subtotalBadge = el('subtotalBadge');
  const valueOut = el('value');
  const acBtn = el('ac');
  const undoBtn = el('undoClear');
  const bsBtn = el('backspace');
  const voiceBtn = el('voiceToggle');
  const voiceLabel = el('voiceLabel');

  let toastTimer = 0;
  let shareTimer = 0;
  let shareClearTimer = 0;
  let acTimer = 0;
  let acConfirming = false;
  let undoSnapshot = null;
  let voiceEnabled = false;
  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));

  try { choice ||= matchLanguage(localStorage.getItem(langStorageKey)); } catch {}
  try { calcState = restoreState(localStorage.getItem(stateStorageKey)); } catch {}
  calcState.tape = identifyTape(calcState.tape);
  let tapeBase = calcState.tape;
  let queued = false;
  let lastCommit = null;
  try { voiceEnabled = localStorage.getItem(voiceStorageKey) === '1'; } catch {}

  function hideToast() {
    clearTimeout(toastTimer);
    if (!toast) return;
    toast.classList.remove('show');
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }

  function showToast(message, durationMs = 2400) {
    if (!toast) return;
    clearTimeout(toastTimer);
    toast.textContent = String(message ?? '');
    if (typeof toast.showPopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      try { toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    toastTimer = setTimeout(hideToast, durationMs);
  }

  function clearShareStatus() {
    clearTimeout(shareTimer);
    clearTimeout(shareClearTimer);
    if (!shareStatus) return;
    shareStatus.removeAttribute('data-show');
    shareStatus.removeAttribute('data-kind');
    shareStatus.textContent = '';
  }

  function showShareToast(text) {
    if (!shareStatus) return;
    clearTimeout(shareTimer);
    clearTimeout(shareClearTimer);
    shareStatus.dataset.kind = 'toast';
    shareStatus.textContent = text;
    void shareStatus.offsetWidth;
    shareStatus.dataset.show = '1';
    shareTimer = setTimeout(() => {
      shareStatus.removeAttribute('data-show');
      shareClearTimer = setTimeout(() => {
        if (!shareStatus.hasAttribute('data-show') && shareStatus.dataset.kind === 'toast') {
          shareStatus.removeAttribute('data-kind');
          shareStatus.textContent = '';
        }
      }, 220);
    }, 1800);
  }

  function showShareManual(text) {
    if (!shareStatus) return;
    clearTimeout(shareTimer);
    clearTimeout(shareClearTimer);
    shareStatus.removeAttribute('data-show');
    shareStatus.dataset.kind = 'manual';
    shareStatus.textContent = text;
  }

  function showErrorEscape(err) {
    const msg = typeof err === 'string' ? err : err?.message || '';
    if (!msg || msg === 'Script error.' || /ResizeObserver loop/i.test(msg)) return;
    if (!errorBanner) return;
    if (dialog.open) dialog.close();
    errorBanner.hidden = false;
  }

  window.addEventListener('error', event => {
    if (event.filename && location.protocol !== 'file:' && !event.filename.startsWith(location.origin)) return;
    if (event.error || event.message) showErrorEscape(event.error || event.message);
  });
  window.addEventListener('unhandledrejection', event => {
    if (event.reason) showErrorEscape(event.reason);
  });

  if (el('errorReload')) el('errorReload').onclick = () => location.assign(location.href);
  if (el('errorReset')) el('errorReset').onclick = () => {
    try { localStorage.removeItem(stateStorageKey); } catch {}
    try { localStorage.removeItem(langStorageKey); } catch {}
    try { localStorage.removeItem(voiceStorageKey); } catch {}
    location.assign(location.href);
  };

  function speechSupported() {
    return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function';
  }

  function speak(text) {
    if (!voiceEnabled || !text || !speechSupported()) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(String(text));
      utterance.lang = document.documentElement.lang || 'zh-TW';
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
    } catch {}
  }

  function syncTape(tape) {
    if (calcState.showEquation && calcState.tape.at(-1)?.id !== tape.at(-1)?.id) {
      calcState.showEquation = false;
    }
    calcState.tape = tape;
    tapeBase = tape;
  }

  function commitState() {
    queued = false;
    const warning = el('saveWarning');
    try {
      const raw = localStorage.getItem(stateStorageKey);
      const current = identifyTape(restoreState(raw).tape);
      const base = tapeBase;
      const edited = calcState.tape;
      const tape = mergeTape(base, edited, current);
      const changed = tape.length !== edited.length || tape.some((row, i) => row.id !== edited[i].id);
      const parent = raw ? readRevision(raw) : '';
      const revision = newId();
      const showEquation = calcState.showEquation && tape.at(-1)?.id === edited.at(-1)?.id;
      localStorage.setItem(stateStorageKey, JSON.stringify({ ...calcState, tape, showEquation, parent, revision }));
      lastCommit = { parent, revision, base, edited };
      syncTape(tape);
      if (changed) renderCalculator();
      warning.hidden = true;
    } catch {
      warning.hidden = false;
    }
  }

  function newId() {
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
  }

  function readRevision(raw) {
    try { return JSON.parse(raw)?.revision || ''; } catch { return ''; }
  }

  function saveState() {
    for (const row of calcState.tape) if (!row.id) row.id = newId();
    if (queued) return;
    queued = true;
    if (!navigator.locks?.request) return commitState();
    navigator.locks.request(stateStorageKey, () => {
      if (queued) commitState();
    }).catch(() => { if (queued) commitState(); });
  }

  window.addEventListener('pagehide', () => { if (queued) commitState(); });

  function cancelAcConfirm() {
    if (!acConfirming) return;
    acConfirming = false;
    clearTimeout(acTimer);
    renderControls();
  }

  function tNow() {
    return messages[document.documentElement.lang] || messages.en;
  }

  function renderControls() {
    const t = tNow();
    const hasContent = calcState.tape.length > 0 || !isInitialTokens(calcState.tokens) || Boolean(calcState.error);
    acBtn.disabled = !hasContent;
    acBtn.classList.toggle('confirming', acConfirming);
    acBtn.textContent = acConfirming ? t.acConfirm : t.ac;
    undoBtn.hidden = !undoSnapshot;
    bsBtn.disabled = !calcState.error && (calcState.justEvaluated || isInitialTokens(calcState.tokens));

    voiceBtn.setAttribute('aria-pressed', voiceEnabled ? 'true' : 'false');
    voiceLabel.textContent = voiceEnabled ? t.voiceOn : t.voiceOff;
  }

  function renderCalculator() {
    hideToast();
    const t = tNow();
    // Render paper tape
    const existingItems = tapeList.querySelectorAll('.tape-item');
    for (const item of existingItems) item.remove();
    tapeEmpty.hidden = calcState.tape.length > 0;
    for (const row of calcState.tape) {
      const div = document.createElement('div');
      div.className = 'tape-item';
      const exprSpan = document.createElement('span');
      exprSpan.className = 'tape-expr';
      exprSpan.textContent = row.expr + (row.result.startsWith('≈') ? '' : ' =');
      const resStrong = document.createElement('strong');
      resStrong.className = 'tape-res';
      resStrong.textContent = row.result;
      div.append(exprSpan, resStrong);
      tapeList.appendChild(div);
    }
    tapeList.scrollTop = tapeList.scrollHeight;

    // Render active expression and readout
    if (calcState.error) {
      exprLine.textContent = formatExpression(calcState.tokens, calcState.carry);
      subtotalBadge.hidden = true;
      valueOut.classList.add('is-error');
      valueOut.textContent = t[calcState.error] || t.divideByZero;
    } else {
      valueOut.classList.remove('is-error');
      const tokens = calcState.tokens;
      const last = tokens[tokens.length - 1];
      if (calcState.justEvaluated) {
        const latest = calcState.showEquation && calcState.tape.at(-1);
        exprLine.textContent = latest ? latest.expr + (latest.result.startsWith('≈') ? '' : ' =') : '';
        subtotalBadge.hidden = true;
        valueOut.textContent = displayValue(tokens[0], calcState.carry);
      } else if (tokens.length === 1) {
        exprLine.textContent = '';
        subtotalBadge.hidden = true;
        valueOut.textContent = displayValue(tokens[0], calcState.carry);
      } else {
        exprLine.textContent = formatExpression(tokens, calcState.carry);
        exprLine.scrollLeft = exprLine.scrollWidth;
        if (OPS[last]) {
          const preview = evaluateTokens(tokens, calcState.carry);
          subtotalBadge.hidden = true;
          valueOut.textContent = preview.ok ? displayValue(preview.value, preview.carry) : (t[preview.error] || t.divideByZero);
        } else {
          valueOut.textContent = formatDisplayNumber(last);
          const preview = evaluateTokens(tokens, calcState.carry);
          if (preview.ok) {
            subtotalBadge.hidden = false;
            subtotalBadge.textContent = `${t.subtotalPrefix} ${displayValue(preview.value, preview.carry)}`;
          } else {
            subtotalBadge.hidden = true;
          }
        }
      }
    }
    valueOut.classList.toggle('long-number', valueOut.textContent.length >= 10 && !calcState.error);
    valueOut.scrollLeft = valueOut.scrollWidth;
    renderControls();
  }

  function applyAction(action, speechText) {
    cancelAcConfirm();
    const next = stepCalculator(calcState, action);
    if (next === calcState) return;
    if (undoSnapshot && isInitialTokens(next.tokens) && !next.error && !next.tape.length) return;
    if (action.type !== 'clearAll') undoSnapshot = null;
    calcState = next;
    saveState();
    renderCalculator();
    if (speechText) speak(speechText);
  }

  el('version').textContent = RELEASE + ' · Beta';
  language.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

  function translate() {
    const code = choice || detectLanguage(navigator.languages, navigator.language);
    const t = messages[code];
    document.documentElement.lang = code;
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    document.title = t.appTitle;
    language.options[0].textContent = t.auto;
    language.value = choice || 'auto';
    for (const id of ['language', 'help', 'close', 'equals']) el(id).setAttribute('aria-label', t[id]);
    el('moreApps').setAttribute('aria-label', t.moreAppsLabel);
    for (const node of document.querySelectorAll('[data-text]')) setRichText(node, t[node.dataset.text]);
    const fb = el('feedback');
    if (fb) {
      const ver = typeof RELEASE === 'string' ? RELEASE : '';
      const params = new URLSearchParams({ app: 'simple-calculator', v: ver, lang: code });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }
    renderCalculator();
  }

  language.onchange = () => {
    choice = matchLanguage(language.value);
    try {
      if (choice) localStorage.setItem(langStorageKey, choice);
      else localStorage.removeItem(langStorageKey);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  };

  window.addEventListener('languagechange', () => { if (!choice) translate(); });

  function openHelp() {
    clearShareStatus();
    dialog.showModal();
  }
  el('help').onclick = openHelp;
  dialog.addEventListener('close', clearShareStatus);

  const shareButton = el('share');
  if (shareButton) {
    shareButton.onclick = async () => {
      const t = tNow();
      const url = 'https://peterkuo.github.io/simple-calculator/' + (choice ? '?lang=' + encodeURIComponent(choice) : '');
      clearShareStatus();
      if (navigator.share) {
        try {
          await navigator.share({ title: document.title, url });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(url);
          showShareToast(t.shareCopied);
          return;
        } catch {}
      }
      const area = document.createElement('textarea');
      area.value = url;
      area.readOnly = true;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      dialog.append(area);
      try {
        area.select();
        if (document.execCommand('copy')) {
          showShareToast(t.shareCopied);
          return;
        }
      } catch {
        // A browser may disallow both clipboard APIs on local files.
      } finally {
        area.remove();
        shareButton.focus();
      }
      showShareManual(t.shareManual + ' ' + url);
    };
  }

  voiceBtn.onclick = () => {
    const t = tNow();
    if (!voiceEnabled && !speechSupported()) {
      showToast(t.voiceUnsupported);
      return;
    }
    voiceEnabled = !voiceEnabled;
    try { localStorage.setItem(voiceStorageKey, voiceEnabled ? '1' : '0'); } catch {}
    if (!voiceEnabled && speechSupported()) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    renderControls();
    if (voiceEnabled) speak(t.voiceReady);
  };

  for (const btn of document.querySelectorAll('[data-digit]')) {
    btn.onclick = () => applyAction({ type: 'digit', value: btn.dataset.digit }, btn.dataset.digit);
  }
  for (const btn of document.querySelectorAll('[data-dot]')) {
    btn.onclick = () => applyAction({ type: 'dot' }, tNow().speechPoint);
  }
  const opSpeechKey = { '+': 'speechPlus', '-': 'speechMinus', '*': 'speechTimes', '/': 'speechDivide' };
  for (const btn of document.querySelectorAll('[data-op]')) {
    btn.onclick = () => {
      const op = btn.dataset.op;
      applyAction({ type: 'op', value: op }, tNow()[opSpeechKey[op]]);
    };
  }
  bsBtn.onclick = () => applyAction({ type: 'backspace' }, tNow().speechBack);
  el('equals').onclick = () => {
    const t = tNow();
    cancelAcConfirm();
    const next = stepCalculator(calcState, { type: 'equals' });
    if (next === calcState) return;
    undoSnapshot = null;
    calcState = next;
    saveState();
    renderCalculator();
    if (calcState.error) speak(t[calcState.error] || t.divideByZero);
    else speak(t.speechEquals + ' ' + calcState.tokens[0]);
  };

  acBtn.onclick = () => {
    const t = tNow();
    if (acBtn.disabled) return;
    if (!acConfirming) {
      acConfirming = true;
      renderControls();
      speak(t.speechConfirmClear);
      clearTimeout(acTimer);
      acTimer = setTimeout(() => {
        acConfirming = false;
        renderControls();
      }, 4000);
      return;
    }
    clearTimeout(acTimer);
    acConfirming = false;
    undoSnapshot = {
      schemaVersion: SCHEMA_VERSION,
      tokens: calcState.tokens.slice(),
      carry: calcState.carry,
      justEvaluated: calcState.justEvaluated,
      showEquation: calcState.showEquation,
      error: calcState.error,
      tape: calcState.tape.slice()
    };
    calcState = stepCalculator(calcState, { type: 'clearAll' });
    saveState();
    renderCalculator();
    showToast(t.clearedToast, 4000);
    speak(t.speechCleared);
  };

  undoBtn.onclick = () => {
    if (!undoSnapshot) return;
    const t = tNow();
    cancelAcConfirm();
    // Undo only restores the cleared rows. Entries added by another tab
    // after AC belong after them and must not be treated as deletions.
    const restored = new Set(undoSnapshot.tape.map(row => row.id));
    const newer = calcState.tape.filter(row => !restored.has(row.id));
    calcState = {
      ...undoSnapshot,
      tape: [...undoSnapshot.tape, ...newer].slice(-MAX_TAPE),
      showEquation: undoSnapshot.showEquation && !newer.length
    };
    undoSnapshot = null;
    saveState();
    renderCalculator();
    showToast(t.restoredToast, 2500);
    speak(t.speechRestored);
  };

  let focusNavigation = false;
  window.addEventListener('pointerdown', () => { focusNavigation = false; });
  window.addEventListener('keydown', event => {
    if (event.key === 'Tab') focusNavigation = true;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (/^[0-9.+*\/-]$/.test(event.key) || event.key === 'Backspace') focusNavigation = false;
    if (event.key === '?' && !event.repeat && !/^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName || '')) {
      event.preventDefault();
      if (dialog.open) dialog.close();
      else openHelp();
      return;
    }
    if (dialog.open) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName || '')) return;
    if (/^\d$/.test(event.key)) {
      event.preventDefault();
      applyAction({ type: 'digit', value: event.key }, event.key);
    } else if (event.key === '.') {
      event.preventDefault();
      applyAction({ type: 'dot' }, tNow().speechPoint);
    } else if (event.key === '+' || event.key === '-' || event.key === '*' || event.key === '/') {
      event.preventDefault();
      applyAction({ type: 'op', value: event.key }, tNow()[opSpeechKey[event.key]]);
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      applyAction({ type: 'backspace' }, tNow().speechBack);
    } else if (event.key === 'Enter' || event.key === '=') {
      if (event.key === 'Enter' && focusNavigation && event.target?.tagName === 'BUTTON') return;
      event.preventDefault();
      if (!event.repeat) el('equals').click();
    } else if (event.key === 'Escape') {
      cancelAcConfirm();
    }
  });

  window.addEventListener('storage', event => {
    if (event.key !== stateStorageKey && event.key !== null) return;
    // The keypad and an unfinished calculation belong to this tab. Only
    // committed tape entries are shared. A remote update must not type keys.
    if (queued || !el('saveWarning').hidden) return;
    let raw;
    try { raw = localStorage.getItem(stateStorageKey); } catch { return; }
    if (event.newValue !== raw) return;
    const tape = identifyTape(restoreState(raw).tape);
    const own = lastCommit;
    lastCommit = null;
    if (raw && own && readRevision(raw) !== own.revision) {
      let parent;
      try { parent = JSON.parse(raw)?.parent; } catch { return; }
      if (parent === own.parent) {
        const combined = mergeTape(own.base, own.edited, tape);
        if (JSON.stringify(combined) !== JSON.stringify(tape)) {
          syncTape(combined);
          tapeBase = tape;
          saveState();
          renderCalculator();
          return;
        }
      }
    }
    if (tape.length === tapeBase.length && tape.every((row, i) => row.id === tapeBase[i].id)) return;
    syncTape(tape);
    cancelAcConfirm();
    renderCalculator();
  });

  translate();
}
