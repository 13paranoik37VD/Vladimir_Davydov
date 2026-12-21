/* Inline editing for the existing numeric controls. The original input and its
   commit handlers remain the source of truth for the project model. */
(function (scope) {
  'use strict';

  const selector = 'input[type="number"],input[data-min][data-max],input[inputmode="numeric"],input[inputmode="decimal"]';

  function constraints(input) {
    const min = input.getAttribute('min') ?? input.dataset.min;
    const max = input.getAttribute('max') ?? input.dataset.max;
    const rawStep = input.getAttribute('step') ?? input.dataset.step;
    const step = rawStep === 'any' || (rawStep == null && input.type !== 'number')
      ? null : Number(rawStep ?? '1');
    const integer = input.dataset.int === '1' || input.inputMode === 'numeric' || rawStep === '1' ||
      Boolean(input.dataset.server && input.dataset.server !== 'fps');
    return {
      min: min == null || min === '' ? -Infinity : Number(min),
      max: max == null || max === '' ? Infinity : Number(max),
      step: Number.isFinite(step) && step > 0 ? step : null,
      base: min == null || min === '' ? Number(input.getAttribute('value')) || 0 : Number(min),
      integer,
    };
  }

  function numericResult(expression, limits, parse) {
    const number = parse(expression);
    if (!Number.isFinite(number)) throw Error('Некорректное число');
    if (number < limits.min || number > limits.max) throw Error('Значение вне допустимого диапазона');
    if (limits.integer && !Number.isSafeInteger(number)) throw Error('Требуется целое число');
    if (limits.step) {
      const units = (number - limits.base) / limits.step;
      if (Math.abs(units - Math.round(units)) > 1e-7) throw Error('Значение не соответствует шагу поля');
    }
    return number;
  }

  function decimalPlaces(value) {
    const [mantissa, exponent = '0'] = String(value).split('e');
    return Math.max(0, (mantissa.split('.')[1]?.length || 0) - Number(exponent));
  }

  function adjustment(value, count, limits, modifier = 1) {
    const increment = limits.step || 1;
    const step = limits.integer ? Math.max(1, increment * modifier) : increment * modifier;
    let next = value + step * count;
    if (limits.step) {
      const minUnits = Math.ceil((limits.min - limits.base) / limits.step - 1e-7);
      const maxUnits = Math.floor((limits.max - limits.base) / limits.step + 1e-7);
      const units = Math.min(maxUnits, Math.max(minUnits, Math.round((next - limits.base) / limits.step)));
      next = limits.base + units * limits.step;
      // Large negative minima can introduce cancellation error when reconstructing
      // a small positive value. Round to the actual grid precision.
      const digits = Math.min(20, Math.max(decimalPlaces(limits.base), decimalPlaces(limits.step)));
      next = Number(next.toFixed(digits));
    } else {
      next = Number(next.toPrecision(14));
    }
    return Math.min(limits.max, Math.max(limits.min, next));
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { constraints, numericResult, adjustment };
    return;
  }

  const document = scope.document;
  let editing = null;
  let drag = null;

  function eligible(input) {
    return input?.tagName === 'INPUT' && input.matches(selector) && !input.disabled && !input.readOnly;
  }

  // Historical number fields without step default to integer in HTML. These
  // engineering values are continuous and their original handlers accept decimals.
  const continuous = /^(?:gr[0-2]|optGoal|optOverlap|tlLength|clipAlpha|fillOverlap019|blendOverlap019|iceMargin0528|iceDX0528|iceDY0528|iceNewW0528|iceNewH0528)$/;
  function start(input) {
    if (!eligible(input) || editing?.input === input) return;
    if (editing) finish();
    if (input.type === 'number' && !input.hasAttribute('step') && continuous.test(input.id)) input.step = 'any';
    editing = { input, original: input.value, type: input.type, limits: constraints(input) };
    if (input.type === 'number') input.type = 'text';
    input.classList.add('alphaNumeric');
  }

  function finish(cancel = false) {
    if (!editing) return;
    const { input, original, type, limits } = editing;
    editing = null;
    drag = null;
    input.classList.remove('alphaNumeric');
    const raw = input.value.trim();
    let value = original;
    let error = '';
    if (!cancel && raw !== original) {
      try {
        value = String(numericResult(raw, limits, calcExpression0218));
      } catch (problem) {
        error = problem.message;
      }
    }
    input.type = type;
    input.value = value;
    if (!error && input.value !== original && type === 'number' && !input.checkValidity()) {
      input.value = original;
      error = 'Значение не прошло проверку поля';
    }
    if (error) say(error, 'warn');
    if (!input.isConnected || input.value === original) return;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    if (input.isConnected) input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function current() {
    try {
      return calcExpression0218(editing.input.value);
    } catch {
      return Number(editing.original.replace(',', '.')) || 0;
    }
  }

  function modifier(event) {
    if (event.shiftKey) return 10;
    if (event.altKey) return 0.1;
    return 1;
  }

  // Capture before the historical input listeners: a partial arithmetic
  // expression must never enter the model or the geometry calculations.
  const attached = new WeakSet();
  function attach(target) {
    if (!target || attached.has(target)) return;
    attached.add(target);
    target.addEventListener('focusin', event => { if (eligible(event.target)) start(event.target); }, true);
    target.addEventListener('focusout', event => { if (editing?.input === event.target) finish(); }, true);
    for (const type of ['input', 'change']) {
      target.addEventListener(type, event => {
        if (editing?.input === event.target) event.stopImmediatePropagation();
      }, true);
    }
    target.addEventListener('keydown', event => {
      if (editing?.input !== event.target || event.isComposing) return;
      if (event.key === 'Enter' || event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        const input = editing.input;
        finish(event.key === 'Escape');
        if (input.isConnected) input.blur();
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        event.stopImmediatePropagation();
        editing.input.value = String(adjustment(current(), event.key === 'ArrowUp' ? 1 : -1, editing.limits, modifier(event)));
      }
    }, true);
    target.addEventListener('wheel', event => {
      if (editing?.input !== event.target || !event.deltaY) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      editing.input.value = String(adjustment(current(), event.deltaY < 0 ? 1 : -1, editing.limits, modifier(event)));
    }, { capture: true, passive: false });
    target.addEventListener('pointerdown', event => {
      if (!event.altKey || event.button !== 0 || (!eligible(event.target) && editing?.input !== event.target)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const input = event.target;
      input.focus();
      if (!editing) start(input);
      if (editing?.input !== input) return;
      drag = { input, id: event.pointerId, x: event.clientX, value: current() };
      input.setPointerCapture(event.pointerId);
    }, true);
    target.addEventListener('pointermove', event => {
      if (drag?.id !== event.pointerId) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const count = Math.trunc((event.clientX - drag.x) / 5);
      drag.input.value = String(adjustment(drag.value, count, editing.limits, event.shiftKey ? 10 : event.ctrlKey || event.metaKey ? 0.1 : 1));
    }, true);
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      target.addEventListener(type, event => {
        if (drag?.id !== event.pointerId) return;
        const { input, id } = drag;
        finish(type !== 'pointerup');
        if (input.isConnected && input.hasPointerCapture(id)) input.releasePointerCapture(id);
        if (input.isConnected) input.blur();
      }, true);
    }
  }
  attach(scope);
  scope.alphaNumeric = { attach, finish };
  const style = document.createElement('style');
  style.textContent = 'input.alphaNumeric{font-family:var(--font-number);font-variant-numeric:tabular-nums;outline:1px solid var(--accent)}';
  document.head.append(style);
})(typeof window !== 'undefined' ? window : globalThis);
