(function () {
  'use strict';

  const STORAGE_KEY = 'yet_sim_v2';
  const LEGACY_STORAGE_KEY = 'yet_sim_v1';
  const MANWON = 10_000;

  const DEFAULT_STATE = {
    grossSalary: 50_000_000,
    autoPrepaid: true,
    prepaidTax: 0,
    smeReduction: 'none',
    dependents: 1,
    children: 0,
    isNewlyMarried: false,
    autoSocial: true,
    pensionPaid: 0,
    healthEmpPaid: 0,
    cardCreditMan: 1200,
    cardDebitMan: 600,
    cardCultureMan: 0,
    cardMarketMan: 100,
    isHomelessHead: true,
    pensionSavingMan: 0,
    irpMan: 0,
    monthlyRentMan: 0,
    housingSavingsMan: 0,
    jeonseLoanMan: 0,
    mortgageInterestMan: 0,
    insuranceMan: 0,
    medicalMan: 0,
    educationMan: 0,
    donationMan: 0,
    hometownDonationMan: 0,
    checklist: [false, false, false, false]
  };

  const els = {
    grossSalary: document.getElementById('gross-salary'),
    autoPrepaid: document.getElementById('auto-prepaid'),
    prepaidTax: document.getElementById('prepaid-tax'),
    prepaidHint: document.getElementById('prepaid-hint'),
    smeReduction: document.getElementById('sme-reduction'),
    dependents: document.getElementById('dependents'),
    children: document.getElementById('children'),
    isNewlyMarried: document.getElementById('is-newly-married'),
    autoSocial: document.getElementById('auto-social'),
    pensionPaid: document.getElementById('pension-paid'),
    healthEmpPaid: document.getElementById('health-emp-paid'),
    cardCredit: document.getElementById('card-credit'),
    cardDebit: document.getElementById('card-debit'),
    cardCulture: document.getElementById('card-culture'),
    cardMarket: document.getElementById('card-market'),
    isHomelessHead: document.getElementById('is-homeless-head'),
    pensionSaving: document.getElementById('pension-saving'),
    irp: document.getElementById('irp'),
    monthlyRent: document.getElementById('monthly-rent'),
    housingSavings: document.getElementById('housing-savings'),
    jeonseLoan: document.getElementById('jeonse-loan'),
    mortgageInterest: document.getElementById('mortgage-interest'),
    insurance: document.getElementById('insurance'),
    medical: document.getElementById('medical'),
    education: document.getElementById('education'),
    donation: document.getElementById('donation'),
    hometownDonation: document.getElementById('hometown-donation'),
    cardThresholdText: document.getElementById('card-threshold-text'),
    cardProgressFill: document.getElementById('card-progress-fill'),
    cardThresholdStatus: document.getElementById('card-threshold-status'),
    summaryCard: document.getElementById('summary-card'),
    summaryBadge: document.getElementById('summary-badge'),
    summaryAmount: document.getElementById('summary-amount'),
    summarySub: document.getElementById('summary-sub'),
    metricDetermined: document.getElementById('metric-determined'),
    metricPrepaid: document.getElementById('metric-prepaid'),
    metricBracket: document.getElementById('metric-bracket'),
    mobileResultLabel: document.getElementById('mobile-result-label'),
    mobileResultValue: document.getElementById('mobile-result-value'),
    waterfallList: document.getElementById('waterfall-list'),
    tipsList: document.getElementById('tips-list'),
    btnReset: document.getElementById('btn-reset')
  };

  const WON_INPUT_MAP = [
    ['grossSalary', 'grossSalary'],
    ['prepaidTax', 'prepaidTax'],
    ['pensionPaid', 'pensionPaid'],
    ['healthEmpPaid', 'healthEmpPaid']
  ];

  const MAN_INPUT_MAP = [
    ['cardCredit', 'cardCreditMan'],
    ['cardDebit', 'cardDebitMan'],
    ['cardCulture', 'cardCultureMan'],
    ['cardMarket', 'cardMarketMan'],
    ['pensionSaving', 'pensionSavingMan'],
    ['irp', 'irpMan'],
    ['monthlyRent', 'monthlyRentMan'],
    ['housingSavings', 'housingSavingsMan'],
    ['jeonseLoan', 'jeonseLoanMan'],
    ['mortgageInterest', 'mortgageInterestMan'],
    ['insurance', 'insuranceMan'],
    ['medical', 'medicalMan'],
    ['education', 'educationMan'],
    ['donation', 'donationMan'],
    ['hometownDonation', 'hometownDonationMan']
  ];

  const ALL_INPUT_MAP = [...WON_INPUT_MAP, ...MAN_INPUT_MAP];

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return { ...DEFAULT_STATE, ...JSON.parse(raw) };

      const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw);
        return {
          ...DEFAULT_STATE,
          ...legacy,
          grossSalary: (legacy.grossSalaryMan ?? 5000) * MANWON,
          prepaidTax: (legacy.prepaidTaxMan ?? 0) * MANWON,
          pensionPaid: (legacy.pensionPaidMan ?? 0) * MANWON,
          healthEmpPaid: (legacy.healthEmpPaidMan ?? 0) * MANWON
        };
      }
      return { ...DEFAULT_STATE };
    } catch {
      return { ...DEFAULT_STATE };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }

  function parseNum(str) {
    const cleaned = String(str || '').replace(/[^0-9]/g, '');
    return cleaned ? parseInt(cleaned, 10) : 0;
  }

  function formatComma(num) {
    return Math.round(num).toLocaleString('ko-KR');
  }

  function formatWon(won) {
    const abs = Math.abs(Math.round(won));
    return `${abs.toLocaleString('ko-KR')}원`;
  }

  function formatMan(won) {
    return `${Math.round(won / MANWON).toLocaleString('ko-KR')}만원`;
  }

  function syncInputsFromState() {
    for (const [elKey, stateKey] of ALL_INPUT_MAP) {
      els[elKey].value = formatComma(state[stateKey]);
    }
    els.dependents.value = state.dependents;
    els.children.value = state.children;
    els.smeReduction.value = state.smeReduction;
    els.isNewlyMarried.checked = state.isNewlyMarried;
    els.autoPrepaid.checked = state.autoPrepaid;
    els.autoSocial.checked = state.autoSocial;
    els.isHomelessHead.checked = state.isHomelessHead;

    els.prepaidTax.disabled = state.autoPrepaid;
    els.pensionPaid.disabled = state.autoSocial;
    els.healthEmpPaid.disabled = state.autoSocial;

    document.querySelectorAll('.prep-check').forEach((chk) => {
      const idx = parseInt(chk.dataset.checkIdx, 10);
      chk.checked = !!(state.checklist && state.checklist[idx]);
    });

    updatePresetActive();
  }

  function updatePresetActive() {
    document.querySelectorAll('.preset-btn').forEach((btn) => {
      const val = parseInt(btn.dataset.salary, 10);
      btn.classList.toggle('active', val === state.grossSalary);
    });
  }

  function render() {
    const grossSalary = state.grossSalary;

    // 자동 추정 값 UI 반영
    if (state.autoSocial) {
      const est = window.YearEndTaxEngine.estimateSocialInsurance(grossSalary);
      els.pensionPaid.value = formatComma(est.pension);
      els.healthEmpPaid.value = formatComma(est.healthAndEmp);
    }

    if (state.autoPrepaid) {
      const estPrepaid = window.YearEndTaxEngine.estimatePrepaidTax(grossSalary, state.dependents);
      els.prepaidTax.value = formatComma(estPrepaid);
      els.prepaidHint.textContent = '부양가족 수와 총급여 기준 원천징수 추정액이 자동 반영됩니다.';
    } else {
      els.prepaidHint.textContent = '원천징수영수증의 기납부세액(소득세+지방소득세)을 입력하세요.';
    }

    const result = window.YearEndTaxEngine.calculateYearEndTax({
      grossSalary,
      dependents: state.dependents,
      children: state.children,
      isNewlyMarried: state.isNewlyMarried,
      autoSocialInsurance: state.autoSocial,
      pensionPaid: state.pensionPaid,
      healthEmpPaid: state.healthEmpPaid,
      autoPrepaidTax: state.autoPrepaid,
      prepaidTax: state.prepaidTax,
      smeReduction: state.smeReduction,
      cardCredit: state.cardCreditMan * MANWON,
      cardDebitCash: state.cardDebitMan * MANWON,
      cardCultureSports: state.cardCultureMan * MANWON,
      cardMarketTransit: state.cardMarketMan * MANWON,
      isHomelessHead: state.isHomelessHead,
      pensionSaving: state.pensionSavingMan * MANWON,
      irp: state.irpMan * MANWON,
      monthlyRent: state.monthlyRentMan * MANWON,
      housingSavings: state.housingSavingsMan * MANWON,
      jeonseLoanRepay: state.jeonseLoanMan * MANWON,
      mortgageInterest: state.mortgageInterestMan * MANWON,
      insurance: state.insuranceMan * MANWON,
      medical: state.medicalMan * MANWON,
      education: state.educationMan * MANWON,
      donation: state.donationMan * MANWON,
      hometownDonation: state.hometownDonationMan * MANWON
    });

    // 카드 문턱 게이지
    const threshold = result.cardResult.threshold;
    const totalCardSpent = result.cardResult.totalSpent;
    const pct = threshold > 0 ? Math.min(100, Math.round((totalCardSpent / threshold) * 100)) : 0;
    els.cardThresholdText.textContent = formatMan(threshold);
    els.cardProgressFill.style.width = `${pct}%`;

    if (grossSalary === 0) {
      els.cardThresholdStatus.textContent = '총급여를 입력하면 최저사용금액(25%) 기준이 계산됩니다.';
    } else if (totalCardSpent <= threshold) {
      const gap = threshold - totalCardSpent;
      els.cardThresholdStatus.textContent = `문턱(25%)까지 ${formatMan(gap)} 남았습니다. 초과분부터 공제됩니다.`;
    } else {
      els.cardThresholdStatus.textContent = `문턱 초과! ${formatMan(result.cardResult.excess)}에 대해 ${formatMan(result.cardResult.deduction)} 소득공제 적용 중`;
    }

    // 요약 카드
    const isRefund = result.settlementDiff >= 0;
    els.summaryCard.classList.toggle('is-refund', isRefund);
    els.summaryCard.classList.toggle('is-due', !isRefund);
    els.mobileResultValue.classList.toggle('is-due', !isRefund);

    if (isRefund) {
      els.summaryBadge.textContent = '예상 환급액 (지방소득세 포함)';
      els.summaryAmount.textContent = `+${formatWon(result.settlementDiff)}`;
      els.summarySub.textContent = '이미 낸 세금이 결정세액보다 많아 돌려받을 수 있습니다.';
      els.mobileResultLabel.textContent = '예상 환급액';
      els.mobileResultValue.textContent = `+${formatWon(result.settlementDiff)}`;
    } else {
      els.summaryBadge.textContent = '추가 납부 예상 (지방소득세 포함)';
      els.summaryAmount.textContent = `-${formatWon(result.settlementDiff)}`;
      els.summarySub.textContent = '기납부세액보다 결정세액이 많아 차액을 추가 납부합니다.';
      els.mobileResultLabel.textContent = '추가 납부 예상';
      els.mobileResultValue.textContent = `-${formatWon(result.settlementDiff)}`;
    }

    els.metricDetermined.textContent = formatWon(result.determinedTotalTax);
    els.metricPrepaid.textContent = formatWon(result.prepaidTotalTax);
    els.metricBracket.textContent = grossSalary > 0 ? `${Math.round(result.bracket.rate * 100)}% 구간` : '-';

    renderWaterfall(result);
    renderTips(result.tips);
  }

  function renderWaterfall(r) {
    const rows = [
      { label: '총급여', val: formatWon(r.grossSalary), cls: '' },
      { label: '(-) 근로소득공제', val: `-${formatWon(r.earnedIncomeDeduction)}`, cls: 'is-deduct' },
      { label: '(=) 근로소득금액', val: formatWon(r.earnedIncome), cls: 'is-total' },
      { label: '(-) 소득공제 합계', val: `-${formatWon(r.incomeDeductions.total)}`, cls: 'is-deduct' },
      { label: '인적공제', val: formatWon(r.incomeDeductions.personal), cls: 'is-sub' },
      { label: '국민연금·건강·고용보험', val: formatWon(r.incomeDeductions.pension + r.incomeDeductions.healthEmp), cls: 'is-sub' },
      { label: '신용카드 등 소득공제', val: formatWon(r.incomeDeductions.card), cls: 'is-sub' },
      { label: '주택청약·전세·주담대 공제', val: formatWon(r.incomeDeductions.housingSavings + r.incomeDeductions.jeonse + r.incomeDeductions.mortgageInterest), cls: 'is-sub' },
      { label: '(=) 과세표준', val: formatWon(r.taxBase), cls: 'is-total' },
      { label: `산출세액 (${Math.round(r.bracket.rate * 100)}% 세율)`, val: formatWon(r.calculatedTax), cls: '' },
      { label: '(-) 세액감면·세액공제 합계', val: `-${formatWon(r.taxCredits.total)}`, cls: 'is-deduct' },
      { label: '중소기업 취업자 감면', val: formatWon(r.smeReductionAmount), cls: 'is-sub' },
      { label: '근로소득세액공제', val: formatWon(r.taxCredits.earned), cls: 'is-sub' },
      { label: '자녀·결혼·연금·월세·특별공제', val: formatWon(Math.max(0, r.taxCredits.total - r.taxCredits.earned - r.smeReductionAmount)), cls: 'is-sub' },
      { label: '(=) 결정세액 (국세+지방세 10%)', val: formatWon(r.determinedTotalTax), cls: 'is-total' }
    ];

    els.waterfallList.textContent = '';
    for (const row of rows) {
      const div = document.createElement('div');
      div.className = `wf-row ${row.cls}`.trim();

      const dt = document.createElement('dt');
      dt.textContent = row.label;

      const dd = document.createElement('dd');
      dd.className = 'wf-val';
      dd.textContent = row.val;

      div.appendChild(dt);
      div.appendChild(dd);
      els.waterfallList.appendChild(div);
    }
  }

  function renderTips(tips) {
    els.tipsList.textContent = '';
    for (const tip of tips) {
      const item = document.createElement('div');
      item.className = 'tip-item';

      const title = document.createElement('div');
      title.className = 'tip-title';
      title.textContent = tip.title;

      const desc = document.createElement('p');
      desc.className = 'tip-desc';
      desc.textContent = tip.desc;

      item.appendChild(title);
      item.appendChild(desc);
      els.tipsList.appendChild(item);
    }
  }

  // Event Listeners
  for (const [elKey, stateKey] of ALL_INPUT_MAP) {
    const input = els[elKey];
    input.addEventListener('input', () => {
      const num = parseNum(input.value);
      state[stateKey] = num;
      input.value = formatComma(num);
      if (stateKey === 'grossSalary') updatePresetActive();
      saveState();
      render();
    });
  }

  els.autoPrepaid.addEventListener('change', () => {
    state.autoPrepaid = els.autoPrepaid.checked;
    els.prepaidTax.disabled = state.autoPrepaid;
    if (!state.autoPrepaid) {
      state.prepaidTax = parseNum(els.prepaidTax.value);
    }
    saveState();
    render();
  });

  els.autoSocial.addEventListener('change', () => {
    state.autoSocial = els.autoSocial.checked;
    els.pensionPaid.disabled = state.autoSocial;
    els.healthEmpPaid.disabled = state.autoSocial;
    if (!state.autoSocial) {
      state.pensionPaid = parseNum(els.pensionPaid.value);
      state.healthEmpPaid = parseNum(els.healthEmpPaid.value);
    }
    saveState();
    render();
  });

  els.isHomelessHead.addEventListener('change', () => {
    state.isHomelessHead = els.isHomelessHead.checked;
    saveState();
    render();
  });

  els.isNewlyMarried.addEventListener('change', () => {
    state.isNewlyMarried = els.isNewlyMarried.checked;
    saveState();
    render();
  });

  els.smeReduction.addEventListener('change', () => {
    state.smeReduction = els.smeReduction.value;
    saveState();
    render();
  });

  function updateStepper(targetId, val) {
    if (targetId === 'dependents') {
      state.dependents = Math.min(15, Math.max(1, val));
      els.dependents.value = state.dependents;
    } else if (targetId === 'children') {
      state.children = Math.min(10, Math.max(0, val));
      els.children.value = state.children;
    }
    saveState();
    render();
  }

  els.dependents.addEventListener('input', () => updateStepper('dependents', parseNum(els.dependents.value) || 1));
  els.children.addEventListener('input', () => updateStepper('children', parseNum(els.children.value)));

  document.querySelectorAll('.stepper-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.target;
      const delta = parseInt(btn.dataset.delta, 10);
      const current = target === 'dependents' ? state.dependents : state.children;
      updateStepper(target, current + delta);
    });
  });

  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.grossSalary = parseInt(btn.dataset.salary, 10);
      els.grossSalary.value = formatComma(state.grossSalary);
      updatePresetActive();
      saveState();
      render();
    });
  });

  els.btnReset.addEventListener('click', () => {
    state = { ...DEFAULT_STATE, checklist: [false, false, false, false] };
    saveState();
    syncInputsFromState();
    render();
  });

  document.querySelectorAll('.prep-check').forEach((chk) => {
    chk.addEventListener('change', () => {
      const idx = parseInt(chk.dataset.checkIdx, 10);
      if (!Array.isArray(state.checklist)) state.checklist = [false, false, false, false];
      state.checklist[idx] = chk.checked;
      saveState();
    });
  });

  // Init
  syncInputsFromState();
  render();
})();
