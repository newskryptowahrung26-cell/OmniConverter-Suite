/**
 * OmniConverter 2.0 — Core Calculator Calculation Engines
 * Shared, deterministic, pure client-side mathematical logic.
 * Covers: Percentage, Age, Mortgage, Compound Interest, BMI, Salary UK.
 */

const OmniCalcEngines = {
  // 1. Percentage Calculator
  percentage: {
    // Scenario A: What is X% of Y?
    whatIsXPercentOfY(x, y) {
      if (isNaN(x) || isNaN(y)) return null;
      return (Number(x) * Number(y)) / 100;
    },
    // Scenario B: X is what percent of Y?
    xIsWhatPercentOfY(x, y) {
      if (isNaN(x) || isNaN(y) || Number(y) === 0) return null;
      return (Number(x) / Number(y)) * 100;
    },
    // Scenario C: Percentage change from X to Y
    percentageChange(initialVal, finalVal) {
      const v1 = Number(initialVal);
      const v2 = Number(finalVal);
      if (isNaN(v1) || isNaN(v2) || v1 === 0) return null;
      const diff = v2 - v1;
      const pct = (diff / Math.abs(v1)) * 100;
      return { diff, pct };
    },
    // Scenario D: Reverse Percentage (Value before X% discount/increase)
    reversePercentage(finalVal, pct, isDiscount = true) {
      const v = Number(finalVal);
      const p = Number(pct);
      if (isNaN(v) || isNaN(p)) return null;
      // In discount mode, discount must be 0 <= p < 100
      if (isDiscount && (p < 0 || p >= 100)) return null;
      const factor = isDiscount ? (1 - p / 100) : (1 + p / 100);
      if (factor <= 0) return null;
      return v / factor;
    }
  },

  // 2. Age & Date Difference Calculator
  age: {
    calculateAge(dobStr, targetDateStr = null) {
      const dob = new Date(dobStr);
      const target = targetDateStr ? new Date(targetDateStr) : new Date();
      if (isNaN(dob.getTime()) || isNaN(target.getTime())) return null;
      if (dob > target) return { error: 'FUTURE_DATE' };

      let years = target.getFullYear() - dob.getFullYear();
      let months = target.getMonth() - dob.getMonth();
      let days = target.getDate() - dob.getDate();

      if (days < 0) {
        months -= 1;
        // Days in previous month of target
        const prevMonth = new Date(target.getFullYear(), target.getMonth(), 0);
        days += prevMonth.getDate();
      }
      if (months < 0) {
        years -= 1;
        months += 12;
      }

      // Alternate totals
      const totalMs = target.getTime() - dob.getTime();
      const totalDays = Math.floor(totalMs / (1000 * 60 * 60 * 24));
      const totalWeeks = Math.floor(totalDays / 7);
      const totalHours = Math.floor(totalMs / (1000 * 60 * 60));
      const totalMinutes = Math.floor(totalMs / (1000 * 60));

      // Day of week born
      const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const dayOfWeekBorn = daysOfWeek[dob.getDay()];

      // Days until next birthday
      let nextBdayYear = target.getFullYear();
      let nextBday = new Date(nextBdayYear, dob.getMonth(), dob.getDate());
      if (nextBday < target) {
        nextBdayYear += 1;
        nextBday = new Date(nextBdayYear, dob.getMonth(), dob.getDate());
      }
      const daysUntilNextBday = Math.ceil((nextBday.getTime() - target.getTime()) / (1000 * 60 * 60 * 24));

      return {
        years,
        months,
        days,
        totalDays,
        totalWeeks,
        totalHours,
        totalMinutes,
        dayOfWeekBorn,
        daysUntilNextBday
      };
    }
  },

  // 3. Mortgage Calculator UK
  mortgage: {
    calculateSDLT(price, buyerType = 'standard', isNonUkResident = false) {
      const p = Number(price);
      if (isNaN(p) || p <= 0) return { price: 0, totalTax: 0, effectiveRate: 0, buyerType, isNonUkResident, bands: [] };

      const nonUkSurcharge = isNonUkResident ? 0.02 : 0;
      let totalTax = 0;
      const bands = [];

      // Official HMRC SDLT Rules effective from 1 April 2025:
      // First-Time Buyer Relief (price <= £500,000):
      // Up to £300,000 @ 0% (+ non-UK surcharge if applicable)
      // £300,001 to £500,000 @ 5% (+ non-UK surcharge if applicable)
      // Above £500,000: Relief unavailable (reverts to standard rates).
      if (buyerType === 'first_time' && p <= 500000) {
        const b1Amount = Math.min(p, 300000);
        const b1Rate = 0 + nonUkSurcharge;
        const b1Tax = b1Amount * b1Rate;
        totalTax += b1Tax;
        bands.push({
          band: 'Up to £300,000 (' + (b1Rate * 100).toFixed(0) + '% FTB Relief' + (isNonUkResident ? ' + 2% Non-UK' : '') + ')',
          amount: b1Amount,
          tax: b1Tax
        });

        if (p > 300000) {
          const b2Amount = Math.min(p - 300000, 200000);
          const b2Rate = 0.05 + nonUkSurcharge;
          const b2Tax = b2Amount * b2Rate;
          totalTax += b2Tax;
          bands.push({
            band: '£300,001 to £500,000 (' + (b2Rate * 100).toFixed(0) + '% FTB Relief' + (isNonUkResident ? ' + 2% Non-UK' : '') + ')',
            amount: b2Amount,
            tax: b2Tax
          });
        }
      } else {
        // Standard residential or additional property (+5% surcharge), plus non-UK surcharge (+2%) if applicable
        const addSurcharge = buyerType === 'additional' ? 0.05 : 0;
        const totalSurcharge = addSurcharge + nonUkSurcharge;

        // Band 1: £0 to £125,000 (0% + surcharges)
        const b1Amount = Math.min(p, 125000);
        const b1Rate = 0 + totalSurcharge;
        const b1Tax = b1Amount * b1Rate;
        totalTax += b1Tax;
        bands.push({ band: 'Up to £125,000 (' + (b1Rate * 100).toFixed(0) + '%)', amount: b1Amount, tax: b1Tax });

        // Band 2: £125,001 to £250,000 (2% + surcharges)
        if (p > 125000) {
          const b2Amount = Math.min(p - 125000, 125000);
          const b2Rate = 0.02 + totalSurcharge;
          const b2Tax = b2Amount * b2Rate;
          totalTax += b2Tax;
          bands.push({ band: '£125,001 to £250,000 (' + ((0.02 + totalSurcharge) * 100).toFixed(0) + '%)', amount: b2Amount, tax: b2Tax });
        }

        // Band 3: £250,001 to £925,000 (5% + surcharges)
        if (p > 250000) {
          const b3Amount = Math.min(p - 250000, 675000);
          const b3Rate = 0.05 + totalSurcharge;
          const b3Tax = b3Amount * b3Rate;
          totalTax += b3Tax;
          bands.push({ band: '£250,001 to £925,000 (' + ((0.05 + totalSurcharge) * 100).toFixed(0) + '%)', amount: b3Amount, tax: b3Tax });
        }

        // Band 4: £925,001 to £1,500,000 (10% + surcharges)
        if (p > 925000) {
          const b4Amount = Math.min(p - 925000, 575000);
          const b4Rate = 0.10 + totalSurcharge;
          const b4Tax = b4Amount * b4Rate;
          totalTax += b4Tax;
          bands.push({ band: '£925,001 to £1,500,000 (' + ((0.10 + totalSurcharge) * 100).toFixed(0) + '%)', amount: b4Amount, tax: b4Tax });
        }

        // Band 5: Above £1,500,000 (12% + surcharges)
        if (p > 1500000) {
          const b5Amount = p - 1500000;
          const b5Rate = 0.12 + totalSurcharge;
          const b5Tax = b5Amount * b5Rate;
          totalTax += b5Tax;
          bands.push({ band: 'Above £1,500,000 (' + ((0.12 + totalSurcharge) * 100).toFixed(0) + '%)', amount: b5Amount, tax: b5Tax });
        }
      }

      const effectiveRate = p > 0 ? Number(((totalTax / p) * 100).toFixed(2)) : 0;
      return { price: p, totalTax: Math.round(totalTax * 100) / 100, effectiveRate, buyerType, isNonUkResident, bands };
    },

    calculateRepayment(price, deposit, termYears, annualRate, isInterestOnly = false, monthlyOverpayment = 0) {
      const p = Number(price);
      const d = Number(deposit);
      const term = Number(termYears);
      const rate = Number(annualRate);
      const overpayment = Number(monthlyOverpayment) || 0;

      if (isNaN(p) || isNaN(d) || isNaN(term) || isNaN(rate) || p <= 0 || term <= 0 || d >= p) {
        return null;
      }

      const loan = p - d;
      const ltv = (loan / p) * 100;
      const monthlyRate = (rate / 100) / 12;
      const totalMonths = term * 12;

      let baseMonthlyPayment = 0;
      let totalRepaid = 0;
      let totalInterest = 0;

      if (isInterestOnly) {
        baseMonthlyPayment = loan * monthlyRate;
        totalInterest = baseMonthlyPayment * totalMonths;
        totalRepaid = loan + totalInterest;
        return {
          loan,
          ltv,
          baseMonthlyPayment,
          totalMonthlyPayment: baseMonthlyPayment + overpayment,
          totalInterest,
          totalRepaid,
          monthsToPayoff: totalMonths
        };
      }

      if (monthlyRate === 0) {
        baseMonthlyPayment = loan / totalMonths;
        totalRepaid = loan;
        totalInterest = 0;
      } else {
        baseMonthlyPayment = loan * (monthlyRate * Math.pow(1 + monthlyRate, totalMonths)) / (Math.pow(1 + monthlyRate, totalMonths) - 1);
        totalRepaid = baseMonthlyPayment * totalMonths;
        totalInterest = totalRepaid - loan;
      }

      // Overpayment impact calculation
      let balance = loan;
      let actualMonths = 0;
      let actualTotalInterest = 0;
      const schedule = [];

      for (let m = 1; m <= totalMonths; m++) {
        if (balance <= 0) break;
        const interestM = balance * monthlyRate;
        let principalM = (baseMonthlyPayment - interestM) + overpayment;
        if (principalM > balance) principalM = balance;
        balance -= principalM;
        actualTotalInterest += interestM;
        actualMonths = m;

        if (m <= 60 || m % 12 === 0 || balance <= 0) {
          schedule.push({
            month: m,
            year: Math.ceil(m / 12),
            interestPaid: interestM,
            principalPaid: principalM,
            balanceRemaining: Math.max(0, balance)
          });
        }
      }

      const interestSaved = Math.max(0, totalInterest - actualTotalInterest);
      const yearsSaved = Number(((totalMonths - actualMonths) / 12).toFixed(1));

      return {
        loan,
        ltv,
        baseMonthlyPayment,
        totalMonthlyPayment: baseMonthlyPayment + overpayment,
        totalInterest,
        totalRepaid,
        actualTotalInterest,
        actualTotalRepaid: loan + actualTotalInterest,
        interestSaved,
        monthsSaved: totalMonths - actualMonths,
        yearsSaved,
        actualMonthsToPayoff: actualMonths,
        schedule
      };
    }
  },

  // 4. Compound Interest Calculator
  compound: {
    calculateCompound(principal, regularDeposit, annualRate, termYears, frequency = 12) {
      const p = Number(principal) || 0;
      const pmt = Number(regularDeposit) || 0;
      const r = Number(annualRate) / 100;
      const t = Number(termYears);
      const n = Number(frequency); // 12 for monthly, 1 for annual, 365 for daily

      if (isNaN(t) || t <= 0 || (p === 0 && pmt === 0)) return null;

      const schedule = [];
      let currentBalance = p;
      let totalContributions = p;

      const periodsPerYear = n;
      const ratePerPeriod = r / periodsPerYear;
      const depositPerPeriod = (pmt * 12) / periodsPerYear;

      for (let y = 1; y <= t; y++) {
        for (let period = 1; period <= periodsPerYear; period++) {
          currentBalance = (currentBalance + depositPerPeriod) * (1 + ratePerPeriod);
          totalContributions += depositPerPeriod;
        }
        schedule.push({
          year: y,
          totalBalance: currentBalance,
          principalContributed: totalContributions,
          totalInterestEarned: currentBalance - totalContributions
        });
      }

      const totalInterest = currentBalance - totalContributions;

      return {
        futureBalance: currentBalance,
        totalContributions,
        totalInterest,
        schedule
      };
    }
  },

  // 5. BMI & Healthy Weight Calculator
  bmi: {
    calculateBmi(weightKg, heightCm) {
      const w = Number(weightKg);
      const hCm = Number(heightCm);
      if (isNaN(w) || isNaN(hCm) || w <= 0 || hCm <= 0) return null;

      const hM = hCm / 100;
      const bmiVal = w / (hM * hM);

      // Official WHO Categories
      let category = '';
      let badgeClass = '';
      if (bmiVal < 18.5) {
        category = 'Underweight';
        badgeClass = 'bg-blue-100 text-blue-800';
      } else if (bmiVal < 25.0) {
        category = 'Normal weight';
        badgeClass = 'bg-green-100 text-green-800';
      } else if (bmiVal < 30.0) {
        category = 'Overweight';
        badgeClass = 'bg-yellow-100 text-yellow-800';
      } else if (bmiVal < 35.0) {
        category = 'Obese Class I';
        badgeClass = 'bg-orange-100 text-orange-800';
      } else if (bmiVal < 40.0) {
        category = 'Obese Class II';
        badgeClass = 'bg-red-100 text-red-800';
      } else {
        category = 'Obese Class III';
        badgeClass = 'bg-red-200 text-red-900';
      }

      // Target Healthy Weight Range (BMI 18.5 to 24.9)
      const healthyMinKg = 18.5 * (hM * hM);
      const healthyMaxKg = 24.9 * (hM * hM);

      // Imperial equivalents
      const minLbsTotal = healthyMinKg * 2.20462;
      const maxLbsTotal = healthyMaxKg * 2.20462;
      const minSt = Math.floor(minLbsTotal / 14);
      const minStLbs = Math.round(minLbsTotal % 14);
      const maxSt = Math.floor(maxLbsTotal / 14);
      const maxStLbs = Math.round(maxLbsTotal % 14);

      return {
        bmi: Number(bmiVal.toFixed(1)),
        category,
        badgeClass,
        healthyMinKg: Number(healthyMinKg.toFixed(1)),
        healthyMaxKg: Number(healthyMaxKg.toFixed(1)),
        healthyRangeStone: `${minSt} st ${minStLbs} lb to ${maxSt} st ${maxStLbs} lb`
      };
    },
    convertImperialToMetric(stone, lbs, feet, inches) {
      const totalLbs = (Number(stone) || 0) * 14 + (Number(lbs) || 0);
      const totalInches = (Number(feet) || 0) * 12 + (Number(inches) || 0);
      const kg = totalLbs / 2.20462262;
      const cm = totalInches * 2.54;
      return { kg, cm };
    },
    // US Imperial mode: Weight in pounds only, height in feet and inches
    calculateUsImperial(weightLbs, feet, inches) {
      const wLbs = Number(weightLbs);
      const f = Number(feet) || 0;
      const inc = Number(inches) || 0;
      if (isNaN(wLbs) || wLbs <= 0 || (f === 0 && inc === 0) || f < 0 || inc < 0) {
        return null;
      }
      const totalInches = f * 12 + inc;
      if (totalInches <= 0) return null;

      const kg = wLbs / 2.20462262;
      const cm = totalInches * 2.54;
      const res = this.calculateBmi(kg, cm);
      if (!res) return null;

      // Add US Imperial healthy range in pounds
      const minLbs = Number((res.healthyMinKg * 2.20462262).toFixed(1));
      const maxLbs = Number((res.healthyMaxKg * 2.20462262).toFixed(1));

      return {
        ...res,
        weightLbs: wLbs,
        totalInches,
        healthyRangeLbs: `${minLbs} lbs – ${maxLbs} lbs`
      };
    }
  },

  // 6. Salary & Take-Home Pay UK (2026/27 Tax Rules) & Universal Estimator
  salaryUk: {
    // Mode 1: UK Statutory Engine (2026/27 HMRC)
    calculateTakeHome(grossAnnual, region = 'rUK', pensionPct = 5, studentLoan = 'none') {
      const gross = Number(grossAnnual);
      if (isNaN(gross) || gross <= 0) return null;

      // 1. Pension deduction (Relief at source standard)
      const pensionContrib = gross * ((Number(pensionPct) || 0) / 100);

      // 2. Personal Allowance & £100k Taper
      let personalAllowance = 12570;
      if (gross > 100000) {
        const excess = gross - 100000;
        const reduction = Math.min(12570, excess / 2);
        personalAllowance = Math.max(0, 12570 - reduction);
      }

      // 3. Taxable Income
      const taxableIncome = Math.max(0, gross - personalAllowance);

      // 4. Income Tax Calculation
      let incomeTax = 0;
      if (region === 'scotland') {
        // 2026/27 Scottish Income Tax Bands (gov.scot)
        const b1 = Math.min(taxableIncome, 16537 - 12570); // Starter 19%
        const b2 = Math.min(Math.max(0, taxableIncome - 3967), 29526 - 16537); // Basic 20%
        const b3 = Math.min(Math.max(0, taxableIncome - 16956), 43662 - 29526); // Intermediate 21%
        const b4 = Math.min(Math.max(0, taxableIncome - 31092), 75000 - 43662); // Higher 42%
        const b5 = Math.min(Math.max(0, taxableIncome - 62430), 125140 - 75000); // Advanced 45%
        const b6 = Math.max(0, taxableIncome - (125140 - personalAllowance)); // Top 48%

        incomeTax = (b1 * 0.19) + (b2 * 0.20) + (b3 * 0.21) + (b4 * 0.42) + (b5 * 0.45) + (b6 * 0.48);
      } else {
        // Rest of UK (England, Wales, NI)
        if (taxableIncome > 0) {
          const basicBand = Math.min(taxableIncome, 50270 - 12570); // £37,700 basic band
          const higherBand = Math.min(Math.max(0, taxableIncome - (50270 - personalAllowance)), 125140 - 50270);
          const additionalBand = Math.max(0, taxableIncome - (125140 - personalAllowance));

          incomeTax = (basicBand * 0.20) + (higherBand * 0.40) + (additionalBand * 0.45);
        }
      }

      // 5. National Insurance (Category A Standard Employee)
      // 0% up to £12,570, 8% between £12,570 and £50,270, 2% over £50,270
      let nationalInsurance = 0;
      if (gross > 12570) {
        const niMainBand = Math.min(gross - 12570, 50270 - 12570);
        const niUpperBand = Math.max(0, gross - 50270);
        nationalInsurance = (niMainBand * 0.08) + (niUpperBand * 0.02);
      }

      // 6. Student Loan
      let studentLoanDeduction = 0;
      const slThresholds = {
        plan1: { thresh: 24990, rate: 0.09 },
        plan2: { thresh: 27295, rate: 0.09 },
        plan4: { thresh: 31395, rate: 0.09 },
        plan5: { thresh: 25000, rate: 0.09 },
        postgrad: { thresh: 21000, rate: 0.06 }
      };

      if (studentLoan && slThresholds[studentLoan]) {
        const sl = slThresholds[studentLoan];
        if (gross > sl.thresh) {
          studentLoanDeduction = (gross - sl.thresh) * sl.rate;
        }
      }

      // 7. Net Take-Home Pay
      const totalDeductions = incomeTax + nationalInsurance + studentLoanDeduction + pensionContrib;
      const netAnnual = Math.max(0, gross - totalDeductions);

      return {
        grossAnnual: gross,
        personalAllowance,
        taxableIncome,
        incomeTax,
        nationalInsurance,
        pensionContrib,
        studentLoanDeduction,
        totalDeductions,
        netAnnual,
        netMonthly: netAnnual / 12,
        netWeekly: netAnnual / 52,
        netDaily: netAnnual / 260
      };
    },

    // Mode 2: Universal Gross-to-Net Estimator (User-Defined Percentages)
    calculateUniversalTakeHome(grossAnnual, taxPct = 20, socialPct = 5, pensionPct = 5) {
      const gross = Number(grossAnnual);
      const tPct = Number(taxPct) || 0;
      const sPct = Number(socialPct) || 0;
      const pPct = Number(pensionPct) || 0;

      if (isNaN(gross) || gross < 0 || tPct < 0 || sPct < 0 || pPct < 0) {
        return null;
      }
      if (gross === 0) {
        return {
          grossAnnual: 0,
          taxDeduction: 0,
          socialDeduction: 0,
          pensionDeduction: 0,
          totalDeductions: 0,
          netAnnual: 0,
          netMonthly: 0,
          netWeekly: 0,
          netDaily: 0,
          effectiveDeductionRate: 0
        };
      }

      const totalPct = tPct + sPct + pPct;
      const taxDeduction = (gross * tPct) / 100;
      const socialDeduction = (gross * sPct) / 100;
      const pensionDeduction = (gross * pPct) / 100;
      const totalDeductions = taxDeduction + socialDeduction + pensionDeduction;
      const netAnnual = Math.max(0, gross - totalDeductions);

      return {
        grossAnnual: gross,
        taxDeduction,
        socialDeduction,
        pensionDeduction,
        totalDeductions,
        netAnnual,
        netMonthly: netAnnual / 12,
        netWeekly: netAnnual / 52,
        netDaily: netAnnual / 260,
        effectiveDeductionRate: Number(Math.min(100, totalPct).toFixed(1))
      };
    }
  }
,

  // 7. Fraction Calculator
  fraction: {
    toDecimalExpansion(numerator, denominator) {
      const num = parseInt(numerator, 10);
      const den = parseInt(denominator, 10);
      if (isNaN(num) || isNaN(den) || den === 0) return null;

      const isNegative = (num < 0) ^ (den < 0);
      let n = Math.abs(num);
      const d = Math.abs(den);

      const integerPart = Math.floor(n / d);
      let remainder = n % d;

      if (remainder === 0) {
        const sign = isNegative ? '-' : '';
        return {
          isRecurring: false,
          decimalString: sign + integerPart,
          integerPart,
          nonRepeatingPart: '',
          repeatingPart: '',
          periodLength: 0,
          steps: [num + ' / ' + den + ' = ' + sign + integerPart + ' (terminating whole number)']
        };
      }

      const remainderMap = new Map();
      const digits = [];
      let index = 0;
      let repeatStartIndex = -1;

      while (remainder !== 0) {
        if (remainderMap.has(remainder)) {
          repeatStartIndex = remainderMap.get(remainder);
          break;
        }
        remainderMap.set(remainder, index);
        remainder *= 10;
        const digit = Math.floor(remainder / d);
        digits.push(digit);
        remainder = remainder % d;
        index++;
        if (index > 2000) break;
      }

      const sign = isNegative ? '-' : '';
      if (repeatStartIndex === -1) {
        const decPart = digits.join('');
        return {
          isRecurring: false,
          decimalString: sign + integerPart + '.' + decPart,
          integerPart,
          nonRepeatingPart: decPart,
          repeatingPart: '',
          periodLength: 0,
          steps: [
            num + ' / ' + den + ' expands by long division to terminating decimal ' + sign + integerPart + '.' + decPart
          ]
        };
      } else {
        const nonRepeatingPart = digits.slice(0, repeatStartIndex).join('');
        const repeatingPart = digits.slice(repeatStartIndex).join('');
        const periodLength = repeatingPart.length;
        const displayRepresentation = sign + integerPart + '.' + nonRepeatingPart + '(' + repeatingPart + ')';

        return {
          isRecurring: true,
          decimalString: displayRepresentation,
          integerPart,
          nonRepeatingPart,
          repeatingPart,
          periodLength,
          steps: [
            'Long division of ' + n + '/' + d + ' reveals a repeating remainder cycle after ' + repeatStartIndex + ' decimal places.',
            'Non-repeating digits: "' + (nonRepeatingPart || 'none') + '"',
            'Repeating period (' + periodLength + ' digits): "' + repeatingPart + '"',
            'Standard notation: ' + displayRepresentation
          ]
        };
      }
    },

    // Greatest Common Divisor
    gcd(a, b) {
      a = Math.abs(Math.round(a));
      b = Math.abs(Math.round(b));
      while (b) {
        const t = b;
        b = a % b;
        a = t;
      }
      return a || 1;
    },
    // Least Common Multiple
    lcm(a, b) {
      return (Math.abs(a * b)) / this.gcd(a, b);
    },
    // Execute fraction operation: + - * /
    calculate(n1, d1, op, n2, d2) {
      n1 = parseInt(n1, 10);
      d1 = parseInt(d1, 10);
      n2 = parseInt(n2, 10);
      d2 = parseInt(d2, 10);

      if (isNaN(n1) || isNaN(d1) || isNaN(n2) || isNaN(d2) || d1 === 0 || d2 === 0) {
        return null;
      }

      let resNum, resDen;
      if (op === '+') {
        const commonDen = this.lcm(d1, d2);
        resNum = (n1 * (commonDen / d1)) + (n2 * (commonDen / d2));
        resDen = commonDen;
      } else if (op === '-') {
        const commonDen = this.lcm(d1, d2);
        resNum = (n1 * (commonDen / d1)) - (n2 * (commonDen / d2));
        resDen = commonDen;
      } else if (op === '*') {
        resNum = n1 * n2;
        resDen = d1 * d2;
      } else if (op === '/') {
        if (n2 === 0) return null; // Division by zero
        resNum = n1 * d2;
        resDen = d1 * n2;
      } else {
        return null;
      }

      // Simplify
      if (resDen < 0) {
        resNum = -resNum;
        resDen = -resDen;
      }
      const divisor = this.gcd(resNum, resDen);
      const simpNum = resNum / divisor;
      const simpDen = resDen / divisor;

      // Mixed number representation
      const whole = Math.trunc(simpNum / simpDen);
      const remNum = Math.abs(simpNum % simpDen);

      return {
        rawNum: resNum,
        rawDen: resDen,
        simplifiedNum: simpNum,
        simplifiedDen: simpDen,
        wholePart: whole,
        remainderNum: remNum,
        decimalValue: simpNum / simpDen
      };
    }
  },

  // 8. Scientific Calculator (Pure deterministic trigonometry, logs, exponents)
  scientific: {
    evaluate(val, op, mode = 'deg') {
      const v = Number(val);
      if (isNaN(v)) return null;

      const toRad = mode === 'deg' ? (v * Math.PI / 180) : v;

      switch(op) {
        case 'sin':
          return Math.sin(toRad);
        case 'cos':
          return Math.cos(toRad);
        case 'tan': {
          const cosVal = Math.cos(toRad);
          if (Math.abs(cosVal) < 1e-15) return null; // Undefined asymptote
          return Math.tan(toRad);
        }
        case 'sqrt':
          return v < 0 ? null : Math.sqrt(v);
        case 'cbrt':
          return Math.cbrt(v);
        case 'log10':
          return v <= 0 ? null : Math.log10(v);
        case 'ln':
          return v <= 0 ? null : Math.log(v);
        case 'exp':
          return Math.exp(v);
        case 'square':
          return v * v;
        case 'cube':
          return v * v * v;
        case 'inv':
          return v === 0 ? null : 1 / v;
        case 'factorial': {
          if (v < 0 || !Number.isInteger(v) || v > 170) return null;
          let fact = 1;
          for (let i = 2; i <= v; i++) fact *= i;
          return fact;
        }
        default:
          return null;
      }
    }
  },

  // 9. Loan Payoff Calculator (Early Repayment & Extra Monthly Payments)
  loanPayoff: {
    calculate(balance, annualRate, monthlyPayment, extraPayment = 0) {
      balance = Number(balance);
      annualRate = Number(annualRate);
      monthlyPayment = Number(monthlyPayment);
      extraPayment = Number(extraPayment) || 0;

      if (isNaN(balance) || isNaN(annualRate) || isNaN(monthlyPayment) || balance <= 0 || annualRate < 0 || monthlyPayment <= 0) {
        return null;
      }

      const r = (annualRate / 100) / 12;
      const initialMonthlyInterest = balance * r;

      if (monthlyPayment <= initialMonthlyInterest) {
        return { error: 'PAYMENT_TOO_LOW' };
      }

      // Base loan schedule (without extra payment)
      let baseMonths = 0;
      let baseInterest = 0;
      let tempBal = balance;

      while (tempBal > 0.01 && baseMonths < 600) {
        const intAmt = tempBal * r;
        baseInterest += intAmt;
        const princ = Math.min(tempBal, monthlyPayment - intAmt);
        tempBal -= princ;
        baseMonths++;
      }

      // Accelerated schedule (with extra payment)
      const totalMonthly = monthlyPayment + extraPayment;
      let accelMonths = 0;
      let accelInterest = 0;
      let accelBal = balance;

      while (accelBal > 0.01 && accelMonths < 600) {
        const intAmt = accelBal * r;
        accelInterest += intAmt;
        const princ = Math.min(accelBal, totalMonthly - intAmt);
        accelBal -= princ;
        accelMonths++;
      }

      const interestSaved = Math.max(0, baseInterest - accelInterest);
      const monthsSaved = Math.max(0, baseMonths - accelMonths);

      return {
        baseMonths,
        baseTotalInterest: baseInterest,
        baseTotalPaid: balance + baseInterest,
        accelMonths,
        accelTotalInterest: accelInterest,
        accelTotalPaid: balance + accelInterest,
        interestSaved,
        monthsSaved,
        yearsSaved: (monthsSaved / 12).toFixed(1)
      };
    }
  },

  // 10. Auto Loan Calculator
  autoLoan: {
    calculate(price, tradeIn = 0, downPayment = 0, annualRate, loanTermMonths, salesTaxPct = 0) {
      price = Number(price);
      tradeIn = Number(tradeIn) || 0;
      downPayment = Number(downPayment) || 0;
      annualRate = Number(annualRate);
      loanTermMonths = parseInt(loanTermMonths, 10);
      salesTaxPct = Number(salesTaxPct) || 0;

      if (isNaN(price) || isNaN(annualRate) || isNaN(loanTermMonths) || price <= 0 || loanTermMonths <= 0 || annualRate < 0) {
        return null;
      }

      const taxableAmount = Math.max(0, price - tradeIn);
      const salesTax = (taxableAmount * salesTaxPct) / 100;
      const totalCost = price + salesTax;
      const loanAmount = Math.max(0, totalCost - tradeIn - downPayment);

      if (loanAmount === 0) {
        return {
          loanAmount: 0,
          monthlyPayment: 0,
          totalInterest: 0,
          totalCost,
          salesTax
        };
      }

      const r = (annualRate / 100) / 12;
      let monthlyPayment;

      if (r === 0) {
        monthlyPayment = loanAmount / loanTermMonths;
      } else {
        const factor = Math.pow(1 + r, loanTermMonths);
        monthlyPayment = loanAmount * (r * factor) / (factor - 1);
      }

      const totalPayments = monthlyPayment * loanTermMonths;
      const totalInterest = Math.max(0, totalPayments - loanAmount);

      return {
        price,
        salesTax,
        loanAmount,
        monthlyPayment,
        totalInterest,
        totalPaid: loanAmount + totalInterest,
        overallVehicleCost: totalCost + totalInterest
      };
    }
  },

  // 11. TDEE Calculator (Mifflin-St Jeor & Katch-McArdle)
  tdee: {
    calculateBMR(gender, age, weightKg, heightCm) {
      age = Number(age);
      weightKg = Number(weightKg);
      heightCm = Number(heightCm);

      if (isNaN(age) || isNaN(weightKg) || isNaN(heightCm) || age <= 0 || weightKg <= 0 || heightCm <= 0) {
        return null;
      }

      // Mifflin-St Jeor Equation
      let bmr = (10 * weightKg) + (6.25 * heightCm) - (5 * age);
      bmr += (gender === 'female' ? -161 : 5);
      return bmr;
    },
    calculateTDEE(gender, age, weightKg, heightCm, activityMultiplier = 1.2) {
      const bmr = this.calculateBMR(gender, age, weightKg, heightCm);
      if (bmr === null) return null;

      const multiplier = Number(activityMultiplier) || 1.2;
      const tdee = bmr * multiplier;

      return {
        bmr: Math.round(bmr),
        tdee: Math.round(tdee),
        sedentary: Math.round(bmr * 1.2),
        lightExercise: Math.round(bmr * 1.375),
        moderateExercise: Math.round(bmr * 1.55),
        heavyExercise: Math.round(bmr * 1.725),
        athlete: Math.round(bmr * 1.9)
      };
    }
  },

  // 12. Calorie Deficit Calculator
  calorieDeficit: {
    calculate(maintenanceCalories, targetLossPerWeekKg = 0.5) {
      const maint = Number(maintenanceCalories);
      const lossRate = Number(targetLossPerWeekKg);

      if (isNaN(maint) || isNaN(lossRate) || maint <= 0 || lossRate <= 0) {
        return null;
      }

      // 1 kg body fat ≈ 7,700 kcal
      const dailyDeficit = (lossRate * 7700) / 7;
      const targetCalories = Math.max(800, maint - dailyDeficit);

      const proteinKcal = targetCalories * 0.30;
      const carbKcal = targetCalories * 0.35;
      const fatKcal = targetCalories * 0.35;

      return {
        maintenanceCalories: Math.round(maint),
        dailyDeficit: Math.round(dailyDeficit),
        targetCalories: Math.round(targetCalories),
        weeklyFatLossKg: lossRate,
        weeklyFatLossLbs: Number((lossRate * 2.20462).toFixed(2)),
        calorieIntakeLevel: targetCalories < 1200 ? 'CAUTION_VERY_LOW' : 'SAFE',
        macros: {
          proteinGrams: Math.round(proteinKcal / 4),
          carbGrams: Math.round(carbKcal / 4),
          fatGrams: Math.round(fatKcal / 9),
          proteinKcal: Math.round(proteinKcal),
          carbKcal: Math.round(carbKcal),
          fatKcal: Math.round(fatKcal)
        }
      };
    }
  },

  // 13. Square Footage Calculator (Rectangular, Circular, Triangular)
  squareFootage: {
    rectangle(lengthFt, widthFt) {
      const l = Number(lengthFt);
      const w = Number(widthFt);
      if (isNaN(l) || isNaN(w) || l <= 0 || w <= 0) return null;
      const sqFt = l * w;
      return {
        sqFt,
        sqMeters: sqFt * 0.092903,
        sqYards: sqFt / 9
      };
    },
    circle(diameterFt) {
      const d = Number(diameterFt);
      if (isNaN(d) || d <= 0) return null;
      const radius = d / 2;
      const sqFt = Math.PI * radius * radius;
      return {
        sqFt,
        sqMeters: sqFt * 0.092903,
        sqYards: sqFt / 9
      };
    },
    triangle(baseFt, heightFt) {
      const b = Number(baseFt);
      const h = Number(heightFt);
      if (isNaN(b) || isNaN(h) || b <= 0 || h <= 0) return null;
      const sqFt = 0.5 * b * h;
      return {
        sqFt,
        sqMeters: sqFt * 0.092903,
        sqYards: sqFt / 9
      };
    }
  },

  // 14. Concrete Calculator (Slabs, Footings & Bag Estimates)
  concrete: {
    slab(lengthFt, widthFt, thicknessInches) {
      const l = Number(lengthFt);
      const w = Number(widthFt);
      const tInches = Number(thicknessInches);

      if (isNaN(l) || isNaN(w) || isNaN(tInches) || l <= 0 || w <= 0 || tInches <= 0) {
        return null;
      }

      const volumeCuFt = l * w * (tInches / 12);
      const volumeCuYards = volumeCuFt / 27;
      const volumeCuMeters = volumeCuFt * 0.0283168;

      // 60-lb bags yield ~0.45 cu ft, 80-lb bags yield ~0.60 cu ft
      const bags60 = Math.ceil(volumeCuFt / 0.45);
      const bags80 = Math.ceil(volumeCuFt / 0.60);

      return {
        volumeCuFt,
        volumeCuYards,
        volumeCuMeters,
        bags60,
        bags80
      };
    }
  },

  // 15. Subnet Calculator CIDR
  subnet: {
    calculate(ipStr, prefixLength) {
      prefixLength = parseInt(prefixLength, 10);
      if (!ipStr || isNaN(prefixLength) || prefixLength < 0 || prefixLength > 32) {
        return null;
      }

      const octets = ipStr.trim().split('.').map(Number);
      if (octets.length !== 4 || octets.some(o => isNaN(o) || o < 0 || o > 255)) {
        return null;
      }

      // Convert IP to 32-bit unsigned int
      const ipInt = ((octets[0] << 24) >>> 0) + ((octets[1] << 16) >>> 0) + ((octets[2] << 8) >>> 0) + (octets[3] >>> 0);

      // Subnet mask
      const maskInt = prefixLength === 0 ? 0 : (~0 << (32 - prefixLength)) >>> 0;
      const wildcardInt = (~maskInt) >>> 0;

      const networkInt = (ipInt & maskInt) >>> 0;
      const broadcastInt = (networkInt | wildcardInt) >>> 0;

      const intToIp = (val) => [
        (val >>> 24) & 255,
        (val >>> 16) & 255,
        (val >>> 8) & 255,
        val & 255
      ].join('.');

      const totalAddresses = Math.pow(2, 32 - prefixLength);
      const usableHosts = prefixLength >= 31 ? (prefixLength === 31 ? 2 : 1) : Math.max(0, totalAddresses - 2);

      const firstUsableInt = prefixLength >= 31 ? networkInt : networkInt + 1;
      const lastUsableInt = prefixLength >= 31 ? broadcastInt : broadcastInt - 1;

      return {
        ip: ipStr,
        prefixLength,
        networkAddress: intToIp(networkInt),
        broadcastAddress: intToIp(broadcastInt),
        subnetMask: intToIp(maskInt),
        wildcardMask: intToIp(wildcardInt),
        firstUsableHost: intToIp(firstUsableInt),
        lastUsableHost: intToIp(lastUsableInt),
        usableHosts,
        totalAddresses
      };
    }
  },

  // 16. College GPA Calculator
  gpa: {
    // Standard 4.0 scale
    gradeMap: {
      'A+': 4.0, 'A': 4.0, 'A-': 3.7,
      'B+': 3.3, 'B': 3.0, 'B-': 2.7,
      'C+': 2.3, 'C': 2.0, 'C-': 1.7,
      'D+': 1.3, 'D': 1.0, 'D-': 0.7,
      'F': 0.0
    },
    calculate(courses) {
      if (!Array.isArray(courses) || courses.length === 0) return null;

      let totalPoints = 0;
      let totalCredits = 0;

      courses.forEach(c => {
        const cred = Number(c.credits);
        const pts = this.gradeMap[c.grade] !== undefined ? this.gradeMap[c.grade] : Number(c.grade);

        if (!isNaN(cred) && !isNaN(pts) && cred > 0) {
          totalPoints += pts * cred;
          totalCredits += cred;
        }
      });

      if (totalCredits === 0) return null;
      const gpaVal = totalPoints / totalCredits;

      return {
        gpa: Number(gpaVal.toFixed(2)),
        totalCredits,
        totalPoints: Number(totalPoints.toFixed(2))
      };
    }
  },

  // 17. Basal Metabolic Rate (BMR) Calculator (Mifflin-St Jeor)
  bmr: {
    calculate(gender, age, weight, height, unit = 'metric') {
      let w = Number(weight);
      let h = Number(height);
      const a = Number(age);

      if (isNaN(w) || isNaN(h) || isNaN(a) || w <= 0 || h <= 0 || a <= 0 || a > 125) return null;

      // Imperial conversion: lbs -> kg, inches -> cm
      if (unit === 'imperial') {
        w = w * 0.45359237;
        h = h * 2.54;
      }

      // Mifflin-St Jeor equation
      let bmrVal = (10 * w) + (6.25 * h) - (5 * a);
      bmrVal += (gender === 'female' ? -161 : 5);

      return {
        bmr: Math.round(bmrVal * 100) / 100,
        bmrRounded: Math.round(bmrVal),
        weightKg: Math.round(w * 10) / 10,
        heightCm: Math.round(h * 10) / 10,
        age: Math.round(a),
        gender
      };
    }
  },

  // 18. Body Fat Percentage Calculator (U.S. Navy Method)
  bodyFat: {
    calculate(gender, height, neck, waist, hip = null, unit = 'metric') {
      let h = Number(height);
      let n = Number(neck);
      let w = Number(waist);
      let hp = hip !== null && hip !== undefined && hip !== '' ? Number(hip) : null;

      if (isNaN(h) || isNaN(n) || isNaN(w) || h <= 0 || n <= 0 || w <= 0) return null;

      // Imperial conversion: inches -> cm
      if (unit === 'imperial') {
        h = h * 2.54;
        n = n * 2.54;
        w = w * 2.54;
        if (hp !== null && !isNaN(hp)) hp = hp * 2.54;
      }

      if (gender === 'male') {
        if (w <= n) return null; // waist must be greater than neck for log10
        const den = 1.0324 - (0.19077 * Math.log10(w - n)) + (0.15456 * Math.log10(h));
        if (den <= 0) return null;
        const bf = (495 / den) - 450;
        if (isNaN(bf) || bf < 1 || bf > 70) return null;

        return {
          bodyFat: Math.round(bf * 10) / 10,
          gender: 'male',
          waistCm: Math.round(w * 10) / 10,
          neckCm: Math.round(n * 10) / 10,
          heightCm: Math.round(h * 10) / 10
        };
      } else {
        // Female requires hip
        if (hp === null || isNaN(hp) || hp <= 0) return null;
        if ((w + hp) <= n) return null; // waist + hip must be greater than neck
        const den = 1.29579 - (0.35004 * Math.log10(w + hp - n)) + (0.22100 * Math.log10(h));
        if (den <= 0) return null;
        const bf = (495 / den) - 450;
        if (isNaN(bf) || bf < 1 || bf > 70) return null;

        return {
          bodyFat: Math.round(bf * 10) / 10,
          gender: 'female',
          waistCm: Math.round(w * 10) / 10,
          neckCm: Math.round(n * 10) / 10,
          hipCm: Math.round(hp * 10) / 10,
          heightCm: Math.round(h * 10) / 10
        };
      }
    }
  },

  // 19. Return on Investment (ROI) Calculator
  roi: {
    calculate(initialInvestment, finalValue, additionalCosts = 0) {
      if (initialInvestment === '' || initialInvestment === null || initialInvestment === undefined) return null;
      if (finalValue === '' || finalValue === null || finalValue === undefined) return null;

      const init = Number(initialInvestment);
      const fin = Number(finalValue);
      const costs = additionalCosts !== '' && additionalCosts !== null && additionalCosts !== undefined ? Number(additionalCosts) : 0;

      // Validation: initial > 0, final >= 0, costs >= 0
      if (isNaN(init) || isNaN(fin) || isNaN(costs)) return null;
      if (init <= 0 || fin < 0 || costs < 0) return null;

      const grossProfit = fin - init;
      const netProfit = fin - init - costs;
      const roiPercent = (netProfit / init) * 100;

      return {
        initialInvestment: init,
        finalValue: fin,
        additionalCosts: costs,
        grossProfit,
        netProfit,
        roiPercent,
        isPositive: netProfit >= 0
      };
    }
  },


  // 20. Personal Loan Calculator
  loan: {
    calculate(principal, annualRatePct, termMonths) {
      const P = Number(principal);
      const rAnnual = Number(annualRatePct);
      const n = Number(termMonths);

      if (isNaN(P) || isNaN(rAnnual) || isNaN(n)) return null;
      if (P <= 0 || rAnnual < 0 || n <= 0 || !Number.isInteger(n)) return null;

      let monthlyPayment = 0;
      let totalRepayment = 0;
      let totalInterest = 0;

      if (rAnnual === 0) {
        monthlyPayment = P / n;
        totalRepayment = P;
        totalInterest = 0;
      } else {
        const rMonthly = (rAnnual / 100) / 12;
        const factor = Math.pow(1 + rMonthly, n);
        monthlyPayment = P * (rMonthly * factor) / (factor - 1);
        totalRepayment = monthlyPayment * n;
        totalInterest = totalRepayment - P;
      }

      return {
        principal: P,
        annualRatePct: rAnnual,
        termMonths: n,
        monthlyPayment: Math.round(monthlyPayment * 100) / 100,
        totalRepayment: Math.round(totalRepayment * 100) / 100,
        totalInterest: Math.round(totalInterest * 100) / 100
      };
    }
  },

  // 21. Pregnancy Due Date Calculator (Clinical Naegele, Conception & IVF)
  pregnancy: {
    calculateByLMP(lmpDateStr, cycleLengthDays = 28) {
      const lmp = new Date(lmpDateStr);
      const cycleDays = Number(cycleLengthDays);
      if (isNaN(lmp.getTime()) || isNaN(cycleDays) || cycleDays < 21 || cycleDays > 45) return null;

      // Naegele's adjusted rule: 280 days + (cycleDays - 28)
      const adjustedDays = 280 + (cycleDays - 28);
      const edd = new Date(lmp.getTime() + adjustedDays * 24 * 60 * 60 * 1000);

      const now = new Date();
      const diffMs = now.getTime() - lmp.getTime();
      const gestDays = Math.max(0, Math.floor(diffMs / (24 * 60 * 60 * 1000)));
      const gestWeeks = Math.floor(gestDays / 7);
      const remDays = gestDays % 7;

      let trimester = 1;
      if (gestWeeks >= 14 && gestWeeks < 28) trimester = 2;
      else if (gestWeeks >= 28) trimester = 3;

      return {
        method: 'LMP',
        edd: edd.toISOString().split('T')[0],
        gestationalDays: gestDays,
        gestationalWeeks: gestWeeks,
        gestationalDaysRemainder: remDays,
        trimester,
        cycleLengthDays: cycleDays
      };
    },

    calculateByConception(conceptionDateStr) {
      const cDate = new Date(conceptionDateStr);
      if (isNaN(cDate.getTime())) return null;

      // EDD = Conception + 266 days
      const edd = new Date(cDate.getTime() + 266 * 24 * 60 * 60 * 1000);
      const now = new Date();
      const diffMs = now.getTime() - cDate.getTime();
      const daysSinceConception = Math.max(0, Math.floor(diffMs / (24 * 60 * 60 * 1000)));
      const gestDays = daysSinceConception + 14; // obstetric age adds 14 days
      const gestWeeks = Math.floor(gestDays / 7);
      const remDays = gestDays % 7;

      let trimester = 1;
      if (gestWeeks >= 14 && gestWeeks < 28) trimester = 2;
      else if (gestWeeks >= 28) trimester = 3;

      return {
        method: 'CONCEPTION',
        edd: edd.toISOString().split('T')[0],
        gestationalDays: gestDays,
        gestationalWeeks: gestWeeks,
        gestationalDaysRemainder: remDays,
        trimester
      };
    },

    calculateByIVF(transferDateStr, embryoAgeDays = 5) {
      const tDate = new Date(transferDateStr);
      const embAge = Number(embryoAgeDays);
      if (isNaN(tDate.getTime()) || (embAge !== 3 && embAge !== 5)) return null;

      // Day 3: +263 days; Day 5: +261 days
      const addDays = embAge === 3 ? 263 : 261;
      const edd = new Date(tDate.getTime() + addDays * 24 * 60 * 60 * 1000);

      const now = new Date();
      const diffMs = now.getTime() - tDate.getTime();
      const daysSinceTransfer = Math.max(0, Math.floor(diffMs / (24 * 60 * 60 * 1000)));
      const gestDays = daysSinceTransfer + (embAge === 3 ? 17 : 19);
      const gestWeeks = Math.floor(gestDays / 7);
      const remDays = gestDays % 7;

      let trimester = 1;
      if (gestWeeks >= 14 && gestWeeks < 28) trimester = 2;
      else if (gestWeeks >= 28) trimester = 3;

      return {
        method: 'IVF',
        embryoAgeDays: embAge,
        edd: edd.toISOString().split('T')[0],
        gestationalDays: gestDays,
        gestationalWeeks: gestWeeks,
        gestationalDaysRemainder: remDays,
        trimester
      };
    }
  },

  // 22. Retirement Savings & Planning Calculator
  retirement: {
    calculate(currentAge, retirementAge, currentSavings, monthlyContribution, annualReturnPct, inflationPct = 2.5) {
      const cAge = Number(currentAge);
      const rAge = Number(retirementAge);
      const savings = Number(currentSavings);
      const pmt = Number(monthlyContribution);
      const rNominal = Number(annualReturnPct);
      const infl = Number(inflationPct);

      if (isNaN(cAge) || isNaN(rAge) || isNaN(savings) || isNaN(pmt) || isNaN(rNominal) || isNaN(infl)) return null;
      if (cAge < 16 || rAge <= cAge || rAge > 100 || savings < 0 || pmt < 0 || rNominal < 0) return null;

      const years = rAge - cAge;
      const months = years * 12;
      const monthlyRate = (rNominal / 100) / 12;

      // Future value of lump sum
      let fvSavings = savings * Math.pow(1 + monthlyRate, months);
      // Future value of monthly contributions
      let fvContributions = 0;
      if (monthlyRate > 0) {
        fvContributions = pmt * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate);
      } else {
        fvContributions = pmt * months;
      }

      const totalNominal = fvSavings + fvContributions;
      // Real inflation-adjusted purchasing power
      const realDiscountFactor = Math.pow(1 + infl / 100, years);
      const totalReal = totalNominal / realDiscountFactor;

      // 4% safe withdrawal rule benchmark (annual & monthly)
      const annualDrawdown4Pct = totalNominal * 0.04;
      const monthlyDrawdown4Pct = annualDrawdown4Pct / 12;

      return {
        yearsToRetire: years,
        totalNominalBalance: Math.round(totalNominal),
        totalRealPurchasingPower: Math.round(totalReal),
        totalContributions: Math.round(savings + pmt * months),
        totalInterestEarned: Math.round(totalNominal - (savings + pmt * months)),
        annualDrawdown4Pct: Math.round(annualDrawdown4Pct),
        monthlyDrawdown4Pct: Math.round(monthlyDrawdown4Pct)
      };
    }
  },

  // 23. Ovulation & Fertile Window Calculator
  ovulation: {
    calculate(lmpDateStr, cycleLengthDays = 28, lutealPhaseDays = 14) {
      const lmp = new Date(lmpDateStr);
      const cycleDays = Number(cycleLengthDays);
      const lutealDays = Number(lutealPhaseDays);

      if (isNaN(lmp.getTime()) || isNaN(cycleDays) || isNaN(lutealDays)) return null;
      if (cycleDays < 21 || cycleDays > 45 || lutealDays < 10 || lutealDays > 16) return null;

      // Next period date = LMP + cycleDays
      const nextPeriod = new Date(lmp.getTime() + cycleDays * 24 * 60 * 60 * 1000);
      // Ovulation date = nextPeriod - lutealDays
      const ovulationDate = new Date(nextPeriod.getTime() - lutealDays * 24 * 60 * 60 * 1000);

      // Fertile window: 5 days before ovulation through ovulation day (6 days total)
      const fertileStart = new Date(ovulationDate.getTime() - 5 * 24 * 60 * 60 * 1000);
      const fertileEnd = new Date(ovulationDate.getTime());

      // Peak fertility: 1 day before ovulation and ovulation day
      const peakStart = new Date(ovulationDate.getTime() - 1 * 24 * 60 * 60 * 1000);

      return {
        ovulationDate: ovulationDate.toISOString().split('T')[0],
        fertileWindowStart: fertileStart.toISOString().split('T')[0],
        fertileWindowEnd: fertileEnd.toISOString().split('T')[0],
        peakStart: peakStart.toISOString().split('T')[0],
        nextPeriodDate: nextPeriod.toISOString().split('T')[0]
      };
    }
  },

  // 24. Tip & Gratuity Calculator
  tip: {
    calculate(billAmount, tipPercentage, numPeople = 1) {
      const bill = Number(billAmount);
      const tipPct = Number(tipPercentage);
      const people = Number(numPeople);

      if (isNaN(bill) || isNaN(tipPct) || isNaN(people)) return null;
      if (bill < 0 || tipPct < 0 || people < 1 || !Number.isInteger(people)) return null;

      const totalTip = (bill * tipPct) / 100;
      const totalBill = bill + totalTip;
      const tipPerPerson = totalTip / people;
      const totalPerPerson = totalBill / people;

      return {
        billAmount: bill,
        tipPercentage: tipPct,
        totalTip: Math.round(totalTip * 100) / 100,
        totalBill: Math.round(totalBill * 100) / 100,
        numPeople: people,
        tipPerPerson: Math.round(tipPerPerson * 100) / 100,
        totalPerPerson: Math.round(totalPerPerson * 100) / 100
      };
    }
  },

  // 25. Commercial Sales Tax & VAT Calculator (Two-Way Solver)
  salesTax: {
    addTax(amount, taxRatePct) {
      const amt = Number(amount);
      const rate = Number(taxRatePct);
      if (isNaN(amt) || isNaN(rate) || amt < 0 || rate < 0) return null;

      const taxAmount = (amt * rate) / 100;
      const total = amt + taxAmount;
      return {
        mode: 'ADD_TAX',
        netAmount: Math.round(amt * 100) / 100,
        taxRatePct: rate,
        taxAmount: Math.round(taxAmount * 100) / 100,
        grossTotal: Math.round(total * 100) / 100
      };
    },

    extractTax(grossAmount, taxRatePct) {
      const gross = Number(grossAmount);
      const rate = Number(taxRatePct);
      if (isNaN(gross) || isNaN(rate) || gross < 0 || rate < 0) return null;

      const netAmount = gross / (1 + rate / 100);
      const taxAmount = gross - netAmount;
      return {
        mode: 'EXTRACT_TAX',
        grossTotal: Math.round(gross * 100) / 100,
        taxRatePct: rate,
        netAmount: Math.round(netAmount * 100) / 100,
        taxAmount: Math.round(taxAmount * 100) / 100
      };
    }
  },

  // 26. Pythagorean Theorem Calculator
  pythagoras: {
    calculateHypotenuse(legA, legB) {
      const a = Number(legA);
      const b = Number(legB);
      if (isNaN(a) || isNaN(b) || a <= 0 || b <= 0) return null;

      const c = Math.sqrt(a * a + b * b);
      const area = 0.5 * a * b;
      const perimeter = a + b + c;
      const angleADeg = (Math.atan(a / b) * 180) / Math.PI;
      const angleBDeg = 90 - angleADeg;

      return {
        missingSide: 'c',
        legA: a,
        legB: b,
        hypotenuseC: Math.round(c * 1000) / 1000,
        area: Math.round(area * 1000) / 1000,
        perimeter: Math.round(perimeter * 1000) / 1000,
        angleADeg: Math.round(angleADeg * 10) / 10,
        angleBDeg: Math.round(angleBDeg * 10) / 10
      };
    },

    calculateLeg(legKnown, hypotenuseC) {
      const leg = Number(legKnown);
      const c = Number(hypotenuseC);
      if (isNaN(leg) || isNaN(c) || leg <= 0 || c <= 0) return null;
      if (leg >= c) return { error: 'LEG_CANNOT_EXCEED_HYPOTENUSE' };

      const otherLeg = Math.sqrt(c * c - leg * leg);
      const area = 0.5 * leg * otherLeg;
      const perimeter = leg + otherLeg + c;

      return {
        missingSide: 'leg',
        knownLeg: leg,
        hypotenuseC: c,
        calculatedLeg: Math.round(otherLeg * 1000) / 1000,
        area: Math.round(area * 1000) / 1000,
        perimeter: Math.round(perimeter * 1000) / 1000
      };
    }
  },

  // 27. Mathematical Ratio & Proportion Calculator
  ratio: {
    gcd(a, b) {
      a = Math.abs(Math.round(a));
      b = Math.abs(Math.round(b));
      while (b) {
        const t = b;
        b = a % b;
        a = t;
      }
      return a;
    },

    simplify(valA, valB) {
      const a = Number(valA);
      const b = Number(valB);
      if (isNaN(a) || isNaN(b) || a <= 0 || b <= 0) return null;

      // Handle integers or scale decimals
      let scale = 1;
      while (!Number.isInteger(a * scale) || !Number.isInteger(b * scale)) {
        scale *= 10;
        if (scale > 10000) break;
      }
      const intA = Math.round(a * scale);
      const intB = Math.round(b * scale);
      const div = this.gcd(intA, intB);

      return {
        originalA: a,
        originalB: b,
        simplifiedA: intA / div,
        simplifiedB: intB / div,
        decimalValue: a / b
      };
    },

    solveProportion(valA, valB, valC) {
      // Solves A : B = C : X -> X = (B * C) / A
      const a = Number(valA);
      const b = Number(valB);
      const c = Number(valC);
      if (isNaN(a) || isNaN(b) || isNaN(c) || a === 0) return null;

      const x = (b * c) / a;
      return {
        a, b, c,
        x: Math.round(x * 10000) / 10000
      };
    }
  },

  // 28. Integer Factor & Prime Factorization Calculator
  factor: {
    calculate(number) {
      const n = Number(number);
      if (isNaN(n) || !Number.isInteger(n) || n <= 0 || n > 1000000000) return null;

      const factors = [];
      const factorPairs = [];
      const sqrt = Math.floor(Math.sqrt(n));

      for (let i = 1; i <= sqrt; i++) {
        if (n % i === 0) {
          factors.push(i);
          factorPairs.push([i, n / i]);
          if (i !== n / i) {
            factors.push(n / i);
          }
        }
      }
      factors.sort((a, b) => a - b);

      // Prime factorization
      let temp = n;
      const primeFactors = [];
      let d = 2;
      while (d * d <= temp) {
        while (temp % d === 0) {
          primeFactors.push(d);
          temp = temp / d;
        }
        d++;
      }
      if (temp > 1) {
        primeFactors.push(temp);
      }

      return {
        number: n,
        count: factors.length,
        factors,
        factorPairs,
        primeFactors,
        isPrime: factors.length === 2
      };
    }
  },

  // 29. Running Pace & Race Splits Calculator
  pace: {
    // Distance in km or miles, time in seconds
    calculatePace(distanceVal, distanceUnit, totalHours, totalMinutes, totalSeconds) {
      const d = Number(distanceVal);
      const h = Number(totalHours) || 0;
      const m = Number(totalMinutes) || 0;
      const s = Number(totalSeconds) || 0;

      if (isNaN(d) || d <= 0) return null;
      const totalSec = h * 3600 + m * 60 + s;
      if (totalSec <= 0) return null;

      // Distance converted to both km and miles
      const distKm = distanceUnit === 'miles' ? d * 1.609344 : d;
      const distMiles = distanceUnit === 'miles' ? d : d / 1.609344;

      const secPerKm = totalSec / distKm;
      const secPerMile = totalSec / distMiles;

      const paceKmMin = Math.floor(secPerKm / 60);
      const paceKmSec = Math.round(secPerKm % 60);

      const paceMileMin = Math.floor(secPerMile / 60);
      const paceMileSec = Math.round(secPerMile % 60);

      const speedKmh = (distKm / totalSec) * 3600;
      const speedMph = (distMiles / totalSec) * 3600;

      return {
        distanceKm: Math.round(distKm * 100) / 100,
        distanceMiles: Math.round(distMiles * 100) / 100,
        totalSeconds: totalSec,
        pacePerKmFormatted: paceKmMin + ':' + (paceKmSec < 10 ? '0' : '') + paceKmSec,
        pacePerMileFormatted: paceMileMin + ':' + (paceMileSec < 10 ? '0' : '') + paceMileSec,
        speedKmh: Math.round(speedKmh * 100) / 100,
        speedMph: Math.round(speedMph * 100) / 100
      };
    }
  },

  // 30. Single-Course Weighted Grade Calculator
  grade: {
    calculateWeightedGrade(items, targetFinalPct = null, finalWeightPct = null) {
      if (!Array.isArray(items) || items.length === 0) return null;

      let totalWeight = 0;
      let weightedSum = 0;

      for (const item of items) {
        const grade = Number(item.grade);
        const weight = Number(item.weight);
        if (isNaN(grade) || isNaN(weight) || grade < 0 || weight < 0) return null;
        weightedSum += grade * weight;
        totalWeight += weight;
      }

      if (totalWeight <= 0) return null;
      const currentGrade = weightedSum / totalWeight;

      let requiredFinalScore = null;
      if (targetFinalPct !== null && finalWeightPct !== null) {
        const target = Number(targetFinalPct);
        const wFinal = Number(finalWeightPct);
        if (!isNaN(target) && !isNaN(wFinal) && wFinal > 0 && wFinal <= 100) {
          // Final exam required score = [Target - CurrentGrade * (1 - wFinal/100)] / (wFinal/100)
          const wFrac = wFinal / 100;
          const currentFrac = 1 - wFrac;
          requiredFinalScore = (target - (currentGrade * currentFrac)) / wFrac;
        }
      }

      return {
        currentGrade: Math.round(currentGrade * 100) / 100,
        totalWeight,
        requiredFinalScore: requiredFinalScore !== null ? Math.round(requiredFinalScore * 100) / 100 : null
      };
    }
  },

  // 31. Investment Calculator
  investment: {
    calculate(initialAmount, contribution, contribFreq = 'monthly', years, annualReturnPct, timing = 'end', annualFeePct = 0) {
      const p = Number(initialAmount);
      const c = Number(contribution);
      const y = Number(years);
      const r = Number(annualReturnPct) / 100;
      const fee = Number(annualFeePct) / 100;
      const netAnnualRate = Math.max(-1, r - fee);

      if (isNaN(p) || isNaN(c) || isNaN(y) || isNaN(r) || p < 0 || c < 0 || y <= 0 || y > 100) {
        return null;
      }

      let periodsPerYear = 12;
      if (contribFreq === 'annual') periodsPerYear = 1;
      else if (contribFreq === 'semi-annual') periodsPerYear = 2;
      else if (contribFreq === 'quarterly') periodsPerYear = 4;
      else if (contribFreq === 'weekly') periodsPerYear = 52;
      else if (contribFreq === 'bi-weekly') periodsPerYear = 26;

      const totalPeriods = Math.round(y * periodsPerYear);
      const ratePerPeriod = netAnnualRate / periodsPerYear;

      let balance = p;
      let totalContributed = p;
      const schedule = [];

      for (let i = 1; i <= totalPeriods; i++) {
        if (timing === 'beginning') {
          balance += c;
          totalContributed += c;
          const interest = balance * ratePerPeriod;
          balance += interest;
        } else {
          const interest = balance * ratePerPeriod;
          balance += interest + c;
          totalContributed += c;
        }

        if (i % periodsPerYear === 0 || i === totalPeriods) {
          const yr = Math.ceil(i / periodsPerYear);
          schedule.push({
            year: yr,
            contributions: Math.round(totalContributed),
            futureValue: Math.round(balance),
            totalInterest: Math.round(balance - totalContributed)
          });
        }
      }

      const totalInterest = balance - totalContributed;

      return {
        initialInvestment: p,
        totalContributions: Math.round(totalContributed),
        periodicContribution: c,
        futureValue: Math.round(balance * 100) / 100,
        totalInterest: Math.round(totalInterest * 100) / 100,
        interestToPrincipalRatio: totalContributed > 0 ? Number((totalInterest / totalContributed).toFixed(2)) : 0,
        schedule
      };
    }
  },

  // 32. Amortization Calculator
  amortization: {
    calculate(principal, annualRatePct, termYears, paymentFreq = 'monthly', extraPayment = 0) {
      const p = Number(principal);
      const r = Number(annualRatePct) / 100;
      const y = Number(termYears);
      const extra = Number(extraPayment) || 0;

      if (isNaN(p) || isNaN(r) || isNaN(y) || p <= 0 || y <= 0 || r < 0) {
        return null;
      }

      let nPerYear = 12;
      if (paymentFreq === 'bi-weekly') nPerYear = 26;
      else if (paymentFreq === 'weekly') nPerYear = 52;
      else if (paymentFreq === 'quarterly') nPerYear = 4;
      else if (paymentFreq === 'annual') nPerYear = 1;

      const totalPayments = Math.round(y * nPerYear);
      const ratePerPeriod = r / nPerYear;

      let regularPayment = 0;
      if (ratePerPeriod === 0) {
        regularPayment = p / totalPayments;
      } else {
        regularPayment = (p * ratePerPeriod * Math.pow(1 + ratePerPeriod, totalPayments)) / (Math.pow(1 + ratePerPeriod, totalPayments) - 1);
      }

      let balance = p;
      let totalInterest = 0;
      let actualPaymentsCount = 0;
      const schedule = [];

      for (let i = 1; i <= totalPayments; i++) {
        if (balance <= 0) break;

        const interestPayment = balance * ratePerPeriod;
        let principalPayment = (regularPayment - interestPayment) + extra;

        if (principalPayment + interestPayment > balance + interestPayment) {
          principalPayment = balance;
        }

        balance -= principalPayment;
        if (balance < 0.005) balance = 0;

        totalInterest += interestPayment;
        actualPaymentsCount++;

        schedule.push({
          period: i,
          payment: Number((principalPayment + interestPayment).toFixed(2)),
          principalPaid: Number(principalPayment.toFixed(2)),
          interestPaid: Number(interestPayment.toFixed(2)),
          remainingBalance: Number(balance.toFixed(2))
        });
      }

      const totalRepaid = p + totalInterest;

      return {
        principal: p,
        regularPayment: Number(regularPayment.toFixed(2)),
        totalPaymentsScheduled: totalPayments,
        actualPaymentsMade: actualPaymentsCount,
        totalInterest: Number(totalInterest.toFixed(2)),
        totalRepaid: Number(totalRepaid.toFixed(2)),
        schedule
      };
    }
  },

  // 33. Inflation Calculator
  inflation: {
    calculate(startingAmount, startYear, endYear, userRatePct = 3.0) {
      const amt = Number(startingAmount);
      const sY = parseInt(startYear, 10);
      const eY = parseInt(endYear, 10);
      const r = Number(userRatePct) / 100;

      if (isNaN(amt) || isNaN(sY) || isNaN(eY) || isNaN(r) || amt <= 0 || sY <= 0 || eY <= 0) {
        return null;
      }

      const yearsElapsed = Math.abs(eY - sY);
      const isForward = eY >= sY;

      const cumulativeInflationFactor = Math.pow(1 + r, yearsElapsed);
      const cumulativeRatePct = (cumulativeInflationFactor - 1) * 100;

      let futureEquivalent = 0;
      let purchasingPower = 0;

      if (isForward) {
        futureEquivalent = amt * cumulativeInflationFactor;
        purchasingPower = cumulativeInflationFactor > 0 ? amt / cumulativeInflationFactor : 0;
      } else {
        futureEquivalent = cumulativeInflationFactor > 0 ? amt / cumulativeInflationFactor : 0;
        purchasingPower = amt * cumulativeInflationFactor;
      }

      return {
        startingAmount: amt,
        startYear: sY,
        endYear: eY,
        yearsElapsed,
        annualRatePct: userRatePct,
        cumulativeRatePct: Number(cumulativeRatePct.toFixed(2)),
        futureEquivalent: Number(futureEquivalent.toFixed(2)),
        purchasingPower: Number(purchasingPower.toFixed(2)),
        isForward
      };
    }
  },

  // 34. Time Calculator
  time: {
    parseTime(h = 0, m = 0, s = 0) {
      return (Number(h) || 0) * 3600 + (Number(m) || 0) * 60 + (Number(s) || 0);
    },
    formatSeconds(totalSec) {
      const isNeg = totalSec < 0;
      const absSec = Math.abs(totalSec);
      const hours = Math.floor(absSec / 3600);
      const minutes = Math.floor((absSec % 3600) / 60);
      const seconds = Math.round(absSec % 60);

      const sign = isNeg ? '-' : '';
      const pad = (n) => (n < 10 ? '0' + n : '' + n);
      return {
        isNegative: isNeg,
        hours,
        minutes,
        seconds,
        formatted: sign + hours + 'h ' + pad(minutes) + 'm ' + pad(seconds) + 's',
        digital: sign + hours + ':' + pad(minutes) + ':' + pad(seconds),
        totalSeconds: totalSec,
        decimalHours: Number((totalSec / 3600).toFixed(4)),
        decimalDays: Number((totalSec / 86400).toFixed(4))
      };
    },
    addTimes(timesList) {
      if (!Array.isArray(timesList) || timesList.length === 0) return null;
      let totalSec = 0;
      for (const t of timesList) {
        const sec = this.parseTime(t.h, t.m, t.s);
        if (t.op === '-') totalSec -= sec;
        else totalSec += sec;
      }
      return this.formatSeconds(totalSec);
    }
  },

  // 35. Salary to Hourly Calculator
  salaryToHourly: {
    calculate(wageAmount, inputFrequency = 'annual', hoursPerWeek = 40, weeksPerYear = 52, paidHolidays = 0, paidVacationDays = 0, overtimeHours = 0, overtimeMultiplier = 1.5) {
      const amount = Number(wageAmount);
      const hpw = Number(hoursPerWeek);
      const wpy = Number(weeksPerYear);
      const otH = Number(overtimeHours) || 0;
      const otMult = Number(overtimeMultiplier) || 1.5;

      if (isNaN(amount) || isNaN(hpw) || isNaN(wpy) || amount <= 0 || hpw <= 0 || wpy <= 0 || wpy > 52) {
        return null;
      }

      let annualizedSalary = 0;
      if (inputFrequency === 'annual') annualizedSalary = amount;
      else if (inputFrequency === 'monthly') annualizedSalary = amount * 12;
      else if (inputFrequency === 'bi-weekly') annualizedSalary = amount * 26;
      else if (inputFrequency === 'weekly') annualizedSalary = amount * wpy;
      else if (inputFrequency === 'daily') annualizedSalary = amount * (hpw / 8) * wpy;
      else if (inputFrequency === 'hourly') annualizedSalary = amount * hpw * wpy;

      const totalStandardAnnualHours = hpw * wpy;
      const baseHourlyRate = annualizedSalary / totalStandardAnnualHours;

      const dailyEquivalent = baseHourlyRate * (hpw / 5);
      const weeklyEquivalent = baseHourlyRate * hpw;
      const biWeeklyEquivalent = weeklyEquivalent * 2;
      const monthlyEquivalent = annualizedSalary / 12;

      const overtimeHourlyRate = baseHourlyRate * otMult;
      const annualOvertimeEarnings = otH * overtimeHourlyRate * wpy;
      const totalCompensationWithOvertime = annualizedSalary + annualOvertimeEarnings;

      return {
        annualizedSalary: Number(annualizedSalary.toFixed(2)),
        hourlyRate: Number(baseHourlyRate.toFixed(2)),
        dailyEquivalent: Number(dailyEquivalent.toFixed(2)),
        weeklyEquivalent: Number(weeklyEquivalent.toFixed(2)),
        biWeeklyEquivalent: Number(biWeeklyEquivalent.toFixed(2)),
        monthlyEquivalent: Number(monthlyEquivalent.toFixed(2)),
        standardAnnualHours: totalStandardAnnualHours,
        overtime: {
          overtimeHoursPerWeek: otH,
          overtimeHourlyRate: Number(overtimeHourlyRate.toFixed(2)),
          annualOvertimeEarnings: Number(annualOvertimeEarnings.toFixed(2)),
          totalEarnings: Number(totalCompensationWithOvertime.toFixed(2))
        }
      };
    }
  },

  // 36. GCF & LCM Calculator
  gcfLcm: {
    gcdTwo(a, b) {
      a = Math.abs(Math.round(a));
      b = Math.abs(Math.round(b));
      while (b) {
        const t = b;
        b = a % b;
        a = t;
      }
      return a;
    },
    lcmTwo(a, b) {
      a = Math.abs(Math.round(a));
      b = Math.abs(Math.round(b));
      if (a === 0 || b === 0) return 0;
      return Math.abs((a * b) / this.gcdTwo(a, b));
    },
    getPrimeFactors(num) {
      let n = Math.abs(Math.round(num));
      const factors = [];
      if (n <= 1) return factors;
      while (n % 2 === 0) {
        factors.push(2);
        n /= 2;
      }
      for (let d = 3; d * d <= n; d += 2) {
        while (n % d === 0) {
          factors.push(d);
          n /= d;
        }
      }
      if (n > 1) factors.push(n);
      return factors;
    },
    calculate(integersList) {
      if (!Array.isArray(integersList) || integersList.length < 2) return null;
      const cleanList = integersList.map(n => Math.round(Number(n))).filter(n => !isNaN(n));
      if (cleanList.length < 2) return null;

      const allZeros = cleanList.every(n => n === 0);
      if (allZeros) {
        return {
          numbers: cleanList,
          gcf: 0,
          lcm: 0,
          allZeros: true,
          primeFactorization: {},
          steps: ['All input integers are 0. GCF and LCM are both defined as 0.']
        };
      }

      let gcf = Math.abs(cleanList[0]);
      for (let i = 1; i < cleanList.length; i++) {
        gcf = this.gcdTwo(gcf, cleanList[i]);
      }

      let lcm = Math.abs(cleanList[0]);
      for (let i = 1; i < cleanList.length; i++) {
        lcm = this.lcmTwo(lcm, cleanList[i]);
      }

      const primeMap = {};
      cleanList.forEach(num => {
        primeMap[num] = this.getPrimeFactors(num);
      });

      return {
        numbers: cleanList,
        gcf,
        lcm,
        allZeros: false,
        primeFactorization: primeMap,
        steps: [
          'Input numbers: ' + cleanList.join(', '),
          'Greatest Common Factor (GCF / GCD): ' + gcf,
          'Least Common Multiple (LCM): ' + lcm
        ]
      };
    }
  },


  // =========================================================================
  // BATCH 8.6: SUPER SIX HIGH-VALUE CALCULATION ENGINES & EXPANSIONS
  // =========================================================================

  margin: {
    calculate({ cost, revenue, marginPct, markupPct, operatingExpenses = 0, mode = 'from_cost_revenue' }) {
      const c = Number(cost);
      const r = Number(revenue);
      const mMargin = Number(marginPct);
      const mMarkup = Number(markupPct);
      const opex = Number(operatingExpenses) || 0;

      if (mode === 'from_cost_revenue') {
        if (isNaN(c) || isNaN(r) || c < 0 || r <= 0) return { error: 'INVALID_INPUT' };
        const grossProfit = r - c;
        const grossMargin = (grossProfit / r) * 100;
        const markup = c > 0 ? (grossProfit / c) * 100 : (grossProfit >= 0 ? Infinity : -Infinity);
        const netProfit = grossProfit - opex;
        const netMargin = (netProfit / r) * 100;
        return {
          cost: c,
          revenue: r,
          grossProfit: Number(grossProfit.toFixed(2)),
          grossMarginPct: Number(grossMargin.toFixed(2)),
          markupPct: isFinite(markup) ? Number(markup.toFixed(2)) : markup,
          operatingExpenses: opex,
          netProfit: Number(netProfit.toFixed(2)),
          netMarginPct: Number(netMargin.toFixed(2))
        };
      } else if (mode === 'from_cost_margin') {
        if (isNaN(c) || isNaN(mMargin) || c < 0 || mMargin >= 100 || mMargin < -1000) return { error: 'INVALID_INPUT' };
        const rev = c / (1 - mMargin / 100);
        const grossProfit = rev - c;
        const markup = c > 0 ? (grossProfit / c) * 100 : (grossProfit >= 0 ? Infinity : -Infinity);
        const netProfit = grossProfit - opex;
        const netMargin = rev > 0 ? (netProfit / rev) * 100 : 0;
        return {
          cost: c,
          revenue: Number(rev.toFixed(2)),
          grossProfit: Number(grossProfit.toFixed(2)),
          grossMarginPct: Number(mMargin.toFixed(2)),
          markupPct: isFinite(markup) ? Number(markup.toFixed(2)) : markup,
          operatingExpenses: opex,
          netProfit: Number(netProfit.toFixed(2)),
          netMarginPct: Number(netMargin.toFixed(2))
        };
      } else if (mode === 'from_cost_markup') {
        if (isNaN(c) || isNaN(mMarkup) || c < 0 || mMarkup < -100) return { error: 'INVALID_INPUT' };
        const rev = c * (1 + mMarkup / 100);
        const grossProfit = rev - c;
        const grossMargin = rev > 0 ? (grossProfit / rev) * 100 : 0;
        const netProfit = grossProfit - opex;
        const netMargin = rev > 0 ? (netProfit / rev) * 100 : 0;
        return {
          cost: c,
          revenue: Number(rev.toFixed(2)),
          grossProfit: Number(grossProfit.toFixed(2)),
          grossMarginPct: Number(grossMargin.toFixed(2)),
          markupPct: Number(mMarkup.toFixed(2)),
          operatingExpenses: opex,
          netProfit: Number(netProfit.toFixed(2)),
          netMarginPct: Number(netMargin.toFixed(2))
        };
      }
      return { error: 'UNKNOWN_MODE' };
    }
  },

  simpleInterest: {
    calculate({ principal, ratePct, time, timeUnit = 'years', solveFor = 'interest' }) {
      const p = Number(principal);
      const r = Number(ratePct);
      const tRaw = Number(time);
      const t = timeUnit === 'months' ? tRaw / 12 : (timeUnit === 'days' ? tRaw / 365 : tRaw);

      if (solveFor === 'interest') {
        if (isNaN(p) || isNaN(r) || isNaN(t) || p < 0 || r < 0 || t < 0) return { error: 'INVALID_INPUT' };
        const interest = p * (r / 100) * t;
        const totalAmount = p + interest;
        return {
          principal: p,
          ratePct: r,
          timeYears: Number(t.toFixed(4)),
          interest: Number(interest.toFixed(2)),
          totalAmount: Number(totalAmount.toFixed(2))
        };
      } else if (solveFor === 'principal') {
        const i = Number(principal);
        if (isNaN(i) || isNaN(r) || isNaN(t) || i < 0 || r <= 0 || t <= 0) return { error: 'INVALID_INPUT' };
        const calcP = i / ((r / 100) * t);
        return {
          interest: i,
          ratePct: r,
          timeYears: Number(t.toFixed(4)),
          principal: Number(calcP.toFixed(2)),
          totalAmount: Number((calcP + i).toFixed(2))
        };
      } else if (solveFor === 'rate') {
        const i = Number(ratePct);
        if (isNaN(i) || isNaN(p) || isNaN(t) || i < 0 || p <= 0 || t <= 0) return { error: 'INVALID_INPUT' };
        const calcR = (i / (p * t)) * 100;
        return {
          interest: i,
          principal: p,
          timeYears: Number(t.toFixed(4)),
          ratePct: Number(calcR.toFixed(2)),
          totalAmount: Number((p + i).toFixed(2))
        };
      } else if (solveFor === 'time') {
        const i = Number(time);
        if (isNaN(i) || isNaN(p) || isNaN(r) || i < 0 || p <= 0 || r <= 0) return { error: 'INVALID_INPUT' };
        const calcT = i / (p * (r / 100));
        return {
          interest: i,
          principal: p,
          ratePct: r,
          timeYears: Number(calcT.toFixed(4)),
          timeMonths: Number((calcT * 12).toFixed(2)),
          totalAmount: Number((p + i).toFixed(2))
        };
      }
      return { error: 'UNKNOWN_SOLVE_FOR' };
    }
  },

  daysBetweenDates: {
    calculate({ startDate, endDate, inclusive = false, excludeWeekends = false, holidays = [] }) {
      if (!startDate || !endDate) return { error: 'MISSING_DATE' };
      const d1 = new Date(startDate + 'T00:00:00');
      const d2 = new Date(endDate + 'T00:00:00');
      if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return { error: 'INVALID_DATE' };

      const isReversed = d2 < d1;
      const start = isReversed ? d2 : d1;
      const end = isReversed ? d1 : d2;

      const MS_PER_DAY = 86400000;
      let totalDays = Math.round((end.getTime() - start.getTime()) / MS_PER_DAY);
      if (inclusive) totalDays += 1;

      const holidaySet = new Set(holidays.map(h => {
        const d = new Date(h + 'T00:00:00');
        return isNaN(d.getTime()) ? '' : d.toISOString().split('T')[0];
      }).filter(Boolean));

      let businessDays = 0;
      let weekendDays = 0;
      let holidayCount = 0;

      const cur = new Date(start.getTime());
      const last = new Date(end.getTime());
      if (!inclusive) {
        last.setDate(last.getDate() - 1);
      }

      while (cur <= last) {
        const dayOfWeek = cur.getDay();
        const isWeekend = (dayOfWeek === 0 || dayOfWeek === 6);
        const iso = cur.toISOString().split('T')[0];
        const isHoliday = holidaySet.has(iso);

        if (isWeekend) {
          weekendDays++;
        } else if (isHoliday) {
          holidayCount++;
        } else {
          businessDays++;
        }
        cur.setDate(cur.getDate() + 1);
      }

      const weeks = Math.floor(totalDays / 7);
      const remDays = totalDays % 7;

      return {
        isReversed,
        startDate: start.toISOString().split('T')[0],
        endDate: end.toISOString().split('T')[0],
        totalDays,
        weeks,
        remainingDays: remDays,
        businessDays,
        weekendDays,
        holidayCount,
        inclusive
      };
    }
  },

  standardDeviation: {
    calculate(dataset) {
      if (!Array.isArray(dataset)) return { error: 'INVALID_DATASET' };
      const clean = dataset.map(Number).filter(n => !isNaN(n) && isFinite(n));
      const n = clean.length;
      if (n === 0) return { error: 'EMPTY_DATASET' };

      const sum = clean.reduce((acc, v) => acc + v, 0);
      const mean = sum / n;

      const deviations = clean.map(x => {
        const diff = x - mean;
        return {
          x,
          deviation: Number(diff.toFixed(4)),
          squaredDeviation: Number((diff * diff).toFixed(4))
        };
      });

      const sumSquaredDiffs = clean.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0);

      const popVariance = sumSquaredDiffs / n;
      const popSD = Math.sqrt(popVariance);

      const sampleVariance = n > 1 ? sumSquaredDiffs / (n - 1) : null;
      const sampleSD = sampleVariance !== null ? Math.sqrt(sampleVariance) : null;

      return {
        count: n,
        sum: Number(sum.toFixed(4)),
        mean: Number(mean.toFixed(4)),
        sumOfSquaredDeviations: Number(sumSquaredDiffs.toFixed(4)),
        populationVariance: Number(popVariance.toFixed(4)),
        populationSD: Number(popSD.toFixed(4)),
        sampleVariance: sampleVariance !== null ? Number(sampleVariance.toFixed(4)) : 'N/A (n=1)',
        sampleSD: sampleSD !== null ? Number(sampleSD.toFixed(4)) : 'N/A (n=1)',
        deviations
      };
    }
  },

  slope: {
    calculate(x1, y1, x2, y2) {
      const pX1 = Number(x1);
      const pY1 = Number(y1);
      const pX2 = Number(x2);
      const pY2 = Number(y2);

      if (isNaN(pX1) || isNaN(pY1) || isNaN(pX2) || isNaN(pY2)) {
        return { error: 'INVALID_COORDINATES' };
      }

      const dx = pX2 - pX1;
      const dy = pY2 - pY1;

      if (dx === 0 && dy === 0) {
        return { error: 'COINCIDENT_POINTS' };
      }

      if (dx === 0) {
        return {
          isVertical: true,
          slope: null,
          slopeText: 'Undefined (Vertical Line)',
          dx: 0,
          dy,
          equation: 'x = ' + pX1,
          angleDeg: 90,
          parallelSlope: null,
          perpendicularSlope: 0
        };
      }

      const m = dy / dx;
      const b = pY1 - m * pX1;
      const angleRad = Math.atan(m);
      const angleDeg = (angleRad * 180) / Math.PI;

      const perpSlope = m === 0 ? null : -1 / m;

      let eq = 'y = ';
      if (m === 0) {
        eq += Number(b.toFixed(4));
      } else {
        eq += (m === 1 ? '' : (m === -1 ? '-' : Number(m.toFixed(4)))) + 'x';
        if (b > 0) eq += ' + ' + Number(b.toFixed(4));
        else if (b < 0) eq += ' - ' + Number(Math.abs(b).toFixed(4));
      }

      return {
        isVertical: false,
        slope: Number(m.toFixed(4)),
        slopeFraction: dy + '/' + dx,
        yIntercept: Number(b.toFixed(4)),
        dx,
        dy,
        equation: eq,
        angleDeg: Number(angleDeg.toFixed(2)),
        parallelSlope: Number(m.toFixed(4)),
        perpendicularSlope: perpSlope !== null ? Number(perpSlope.toFixed(4)) : 'Undefined'
      };
    }
  },

  idealWeight: {
    calculate({ gender = 'male', heightCm }) {
      const cm = Number(heightCm);
      if (isNaN(cm) || cm < 120 || cm > 250) {
        return { error: 'INVALID_HEIGHT', message: 'Height must be between 120 cm and 250 cm.' };
      }

      const totalInches = cm / 2.54;
      const inchesOver5Ft = Math.max(0, totalInches - 60);

      let devineKg, robinsonKg, millerKg, hamwiKg;

      if (gender === 'male') {
        devineKg = 50.0 + 2.3 * inchesOver5Ft;
        robinsonKg = 52.0 + 1.9 * inchesOver5Ft;
        millerKg = 56.2 + 1.41 * inchesOver5Ft;
        hamwiKg = 48.0 + 2.7 * inchesOver5Ft;
      } else {
        devineKg = 45.5 + 2.3 * inchesOver5Ft;
        robinsonKg = 49.0 + 1.7 * inchesOver5Ft;
        millerKg = 53.1 + 1.36 * inchesOver5Ft;
        hamwiKg = 45.5 + 2.2 * inchesOver5Ft;
      }

      const hM = cm / 100;
      const bmiMinKg = 18.5 * (hM * hM);
      const bmiMaxKg = 24.9 * (hM * hM);

      const toLbs = (kg) => Number((kg * 2.20462).toFixed(1));
      const roundKg = (kg) => Number(kg.toFixed(1));

      return {
        gender,
        heightCm: cm,
        heightInches: Number(totalInches.toFixed(1)),
        devine: { kg: roundKg(devineKg), lbs: toLbs(devineKg) },
        robinson: { kg: roundKg(robinsonKg), lbs: toLbs(robinsonKg) },
        miller: { kg: roundKg(millerKg), lbs: toLbs(millerKg) },
        hamwi: { kg: roundKg(hamwiKg), lbs: toLbs(hamwiKg) },
        healthyBmiRange: {
          minKg: roundKg(bmiMinKg),
          maxKg: roundKg(bmiMaxKg),
          minLbs: toLbs(bmiMinKg),
          maxLbs: toLbs(bmiMaxKg)
        }
      };
    }
  },

  timeHours: {
    convertHours(totalHours) {
      const h = Number(totalHours);
      if (isNaN(h) || h < 0) return { error: 'INVALID_HOURS' };
      const days = Math.floor(h / 24);
      const remHours = Math.floor(h % 24);
      const minutes = Math.round((h % 1) * 60);
      const seconds = Math.round(((h * 3600) % 60));
      return {
        inputHours: h,
        days,
        hours: remHours,
        minutes,
        seconds,
        formatted: (days > 0 ? days + 'd ' : '') + remHours + 'h ' + minutes + 'm',
        totalMinutes: Number((h * 60).toFixed(2)),
        totalSeconds: Number((h * 3600).toFixed(0)),
        workDays8h: Number((h / 8).toFixed(2))
      };
    },
    decimalToClock(decimalHours) {
      const h = Number(decimalHours);
      if (isNaN(h) || h < 0) return { error: 'INVALID_DECIMAL' };
      const wholeH = Math.floor(h);
      const remM = Math.round((h - wholeH) * 60);
      return {
        decimalHours: h,
        clockTime: wholeH + ':' + (remM < 10 ? '0' + remM : remM),
        hours: wholeH,
        minutes: remM
      };
    }
  },

  mortgageRefinance: {
    calculate({ currentBalance, currentRatePct, currentRemainingYears, newRatePct, newLoanYears, closingCosts = 0, cashIn = 0 }) {
      const P = Number(currentBalance);
      const r1 = Number(currentRatePct) / 100 / 12;
      const n1 = Number(currentRemainingYears) * 12;
      const r2 = Number(newRatePct) / 100 / 12;
      const n2 = Number(newLoanYears) * 12;
      const fees = Number(closingCosts) || 0;
      const cash = Number(cashIn) || 0;

      if (isNaN(P) || isNaN(r1) || isNaN(n1) || isNaN(r2) || isNaN(n2) || P <= 0 || n1 <= 0 || n2 <= 0) {
        return { error: 'INVALID_INPUT' };
      }

      const currentMonthly = r1 === 0 ? P / n1 : (P * r1 * Math.pow(1 + r1, n1)) / (Math.pow(1 + r1, n1) - 1);
      const newPrincipal = P + fees - cash;
      const newMonthly = r2 === 0 ? newPrincipal / n2 : (newPrincipal * r2 * Math.pow(1 + r2, n2)) / (Math.pow(1 + r2, n2) - 1);

      const monthlySavings = currentMonthly - newMonthly;
      const netClosingCost = fees - cash;
      const breakEvenMonths = monthlySavings > 0 ? (netClosingCost / monthlySavings) : null;

      const totalCurrentRemainingCost = currentMonthly * n1;
      const totalNewCost = (newMonthly * n2) + fees;
      const totalLifetimeSavings = totalCurrentRemainingCost - totalNewCost;

      return {
        currentMonthlyPayment: Number(currentMonthly.toFixed(2)),
        newMonthlyPayment: Number(newMonthly.toFixed(2)),
        monthlySavings: Number(monthlySavings.toFixed(2)),
        isSavingMonthly: monthlySavings > 0,
        netClosingCost,
        breakEvenMonths: breakEvenMonths !== null ? Number(breakEvenMonths.toFixed(1)) : 'Never (or Cost Increase)',
        breakEvenYears: breakEvenMonths !== null ? Number((breakEvenMonths / 12).toFixed(1)) : 'N/A',
        totalCurrentRemainingCost: Number(totalCurrentRemainingCost.toFixed(2)),
        totalNewCost: Number(totalNewCost.toFixed(2)),
        lifetimeSavings: Number(totalLifetimeSavings.toFixed(2))
      };
    }
  },

  vatTax: {
    presets: {
      uk: [
        { name: 'Standard Rate', rate: 20, desc: 'General goods and services' },
        { name: 'Reduced Rate', rate: 5, desc: 'Domestic energy, children car seats' },
        { name: 'Zero Rate', rate: 0, desc: 'Groceries, books, children clothes' }
      ],
      de: [
        { name: 'Regelsteuersatz (Standard)', rate: 19, desc: 'Standard supplies and services' },
        { name: 'Ermäßigter Steuersatz (Reduced)', rate: 7, desc: 'Basic food, books, hotel stays' }
      ],
      es: [
        { name: 'Tipo General (Standard)', rate: 21, desc: 'General merchandise and services' },
        { name: 'Tipo Reducido (Reduced)', rate: 10, desc: 'Foodstuffs, passenger transport' },
        { name: 'Tipo Superreducido (Super-reduced)', rate: 4, desc: 'Staple bread, milk, medicines' }
      ]
    },
    calculate({ amount, ratePct, mode = 'add' }) {
      const amt = Number(amount);
      const rate = Number(ratePct);
      if (isNaN(amt) || isNaN(rate) || amt < 0 || rate < 0) return { error: 'INVALID_INPUT' };

      if (mode === 'add') {
        const vat = (amt * rate) / 100;
        const gross = amt + vat;
        return {
          mode: 'ADD_VAT_EXCLUSIVE_TO_INCLUSIVE',
          netAmount: Number(amt.toFixed(2)),
          vatRatePct: rate,
          vatAmount: Number(vat.toFixed(2)),
          grossTotal: Number(gross.toFixed(2))
        };
      } else {
        const net = amt / (1 + rate / 100);
        const vat = amt - net;
        return {
          mode: 'EXTRACT_VAT_INCLUSIVE_TO_EXCLUSIVE',
          grossTotal: Number(amt.toFixed(2)),
          vatRatePct: rate,
          netAmount: Number(net.toFixed(2)),
          vatAmount: Number(vat.toFixed(2))
        };
      }
    }
  },

};

if (typeof window !== 'undefined') { window.OmniCalcEngines = OmniCalcEngines; }
if (typeof module !== 'undefined' && module.exports) {
  module.exports = OmniCalcEngines;
}
