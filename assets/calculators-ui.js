/**
 * OmniConverter 2.0 — Interactive Client-Side Controller
 * Connects UI events to OmniCalcEngines with zero external dependencies.
 * Fully supports multi-currency selection, locale-aware formatting,
 * tri-mode BMI, universal salary estimation, and multi-scenario percentages.
 */

document.addEventListener('DOMContentLoaded', () => {
  const app = document.getElementById('calculator-app');
  if (!app || typeof OmniCalcEngines === 'undefined') return;

  const tool = app.dataset.tool;
  const loc = app.dataset.loc || 'en';

  // Locale mapping for number formatting
  const localeMap = {
    'en': 'en-GB',
    'es': 'es-ES',
    'de': 'de-DE',
    'pt': 'pt-PT'
  };
  const activeLocale = localeMap[loc] || 'en-GB';

  // Helper: Locale-aware number format
  function formatNumber(val, decimals = 2) {
    if (isNaN(val) || val === null) return '—';
    return Number(val).toLocaleString(activeLocale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  // Helper: Currency formatting (code + symbol, no FX conversion)
  function formatCurrency(val, currencyCode = 'USD', decimals = 2) {
    if (isNaN(val) || val === null) return '—';
    const symbols = {
      'USD': '$',
      'GBP': '£',
      'EUR': '€',
      'CAD': 'C$',
      'AUD': 'A$',
      'INR': '₹',
      'BRL': 'R$',
      'ZAR': 'R',
      'AED': 'AED ',
      'SAR': 'SAR '
    };
    const sym = symbols[currencyCode] || `${currencyCode} `;
    const formattedNum = formatNumber(val, decimals);
    
    // In Spanish/German, symbols typically appear after with space (e.g. 1.234,56 €)
    if (loc === 'de' || loc === 'es') {
      return `${formattedNum} ${sym.trim()}`;
    }
    return `${sym}${formattedNum}`;
  }

  // 1. Percentage Calculator Controller (All 4 Scenarios)
  if (tool === 'percentage') {
    // Scenario A: What is X% of Y?
    const p1CalcBtn = document.getElementById('p1-calc-btn');
    const p1X = document.getElementById('p1-x');
    const p1Y = document.getElementById('p1-y');
    const p1Res = document.getElementById('p1-result'); const p1SubVal = document.getElementById('p1-sub-val');
    const p1Steps = document.getElementById('p1-steps');

    if (p1CalcBtn && p1X && p1Y && p1Res) {
      p1CalcBtn.addEventListener('click', () => {
        const x = parseFloat(p1X.value);
        const y = parseFloat(p1Y.value);
        if (isNaN(x) || isNaN(y)) {
          p1Res.textContent = 'Error';
          return;
        }
        const res = (x * y) / 100;
        p1Res.textContent = res + '%';
        if (p1SubVal) {
          const locWord = (loc === 'es' || loc === 'pt') ? 'de' : (loc === 'de' ? 'von' : 'out of');
          p1SubVal.textContent = res + ' ' + locWord + ' ' + y;
        }
        if (p1Steps) {
          p1Steps.textContent = `${y} × ${x}% = ${y} × ${(x/100)} = ${res}`;
        }
      });
    }

    // Scenario B: X is what percent of Y?
    const p2CalcBtn = document.getElementById('p2-calc-btn');
    const p2X = document.getElementById('p2-x');
    const p2Y = document.getElementById('p2-y');
    const p2Res = document.getElementById('p2-result');
    const p2Steps = document.getElementById('p2-steps');

    if (p2CalcBtn && p2X && p2Y && p2Res) {
      p2CalcBtn.addEventListener('click', () => {
        const x = parseFloat(p2X.value);
        const y = parseFloat(p2Y.value);
        const ans = OmniCalcEngines.percentage.xIsWhatPercentOfY(x, y);
        if (ans !== null) {
          p2Res.textContent = `${formatNumber(ans, 2)}%`;
          if (p2Steps) p2Steps.textContent = `(${formatNumber(x, 1)} ÷ ${formatNumber(y, 1)}) × 100 = ${formatNumber(ans, 2)}%`;
        }
      });
    }

    // Scenario C: Percentage change from X to Y
    const p3CalcBtn = document.getElementById('p3-calc-btn');
    const p3X = document.getElementById('p3-x');
    const p3Y = document.getElementById('p3-y');
    const p3Res = document.getElementById('p3-result');
    const p3Steps = document.getElementById('p3-steps');

    if (p3CalcBtn && p3X && p3Y && p3Res) {
      p3CalcBtn.addEventListener('click', () => {
        const x = parseFloat(p3X.value);
        const y = parseFloat(p3Y.value);
        const ans = OmniCalcEngines.percentage.percentageChange(x, y);
        if (ans !== null) {
          const sign = ans.pct > 0 ? '+' : '';
          p3Res.textContent = `${sign}${formatNumber(ans.pct, 2)}%`;
          if (p3Steps) p3Steps.textContent = `((${formatNumber(y, 1)} − ${formatNumber(x, 1)}) ÷ |${formatNumber(x, 1)}|) × 100 = ${sign}${formatNumber(ans.pct, 2)}%`;
        }
      });
    }

    // Scenario D: Reverse Percentage (Value before discount)
    const p4CalcBtn = document.getElementById('p4-calc-btn');
    const p4Val = document.getElementById('p4-val');
    const p4Pct = document.getElementById('p4-pct');
    const p4Res = document.getElementById('p4-result');
    const p4Steps = document.getElementById('p4-steps');

    if (p4CalcBtn && p4Val && p4Pct && p4Res) {
      p4CalcBtn.addEventListener('click', () => {
        const v = parseFloat(p4Val.value);
        const p = parseFloat(p4Pct.value);

        // Validation for discount range: 0 <= p < 100
        if (isNaN(p) || p < 0 || p >= 100) {
          const errMsg = {
            'es': 'Introduce un descuento igual o superior a 0% e inferior a 100%.',
            'de': 'Gib einen Rabatt von mindestens 0% und weniger als 100% ein.',
            'pt': 'Insira um desconto maior ou igual a 0% e inferior a 100%.',
            'en': 'Please enter a discount of at least 0% and less than 100%.'
          }[loc] || 'Please enter a discount of at least 0% and less than 100%.';

          p4Res.textContent = '—';
          if (p4Steps) p4Steps.textContent = errMsg;
          return;
        }

        const ans = OmniCalcEngines.percentage.reversePercentage(v, p, true);
        if (ans !== null) {
          p4Res.textContent = formatNumber(ans, 2);
          if (p4Steps) p4Steps.textContent = `${formatNumber(v, 2)} ÷ (1 − ${p}/100) = ${formatNumber(ans, 2)}`;
        }
      });
    }
  }

  // 2. Age Calculator Controller (With fallback text parser)
  if (tool === 'age') {
    const calcBtn = document.getElementById('age-calc-btn');
    const dobInput = document.getElementById('age-dob');
    const targetInput = document.getElementById('age-target');
    const primaryRes = document.getElementById('age-result-primary') || document.getElementById('age-main-val');
    const subRes = document.getElementById('age-sub-val');
    const summaryRes = document.getElementById('age-summary');

    // Date fallback normalizer
    function parseFlexibleDate(dateStr) {
      if (!dateStr) return null;
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        return new Date(dateStr);
      }
      const parts = dateStr.split(/[\/\.\-]/);
      if (parts.length === 3) {
        if (parts[0].length === 2 && parts[1].length === 2 && parts[2].length === 4) {
          const d = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10) - 1;
          const y = parseInt(parts[2], 10);
          return new Date(y, m, d);
        }
      }
      return new Date(dateStr);
    }

    if (calcBtn && dobInput && primaryRes) {
      calcBtn.addEventListener('click', () => {
        const dob = parseFlexibleDate(dobInput.value);
        const target = targetInput && targetInput.value ? parseFlexibleDate(targetInput.value) : new Date();

        if (!dob || isNaN(dob.getTime())) {
          primaryRes.textContent = 'Invalid date';
          return;
        }

        const res = OmniCalcEngines.age.calculateAge(dob.toISOString().split('T')[0], target ? target.toISOString().split('T')[0] : null);
        if (res && !res.error) {
          if (document.getElementById('age-main-val')) {
            document.getElementById('age-main-val').textContent = `${res.years} Years`;
            if (subRes) subRes.textContent = `${res.months} Months | ${res.days} Days`;
            if (summaryRes) summaryRes.textContent = `Total: ${Math.floor(res.totalDays/30.4375)} months | ${formatNumber(res.totalDays, 0)} days | ${formatNumber(res.totalHours, 0)} hours`;
          } else {
            primaryRes.textContent = `${res.years} years, ${res.months} months, ${res.days} days`;
          }
          const wd = document.getElementById('age-weekday');
          const d = document.getElementById('age-days');
          const h = document.getElementById('age-hours');
          const nb = document.getElementById('age-next-bday');
          if (wd) wd.textContent = res.dayOfWeekBorn;
          if (d) d.textContent = `${formatNumber(res.totalDays, 0)} days`;
          if (h) h.textContent = `${formatNumber(res.totalHours, 0)} hours`;
          if (nb) nb.textContent = `${res.daysUntilNextBday} days`;
        } else if (res && res.error === 'FUTURE_DATE') {
          if (document.getElementById('age-main-val')) document.getElementById('age-main-val').textContent = 'Error';
          primaryRes.textContent = 'Birthdate cannot be in the future';
        }
      });
    }
  }

  // 3. Global Mortgage Calculator Controller
  if (tool === 'mortgage') {
    const calcBtn = document.getElementById('mort-calc-btn');
    const pInput = document.getElementById('mort-price');
    const dInput = document.getElementById('mort-deposit') || document.getElementById('mort-down');
    const tInput = document.getElementById('mort-term');
    const rInput = document.getElementById('mort-rate');
    const currSelect = document.getElementById('mort-currency') || { value: 'USD' };
    const mRes = document.getElementById('mort-monthly');
    const summaryBox = document.getElementById('mort-summary');
    const buyerTypeSelect = document.getElementById('mort-buyer-type');
    const sdltBox = document.getElementById('mort-sdlt-box');

    function runMortgageCalc() {
      if (!pInput || !dInput || !tInput || !rInput || !mRes) return;
      const price = parseFloat(pInput.value);
      const deposit = parseFloat(dInput.value);
      const term = parseFloat(tInput.value);
      const rate = parseFloat(rInput.value);
      const curr = currSelect.value || (loc === 'en' ? 'GBP' : 'USD');

      const res = OmniCalcEngines.mortgage.calculateRepayment(price, deposit, term, rate);
      if (res) {
        mRes.textContent = formatCurrency(res.baseMonthlyPayment, curr, 2);
        const l = document.getElementById('mort-loan');
        const ltv = document.getElementById('mort-ltv');
        const mi = document.getElementById('mort-interest');
        const mt = document.getElementById('mort-total');
        if (l) l.textContent = formatCurrency(res.loan, curr, 0);
        if (ltv) ltv.textContent = `${formatNumber(res.ltv, 1)}%`;
        if (mi) mi.textContent = formatCurrency(res.totalInterest, curr, 0);
        if (mt) mt.textContent = formatCurrency(res.totalRepaid, curr, 0);
        if (summaryBox) {
          summaryBox.textContent = `Loan: ${formatCurrency(res.loan, curr, 0)} | Total: ${formatCurrency(res.totalRepaid, curr, 0)} | Interest: ${formatCurrency(res.totalInterest, curr, 0)}`;
        }

        // UK SDLT calculation
        if (sdltBox && OmniCalcEngines.mortgage.calculateSDLT) {
          const bType = buyerTypeSelect ? buyerTypeSelect.value : 'standard';
          const nonUkCheckbox = document.getElementById('mort-non-uk-res');
          const isNonUk = nonUkCheckbox ? nonUkCheckbox.checked : false;
          const sdlt = OmniCalcEngines.mortgage.calculateSDLT(price, bType, isNonUk);
          const nonUkNote = isNonUk ? ' (includes 2% Non-UK Resident surcharge)' : '';
          sdltBox.innerHTML = `
            <div style="margin-top: 1rem; padding-top: 0.75rem; border-top: 1px dashed #cbd5e1; font-size: 0.85rem; color: #334155;">
              <span style="font-weight:600; color:#0f172a; display:block; margin-bottom: 0.25rem;">UK Stamp Duty Land Tax (SDLT):</span>
              Tax Due: <strong>${formatCurrency(sdlt.totalTax, 'GBP', 0)}</strong> (Effective Rate: <strong>${sdlt.effectiveRate}%</strong>${nonUkNote})
              <div style="font-size:0.75rem; color:#64748b; margin-top:0.25rem;">Rates apply to England & NI. Scotland (LBTT) and Wales (LTT) apply separate regional devolution schedules.</div>
            </div>
          `;
        }
      }
    }

    if (calcBtn) calcBtn.addEventListener('click', runMortgageCalc);
    if (currSelect && currSelect.addEventListener) {
      currSelect.addEventListener('change', runMortgageCalc);
    }
    if (buyerTypeSelect && buyerTypeSelect.addEventListener) {
      buyerTypeSelect.addEventListener('change', runMortgageCalc);
    }
  }

  // 4. Global Compound Interest Controller
  if (tool === 'compound') {
    const calcBtn = document.getElementById('ci-calc-btn') || document.getElementById('comp-calc-btn');
    const pInput = document.getElementById('ci-principal') || document.getElementById('comp-principal');
    const cInput = document.getElementById('comp-contrib');
    const rInput = document.getElementById('ci-rate') || document.getElementById('comp-rate');
    const tInput = document.getElementById('ci-years') || document.getElementById('comp-term');
    const currSelect = document.getElementById('comp-currency') || { value: 'USD' };
    const fRes = document.getElementById('ci-future-val') || document.getElementById('comp-future');

    function runCompoundCalc() {
      if (!pInput || !rInput || !tInput || !fRes) return;
      const p = parseFloat(pInput.value);
      const c = cInput ? parseFloat(cInput.value) : 0;
      const r = parseFloat(rInput.value);
      const t = parseFloat(tInput.value);
      const curr = currSelect.value || 'USD';

      const res = OmniCalcEngines.compound.calculateCompound(p, c, r, t);
      if (res) {
        fRes.textContent = formatCurrency(res.futureBalance, curr, 2);
        const inv = document.getElementById('comp-invested');
        const ear = document.getElementById('ci-interest-val') || document.getElementById('comp-earned');
        if (inv) inv.textContent = formatCurrency(res.totalContributions, curr, 2);
        if (ear) {
          if (ear.id === 'ci-interest-val') ear.textContent = '+' + formatCurrency(res.totalInterest, curr, 2) + ' Total Interest';
          else ear.textContent = formatCurrency(res.totalInterest, curr, 2);
        }
        const stepsBox = document.getElementById('ci-steps');
        if (stepsBox) stepsBox.textContent = 'A = ' + formatCurrency(p, curr, 0) + ' × (1 + ' + (r/100).toFixed(2) + '/1)^(1×' + t + ') = ' + formatCurrency(res.futureBalance, curr, 2);
      }
    }

    if (calcBtn) calcBtn.addEventListener('click', runCompoundCalc);
    if (currSelect.addEventListener) {
      currSelect.addEventListener('change', runCompoundCalc);
    }
  }

  // 5. Universal BMI Controller (Tri-Mode: Metric, US Imperial, UK Imperial)
  if (tool === 'bmi') {
    const tabs = app.querySelectorAll('.oc-calc-tab-btn');
    let activeUnit = 'metric';

    const metricInputs = document.getElementById('bmi-inputs-metric');
    const usInputs = document.getElementById('bmi-inputs-us');
    const ukInputs = document.getElementById('bmi-inputs-uk');

    tabs.forEach(btn => {
      btn.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        btn.classList.add('active');
        activeUnit = btn.dataset.unit || 'metric';

        if (metricInputs) metricInputs.classList.toggle('hidden', activeUnit !== 'metric');
        if (usInputs) usInputs.classList.toggle('hidden', activeUnit !== 'us');
        if (ukInputs) ukInputs.classList.toggle('hidden', activeUnit !== 'uk');
      });
    });

    const calcBtn = document.getElementById('bmi-calc-btn');
    const bVal = document.getElementById('bmi-val');
    const bBadge = document.getElementById('bmi-badge');
    const hr = document.getElementById('bmi-healthy');

    if (calcBtn && bVal) {
      calcBtn.addEventListener('click', () => {
        let res = null;
        if (activeUnit === 'metric') {
          const w = parseFloat(document.getElementById('bmi-weight')?.value);
          const h = parseFloat(document.getElementById('bmi-height')?.value);
          res = OmniCalcEngines.bmi.calculateBmi(w, h);
          if (res && hr) {
            hr.textContent = `${formatNumber(res.healthyMinKg, 1)} kg – ${formatNumber(res.healthyMaxKg, 1)} kg`;
          }
        } else if (activeUnit === 'us') {
          const wLbs = parseFloat(document.getElementById('bmi-weight-lbs')?.value);
          const f = parseFloat(document.getElementById('bmi-height-ft')?.value);
          const inc = parseFloat(document.getElementById('bmi-height-in')?.value);
          res = OmniCalcEngines.bmi.calculateUsImperial(wLbs, f, inc);
          if (res && hr) {
            hr.textContent = res.healthyRangeLbs;
          }
        } else if (activeUnit === 'uk') {
          const st = parseFloat(document.getElementById('bmi-weight-st')?.value);
          const lb = parseFloat(document.getElementById('bmi-weight-uklbs')?.value);
          const f = parseFloat(document.getElementById('bmi-height-ukft')?.value);
          const inc = parseFloat(document.getElementById('bmi-height-ukin')?.value);
          const conv = OmniCalcEngines.bmi.convertImperialToMetric(st, lb, f, inc);
          res = OmniCalcEngines.bmi.calculateBmi(conv.kg, conv.cm);
          if (res && hr) {
            hr.textContent = res.healthyRangeStone;
          }
        }

        if (res) {
          bVal.textContent = formatNumber(res.bmi, 1);
          if (bBadge) {
            bBadge.textContent = res.category;
            bBadge.className = `px-2.5 py-1 text-xs font-semibold rounded ${res.badgeClass}`;
          }
        }
      });
    }
  }

  // 6. Salary & Take-Home Pay Controller (Dual Mode: UK Statutory & Universal Estimator)
  if (tool === 'salary') {
    const modeTabs = app.querySelectorAll('.oc-salary-mode-btn');
    let activeMode = 'uk'; // 'uk' or 'universal'

    const ukSection = document.getElementById('sal-mode-uk');
    const uniSection = document.getElementById('sal-mode-uni');
    const calcBtn = document.getElementById('sal-calc-btn');

    modeTabs.forEach(btn => {
      btn.addEventListener('click', () => {
        modeTabs.forEach(t => t.classList.remove('active'));
        btn.classList.add('active');
        activeMode = btn.dataset.mode || 'uk';

        if (ukSection) ukSection.classList.toggle('hidden', activeMode !== 'uk');
        if (uniSection) uniSection.classList.toggle('hidden', activeMode !== 'uni');
      });
    });

    if (calcBtn) {
      calcBtn.addEventListener('click', () => {
        const tRes = document.getElementById('sal-takehome');
        const m = document.getElementById('sal-monthly');
        const w = document.getElementById('sal-weekly');
        const tx = document.getElementById('sal-tax');
        const ni = document.getElementById('sal-ni');

        if (activeMode === 'uk') {
          const g = parseFloat(document.getElementById('sal-gross')?.value);
          const reg = document.getElementById('sal-region')?.value || 'rUK';
          const p = parseFloat(document.getElementById('sal-pension')?.value) || 5;
          const sl = document.getElementById('sal-student')?.value || 'none';

          const res = OmniCalcEngines.salaryUk.calculateTakeHome(g, reg, p, sl);
          if (res) {
            if (tRes) tRes.textContent = formatCurrency(res.netAnnual, 'GBP', 2);
            if (m) m.textContent = formatCurrency(res.netMonthly, 'GBP', 2);
            if (w) w.textContent = formatCurrency(res.netWeekly, 'GBP', 2);
            if (tx) tx.textContent = formatCurrency(res.incomeTax, 'GBP', 2);
            if (ni) ni.textContent = formatCurrency(res.nationalInsurance, 'GBP', 2);
          }
        } else {
          // Universal Mode
          const g = parseFloat(document.getElementById('sal-uni-gross')?.value);
          const tPct = parseFloat(document.getElementById('sal-uni-tax')?.value) || 20;
          const sPct = parseFloat(document.getElementById('sal-uni-social')?.value) || 5;
          const pPct = parseFloat(document.getElementById('sal-uni-pension')?.value) || 5;
          const curr = document.getElementById('sal-uni-currency')?.value || 'USD';

          const res = OmniCalcEngines.salaryUk.calculateUniversalTakeHome(g, tPct, sPct, pPct);
          if (res) {
            if (tRes) tRes.textContent = formatCurrency(res.netAnnual, curr, 2);
            if (m) m.textContent = formatCurrency(res.netMonthly, curr, 2);
            if (w) w.textContent = formatCurrency(res.netWeekly, curr, 2);
            if (tx) tx.textContent = formatCurrency(res.taxDeduction, curr, 2);
            if (ni) ni.textContent = formatCurrency(res.socialDeduction + res.pensionDeduction, curr, 2);
          }
        }
      });
    }
  }


  // 7. Fraction Calculator Controller
  if (tool === 'fraction') {
    const calcBtn = document.getElementById('frac-calc-btn');
    const n1 = document.getElementById('frac-n1');
    const d1 = document.getElementById('frac-d1');
    const op = document.getElementById('frac-op');
    const n2 = document.getElementById('frac-n2');
    const d2 = document.getElementById('frac-d2');
    const resVal = document.getElementById('frac-result');
    const steps = document.getElementById('frac-steps');

    if (calcBtn && n1 && d1 && op && n2 && d2 && resVal) {
      calcBtn.addEventListener('click', () => {
        const ans = OmniCalcEngines.fraction.calculate(n1.value, d1.value, op.value, n2.value, d2.value);
        if (ans !== null) {
          resVal.textContent = `${ans.simplifiedNum} / ${ans.simplifiedDen}`;
          if (steps) {
            let decInfo = '';
            if (OmniCalcEngines.fraction.toDecimalExpansion) {
              const exp = OmniCalcEngines.fraction.toDecimalExpansion(ans.simplifiedNum, ans.simplifiedDen);
              if (exp) {
                decInfo = exp.isRecurring
                  ? ` | Decimal: <strong>${exp.decimalString}</strong> (repeating period of ${exp.periodLength})`
                  : ` | Decimal: <strong>${exp.decimalString}</strong> (terminating)`;
              }
            } else {
              decInfo = ` | Decimal: ${(ans.simplifiedNum / ans.simplifiedDen).toFixed(4)}`;
            }

            steps.innerHTML = `
              <div>Raw: ${ans.rawNum}/${ans.rawDen} | Simplified: ${ans.simplifiedNum}/${ans.simplifiedDen} | Mixed: ${ans.wholePart} ${ans.remainderNum}/${ans.simplifiedDen}${decInfo}</div>
            `;
          }
        }
      });
    }
  }

  // 8. Scientific Calculator Controller
  if (tool === 'scientific') {
    const valInput = document.getElementById('sci-val');
    const opSelect = document.getElementById('sci-op');
    const modeSelect = document.getElementById('sci-mode');
    const calcBtn = document.getElementById('sci-calc-btn');
    const resVal = document.getElementById('sci-result');

    if (calcBtn && valInput && opSelect && resVal) {
      calcBtn.addEventListener('click', () => {
        const mode = modeSelect ? modeSelect.value : 'deg';
        const ans = OmniCalcEngines.scientific.evaluate(valInput.value, opSelect.value, mode);
        if (ans !== null) {
          resVal.textContent = formatNumber(ans, 6);
        } else {
          resVal.textContent = 'Error / Undefined';
        }
      });
    }
  }

  // 9. Loan Payoff Calculator Controller
  if (tool === 'loan-payoff') {
    const balInput = document.getElementById('lp-balance');
    const rateInput = document.getElementById('lp-rate');
    const pmtInput = document.getElementById('lp-payment');
    const extraInput = document.getElementById('lp-extra');
    const calcBtn = document.getElementById('lp-calc-btn');
    const resVal = document.getElementById('lp-result');
    const steps = document.getElementById('lp-steps');

    if (calcBtn && balInput && rateInput && pmtInput && resVal) {
      calcBtn.addEventListener('click', () => {
        const ans = OmniCalcEngines.loanPayoff.calculate(balInput.value, rateInput.value, pmtInput.value, extraInput ? extraInput.value : 0);
        if (ans && !ans.error) {
          resVal.textContent = `${ans.accelMonths} months`;
          if (steps) {
            steps.textContent = `Base Payoff: ${ans.baseMonths} mos | Interest Saved: ${formatCurrency(ans.interestSaved)} | Time Saved: ${ans.yearsSaved} years (${ans.monthsSaved} mos)`;
          }
        } else if (ans && ans.error === 'PAYMENT_TOO_LOW') {
          resVal.textContent = 'Payment too low to cover interest!';
        }
      });
    }
  }

  // 10. Auto Loan Calculator Controller
  if (tool === 'auto-loan') {
    const priceInput = document.getElementById('al-price');
    const tradeInput = document.getElementById('al-trade');
    const downInput = document.getElementById('al-down');
    const rateInput = document.getElementById('al-rate');
    const termInput = document.getElementById('al-term');
    const taxInput = document.getElementById('al-tax');
    const calcBtn = document.getElementById('al-calc-btn');
    const resVal = document.getElementById('al-result');
    const steps = document.getElementById('al-steps');

    if (calcBtn && priceInput && rateInput && termInput && resVal) {
      calcBtn.addEventListener('click', () => {
        const ans = OmniCalcEngines.autoLoan.calculate(
          priceInput.value,
          tradeInput ? tradeInput.value : 0,
          downInput ? downInput.value : 0,
          rateInput.value,
          termInput.value,
          taxInput ? taxInput.value : 0
        );
        if (ans) {
          resVal.textContent = formatCurrency(ans.monthlyPayment);
          if (steps) {
            steps.textContent = `Loan Amount: ${formatCurrency(ans.loanAmount)} | Total Interest: ${formatCurrency(ans.totalInterest)} | Sales Tax: ${formatCurrency(ans.salesTax)} | Overall Vehicle Cost: ${formatCurrency(ans.overallVehicleCost)}`;
          }
        }
      });
    }
  }

  // 11. TDEE Calculator Controller
  if (tool === 'tdee') {
    const genderSel = document.getElementById('tdee-gender');
    const ageInput = document.getElementById('tdee-age');
    const weightInput = document.getElementById('tdee-weight');
    const heightInput = document.getElementById('tdee-height');
    const actSel = document.getElementById('tdee-activity');
    const calcBtn = document.getElementById('tdee-calc-btn');
    const resVal = document.getElementById('tdee-result');
    const steps = document.getElementById('tdee-steps');

    if (calcBtn && ageInput && weightInput && heightInput && resVal) {
      calcBtn.addEventListener('click', () => {
        const ans = OmniCalcEngines.tdee.calculateTDEE(
          genderSel ? genderSel.value : 'male',
          ageInput.value,
          weightInput.value,
          heightInput.value,
          actSel ? actSel.value : 1.2
        );
        if (ans) {
          resVal.textContent = `${formatNumber(ans.tdee, 0)} kcal/day`;
          if (steps) {
            steps.textContent = `Basal Metabolic Rate (BMR): ${formatNumber(ans.bmr, 0)} kcal | Sedentary: ${ans.sedentary} | Moderate: ${ans.moderateExercise} | Heavy: ${ans.heavyExercise}`;
          }
        }
      });
    }
  }

  // 12. Calorie Deficit Calculator Controller
  if (tool === 'calorie-deficit') {
    const maintInput = document.getElementById('cd-maint');
    const lossInput = document.getElementById('cd-loss');
    const calcBtn = document.getElementById('cd-calc-btn');
    const resVal = document.getElementById('cd-result');
    const steps = document.getElementById('cd-steps');

    if (calcBtn && maintInput && resVal) {
      calcBtn.addEventListener('click', () => {
        const ans = OmniCalcEngines.calorieDeficit.calculate(maintInput.value, lossInput ? lossInput.value : 0.5);
        if (ans) {
          resVal.textContent = `${formatNumber(ans.targetCalories, 0)} kcal/day`;
          if (steps) {
            steps.innerHTML = `
              <div style="margin-bottom: 0.5rem;">Maintenance: <strong>${ans.maintenanceCalories} kcal</strong> | Daily Deficit: <strong>-${ans.dailyDeficit} kcal</strong> | Loss Rate: <strong>${ans.weeklyFatLossKg} kg (${ans.weeklyFatLossLbs} lbs)/week</strong></div>
              <div style="font-size: 0.85rem; color: #475569; border-top: 1px solid #e2e8f0; padding-top: 0.5rem; display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; text-align: center;">
                <div style="background: #f1f5f9; padding: 0.35rem 0.5rem; border-radius: 6px;">
                  <span style="display:block; font-weight:600; color:#1e293b;">Protein</span>
                  ${ans.macros.proteinGrams}g (${ans.macros.proteinKcal} kcal)
                </div>
                <div style="background: #f1f5f9; padding: 0.35rem 0.5rem; border-radius: 6px;">
                  <span style="display:block; font-weight:600; color:#1e293b;">Carbohydrates</span>
                  ${ans.macros.carbGrams}g (${ans.macros.carbKcal} kcal)
                </div>
                <div style="background: #f1f5f9; padding: 0.35rem 0.5rem; border-radius: 6px;">
                  <span style="display:block; font-weight:600; color:#1e293b;">Dietary Fats</span>
                  ${ans.macros.fatGrams}g (${ans.macros.fatKcal} kcal)
                </div>
              </div>
            `;
          }
        }
      });
    }
  }

  // 13. Square Footage Calculator Controller
  if (tool === 'square-footage') {
    const lenInput = document.getElementById('sf-len');
    const widInput = document.getElementById('sf-wid');
    const calcBtn = document.getElementById('sf-calc-btn');
    const resVal = document.getElementById('sf-result');
    const steps = document.getElementById('sf-steps');

    if (calcBtn && lenInput && widInput && resVal) {
      calcBtn.addEventListener('click', () => {
        const ans = OmniCalcEngines.squareFootage.rectangle(lenInput.value, widInput.value);
        if (ans) {
          resVal.textContent = `${formatNumber(ans.sqFt, 2)} sq ft`;
          if (steps) {
            steps.textContent = `Equivalent Area: ${formatNumber(ans.sqMeters, 2)} m² (${formatNumber(ans.sqYards, 2)} sq yards)`;
          }
        }
      });
    }
  }

  // 14. Concrete Calculator Controller
  if (tool === 'concrete') {
    const lenInput = document.getElementById('cc-len');
    const widInput = document.getElementById('cc-wid');
    const thickInput = document.getElementById('cc-thick');
    const calcBtn = document.getElementById('cc-calc-btn');
    const resVal = document.getElementById('cc-result');
    const steps = document.getElementById('cc-steps');

    if (calcBtn && lenInput && widInput && thickInput && resVal) {
      calcBtn.addEventListener('click', () => {
        const ans = OmniCalcEngines.concrete.slab(lenInput.value, widInput.value, thickInput.value);
        if (ans) {
          resVal.textContent = `${formatNumber(ans.volumeCuYards, 2)} cu yards`;
          if (steps) {
            steps.textContent = `Volume: ${formatNumber(ans.volumeCuFt, 2)} cu ft (${formatNumber(ans.volumeCuMeters, 2)} m³) | 60-lb Bags: ~${ans.bags60} | 80-lb Bags: ~${ans.bags80}`;
          }
        }
      });
    }
  }

  // 15. Subnet Calculator CIDR Controller
  if (tool === 'subnet') {
    const ipInput = document.getElementById('sub-ip');
    const cidrSelect = document.getElementById('sub-cidr');
    const calcBtn = document.getElementById('sub-calc-btn');
    const resVal = document.getElementById('sub-result');
    const steps = document.getElementById('sub-steps');

    if (calcBtn && ipInput && cidrSelect && resVal) {
      calcBtn.addEventListener('click', () => {
        const ans = OmniCalcEngines.subnet.calculate(ipInput.value, cidrSelect.value);
        if (ans) {
          resVal.textContent = `${ans.networkAddress} / ${ans.prefixLength}`;
          if (steps) {
            steps.textContent = `Netmask: ${ans.subnetMask} | Usable Range: ${ans.firstUsableHost} - ${ans.lastUsableHost} | Broadcast: ${ans.broadcastAddress} | Usable Hosts: ${formatNumber(ans.usableHosts, 0)}`;
          }
        } else {
          resVal.textContent = 'Invalid IPv4 Address';
        }
      });
    }
  }

  // 16. College GPA Calculator Controller
  if (tool === 'gpa') {
    const calcBtn = document.getElementById('gpa-calc-btn');
    const resVal = document.getElementById('gpa-result');
    const steps = document.getElementById('gpa-steps');

    if (calcBtn && resVal) {
      calcBtn.addEventListener('click', () => {
        const rows = document.querySelectorAll('.gpa-course-row');
        const courses = [];
        rows.forEach(r => {
          const g = r.querySelector('.gpa-grade').value;
          const c = r.querySelector('.gpa-credits').value;
          courses.push({ grade: g, credits: c });
        });
        const ans = OmniCalcEngines.gpa.calculate(courses);
        if (ans) {
          resVal.textContent = ans.gpa.toFixed(2);
          if (steps) {
            steps.textContent = `Total Grade Points: ${ans.totalPoints} | Total Credits: ${ans.totalCredits} | Cumulative GPA: ${ans.gpa}`;
          }
        }
      });
    }
  }

  // 17. BMR Calculator Controller
  if (tool === 'bmr') {
    const genderSel = document.getElementById('bmr-gender');
    const ageInput = document.getElementById('bmr-age');
    const weightInput = document.getElementById('bmr-weight');
    const heightInput = document.getElementById('bmr-height');
    const unitSel = document.getElementById('bmr-unit');
    const calcBtn = document.getElementById('bmr-calc-btn');
    const resetBtn = document.getElementById('bmr-reset-btn');
    const resVal = document.getElementById('bmr-result');
    const steps = document.getElementById('bmr-steps');
    const weightLabel = document.getElementById('bmr-weight-label');
    const heightLabel = document.getElementById('bmr-height-label');

    function updateBmrLabels() {
      const isImp = unitSel && unitSel.value === 'imperial';
      if (weightLabel) {
        weightLabel.textContent = isImp ? (loc === 'es' ? 'Peso (libras / lbs)' : loc === 'de' ? 'Gewicht (lbs)' : loc === 'pt' ? 'Peso (libras / lbs)' : 'Weight (lbs)')
                                        : (loc === 'es' ? 'Peso (kg)' : loc === 'de' ? 'Gewicht (kg)' : loc === 'pt' ? 'Peso (kg)' : 'Weight (kg)');
      }
      if (heightLabel) {
        heightLabel.textContent = isImp ? (loc === 'es' ? 'Altura (pulgadas / in)' : loc === 'de' ? 'Körpergröße (Zoll / in)' : loc === 'pt' ? 'Altura (polegadas / in)' : 'Height (inches)')
                                        : (loc === 'es' ? 'Altura (cm)' : loc === 'de' ? 'Körpergröße (cm)' : loc === 'pt' ? 'Altura (cm)' : 'Height (cm)');
      }
    }

    if (unitSel) {
      unitSel.addEventListener('change', updateBmrLabels);
    }

    if (calcBtn && resVal) {
      calcBtn.addEventListener('click', () => {
        const g = genderSel ? genderSel.value : 'male';
        const a = ageInput ? ageInput.value : '';
        const w = weightInput ? weightInput.value : '';
        const h = heightInput ? heightInput.value : '';
        const u = unitSel ? unitSel.value : 'metric';

        const ans = OmniCalcEngines.bmr.calculate(g, a, w, h, u);
        if (ans) {
          resVal.textContent = `${formatNumber(ans.bmr, 2)} kcal/day`;
          if (steps) {
            const sexLabel = ans.gender === 'female' ? (loc === 'es' ? 'Mujer' : loc === 'de' ? 'Weiblich' : loc === 'pt' ? 'Mulher' : 'Female') : (loc === 'es' ? 'Hombre' : loc === 'de' ? 'Männlich' : loc === 'pt' ? 'Homem' : 'Male');
            steps.textContent = `${sexLabel} | ${ans.weightKg} kg | ${ans.heightCm} cm | ${ans.age} yrs -> Mifflin-St Jeor: ${formatNumber(ans.bmrRounded, 0)} kcal/day`;
          }
        } else {
          resVal.textContent = loc === 'es' ? 'Por favor ingrese valores válidos' : loc === 'de' ? 'Bitte gültige Werte eingeben' : loc === 'pt' ? 'Por favor, insira valores válidos' : 'Please enter valid positive values';
          if (steps) steps.textContent = '';
        }
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (ageInput) ageInput.value = '30';
        if (weightInput) weightInput.value = '70';
        if (heightInput) heightInput.value = '175';
        if (genderSel) genderSel.value = 'male';
        if (unitSel) unitSel.value = 'metric';
        updateBmrLabels();
        if (resVal) resVal.textContent = '—';
        if (steps) steps.textContent = '';
      });
    }
  }

  // 18. Body Fat Calculator Controller
  if (tool === 'body-fat') {
    const genderSel = document.getElementById('bf-gender');
    const heightInput = document.getElementById('bf-height');
    const neckInput = document.getElementById('bf-neck');
    const waistInput = document.getElementById('bf-waist');
    const hipInput = document.getElementById('bf-hip');
    const hipContainer = document.getElementById('bf-hip-container');
    const unitSel = document.getElementById('bf-unit');
    const calcBtn = document.getElementById('bf-calc-btn');
    const resetBtn = document.getElementById('bf-reset-btn');
    const resVal = document.getElementById('bf-result');
    const steps = document.getElementById('bf-steps');

    function toggleHip() {
      const isFemale = genderSel && genderSel.value === 'female';
      if (hipContainer) {
        hipContainer.style.display = isFemale ? 'block' : 'none';
      }
    }

    if (genderSel) {
      genderSel.addEventListener('change', toggleHip);
      toggleHip();
    }

    if (calcBtn && resVal) {
      calcBtn.addEventListener('click', () => {
        const g = genderSel ? genderSel.value : 'male';
        const h = heightInput ? heightInput.value : '';
        const n = neckInput ? neckInput.value : '';
        const w = waistInput ? waistInput.value : '';
        const hp = hipInput ? hipInput.value : '';
        const u = unitSel ? unitSel.value : 'metric';

        const ans = OmniCalcEngines.bodyFat.calculate(g, h, n, w, hp, u);
        if (ans) {
          resVal.textContent = `${formatNumber(ans.bodyFat, 1)}%`;
          if (steps) {
            const sexLabel = ans.gender === 'female' ? (loc === 'es' ? 'Fórmula Femenina' : loc === 'de' ? 'Formel für Frauen' : loc === 'pt' ? 'Fórmula Feminina' : 'U.S. Navy Female Equation') : (loc === 'es' ? 'Fórmula Masculina' : loc === 'de' ? 'Formel für Männer' : loc === 'pt' ? 'Fórmula Masculina' : 'U.S. Navy Male Equation');
            steps.textContent = `${sexLabel} (Circunference Method): Est. Body Fat ${formatNumber(ans.bodyFat, 1)}%`;
          }
        } else {
          resVal.textContent = loc === 'es' ? 'Medidas inválidas (cintura > cuello requerida)' : loc === 'de' ? 'Ungültige Maße (Taille > Nacken erforderlich)' : loc === 'pt' ? 'Medidas inválidas (cintura > pescoço requerida)' : 'Invalid measurements (Waist > Neck required)';
          if (steps) steps.textContent = '';
        }
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (genderSel) genderSel.value = 'male';
        if (heightInput) heightInput.value = '178';
        if (neckInput) neckInput.value = '38';
        if (waistInput) waistInput.value = '86';
        if (hipInput) hipInput.value = '95';
        if (unitSel) unitSel.value = 'metric';
        toggleHip();
        if (resVal) resVal.textContent = '—';
        if (steps) steps.textContent = '';
      });
    }
  }

  // 19. Return on Investment (ROI) Controller
  if (tool === 'roi') {
    const initInput = document.getElementById('roi-init');
    const finalInput = document.getElementById('roi-final');
    const costsInput = document.getElementById('roi-costs');
    const currSel = document.getElementById('roi-currency');
    const calcBtn = document.getElementById('roi-calc-btn');
    const resetBtn = document.getElementById('roi-reset-btn');
    const resVal = document.getElementById('roi-result');
    const steps = document.getElementById('roi-steps');

    if (calcBtn && resVal) {
      calcBtn.addEventListener('click', () => {
        const init = initInput ? initInput.value : '';
        const finalVal = finalInput ? finalInput.value : '';
        const costs = costsInput ? costsInput.value : '0';
        const curr = currSel ? currSel.value : 'USD';

        const ans = OmniCalcEngines.roi.calculate(init, finalVal, costs);
        if (ans) {
          const sign = ans.roiPercent > 0 ? '+' : '';
          resVal.textContent = `${sign}${formatNumber(ans.roiPercent, 2)}%`;
          resVal.style.color = ans.isPositive ? '#16a34a' : '#dc2626';

          if (steps) {
            const netLabel = loc === 'es' ? 'Beneficio Neto' : loc === 'de' ? 'Nettogewinn' : loc === 'pt' ? 'Lucro Líquido' : 'Net Profit';
            const grossLabel = loc === 'es' ? 'Ganancia Bruta' : loc === 'de' ? 'Bruttogewinn' : loc === 'pt' ? 'Ganho Bruto' : 'Gross Gain';
            const costsLabel = loc === 'es' ? 'Costes' : loc === 'de' ? 'Kosten' : loc === 'pt' ? 'Custos' : 'Costs';
            
            steps.textContent = `${netLabel}: ${formatCurrency(ans.netProfit, curr)} | ${grossLabel}: ${formatCurrency(ans.grossProfit, curr)} | ${costsLabel}: ${formatCurrency(ans.additionalCosts, curr)}`;
          }
        } else {
          resVal.textContent = loc === 'es' ? 'Por favor ingrese valores numéricos válidos (Inversión inicial > 0)'
                             : loc === 'de' ? 'Bitte gültige Zahlen eingeben (Anfangsinvestition > 0)'
                             : loc === 'pt' ? 'Por favor, insira valores válidos (Investimento inicial > 0)'
                             : 'Please enter valid values (Initial investment > 0)';
          resVal.style.color = '#dc2626';
          if (steps) steps.textContent = '';
        }
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (initInput) initInput.value = '1000';
        if (finalInput) finalInput.value = '1500';
        if (costsInput) costsInput.value = '0';
        if (currSel) currSel.value = 'USD';
        if (resVal) {
          resVal.textContent = '+50.00%';
          resVal.style.color = '#0c2340';
        }
        if (steps) steps.textContent = '';
      });
    }
  }


  // ==========================================
  // 20. Personal Loan Calculator
  // ==========================================
  if (tool === 'loan') {
    const pInput = document.getElementById('loan-principal');
    const rInput = document.getElementById('loan-rate');
    const tInput = document.getElementById('loan-term');
    const currSel = document.getElementById('loan-currency');
    const calcBtn = document.getElementById('loan-calc-btn');
    const resetBtn = document.getElementById('loan-reset-btn');
    const resVal = document.getElementById('loan-result');
    const steps = document.getElementById('loan-steps');

    if (calcBtn && resVal) {
      calcBtn.addEventListener('click', () => {
        const p = pInput ? pInput.value : '';
        const r = rInput ? rInput.value : '';
        const t = tInput ? tInput.value : '';
        const curr = currSel ? currSel.value : 'USD';

        const ans = OmniCalcEngines.loan.calculate(p, r, t);
        if (ans) {
          resVal.textContent = formatCurrency(ans.monthlyPayment, curr, 2);
          if (steps) {
            const totLabel = loc === 'es' ? 'Pago Total' : loc === 'de' ? 'Gesamtrückzahlung' : loc === 'pt' ? 'Pagamento Total' : 'Total Payment';
            const intLabel = loc === 'es' ? 'Interés Total' : loc === 'de' ? 'Gesamtzinsen' : loc === 'pt' ? 'Juros Totais' : 'Total Interest';
            steps.innerHTML = `
              <div class="result-breakdown" style="margin-top: 1rem; border-top: 1px solid #e2e8f0; padding-top: 1rem; display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                <div><span style="font-size:0.875rem; color:#64748b;">${totLabel}</span><br><strong>${formatCurrency(ans.totalRepayment, curr, 2)}</strong></div>
                <div><span style="font-size:0.875rem; color:#64748b;">${intLabel}</span><br><strong>${formatCurrency(ans.totalInterest, curr, 2)}</strong></div>
              </div>`;
          }
        } else {
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        }
      });
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          if (pInput) pInput.value = '25000';
          if (rInput) rInput.value = '6.5';
          if (tInput) tInput.value = '36';
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        });
      }
    }
  }

  // ==========================================
  // 21. Pregnancy Due Date Calculator
  // ==========================================
  if (tool === 'pregnancy') {
    const methodSel = document.getElementById('preg-method');
    const dateInput = document.getElementById('preg-date');
    const cycleInput = document.getElementById('preg-cycle');
    const calcBtn = document.getElementById('preg-calc-btn');
    const resetBtn = document.getElementById('preg-reset-btn');
    const resVal = document.getElementById('preg-result');
    const steps = document.getElementById('preg-steps');

    if (calcBtn && resVal) {
      calcBtn.addEventListener('click', () => {
        const method = methodSel ? methodSel.value : 'lmp';
        const d = dateInput ? dateInput.value : '';
        const c = cycleInput ? cycleInput.value : 28;

        let ans = null;
        if (method === 'lmp') ans = OmniCalcEngines.pregnancy.calculateByLMP(d, c);
        else if (method === 'conception') ans = OmniCalcEngines.pregnancy.calculateByConception(d);
        else if (method === 'ivf') ans = OmniCalcEngines.pregnancy.calculateByIVF(d, c);

        if (ans && !ans.error) {
          resVal.textContent = ans.edd;
          if (steps) {
            const gaLabel = loc === 'es' ? 'Edad Gestacional' : loc === 'de' ? 'Schwangerschaftswoche' : loc === 'pt' ? 'Idade Gestacional' : 'Gestational Age';
            const triLabel = loc === 'es' ? 'Trimestre' : loc === 'de' ? 'Trimester' : loc === 'pt' ? 'Trimestre' : 'Trimester';
            const wkStr = loc === 'de' ? 'Wochen' : loc === 'es' ? 'semanas' : loc === 'pt' ? 'semanas' : 'weeks';
            const dayStr = loc === 'de' ? 'Tage' : loc === 'es' ? 'días' : loc === 'pt' ? 'dias' : 'days';
            steps.innerHTML = `
              <div class="result-breakdown" style="margin-top: 1rem; border-top: 1px solid #e2e8f0; padding-top: 1rem; display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                <div><span style="font-size:0.875rem; color:#64748b;">${gaLabel}</span><br><strong>${ans.gestationalWeeks} ${wkStr}, ${ans.gestationalDaysRemainder} ${dayStr}</strong></div>
                <div><span style="font-size:0.875rem; color:#64748b;">${triLabel}</span><br><strong>${ans.trimester}</strong></div>
              </div>`;
          }
        } else {
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        }
      });
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          if (dateInput) dateInput.value = '';
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        });
      }
    }
  }

  // ==========================================
  // 22. Retirement Calculator
  // ==========================================
  if (tool === 'retirement') {
    const cAgeInput = document.getElementById('ret-current-age');
    const rAgeInput = document.getElementById('ret-target-age');
    const savInput = document.getElementById('ret-savings');
    const pmtInput = document.getElementById('ret-monthly-contribution');
    const retPctInput = document.getElementById('ret-annual-return');
    const infPctInput = document.getElementById('ret-inflation');
    const currSel = document.getElementById('ret-currency');
    const calcBtn = document.getElementById('ret-calc-btn');
    const resetBtn = document.getElementById('ret-reset-btn');
    const resVal = document.getElementById('ret-result');
    const steps = document.getElementById('ret-steps');

    if (calcBtn && resVal) {
      calcBtn.addEventListener('click', () => {
        const cAge = cAgeInput ? cAgeInput.value : '';
        const rAge = rAgeInput ? rAgeInput.value : '';
        const sav = savInput ? savInput.value : '0';
        const pmt = pmtInput ? pmtInput.value : '0';
        const retPct = retPctInput ? retPctInput.value : '7';
        const infPct = infPctInput ? infPctInput.value : '2.5';
        const curr = currSel ? currSel.value : 'USD';

        const ans = OmniCalcEngines.retirement.calculate(cAge, rAge, sav, pmt, retPct, infPct);
        if (ans) {
          resVal.textContent = formatCurrency(ans.totalNominalBalance, curr, 0);
          if (steps) {
            const realLabel = loc === 'es' ? 'Poder Adquisitivo Real' : loc === 'de' ? 'Reale Kaufkraft' : loc === 'pt' ? 'Poder de Compra Real' : 'Real Purchasing Power';
            const drawLabel = loc === 'es' ? 'Retiro Mensual (Regla 4%)' : loc === 'de' ? 'Monatliche Entnahme (4%-Regel)' : loc === 'pt' ? 'Retirada Mensal (Regra dos 4%)' : 'Monthly Drawdown (4% Rule)';
            steps.innerHTML = `
              <div class="result-breakdown" style="margin-top: 1rem; border-top: 1px solid #e2e8f0; padding-top: 1rem; display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                <div><span style="font-size:0.875rem; color:#64748b;">${realLabel}</span><br><strong>${formatCurrency(ans.totalRealPurchasingPower, curr, 0)}</strong></div>
                <div><span style="font-size:0.875rem; color:#64748b;">${drawLabel}</span><br><strong>${formatCurrency(ans.monthlyDrawdown4Pct, curr, 0)}</strong></div>
              </div>`;
          }
        } else {
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        }
      });
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          if (cAgeInput) cAgeInput.value = '30';
          if (rAgeInput) rAgeInput.value = '65';
          if (savInput) savInput.value = '50000';
          if (pmtInput) pmtInput.value = '500';
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        });
      }
    }
  }

  // ==========================================
  // 23. Ovulation Calculator
  // ==========================================
  if (tool === 'ovulation') {
    const lmpInput = document.getElementById('ovu-last-period');
    const cycleInput = document.getElementById('ovu-cycle-length');
    const lutealInput = document.getElementById('ovu-luteal-phase');
    const calcBtn = document.getElementById('ovu-calc-btn');
    const resetBtn = document.getElementById('ovu-reset-btn');
    const resVal = document.getElementById('ovu-result');
    const steps = document.getElementById('ovu-steps');

    if (calcBtn && resVal) {
      calcBtn.addEventListener('click', () => {
        const lmp = lmpInput ? lmpInput.value : '';
        const cycle = cycleInput ? cycleInput.value : 28;
        const luteal = lutealInput ? lutealInput.value : 14;

        const ans = OmniCalcEngines.ovulation.calculate(lmp, cycle, luteal);
        if (ans && !ans.error) {
          resVal.textContent = ans.ovulationDate;
          if (steps) {
            const winLabel = loc === 'es' ? 'Ventana Fértil' : loc === 'de' ? 'Fruchtbares Fenster' : loc === 'pt' ? 'Janela Fértil' : 'Fertile Window';
            const nxtLabel = loc === 'es' ? 'Próximo Período' : loc === 'de' ? 'Nächste Periode' : loc === 'pt' ? 'Próxima Menstruação' : 'Next Period';
            steps.innerHTML = `
              <div class="result-breakdown" style="margin-top: 1rem; border-top: 1px solid #e2e8f0; padding-top: 1rem; display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                <div><span style="font-size:0.875rem; color:#64748b;">${winLabel}</span><br><strong>${ans.fertileWindowStart} → ${ans.fertileWindowEnd}</strong></div>
                <div><span style="font-size:0.875rem; color:#64748b;">${nxtLabel}</span><br><strong>${ans.nextPeriodDate}</strong></div>
              </div>`;
          }
        } else {
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        }
      });
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          if (lmpInput) lmpInput.value = '';
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        });
      }
    }
  }

  // ==========================================
  // 24. Tip Calculator
  // ==========================================
  if (tool === 'tip') {
    const billInput = document.getElementById('tip-bill');
    const pctInput = document.getElementById('tip-percentage');
    const splitInput = document.getElementById('tip-split');
    const currSel = document.getElementById('tip-currency');
    const calcBtn = document.getElementById('tip-calc-btn');
    const resetBtn = document.getElementById('tip-reset-btn');
    const resVal = document.getElementById('tip-result');
    const steps = document.getElementById('tip-steps');

    if (calcBtn && resVal) {
      calcBtn.addEventListener('click', () => {
        const bill = billInput ? billInput.value : '';
        const pct = pctInput ? pctInput.value : '15';
        const split = splitInput ? splitInput.value : '1';
        const curr = currSel ? currSel.value : 'USD';

        const ans = OmniCalcEngines.tip.calculate(bill, pct, split);
        if (ans) {
          resVal.textContent = formatCurrency(ans.totalPerPerson, curr, 2);
          if (steps) {
            const tipEachLabel = loc === 'es' ? 'Propina por Persona' : loc === 'de' ? 'Trinkgeld p. P.' : loc === 'pt' ? 'Gorjeta por Pessoa' : 'Tip Per Person';
            const totBillLabel = loc === 'es' ? 'Cuenta Total' : loc === 'de' ? 'Gesamtsumme' : loc === 'pt' ? 'Conta Total' : 'Total Bill';
            steps.innerHTML = `
              <div class="result-breakdown" style="margin-top: 1rem; border-top: 1px solid #e2e8f0; padding-top: 1rem; display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                <div><span style="font-size:0.875rem; color:#64748b;">${tipEachLabel}</span><br><strong>${formatCurrency(ans.tipPerPerson, curr, 2)}</strong></div>
                <div><span style="font-size:0.875rem; color:#64748b;">${totBillLabel}</span><br><strong>${formatCurrency(ans.totalBill, curr, 2)}</strong></div>
              </div>`;
          }
        } else {
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        }
      });
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          if (billInput) billInput.value = '100';
          if (pctInput) pctInput.value = '15';
          if (splitInput) splitInput.value = '1';
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        });
      }
    }
  }

  // ==========================================
  // 25. Sales Tax Calculator
  // ==========================================
  if (tool === 'sales-tax') {
    const amtInput = document.getElementById('tax-amount');
    const rateInput = document.getElementById('tax-rate');
    const modeSel = document.getElementById('tax-mode');
    const currSel = document.getElementById('tax-currency');
    const calcBtn = document.getElementById('tax-calc-btn');
    const resetBtn = document.getElementById('tax-reset-btn');
    const resVal = document.getElementById('tax-result');
    const steps = document.getElementById('tax-steps');

    if (calcBtn && resVal) {
      calcBtn.addEventListener('click', () => {
        const amt = amtInput ? amtInput.value : '';
        const rate = rateInput ? rateInput.value : '';
        const mode = modeSel ? modeSel.value : 'add';
        const curr = currSel ? currSel.value : 'USD';

        let ans = null;
        if (mode === 'add') ans = OmniCalcEngines.salesTax.addTax(amt, rate);
        else ans = OmniCalcEngines.salesTax.extractTax(amt, rate);

        if (ans) {
          if (mode === 'add') {
            resVal.textContent = formatCurrency(ans.grossTotal, curr, 2);
          } else {
            resVal.textContent = formatCurrency(ans.netAmount, curr, 2);
          }
          if (steps) {
            const taxAmtLabel = loc === 'es' ? 'Importe del Impuesto' : loc === 'de' ? 'Steuerbetrag' : loc === 'pt' ? 'Valor do Imposto' : 'Tax Amount';
            const baseAmtLabel = mode === 'add' ? (loc === 'es' ? 'Importe Neto' : loc === 'de' ? 'Nettobetrag' : loc === 'pt' ? 'Valor Líquido' : 'Net Amount')
                                                : (loc === 'es' ? 'Importe Bruto' : loc === 'de' ? 'Bruttobetrag' : loc === 'pt' ? 'Valor Bruto' : 'Gross Total');
            steps.innerHTML = `
              <div class="result-breakdown" style="margin-top: 1rem; border-top: 1px solid #e2e8f0; padding-top: 1rem; display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                <div><span style="font-size:0.875rem; color:#64748b;">${taxAmtLabel}</span><br><strong>${formatCurrency(ans.taxAmount, curr, 2)}</strong></div>
                <div><span style="font-size:0.875rem; color:#64748b;">${baseAmtLabel}</span><br><strong>${formatCurrency(mode === 'add' ? ans.netAmount : ans.grossTotal, curr, 2)}</strong></div>
              </div>`;
          }
        } else {
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        }
      });
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          if (amtInput) amtInput.value = '100';
          if (rateInput) rateInput.value = '8.25';
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        });
      }
    }
  }

  // ==========================================
  // 26. Pythagorean Theorem Calculator
  // ==========================================
  if (tool === 'pythagoras') {
    const modeSel = document.getElementById('pyth-mode');
    const aInput = document.getElementById('pyth-side-a');
    const bInput = document.getElementById('pyth-side-b');
    const calcBtn = document.getElementById('pyth-calc-btn');
    const resetBtn = document.getElementById('pyth-reset-btn');
    const resVal = document.getElementById('pyth-result');
    const steps = document.getElementById('pyth-steps');

    if (calcBtn && resVal) {
      calcBtn.addEventListener('click', () => {
        const mode = modeSel ? modeSel.value : 'hyp';
        const a = aInput ? aInput.value : '';
        const b = bInput ? bInput.value : '';

        let ans = null;
        if (mode === 'hyp') ans = OmniCalcEngines.pythagoras.calculateHypotenuse(a, b);
        else ans = OmniCalcEngines.pythagoras.calculateLeg(a, b);

        if (ans && !ans.error) {
          const finalVal = mode === 'hyp' ? ans.hypotenuseC : ans.calculatedLeg;
          resVal.textContent = formatNumber(finalVal, 4);
          if (steps) {
            const areaLabel = loc === 'es' ? 'Área' : loc === 'de' ? 'Fläche' : loc === 'pt' ? 'Área' : 'Area';
            const perimLabel = loc === 'es' ? 'Perímetro' : loc === 'de' ? 'Umfang' : loc === 'pt' ? 'Perímetro' : 'Perimeter';
            steps.innerHTML = `
              <div class="result-breakdown" style="margin-top: 1rem; border-top: 1px solid #e2e8f0; padding-top: 1rem; display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                <div><span style="font-size:0.875rem; color:#64748b;">${areaLabel}</span><br><strong>${formatNumber(ans.area, 2)}</strong></div>
                <div><span style="font-size:0.875rem; color:#64748b;">${perimLabel}</span><br><strong>${formatNumber(ans.perimeter, 2)}</strong></div>
              </div>`;
          }
        } else {
          resVal.textContent = '—';
          if (steps) steps.innerHTML = ans && ans.error ? `<span style="color:#dc2626;">${ans.error}</span>` : '';
        }
      });
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          if (aInput) aInput.value = '3';
          if (bInput) bInput.value = '4';
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        });
      }
    }
  }

  // ==========================================
  // 27. Ratio Calculator
  // ==========================================
  if (tool === 'ratio') {
    const aInput = document.getElementById('ratio-a');
    const bInput = document.getElementById('ratio-b');
    const calcBtn = document.getElementById('ratio-calc-btn');
    const resetBtn = document.getElementById('ratio-reset-btn');
    const resVal = document.getElementById('ratio-result');
    const steps = document.getElementById('ratio-steps');

    if (calcBtn && resVal) {
      calcBtn.addEventListener('click', () => {
        const a = aInput ? aInput.value : '';
        const b = bInput ? bInput.value : '';

        const ans = OmniCalcEngines.ratio.simplify(a, b);
        if (ans) {
          resVal.textContent = `${ans.simplifiedA} : ${ans.simplifiedB}`;
          if (steps) {
            const decLabel = loc === 'es' ? 'Equivalente Decimal' : loc === 'de' ? 'Dezimalwert' : loc === 'pt' ? 'Valor Decimal' : 'Decimal Value';
            steps.innerHTML = `
              <div class="result-breakdown" style="margin-top: 1rem; border-top: 1px solid #e2e8f0; padding-top: 1rem;">
                <div><span style="font-size:0.875rem; color:#64748b;">${decLabel}</span><br><strong>${formatNumber(ans.decimalValue, 4)}</strong></div>
              </div>`;
          }
        } else {
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        }
      });
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          if (aInput) aInput.value = '16';
          if (bInput) bInput.value = '9';
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        });
      }
    }
  }

  // ==========================================
  // 28. Factor Calculator
  // ==========================================
  if (tool === 'factor') {
    const numInput = document.getElementById('factor-num');
    const calcBtn = document.getElementById('factor-calc-btn');
    const resetBtn = document.getElementById('factor-reset-btn');
    const resVal = document.getElementById('factor-result');
    const steps = document.getElementById('factor-steps');

    if (calcBtn && resVal) {
      calcBtn.addEventListener('click', () => {
        const n = numInput ? numInput.value : '';
        const ans = OmniCalcEngines.factor.calculate(n);
        if (ans && !ans.error) {
          resVal.textContent = `${ans.count} factors`;
          if (steps) {
            const allLabel = loc === 'es' ? 'Todos los Factores' : loc === 'de' ? 'Alle Faktoren' : loc === 'pt' ? 'Todos os Fatores' : 'All Factors';
            const primeLabel = loc === 'es' ? 'Factorización Prima' : loc === 'de' ? 'Primfaktorzerlegung' : loc === 'pt' ? 'Fatoração Prima' : 'Prime Factors';
            steps.innerHTML = `
              <div class="result-breakdown" style="margin-top: 1rem; border-top: 1px solid #e2e8f0; padding-top: 1rem; display: flex; flex-direction: column; gap: 0.75rem;">
                <div><span style="font-size:0.875rem; color:#64748b;">${allLabel}:</span><br><strong>${ans.factors.join(', ')}</strong></div>
                <div><span style="font-size:0.875rem; color:#64748b;">${primeLabel}:</span><br><strong>${ans.primeFactors.join(' × ')}</strong></div>
              </div>`;
          }
        } else {
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        }
      });
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          if (numInput) numInput.value = '60';
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        });
      }
    }
  }

  // ==========================================
  // 29. Pace Calculator
  // ==========================================
  if (tool === 'pace') {
    const distInput = document.getElementById('pace-dist');
    const unitSel = document.getElementById('pace-unit');
    const hInput = document.getElementById('pace-hours');
    const mInput = document.getElementById('pace-min');
    const sInput = document.getElementById('pace-sec');
    const calcBtn = document.getElementById('pace-calc-btn');
    const resetBtn = document.getElementById('pace-reset-btn');
    const resVal = document.getElementById('pace-result');
    const steps = document.getElementById('pace-steps');

    if (calcBtn && resVal) {
      calcBtn.addEventListener('click', () => {
        const d = distInput ? distInput.value : '';
        const u = unitSel ? unitSel.value : 'km';
        const h = hInput ? hInput.value : '0';
        const m = mInput ? mInput.value : '0';
        const s = sInput ? sInput.value : '0';

        const ans = OmniCalcEngines.pace.calculatePace(d, u, h, m, s);
        if (ans) {
          const paceUnitStr = u === 'km' ? 'min/km' : 'min/mi';
          const paceValStr = u === 'km' ? ans.pacePerKmFormatted : ans.pacePerMileFormatted;
          resVal.textContent = `${paceValStr} ${paceUnitStr}`;
          if (steps) {
            const altPaceLabel = u === 'km' ? 'Pace (Mile)' : 'Pace (Kilometre)';
            const altPaceVal = u === 'km' ? `${ans.pacePerMileFormatted} min/mi` : `${ans.pacePerKmFormatted} min/km`;
            const speedLabel = loc === 'es' ? 'Velocidad Media' : loc === 'de' ? 'Geschwindigkeit' : loc === 'pt' ? 'Velocidade Média' : 'Average Speed';
            steps.innerHTML = `
              <div class="result-breakdown" style="margin-top: 1rem; border-top: 1px solid #e2e8f0; padding-top: 1rem; display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                <div><span style="font-size:0.875rem; color:#64748b;">${altPaceLabel}</span><br><strong>${altPaceVal}</strong></div>
                <div><span style="font-size:0.875rem; color:#64748b;">${speedLabel}</span><br><strong>${ans.speedKmh} km/h (${ans.speedMph} mph)</strong></div>
              </div>`;
          }
        } else {
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        }
      });
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          if (distInput) distInput.value = '10';
          if (hInput) hInput.value = '0';
          if (mInput) mInput.value = '50';
          if (sInput) sInput.value = '0';
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        });
      }
    }
  }

  // ==========================================
  // 31. Investment Calculator
  // ==========================================
  if (tool === 'investment') {
    const calcBtn = document.getElementById('inv-calc-btn');
    const resetBtn = document.getElementById('inv-reset-btn');
    const pInput = document.getElementById('inv-initial');
    const cInput = document.getElementById('inv-contrib');
    const freqInput = document.getElementById('inv-freq');
    const yInput = document.getElementById('inv-years');
    const rInput = document.getElementById('inv-return');
    const timingInput = document.getElementById('inv-timing');
    const feeInput = document.getElementById('inv-fee');
    const currSelect = document.getElementById('inv-currency') || { value: 'USD' };
    const resVal = document.getElementById('inv-result');
    const steps = document.getElementById('inv-steps');

    if (calcBtn && resVal) {
      calcBtn.addEventListener('click', () => {
        const p = pInput ? pInput.value : '';
        const c = cInput ? cInput.value : '';
        const freq = freqInput ? freqInput.value : 'monthly';
        const y = yInput ? yInput.value : '';
        const r = rInput ? rInput.value : '';
        const timing = timingInput ? timingInput.value : 'end';
        const fee = feeInput ? feeInput.value : 0;
        const curr = currSelect.value || 'USD';

        const ans = OmniCalcEngines.investment.calculate(p, c, freq, y, r, timing, fee);
        if (ans) {
          resVal.textContent = formatCurrency(ans.futureValue, curr, 2);
          if (steps) {
            const totContrLabel = loc === 'es' ? 'Aportaciones Totales' : loc === 'de' ? 'Gesamteinzahlungen' : loc === 'pt' ? 'Aportes Totais' : 'Total Contributed';
            const totIntLabel = loc === 'es' ? 'Rendimientos Estimados' : loc === 'de' ? 'Gesamtertrag' : loc === 'pt' ? 'Rendimentos Estimados' : 'Estimated Growth';
            steps.innerHTML = `
              <div class="result-breakdown" style="margin-top: 1rem; border-top: 1px solid #e2e8f0; padding-top: 1rem; display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                <div><span style="font-size:0.875rem; color:#64748b;">${totContrLabel}</span><br><strong>${formatCurrency(ans.totalContributions, curr, 0)}</strong></div>
                <div><span style="font-size:0.875rem; color:#64748b;">${totIntLabel}</span><br><strong style="color: #16a34a;">${formatCurrency(ans.totalInterest, curr, 0)}</strong></div>
              </div>
            `;
          }
        } else {
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        }
      });

      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          if (pInput) pInput.value = '10000';
          if (cInput) cInput.value = '500';
          if (yInput) yInput.value = '10';
          if (rInput) rInput.value = '7';
          if (feeInput) feeInput.value = '0';
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        });
      }
    }
  }

  // ==========================================
  // 32. Amortization Calculator
  // ==========================================
  if (tool === 'amortization') {
    const calcBtn = document.getElementById('amort-calc-btn');
    const resetBtn = document.getElementById('amort-reset-btn');
    const pInput = document.getElementById('amort-principal');
    const rInput = document.getElementById('amort-rate');
    const tInput = document.getElementById('amort-term');
    const freqInput = document.getElementById('amort-freq');
    const extraInput = document.getElementById('amort-extra');
    const currSelect = document.getElementById('amort-currency') || { value: 'USD' };
    const resVal = document.getElementById('amort-result');
    const steps = document.getElementById('amort-steps');
    const tableContainer = document.getElementById('amort-table-box');

    if (calcBtn && resVal) {
      calcBtn.addEventListener('click', () => {
        const p = pInput ? pInput.value : '';
        const r = rInput ? rInput.value : '';
        const t = tInput ? tInput.value : '';
        const freq = freqInput ? freqInput.value : 'monthly';
        const extra = extraInput ? extraInput.value : 0;
        const curr = currSelect.value || 'USD';

        const ans = OmniCalcEngines.amortization.calculate(p, r, t, freq, extra);
        if (ans) {
          resVal.textContent = formatCurrency(ans.regularPayment, curr, 2);
          if (steps) {
            const totIntLabel = loc === 'es' ? 'Interés Total' : loc === 'de' ? 'Gesamtzinsen' : loc === 'pt' ? 'Juros Totais' : 'Total Interest';
            const totRepayLabel = loc === 'es' ? 'Total a Devolver' : loc === 'de' ? 'Gesamtrückzahlung' : loc === 'pt' ? 'Total a Pagar' : 'Total Repayment';
            steps.innerHTML = `
              <div class="result-breakdown" style="margin-top: 1rem; border-top: 1px solid #e2e8f0; padding-top: 1rem; display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                <div><span style="font-size:0.875rem; color:#64748b;">${totIntLabel}</span><br><strong>${formatCurrency(ans.totalInterest, curr, 2)}</strong></div>
                <div><span style="font-size:0.875rem; color:#64748b;">${totRepayLabel}</span><br><strong>${formatCurrency(ans.totalRepaid, curr, 2)}</strong></div>
              </div>
            `;
          }

          if (tableContainer) {
            const pLabel = loc === 'es' ? 'Periodo' : loc === 'de' ? 'Periode' : loc === 'pt' ? 'Período' : 'Period';
            const payLabel = loc === 'es' ? 'Cuota' : loc === 'de' ? 'Zahlung' : loc === 'pt' ? 'Parcela' : 'Payment';
            const prinLabel = loc === 'es' ? 'Principal' : loc === 'de' ? 'Tilgung' : loc === 'pt' ? 'Principal' : 'Principal';
            const intColLabel = loc === 'es' ? 'Interés' : loc === 'de' ? 'Zinsen' : loc === 'pt' ? 'Juros' : 'Interest';
            const balLabel = loc === 'es' ? 'Saldo Restante' : loc === 'de' ? 'Restschuld' : loc === 'pt' ? 'Saldo Devedor' : 'Balance';

            let rowsHtml = '';
            // Render first 24 periods as preview
            const previewRows = ans.schedule.slice(0, 24);
            previewRows.forEach(r => {
              rowsHtml += `<tr>
                <td style="padding: 0.35rem 0.5rem; border-bottom: 1px solid #f1f5f9;">${r.period}</td>
                <td style="padding: 0.35rem 0.5rem; border-bottom: 1px solid #f1f5f9;">${formatCurrency(r.payment, curr, 2)}</td>
                <td style="padding: 0.35rem 0.5rem; border-bottom: 1px solid #f1f5f9;">${formatCurrency(r.principalPaid, curr, 2)}</td>
                <td style="padding: 0.35rem 0.5rem; border-bottom: 1px solid #f1f5f9;">${formatCurrency(r.interestPaid, curr, 2)}</td>
                <td style="padding: 0.35rem 0.5rem; border-bottom: 1px solid #f1f5f9;">${formatCurrency(r.remainingBalance, curr, 2)}</td>
              </tr>`;
            });

            tableContainer.innerHTML = `
              <div style="margin-top: 1.5rem; overflow-x: auto;">
                <h4 style="font-size: 0.95rem; font-weight: 600; margin-bottom: 0.5rem; color: #1e293b;">${loc === 'es' ? 'Cuadro de Amortización (Primeras 24 cuotas)' : loc === 'de' ? 'Tilgungsplan (Erste 24 Raten)' : loc === 'pt' ? 'Tabela de Amortização (Primeiras 24 parcelas)' : 'Amortization Schedule (First 24 Periods)'}</h4>
                <table style="width: 100%; font-size: 0.8rem; border-collapse: collapse; text-align: right;">
                  <thead>
                    <tr style="background: #f8fafc; border-bottom: 2px solid #e2e8f0; color: #475569;">
                      <th style="padding: 0.5rem; text-align: left;">${pLabel}</th>
                      <th style="padding: 0.5rem;">${payLabel}</th>
                      <th style="padding: 0.5rem;">${prinLabel}</th>
                      <th style="padding: 0.5rem;">${intColLabel}</th>
                      <th style="padding: 0.5rem;">${balLabel}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${rowsHtml}
                  </tbody>
                </table>
              </div>
            `;
          }
        } else {
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
          if (tableContainer) tableContainer.innerHTML = '';
        }
      });

      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          if (pInput) pInput.value = '200000';
          if (rInput) rInput.value = '5.0';
          if (tInput) tInput.value = '30';
          if (extraInput) extraInput.value = '0';
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
          if (tableContainer) tableContainer.innerHTML = '';
        });
      }
    }
  }

  // ==========================================
  // 33. Inflation Calculator
  // ==========================================
  if (tool === 'inflation') {
    const calcBtn = document.getElementById('inf-calc-btn');
    const resetBtn = document.getElementById('inf-reset-btn');
    const amtInput = document.getElementById('inf-amount');
    const sYearInput = document.getElementById('inf-syear');
    const eYearInput = document.getElementById('inf-eyear');
    const rateInput = document.getElementById('inf-rate');
    const currSelect = document.getElementById('inf-currency') || { value: 'USD' };
    const resVal = document.getElementById('inf-result');
    const steps = document.getElementById('inf-steps');

    if (calcBtn && resVal) {
      calcBtn.addEventListener('click', () => {
        const amt = amtInput ? amtInput.value : '';
        const sY = sYearInput ? sYearInput.value : '';
        const eY = eYearInput ? eYearInput.value : '';
        const r = rateInput ? rateInput.value : 3.0;
        const curr = currSelect.value || 'USD';

        const ans = OmniCalcEngines.inflation.calculate(amt, sY, eY, r);
        if (ans) {
          resVal.textContent = formatCurrency(ans.futureEquivalent, curr, 2);
          if (steps) {
            const cumLabel = loc === 'es' ? 'Inflación Acumulada' : loc === 'de' ? 'Kumulierte Inflation' : loc === 'pt' ? 'Inflação Acumulada' : 'Cumulative Inflation';
            const purLabel = loc === 'es' ? 'Poder Adquisitivo Equivalente' : loc === 'de' ? 'Heutige Kaufkraft' : loc === 'pt' ? 'Poder de Compra Equivalente' : 'Adjusted Purchasing Power';
            steps.innerHTML = `
              <div class="result-breakdown" style="margin-top: 1rem; border-top: 1px solid #e2e8f0; padding-top: 1rem; display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                <div><span style="font-size:0.875rem; color:#64748b;">${cumLabel} (${ans.yearsElapsed} yrs)</span><br><strong>+${ans.cumulativeRatePct}%</strong></div>
                <div><span style="font-size:0.875rem; color:#64748b;">${purLabel}</span><br><strong>${formatCurrency(ans.purchasingPower, curr, 2)}</strong></div>
              </div>
              <div style="font-size: 0.75rem; color: #64748b; margin-top: 0.5rem;">Note: Model calculated at user-specified annual rate of ${ans.annualRatePct}% compounded over ${ans.yearsElapsed} years.</div>
            `;
          }
        } else {
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        }
      });

      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          if (amtInput) amtInput.value = '1000';
          if (sYearInput) sYearInput.value = '2010';
          if (eYearInput) eYearInput.value = '2025';
          if (rateInput) rateInput.value = '3.0';
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        });
      }
    }
  }

  // ==========================================
  // 34. Time Calculator
  // ==========================================
  if (tool === 'time') {
    const calcBtn = document.getElementById('time-calc-btn');
    const resetBtn = document.getElementById('time-reset-btn');
    const addRowBtn = document.getElementById('time-add-row-btn');
    const rowsContainer = document.getElementById('time-rows-container');
    const resVal = document.getElementById('time-result');
    const steps = document.getElementById('time-steps');

    if (calcBtn && resVal) {
      calcBtn.addEventListener('click', () => {
        const rows = document.querySelectorAll('.time-entry-row');
        const entries = [];
        rows.forEach(r => {
          const opEl = r.querySelector('.time-op');
          const hEl = r.querySelector('.time-h');
          const mEl = r.querySelector('.time-m');
          const sEl = r.querySelector('.time-s');
          entries.push({
            op: opEl ? opEl.value : '+',
            h: hEl ? hEl.value : 0,
            m: mEl ? mEl.value : 0,
            s: sEl ? sEl.value : 0
          });
        });

        const ans = OmniCalcEngines.time.addTimes(entries);
        if (ans) {
          resVal.textContent = ans.formatted;
          if (steps) {
            steps.innerHTML = `
              <div class="result-breakdown" style="margin-top: 1rem; border-top: 1px solid #e2e8f0; padding-top: 1rem; display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; text-align: center;">
                <div style="background: #f1f5f9; padding: 0.35rem; border-radius: 6px;">
                  <span style="display:block; font-size:0.75rem; color:#64748b;">Digital</span>
                  <strong>${ans.digital}</strong>
                </div>
                <div style="background: #f1f5f9; padding: 0.35rem; border-radius: 6px;">
                  <span style="display:block; font-size:0.75rem; color:#64748b;">Decimal Hours</span>
                  <strong>${ans.decimalHours} hrs</strong>
                </div>
                <div style="background: #f1f5f9; padding: 0.35rem; border-radius: 6px;">
                  <span style="display:block; font-size:0.75rem; color:#64748b;">Decimal Days</span>
                  <strong>${ans.decimalDays} days</strong>
                </div>
              </div>
            `;
          }
        } else {
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        }
      });

      if (addRowBtn && rowsContainer) {
        addRowBtn.addEventListener('click', () => {
          const rowDiv = document.createElement('div');
          rowDiv.className = 'time-entry-row flex items-center gap-2 mb-2';
          rowDiv.innerHTML = `
            <select class="time-op oc-input-field" style="width: 70px;">
              <option value="+">+</option>
              <option value="-">&minus;</option>
            </select>
            <input type="number" class="time-h oc-input-field" placeholder="0" min="0" value="0" style="flex:1;">
            <span class="text-xs text-slate-500">h</span>
            <input type="number" class="time-m oc-input-field" placeholder="0" min="0" max="59" value="0" style="flex:1;">
            <span class="text-xs text-slate-500">m</span>
            <input type="number" class="time-s oc-input-field" placeholder="0" min="0" max="59" value="0" style="flex:1;">
            <span class="text-xs text-slate-500">s</span>
          `;
          rowsContainer.appendChild(rowDiv);
        });
      }

      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          document.querySelectorAll('.time-h').forEach((el, i) => el.value = i === 0 ? '2' : '1');
          document.querySelectorAll('.time-m').forEach((el, i) => el.value = i === 0 ? '30' : '45');
          document.querySelectorAll('.time-s').forEach(el => el.value = '0');
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        });
      }
    }
  }

  // ==========================================
  // 35. Salary to Hourly Calculator
  // ==========================================
  if (tool === 'salary-to-hourly') {
    const calcBtn = document.getElementById('sth-calc-btn');
    const resetBtn = document.getElementById('sth-reset-btn');
    const amtInput = document.getElementById('sth-salary');
    const freqInput = document.getElementById('sth-freq');
    const hoursInput = document.getElementById('sth-hours');
    const weeksInput = document.getElementById('sth-weeks');
    const otHoursInput = document.getElementById('sth-ot-hours');
    const currSelect = document.getElementById('sth-currency') || { value: 'USD' };
    const resVal = document.getElementById('sth-result');
    const steps = document.getElementById('sth-steps');

    if (calcBtn && resVal) {
      calcBtn.addEventListener('click', () => {
        const amt = amtInput ? amtInput.value : '';
        const freq = freqInput ? freqInput.value : 'annual';
        const hours = hoursInput ? hoursInput.value : 40;
        const weeks = weeksInput ? weeksInput.value : 52;
        const otHours = otHoursInput ? otHoursInput.value : 0;
        const curr = currSelect.value || 'USD';

        const ans = OmniCalcEngines.salaryToHourly.calculate(amt, freq, hours, weeks, 0, 0, otHours);
        if (ans) {
          resVal.textContent = `${formatCurrency(ans.hourlyRate, curr, 2)} / hr`;
          if (steps) {
            steps.innerHTML = `
              <div class="result-breakdown" style="margin-top: 1rem; border-top: 1px solid #e2e8f0; padding-top: 1rem; display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.75rem;">
                <div><span style="font-size:0.875rem; color:#64748b;">Daily (8h equivalent)</span><br><strong>${formatCurrency(ans.dailyEquivalent, curr, 2)}</strong></div>
                <div><span style="font-size:0.875rem; color:#64748b;">Weekly (${hours}h)</span><br><strong>${formatCurrency(ans.weeklyEquivalent, curr, 2)}</strong></div>
                <div><span style="font-size:0.875rem; color:#64748b;">Monthly</span><br><strong>${formatCurrency(ans.monthlyEquivalent, curr, 2)}</strong></div>
                <div><span style="font-size:0.875rem; color:#64748b;">Annualized Gross</span><br><strong>${formatCurrency(ans.annualizedSalary, curr, 0)}</strong></div>
              </div>
              ${otHours > 0 ? `<div style="margin-top:0.75rem; padding:0.5rem; background:#f8fafc; border-radius:6px; font-size:0.8rem; color:#334155;">With ${otHours}h weekly overtime (1.5x @ ${formatCurrency(ans.overtime.overtimeHourlyRate, curr, 2)}/h): Total ${formatCurrency(ans.overtime.totalEarnings, curr, 0)}/year</div>` : ''}
            `;
          }
        } else {
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        }
      });

      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          if (amtInput) amtInput.value = '60000';
          if (hoursInput) hoursInput.value = '40';
          if (weeksInput) weeksInput.value = '52';
          if (otHoursInput) otHoursInput.value = '0';
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        });
      }
    }
  }

  // ==========================================
  // 36. GCF & LCM Calculator
  // ==========================================
  if (tool === 'gcf-and-lcm') {
    const calcBtn = document.getElementById('gcflcm-calc-btn');
    const resetBtn = document.getElementById('gcflcm-reset-btn');
    const inputField = document.getElementById('gcflcm-numbers');
    const resVal = document.getElementById('gcflcm-result');
    const steps = document.getElementById('gcflcm-steps');

    if (calcBtn && resVal) {
      calcBtn.addEventListener('click', () => {
        const rawStr = inputField ? inputField.value : '';
        const nums = rawStr.split(/[,\s]+/).map(s => Number(s.trim())).filter(n => !isNaN(n));

        const ans = OmniCalcEngines.gcfLcm.calculate(nums);
        if (ans) {
          const gcfLabel = loc === 'es' ? 'MCD' : loc === 'de' ? 'ggT' : loc === 'pt' ? 'MDC' : 'GCF';
          const lcmLabel = loc === 'es' ? 'mcm' : loc === 'de' ? 'kgV' : loc === 'pt' ? 'MMC' : 'LCM';
          resVal.textContent = `${gcfLabel}: ${ans.gcf}  |  ${lcmLabel}: ${ans.lcm}`;
          if (steps) {
            let primeHtml = '';
            for (const [k, factors] of Object.entries(ans.primeFactorization)) {
              primeHtml += `<div>${k} = ${factors.length > 0 ? factors.join(' &times; ') : 'prime / zero'}</div>`;
            }

            steps.innerHTML = `
              <div class="result-breakdown" style="margin-top: 1rem; border-top: 1px solid #e2e8f0; padding-top: 1rem;">
                <div style="font-weight: 600; color: #1e293b; margin-bottom: 0.25rem;">Prime Factorization:</div>
                <div style="font-size: 0.85rem; color: #475569; display: flex; flex-direction: column; gap: 0.2rem; margin-bottom: 0.5rem;">
                  ${primeHtml}
                </div>
                <div style="font-size: 0.8rem; color: #64748b;">${ans.steps.join(' | ')}</div>
              </div>
            `;
          }
        } else {
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        }
      });

      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          if (inputField) inputField.value = '12, 18, 24';
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        });
      }
    }
  }

  // ==========================================
  // 30. Grade Calculator
  // ==========================================
  if (tool === 'grade') {
    const calcBtn = document.getElementById('grade-calc-btn');
    const resetBtn = document.getElementById('grade-reset-btn');
    const resVal = document.getElementById('grade-result');
    const steps = document.getElementById('grade-steps');
    const targetInput = document.getElementById('grade-target');
    const finalWeightInput = document.getElementById('grade-final-weight');

    if (calcBtn && resVal) {
      calcBtn.addEventListener('click', () => {
        const rows = document.querySelectorAll('.grade-row');
        const assignments = [];
        rows.forEach(r => {
          const g = r.querySelector('.grade-score');
          const w = r.querySelector('.grade-weight');
          if (g && w && g.value !== '' && w.value !== '') {
            assignments.push({ grade: Number(g.value), weight: Number(w.value) });
          }
        });

        const target = targetInput && targetInput.value !== '' ? targetInput.value : null;
        const finalW = finalWeightInput && finalWeightInput.value !== '' ? finalWeightInput.value : null;

        const ans = OmniCalcEngines.grade.calculateWeightedGrade(assignments, target, finalW);
        if (ans) {
          resVal.textContent = `${formatNumber(ans.currentGrade, 2)}%`;
          if (steps) {
            let reqHtml = '';
            if (ans.requiredFinalScore !== null) {
              const reqLabel = loc === 'es' ? 'Puntuación Necesaria en Examen Final' : loc === 'de' ? 'Erforderliche Note in Abschlussprüfung' : loc === 'pt' ? 'Nota Necessária no Exame Final' : 'Score Needed on Final Exam';
              reqHtml = `<div><span style="font-size:0.875rem; color:#64748b;">${reqLabel}</span><br><strong>${formatNumber(ans.requiredFinalScore, 2)}%</strong></div>`;
            }
            steps.innerHTML = `
              <div class="result-breakdown" style="margin-top: 1rem; border-top: 1px solid #e2e8f0; padding-top: 1rem;">
                ${reqHtml}
              </div>`;
          }
        } else {
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        }
      });
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          document.querySelectorAll('.grade-score').forEach(el => el.value = '');
          document.querySelectorAll('.grade-weight').forEach(el => el.value = '');
          resVal.textContent = '—';
          if (steps) steps.innerHTML = '';
        });
      }
    }
  }


  // =========================================================================
  // BATCH 8.6 UI CONTROLLERS: SUPER SIX TOOLS + THREE EXPANSIONS
  // =========================================================================

  // 1. Margin Calculator
  if (tool === 'margin') {
    const calcBtn = document.getElementById('margin-calc-btn');
    const resetBtn = document.getElementById('margin-reset-btn');
    const modeSelect = document.getElementById('margin-mode');
    const costInput = document.getElementById('margin-cost');
    const revInput = document.getElementById('margin-rev');
    const marginInput = document.getElementById('margin-pct');
    const markupInput = document.getElementById('margin-markup');
    const opexInput = document.getElementById('margin-opex');

    const outGrossProfit = document.getElementById('margin-res-gross-profit');
    const outGrossMargin = document.getElementById('margin-res-gross-margin');
    const outMarkup = document.getElementById('margin-res-markup');
    const outNetProfit = document.getElementById('margin-res-net-profit');
    const outNetMargin = document.getElementById('margin-res-net-margin');
    const outRev = document.getElementById('margin-res-revenue');
    const errBox = document.getElementById('margin-error');

    function updateModeInputs() {
      if (!modeSelect) return;
      const m = modeSelect.value;
      const grpRev = document.getElementById('margin-grp-rev');
      const grpMargin = document.getElementById('margin-grp-margin');
      const grpMarkup = document.getElementById('margin-grp-markup');
      if (grpRev) grpRev.style.display = m === 'from_cost_revenue' ? 'block' : 'none';
      if (grpMargin) grpMargin.style.display = m === 'from_cost_margin' ? 'block' : 'none';
      if (grpMarkup) grpMarkup.style.display = m === 'from_cost_markup' ? 'block' : 'none';
    }

    if (modeSelect) {
      modeSelect.addEventListener('change', updateModeInputs);
      updateModeInputs();
    }

    if (calcBtn) {
      calcBtn.addEventListener('click', () => {
        if (errBox) errBox.style.display = 'none';
        const res = OmniCalcEngines.margin.calculate({
          cost: costInput ? costInput.value : '',
          revenue: revInput ? revInput.value : '',
          marginPct: marginInput ? marginInput.value : '',
          markupPct: markupInput ? markupInput.value : '',
          operatingExpenses: opexInput ? opexInput.value : 0,
          mode: modeSelect ? modeSelect.value : 'from_cost_revenue'
        });

        if (res.error) {
          if (errBox) {
            errBox.textContent = loc === 'es' ? 'Por favor ingrese valores numéricos válidos.' : (loc === 'de' ? 'Bitte geben Sie gültige Zahlenwerte ein.' : (loc === 'pt' ? 'Por favor, insira valores numéricos válidos.' : 'Please enter valid numerical values.'));
            errBox.style.display = 'block';
          }
          return;
        }

        if (outGrossProfit) outGrossProfit.textContent = formatNumber(res.grossProfit);
        if (outGrossMargin) outGrossMargin.textContent = formatNumber(res.grossMarginPct) + '%';
        if (outMarkup) outMarkup.textContent = isFinite(res.markupPct) ? formatNumber(res.markupPct) + '%' : '∞';
        if (outNetProfit) outNetProfit.textContent = formatNumber(res.netProfit);
        if (outNetMargin) outNetMargin.textContent = formatNumber(res.netMarginPct) + '%';
        if (outRev) outRev.textContent = formatNumber(res.revenue);
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (costInput) costInput.value = '';
        if (revInput) revInput.value = '';
        if (marginInput) marginInput.value = '';
        if (markupInput) markupInput.value = '';
        if (opexInput) opexInput.value = '';
        if (outGrossProfit) outGrossProfit.textContent = '—';
        if (outGrossMargin) outGrossMargin.textContent = '—';
        if (outMarkup) outMarkup.textContent = '—';
        if (outNetProfit) outNetProfit.textContent = '—';
        if (outNetMargin) outNetMargin.textContent = '—';
        if (outRev) outRev.textContent = '—';
        if (errBox) errBox.style.display = 'none';
      });
    }
  }

  // 2. Simple Interest Calculator
  if (tool === 'simple-interest') {
    const calcBtn = document.getElementById('si-calc-btn');
    const resetBtn = document.getElementById('si-reset-btn');
    const pInput = document.getElementById('si-principal');
    const rInput = document.getElementById('si-rate');
    const tInput = document.getElementById('si-time');
    const unitSelect = document.getElementById('si-time-unit');
    const outInterest = document.getElementById('si-res-interest');
    const outTotal = document.getElementById('si-res-total');
    const errBox = document.getElementById('si-error');

    if (calcBtn) {
      calcBtn.addEventListener('click', () => {
        if (errBox) errBox.style.display = 'none';
        const res = OmniCalcEngines.simpleInterest.calculate({
          principal: pInput ? pInput.value : '',
          ratePct: rInput ? rInput.value : '',
          time: tInput ? tInput.value : '',
          timeUnit: unitSelect ? unitSelect.value : 'years'
        });

        if (res.error) {
          if (errBox) {
            errBox.textContent = loc === 'es' ? 'Por favor ingrese números válidos y positivos.' : (loc === 'de' ? 'Bitte geben Sie gültige positive Zahlen ein.' : (loc === 'pt' ? 'Por favor, insira números válidos e positivos.' : 'Please enter valid positive numbers.'));
            errBox.style.display = 'block';
          }
          return;
        }

        if (outInterest) outInterest.textContent = formatNumber(res.interest);
        if (outTotal) outTotal.textContent = formatNumber(res.totalAmount);
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (pInput) pInput.value = '';
        if (rInput) rInput.value = '';
        if (tInput) tInput.value = '';
        if (outInterest) outInterest.textContent = '—';
        if (outTotal) outTotal.textContent = '—';
        if (errBox) errBox.style.display = 'none';
      });
    }
  }

  // 3. Days Between Dates Calculator
  if (tool === 'days-between-dates') {
    const calcBtn = document.getElementById('days-calc-btn');
    const resetBtn = document.getElementById('days-reset-btn');
    const d1Input = document.getElementById('days-start');
    const d2Input = document.getElementById('days-end');
    const incCheck = document.getElementById('days-inclusive');
    const wkndCheck = document.getElementById('days-weekends');
    const holInput = document.getElementById('days-holidays');

    const outDays = document.getElementById('days-res-total');
    const outWeeks = document.getElementById('days-res-weeks');
    const outBusiness = document.getElementById('days-res-business');
    const outWeekends = document.getElementById('days-res-weekends');
    const outHolidays = document.getElementById('days-res-holidays');
    const errBox = document.getElementById('days-error');

    if (calcBtn) {
      calcBtn.addEventListener('click', () => {
        if (errBox) errBox.style.display = 'none';
        const hols = holInput && holInput.value ? holInput.value.split(',').map(s => s.trim()).filter(Boolean) : [];
        const res = OmniCalcEngines.daysBetweenDates.calculate({
          startDate: d1Input ? d1Input.value : '',
          endDate: d2Input ? d2Input.value : '',
          inclusive: incCheck ? incCheck.checked : false,
          excludeWeekends: wkndCheck ? wkndCheck.checked : false,
          holidays: hols
        });

        if (res.error) {
          if (errBox) {
            errBox.textContent = loc === 'es' ? 'Por favor seleccione ambas fechas.' : (loc === 'de' ? 'Bitte wählen Sie beide Daten aus.' : (loc === 'pt' ? 'Por favor, selecione ambas as datas.' : 'Please select both valid dates.'));
            errBox.style.display = 'block';
          }
          return;
        }

        if (outDays) outDays.textContent = formatNumber(res.totalDays, 0);
        if (outWeeks) outWeeks.textContent = res.weeks + 'w ' + res.remainingDays + 'd';
        if (outBusiness) outBusiness.textContent = formatNumber(res.businessDays, 0);
        if (outWeekends) outWeekends.textContent = formatNumber(res.weekendDays, 0);
        if (outHolidays) outHolidays.textContent = formatNumber(res.holidayCount, 0);
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (d1Input) d1Input.value = '';
        if (d2Input) d2Input.value = '';
        if (incCheck) incCheck.checked = false;
        if (holInput) holInput.value = '';
        if (outDays) outDays.textContent = '—';
        if (outWeeks) outWeeks.textContent = '—';
        if (outBusiness) outBusiness.textContent = '—';
        if (outWeekends) outWeekends.textContent = '—';
        if (outHolidays) outHolidays.textContent = '—';
        if (errBox) errBox.style.display = 'none';
      });
    }
  }

  // 4. Standard Deviation Calculator
  if (tool === 'standard-deviation') {
    const calcBtn = document.getElementById('sd-calc-btn');
    const resetBtn = document.getElementById('sd-reset-btn');
    const dataInput = document.getElementById('sd-data') || document.getElementById('sd-input-data');
    const outCount = document.getElementById('sd-res-count') || document.getElementById('sd-out-count');
    const outMean = document.getElementById('sd-res-mean') || document.getElementById('sd-out-mean');
    const outSum = document.getElementById('sd-res-sum') || document.getElementById('sd-out-sum');
    const outPopSD = document.getElementById('sd-res-pop-sd');
    const outSampleSD = document.getElementById('sd-res-sample-sd');
    const outPopVar = document.getElementById('sd-res-pop-var');
    const outSampleVar = document.getElementById('sd-res-sample-var');
    const outSdSingle = document.getElementById('sd-out-sd');
    const outVarSingle = document.getElementById('sd-out-variance');
    const tableBody = document.getElementById('sd-deviations-body');
    const errBox = document.getElementById('sd-error');

    if (calcBtn) {
      calcBtn.addEventListener('click', () => {
        if (errBox) errBox.style.display = 'none';
        const raw = dataInput ? dataInput.value : '';
        const numbers = raw.split(/[,\s\n]+/).map(s => s.trim()).filter(Boolean).map(Number);

        const res = OmniCalcEngines.standardDeviation.calculate(numbers);
        if (res.error) {
          if (errBox) {
            errBox.textContent = loc === 'es' ? 'Ingrese al menos un número válido.' : (loc === 'de' ? 'Bitte geben Sie mindestens eine gültige Zahl ein.' : (loc === 'pt' ? 'Insira pelo menos um número válido.' : 'Please enter at least one valid numerical data point.'));
            errBox.style.display = 'block';
          }
          return;
        }

        if (outCount) outCount.textContent = res.count;
        if (outMean) outMean.textContent = formatNumber(res.mean, 4);
        if (outSum) outSum.textContent = formatNumber(res.sum, 4);
        if (outPopSD) outPopSD.textContent = formatNumber(res.populationSD, 4);
        if (outSampleSD) outSampleSD.textContent = res.sampleSD === 'N/A (n=1)' ? res.sampleSD : formatNumber(res.sampleSD, 4);
        if (outPopVar) outPopVar.textContent = formatNumber(res.populationVariance, 4);
        if (outSampleVar) outSampleVar.textContent = res.sampleVariance === 'N/A (n=1)' ? res.sampleVariance : formatNumber(res.sampleVariance, 4);
        const isPopRadio = document.getElementById('sd-type-population');
        const isSampleRadio = document.getElementById('sd-type-sample');
        const usePop = isPopRadio && isPopRadio.checked;
        if (outSdSingle) outSdSingle.textContent = usePop ? formatNumber(res.populationSD, 4) : (res.sampleSD === 'N/A (n=1)' ? res.sampleSD : formatNumber(res.sampleSD, 4));
        if (outVarSingle) outVarSingle.textContent = usePop ? formatNumber(res.populationVariance, 4) : (res.sampleVariance === 'N/A (n=1)' ? res.sampleVariance : formatNumber(res.sampleVariance, 4));

        if (tableBody) {
          tableBody.innerHTML = '';
          res.deviations.forEach(d => {
            const tr = document.createElement('tr');
            tr.innerHTML = '<td>' + formatNumber(d.x, 2) + '</td><td>' + (d.deviation >= 0 ? '+' : '') + formatNumber(d.deviation, 4) + '</td><td>' + formatNumber(d.squaredDeviation, 4) + '</td>';
            tableBody.appendChild(tr);
          });
        }
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (dataInput) dataInput.value = '';
        if (outCount) outCount.textContent = '—';
        if (outMean) outMean.textContent = '—';
        if (outSum) outSum.textContent = '—';
        if (outPopSD) outPopSD.textContent = '—';
        if (outSampleSD) outSampleSD.textContent = '—';
        if (outPopVar) outPopVar.textContent = '—';
        if (outSampleVar) outSampleVar.textContent = '—';
        if (tableBody) tableBody.innerHTML = '';
        if (errBox) errBox.style.display = 'none';
      });
    }
  }

  // 5. Slope Calculator
  if (tool === 'slope') {
    const calcBtn = document.getElementById('slope-calc-btn');
    const resetBtn = document.getElementById('slope-reset-btn');
    const x1Input = document.getElementById('slope-x1');
    const y1Input = document.getElementById('slope-y1');
    const x2Input = document.getElementById('slope-x2');
    const y2Input = document.getElementById('slope-y2');

    const outSlope = document.getElementById('slope-res-slope') || document.getElementById('slope-out-m');
    const outEq = document.getElementById('slope-res-equation') || document.getElementById('slope-out-eq');
    const outAngle = document.getElementById('slope-res-angle') || document.getElementById('slope-out-angle');
    const outYInt = document.getElementById('slope-res-yint') || document.getElementById('slope-out-b');
    const outPerp = document.getElementById('slope-res-perp');
    const outDist = document.getElementById('slope-out-dist');
    const errBox = document.getElementById('slope-error');

    if (calcBtn) {
      calcBtn.addEventListener('click', () => {
        if (errBox) errBox.style.display = 'none';
        const res = OmniCalcEngines.slope.calculate(
          x1Input ? x1Input.value : '',
          y1Input ? y1Input.value : '',
          x2Input ? x2Input.value : '',
          y2Input ? y2Input.value : ''
        );

        if (res.error) {
          if (errBox) {
            errBox.textContent = res.error === 'COINCIDENT_POINTS' 
              ? (loc === 'es' ? 'Los puntos no pueden ser idénticos.' : (loc === 'de' ? 'Punkte dürfen nicht identisch sein.' : (loc === 'pt' ? 'Os pontos não podem ser idênticos.' : 'Points cannot be identical.')))
              : (loc === 'es' ? 'Ingrese coordenadas numéricas válidas.' : (loc === 'de' ? 'Bitte gültige Koordinaten eingeben.' : (loc === 'pt' ? 'Insira coordenadas válidas.' : 'Please enter valid coordinate numbers.')));
            errBox.style.display = 'block';
          }
          return;
        }

        const dx = (Number(x2Input ? x2Input.value : 0) - Number(x1Input ? x1Input.value : 0));
        const dy = (Number(y2Input ? y2Input.value : 0) - Number(y1Input ? y1Input.value : 0));
        const d = Math.sqrt(dx*dx + dy*dy);
        if (outSlope) outSlope.textContent = res.isVertical ? res.slopeText : (document.getElementById('slope-out-m') ? String(res.slope) : formatNumber(res.slope, 4));
        if (outEq) outEq.textContent = res.equation;
        if (outAngle) outAngle.textContent = formatNumber(res.angleDeg, 2) + '°';
        if (outYInt) outYInt.textContent = res.isVertical ? 'None (No Y-intercept)' : (document.getElementById('slope-out-b') ? String(res.yIntercept) : formatNumber(res.yIntercept, 4));
        if (outPerp) outPerp.textContent = res.perpendicularSlope === 'Undefined' ? 'Undefined' : formatNumber(res.perpendicularSlope, 4);
        if (outDist) outDist.textContent = formatNumber(d, 4);
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (x1Input) x1Input.value = '';
        if (y1Input) y1Input.value = '';
        if (x2Input) x2Input.value = '';
        if (y2Input) y2Input.value = '';
        if (outSlope) outSlope.textContent = '—';
        if (outEq) outEq.textContent = '—';
        if (outAngle) outAngle.textContent = '—';
        if (outYInt) outYInt.textContent = '—';
        if (outPerp) outPerp.textContent = '—';
        if (errBox) errBox.style.display = 'none';
      });
    }
  }

  // 6. Ideal Weight Calculator
  if (tool === 'ideal-weight') {
    const calcBtn = document.getElementById('iw-calc-btn') || document.getElementById('ibw-calc-btn');
    const resetBtn = document.getElementById('iw-reset-btn');
    const genderSelect = document.getElementById('iw-gender') || document.querySelector('input[name="ibw-gender"]:checked') || document.getElementById('ibw-gender');
    const heightInput = document.getElementById('iw-height') || document.getElementById('ibw-height-cm');
    const unitSelect = document.getElementById('iw-unit');

    const outDevine = document.getElementById('iw-res-devine') || document.getElementById('ibw-out-devine');
    const outRobinson = document.getElementById('iw-res-robinson') || document.getElementById('ibw-out-robinson');
    const outMiller = document.getElementById('iw-res-miller') || document.getElementById('ibw-out-miller');
    const outHamwi = document.getElementById('iw-res-hamwi') || document.getElementById('ibw-out-hamwi');
    const outBmi = document.getElementById('iw-res-bmi') || document.getElementById('ibw-out-bmi');
    const errBox = document.getElementById('iw-error');

    if (calcBtn) {
      calcBtn.addEventListener('click', () => {
        if (errBox) errBox.style.display = 'none';
        let cm = Number(heightInput ? heightInput.value : 0);
        const unit = unitSelect ? unitSelect.value : 'cm';
        if (unit === 'in') cm = cm * 2.54;

        const res = OmniCalcEngines.idealWeight.calculate({
          gender: genderSelect ? genderSelect.value : 'male',
          heightCm: cm
        });

        if (res.error) {
          if (errBox) {
            errBox.textContent = loc === 'es' ? 'La altura debe estar entre 120 cm y 250 cm.' : (loc === 'de' ? 'Körpergröße muss zwischen 120 cm und 250 cm liegen.' : (loc === 'pt' ? 'A altura deve estar entre 120 cm e 250 cm.' : res.message));
            errBox.style.display = 'block';
          }
          return;
        }

        const isMetric = unit !== 'in';
        if (outDevine) outDevine.textContent = isMetric ? res.devine.kg + ' kg (' + res.devine.lbs + ' lbs)' : res.devine.lbs + ' lbs (' + res.devine.kg + ' kg)';
        if (outRobinson) outRobinson.textContent = isMetric ? res.robinson.kg + ' kg (' + res.robinson.lbs + ' lbs)' : res.robinson.lbs + ' lbs (' + res.robinson.kg + ' kg)';
        if (outMiller) outMiller.textContent = isMetric ? res.miller.kg + ' kg (' + res.miller.lbs + ' lbs)' : res.miller.lbs + ' lbs (' + res.miller.kg + ' kg)';
        if (outHamwi) outHamwi.textContent = isMetric ? res.hamwi.kg + ' kg (' + res.hamwi.lbs + ' lbs)' : res.hamwi.lbs + ' lbs (' + res.hamwi.kg + ' kg)';
        if (outBmi) outBmi.textContent = isMetric ? res.healthyBmiRange.minKg + ' - ' + res.healthyBmiRange.maxKg + ' kg' : res.healthyBmiRange.minLbs + ' - ' + res.healthyBmiRange.maxLbs + ' lbs';
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (heightInput) heightInput.value = '';
        if (outDevine) outDevine.textContent = '—';
        if (outRobinson) outRobinson.textContent = '—';
        if (outMiller) outMiller.textContent = '—';
        if (outHamwi) outHamwi.textContent = '—';
        if (outBmi) outBmi.textContent = '—';
        if (errBox) errBox.style.display = 'none';
      });
    }
  }

  // =========================================================================
  // EXISTING PAGE EXPANSION UI CONTROLLERS
  // =========================================================================

  // Expansion A: Hours Calculator Preset on time-calculator.html
  const hoursBtn = document.getElementById('hours-calc-btn');
  if (hoursBtn) {
    hoursBtn.addEventListener('click', () => {
      const hInput = document.getElementById('hours-input');
      const outDays = document.getElementById('hours-res-days');
      const outFormatted = document.getElementById('hours-res-formatted');
      const outMinutes = document.getElementById('hours-res-minutes');
      const outWorkDays = document.getElementById('hours-res-workdays');
      const errBox = document.getElementById('hours-error');

      if (errBox) errBox.style.display = 'none';
      const res = OmniCalcEngines.timeHours.convertHours(hInput ? hInput.value : '');
      if (res.error) {
        if (errBox) {
          errBox.textContent = 'Please enter a valid positive number of hours.';
          errBox.style.display = 'block';
        }
        return;
      }
      const spanEl = document.getElementById('hours-day-span');
      const spanVal = spanEl ? Number(spanEl.value) : 24;
      const outDaysEl = outDays || document.getElementById('hours-out-days');
      if (outDaysEl) {
        if (spanVal === 8) {
          outDaysEl.textContent = res.workDays8h;
        } else {
          outDaysEl.textContent = res.days;
        }
      }
      if (outFormatted) outFormatted.textContent = res.formatted;
      if (outMinutes) outMinutes.textContent = formatNumber(res.totalMinutes, 0) + ' min';
      if (outWorkDays) outWorkDays.textContent = res.workDays8h + ' work days (8h)';
    });
  }

  // Expansion B: Refinance Comparison Card on mortgage-calculator.html
  const refBtn = document.getElementById('refinance-calc-btn');
  if (refBtn) {
    refBtn.addEventListener('click', () => {
      const p = document.getElementById('ref-balance');
      const r1 = document.getElementById('ref-current-rate');
      const n1 = document.getElementById('ref-current-term');
      const r2 = document.getElementById('ref-new-rate');
      const n2 = document.getElementById('ref-new-term');
      const fees = document.getElementById('ref-fees');
      const cash = document.getElementById('ref-cash');

      const outCurPay = document.getElementById('ref-res-current-pay');
      const outNewPay = document.getElementById('ref-res-new-pay');
      const outSavings = document.getElementById('ref-res-savings');
      const outBreakEven = document.getElementById('ref-res-breakeven');
      const outLifetime = document.getElementById('ref-res-lifetime');
      const errBox = document.getElementById('ref-error');

      if (errBox) errBox.style.display = 'none';
      const res = OmniCalcEngines.mortgageRefinance.calculate({
        currentBalance: p ? p.value : '',
        currentRatePct: r1 ? r1.value : '',
        currentRemainingYears: n1 ? n1.value : '',
        newRatePct: r2 ? r2.value : '',
        newLoanYears: n2 ? n2.value : '',
        closingCosts: fees ? fees.value : 0,
        cashIn: cash ? cash.value : 0
      });

      if (res.error) {
        if (errBox) {
          errBox.textContent = 'Please fill out all loan parameters with valid numbers.';
          errBox.style.display = 'block';
        }
        return;
      }

      if (outCurPay) outCurPay.textContent = formatNumber(res.currentMonthlyPayment);
      if (outNewPay) outNewPay.textContent = formatNumber(res.newMonthlyPayment);
      if (outSavings) {
        outSavings.textContent = (res.monthlySavings >= 0 ? '+' : '') + formatNumber(res.monthlySavings) + '/mo';
        outSavings.style.color = res.monthlySavings >= 0 ? '#10b981' : '#ef4444';
      }
      if (outBreakEven) outBreakEven.textContent = typeof res.breakEvenMonths === 'number' ? res.breakEvenMonths + ' months (' + res.breakEvenYears + ' yrs)' : res.breakEvenMonths;
      if (outLifetime) outLifetime.textContent = formatNumber(res.lifetimeSavings);
    });
  }

  // Expansion C: Multi-Country VAT Engine on sales-tax-calculator.html
  const vatBtn = document.getElementById('vat-calc-btn');
  if (vatBtn) {
    const vatCountry = document.getElementById('vat-country');
    const vatPreset = document.getElementById('vat-preset');
    const vatRate = document.getElementById('vat-rate');

    function updateVatPresets() {
      if (!vatCountry || !vatPreset) return;
      const c = vatCountry.value;
      vatPreset.innerHTML = '';
      if (c === 'custom') {
        const opt = document.createElement('option');
        opt.value = 'custom';
        opt.textContent = 'Custom Rate (%)';
        vatPreset.appendChild(opt);
        return;
      }
      const list = OmniCalcEngines.vatTax.presets[c] || [];
      list.forEach((item, idx) => {
        const opt = document.createElement('option');
        opt.value = item.rate;
        opt.textContent = item.name + ' (' + item.rate + '%)';
        if (idx === 0) opt.selected = true;
        vatPreset.appendChild(opt);
      });
      if (vatRate && list.length > 0) vatRate.value = list[0].rate;
    }

    if (vatCountry) {
      vatCountry.addEventListener('change', updateVatPresets);
      updateVatPresets();
    }
    if (vatPreset) {
      vatPreset.addEventListener('change', () => {
        if (vatRate && vatPreset.value !== 'custom') vatRate.value = vatPreset.value;
      });
    }

    vatBtn.addEventListener('click', () => {
      const amtInput = document.getElementById('vat-amount');
      const modeSelect = document.getElementById('vat-mode');
      const outGross = document.getElementById('vat-res-gross');
      const outNet = document.getElementById('vat-res-net');
      const outTax = document.getElementById('vat-res-tax');
      const errBox = document.getElementById('vat-error');

      if (errBox) errBox.style.display = 'none';
      const res = OmniCalcEngines.vatTax.calculate({
        amount: amtInput ? amtInput.value : '',
        ratePct: vatRate ? vatRate.value : '',
        mode: modeSelect ? modeSelect.value : 'add'
      });

      if (res.error) {
        if (errBox) {
          errBox.textContent = 'Please enter valid positive numbers for amount and rate.';
          errBox.style.display = 'block';
        }
        return;
      }

      if (outGross) outGross.textContent = formatNumber(res.grossTotal);
      if (outNet) outNet.textContent = formatNumber(res.netAmount);
      if (outTax) outTax.textContent = formatNumber(res.vatAmount);
    });
  }

});
