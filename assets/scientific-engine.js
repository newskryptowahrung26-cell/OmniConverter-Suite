/**
 * OmniConverter 2.0 — High-Precision Scientific Calculator Engine & UI Controller
 * Professional Wide Horizontal Architecture
 * Features:
 * - Mathematical precision & IEEE-754 double precision preservation
 * - Clean display formatting with transparent precision handling
 * - Decimal validation: Rejects multiple decimal points in numeric tokens
 * - Non-numeric / Invalid sequence protection without silent corruptions
 * - Ans and Memory isolation: Prevents errors from corrupting state
 * - Ans stores high-precision numeric values
 * - Complete mathematical domain error handling
 * - Instant recovery upon entering new calculations
 */

(function() {
  // State
  let expr = '';
  let lastAnsVal = 0; // High-precision numeric value
  let lastAnsDisplay = '0'; // Formatted display string
  let memory = 0;
  let isRad = false; // default Degree
  let isInv = false; // toggle inverse trigonometric functions
  let hasError = false;

  /**
   * Formats a raw IEEE-754 number for user display without premature rounding
   */
  function formatDisplayNumber(num) {
    if (typeof num !== 'number' || isNaN(num) || !isFinite(num)) {
      return 'Error';
    }
    if (num === 0) return '0';
    
    const abs = Math.abs(num);
    // Large or very small magnitudes use standard scientific exponential notation
    if (abs >= 1e14 || abs < 1e-6) {
      return parseFloat(num.toPrecision(12)).toExponential().replace(/\+0/, '+').replace(/\-0/, '-');
    }

    // Standard range: clean up binary floating-point representation artifacts
    // Using 14-digit precision preserves natural precision while cleaning 0.1+0.2 artifacts
    const cleaned = parseFloat(num.toPrecision(14));
    return cleaned.toString();
  }

  function factorial(n) {
    if (n < 0 || !Number.isInteger(n) || !isFinite(n)) return NaN;
    if (n === 0 || n === 1) return 1;
    if (n > 170) return NaN; // Exceeds JS finite float capacity (overflow)
    let res = 1;
    for (let i = 2; i <= n; i++) res *= i;
    return res;
  }

  /**
   * Evaluates mathematical expression with domain validation
   */
  function evaluateExpression(raw) {
    if (!raw || raw.trim() === '') return { error: 'Empty expression', val: 0 };

    let clean = raw.trim();

    // 1. Decimal Input Validation: Check for invalid multiple decimal points in any number token
    // e.g. 1..5, 1.2.3, 12.34.56, etc.
    if (/(?:\d+\.\d*\.|\.\d*\.)/.test(clean)) {
      return { error: 'Invalid decimal syntax', val: NaN };
    }

    // 2. Division by zero syntactically first: e.g. / 0, ÷ 0
    if (/[/÷]\s*0+(?!\.\d*[1-9])(?![0-9])/.test(clean)) {
      return { error: 'Division by zero', val: NaN };
    }

    // 3. Preprocessing replacements
    let sanitized = clean
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/−/g, '-')
      .replace(/π/g, `(${Math.PI})`)
      .replace(/\be\b/g, `(${Math.E})`)
      .replace(/Ans/g, `(${lastAnsVal})`);

    // Handle percentage: num% -> (num/100)
    sanitized = sanitized.replace(/(\d+(\.\d+)?)%/g, '($1/100)');

    // Scope with strict mathematical domain validation
    const scope = {
      sin: (x) => {
        if (!isFinite(x)) return NaN;
        const rad = isRad ? x : (x * Math.PI) / 180;
        const val = Math.sin(rad);
        return Math.abs(val) < 1e-15 ? 0 : val;
      },
      cos: (x) => {
        if (!isFinite(x)) return NaN;
        const rad = isRad ? x : (x * Math.PI) / 180;
        const val = Math.cos(rad);
        return Math.abs(val) < 1e-15 ? 0 : val;
      },
      tan: (x) => {
        if (!isFinite(x)) return NaN;
        if (!isRad) {
          // Degree mode: undefined at 90° + k*180°
          const mod = Math.abs(x) % 180;
          if (Math.abs(mod - 90) < 1e-10) return NaN;
        } else {
          // Radian mode: undefined at π/2 + k*π
          const mod = Math.abs(x) % Math.PI;
          if (Math.abs(mod - (Math.PI / 2)) < 1e-10) return NaN;
        }
        const rad = isRad ? x : (x * Math.PI) / 180;
        const c = Math.cos(rad);
        if (Math.abs(c) < 1e-15) return NaN;
        const val = Math.tan(rad);
        return Math.abs(val) < 1e-15 ? 0 : val;
      },
      asin: (x) => {
        if (!isFinite(x) || x < -1 || x > 1) return NaN;
        const rad = Math.asin(x);
        return isRad ? rad : (rad * 180) / Math.PI;
      },
      acos: (x) => {
        if (!isFinite(x) || x < -1 || x > 1) return NaN;
        const rad = Math.acos(x);
        return isRad ? rad : (rad * 180) / Math.PI;
      },
      atan: (x) => {
        if (!isFinite(x)) return NaN;
        const rad = Math.atan(x);
        return isRad ? rad : (rad * 180) / Math.PI;
      },
      ln: (x) => (!isFinite(x) || x <= 0) ? NaN : Math.log(x),
      log: (x) => (!isFinite(x) || x <= 0) ? NaN : Math.log10(x),
      sqrt: (x) => (!isFinite(x) || x < 0) ? NaN : Math.sqrt(x),
      cbrt: (x) => !isFinite(x) ? NaN : Math.cbrt(x),
      fact: (x) => factorial(x)
    };

    // Replace ^ with **
    sanitized = sanitized.replace(/\^/g, '**');

    // Replace functions: e.g. sin( -> scope.sin(
    ['asin', 'acos', 'atan', 'sin', 'cos', 'tan', 'ln', 'log', 'sqrt', 'cbrt', 'fact'].forEach(fn => {
      const regex = new RegExp(`\\b${fn}\\(`, 'g');
      sanitized = sanitized.replace(regex, `scope.${fn}(`);
    });

    // Check allowed characters: numbers, operators, identifiers, parentheses, dots
    if (!/^[0-9+\-*/()., %*a-zA-Z_]+$/.test(sanitized)) {
      return { error: 'Invalid character', val: NaN };
    }

    try {
      const evalFn = new Function('scope', `
        "use strict";
        return (${sanitized});
      `);
      const res = evalFn(scope);

      if (typeof res !== 'number' || isNaN(res) || !isFinite(res)) {
        return { error: 'Math Error', val: NaN };
      }
      return { error: null, val: res };
    } catch (err) {
      return { error: 'Syntax Error', val: NaN };
    }
  }

  function initScientificCalculator() {
    const calcEl = document.getElementById('oc-scientific-calc');
    if (!calcEl) return;

    const displayExpr = document.getElementById('sci-display-expr');
    const displayVal = document.getElementById('sci-display-val');
    const radToggle = document.getElementById('sci-btn-rad');
    const degToggle = document.getElementById('sci-btn-deg');
    const invToggle = document.getElementById('sci-btn-inv');

    function updateDisplay(resultPreview = null) {
      if (displayExpr) {
        displayExpr.textContent = expr || '0';
      }
      if (displayVal) {
        if (resultPreview !== null) {
          displayVal.textContent = resultPreview;
        } else if (hasError) {
          displayVal.textContent = 'Error';
        } else if (!expr) {
          displayVal.textContent = '0';
        }
      }
    }

    function clearAll() {
      expr = '';
      hasError = false;
      updateDisplay('0');
    }

    function backspace() {
      if (hasError) {
        clearAll();
        return;
      }
      if (expr.length > 0) {
        const fnMatch = expr.match(/(asin\(|acos\(|atan\(|sin\(|cos\(|tan\(|log\(|ln\(|sqrt\(|cbrt\(|fact\()$/);
        if (fnMatch) {
          expr = expr.substring(0, expr.length - fnMatch[0].length);
        } else {
          expr = expr.substring(0, expr.length - 1);
        }
      }
      updateDisplay();
    }

    function append(token) {
      // If previous calculation ended in error, entering a new token clears error immediately
      if (hasError) {
        hasError = false;
        expr = '';
      }

      // Input validation for decimal point:
      // Prevent multiple decimal points in the same numeric segment
      if (token === '.') {
        const match = expr.match(/(\d+\.?\d*|\.\d*)$/);
        if (match && match[0].includes('.')) {
          // Reject redundant decimal point immediately at input interface
          return;
        }
        if (!match || expr.endsWith('+') || expr.endsWith('−') || expr.endsWith('×') || expr.endsWith('÷') || expr.endsWith('(') || expr === '') {
          token = '0.';
        }
      }

      // Prevent duplicate binary operators (e.g. ++, ×÷)
      const isOp = ['+', '−', '×', '÷'].includes(token);
      if (isOp && expr.length > 0) {
        const lastChar = expr.slice(-1);
        if (['+', '−', '×', '÷'].includes(lastChar)) {
          // Replace operator with new one
          expr = expr.substring(0, expr.length - 1) + token;
          updateDisplay();
          return;
        }
      }

      expr += token;
      updateDisplay();
    }

    function calculate() {
      if (!expr || expr.trim() === '') return;
      
      const evalResult = evaluateExpression(expr);
      if (evalResult.error || isNaN(evalResult.val) || !isFinite(evalResult.val)) {
        hasError = true;
        // Do NOT overwrite lastAnsVal or memory with Error!
        updateDisplay('Error');
        expr = '';
      } else {
        hasError = false;
        // Store unrounded raw IEEE-754 value in Ans for chained calculation precision
        lastAnsVal = evalResult.val;
        const formatted = formatDisplayNumber(evalResult.val);
        lastAnsDisplay = formatted;
        updateDisplay(formatted);
        expr = formatted; // Allow immediate chaining
      }
    }

    // Button event routing (supports both left & right panes)
    calcEl.querySelectorAll('[data-act]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const act = btn.getAttribute('data-act');
        const val = btn.getAttribute('data-val');

        switch(act) {
          case 'num':
          case 'op':
            append(val);
            break;
          case 'fn':
            if (isInv && ['sin', 'cos', 'tan'].includes(val)) {
              append(`a${val}(`);
            } else {
              append(`${val}(`);
            }
            break;
          case 'const':
            append(val);
            break;
          case 'eq':
            calculate();
            break;
          case 'ac':
            clearAll();
            break;
          case 'del':
            backspace();
            break;
          case 'ans':
            append('Ans');
            break;
          case 'pow':
            append('^');
            break;
          case 'square':
            append('^2');
            break;
          case 'cube':
            append('^3');
            break;
          case 'inv_x':
            append('^(-1)');
            break;
          case 'sqrt':
            append('sqrt(');
            break;
          case 'cbrt':
            append('cbrt(');
            break;
          case 'fact':
            append('fact(');
            break;
          case 'pct':
            append('%');
            break;
          case 'sign':
            if (hasError) {
              clearAll();
              break;
            }
            if (expr.startsWith('-')) {
              expr = expr.substring(1);
            } else if (expr.startsWith('−')) {
              expr = expr.substring(1);
            } else {
              expr = '−' + expr;
            }
            updateDisplay();
            break;
          case 'mem_add':
            {
              if (hasError) break;
              const evalRes = evaluateExpression(expr || lastAnsDisplay);
              if (!evalRes.error && !isNaN(evalRes.val) && isFinite(evalRes.val)) {
                memory += evalRes.val;
              }
            }
            break;
          case 'mem_sub':
            {
              if (hasError) break;
              const evalRes = evaluateExpression(expr || lastAnsDisplay);
              if (!evalRes.error && !isNaN(evalRes.val) && isFinite(evalRes.val)) {
                memory -= evalRes.val;
              }
            }
            break;
          case 'mem_recall':
            if (hasError) clearAll();
            append(formatDisplayNumber(memory));
            break;
          case 'mem_clear':
            memory = 0;
            break;
          case 'mem_store':
            {
              if (hasError) break;
              const evalRes = evaluateExpression(expr || lastAnsDisplay);
              if (!evalRes.error && !isNaN(evalRes.val) && isFinite(evalRes.val)) {
                memory = evalRes.val;
              }
            }
            break;
        }
      });
    });

    // Degree vs Radian Toggle
    if (radToggle && degToggle) {
      radToggle.addEventListener('click', () => {
        isRad = true;
        radToggle.classList.add('active');
        degToggle.classList.remove('active');
      });
      degToggle.addEventListener('click', () => {
        isRad = false;
        degToggle.classList.add('active');
        radToggle.classList.remove('active');
      });
    }

    // Inv toggle
    if (invToggle) {
      invToggle.addEventListener('click', () => {
        isInv = !isInv;
        invToggle.classList.toggle('active', isInv);
        const sinBtn = calcEl.querySelector('[data-val="sin"]');
        const cosBtn = calcEl.querySelector('[data-val="cos"]');
        const tanBtn = calcEl.querySelector('[data-val="tan"]');
        if (sinBtn) sinBtn.innerHTML = isInv ? 'sin<sup>-1</sup>' : 'sin';
        if (cosBtn) cosBtn.innerHTML = isInv ? 'cos<sup>-1</sup>' : 'cos';
        if (tanBtn) tanBtn.innerHTML = isInv ? 'tan<sup>-1</sup>' : 'tan';
      });
    }

    // Keyboard support
    window.addEventListener('keydown', (e) => {
      // Ignore if user is inside search modal input
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;

      if ((e.key >= '0' && e.key <= '9') || e.key === '.') {
        append(e.key);
      } else if (['+', '-', '*', '/'].includes(e.key)) {
        append(e.key === '*' ? '×' : e.key === '/' ? '÷' : e.key === '-' ? '−' : '+');
      } else if (e.key === '(' || e.key === ')') {
        append(e.key);
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        calculate();
      } else if (e.key === 'Backspace') {
        backspace();
      } else if (e.key === 'Escape') {
        clearAll();
      } else if (e.key === '^') {
        append('^');
      } else if (e.key === '%') {
        append('%');
      }
    });

    // Initial state
    updateDisplay();
  }

  // Public exports & initial load
  window.OmniScientific = {
    evaluate: evaluateExpression,
    setRadMode: (rad) => { isRad = rad; },
    formatDisplay: formatDisplayNumber
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initScientificCalculator);
  } else {
    initScientificCalculator();
  }
})();
