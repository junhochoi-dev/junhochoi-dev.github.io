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
    bracketList: document.getElementById('bracket-list'),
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
    els.metricBracket.textContent = grossSalary > 0 ? result.bracket.label : '-';

    renderBrackets(result);
    renderWaterfall(result);
    renderTips(result.tips);
  }

  function renderBrackets(r) {
    els.bracketList.textContent = '';
    const brackets = window.YearEndTaxEngine.TAX_BRACKETS;
    for (const b of brackets) {
      const item = document.createElement('div');
      const isActive = r.grossSalary > 0 && b.rate === r.bracket.rate;
      item.className = `bracket-item${isActive ? ' is-active' : ''}`;

      const range = document.createElement('span');
      range.textContent = b.label.replace(/\s*\([^)]+\)/, '');

      const rate = document.createElement('span');
      rate.className = 'bracket-rate';
      rate.textContent = `${Math.round(b.rate * 100)}%${isActive ? ' · 현재 적용' : ''}`;

      item.appendChild(range);
      item.appendChild(rate);
      els.bracketList.appendChild(item);
    }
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

  const HELP_TEXTS = {
    'gross-salary': '총급여에서 식대(월 20만원) 등 비과세 소득을 제외해야 과세표준이 낮아집니다. 총급여를 기준으로 근로소득공제와 카드(25%)·의료비(3%) 문턱이 결정됩니다.',
    'prepaid-tax': '매월 급여에서 미리 원천징수된 세금(소득세+지방소득세)입니다. 기납부세액이 결정세액보다 많으면 차액만큼 환급받고, 적으면 추가 납부합니다.',
    'sme-reduction': '중소기업 취업 청년(만 15~34세)은 소득세 90%, 고령자·장애인·경력단절여성은 70%를 연 200만원 한도로 산출세액에서 직접 감면받습니다.',
    'dependents': '본인·배우자·부양가족 등 기본공제 대상자 1명당 연 150만원이 과세표준에서 공제됩니다. (예: 15% 세율 구간 시 1인당 약 24.7만원 절세)',
    'children': '9~20세 자녀 수에 따라 1명 25만원, 2명 55만원, 3명 이상은 1명당 40만원씩 추가되어 산출세액에서 직접 차감됩니다.',
    'is-newly-married': '2024~2026년 혼인신고 시 생애 1회, 본인 50만원(부부 합산 최대 100만원)을 세금에서 바로 깎아줍니다.',
    'pension-paid': '직장인이 납부한 국민연금 보험료는 전액(100%) 과세표준에서 소득공제됩니다.',
    'health-emp-paid': '본인이 부담한 건강보험료·장기요양보험료·고용보험료는 전액(100%) 과세표준에서 소득공제됩니다.',
    'card-credit': '총급여의 25%를 초과한 금액부터 15%가 소득공제됩니다. 총급여 25%까지는 혜택이 좋은 신용카드를 쓰고, 초과분은 체크카드를 쓰는 것이 유리합니다.',
    'card-debit': '총급여 25% 초과분에 대해 신용카드(15%)의 2배인 30%가 소득공제됩니다. (기본 한도 7천만 이하 300만 / 초과 250만)',
    'card-culture': '총급여 7,000만원 이하 근로자는 도서·공연·박물관·수영장·헬스장 이용료에 대해 30% 추가 공제 한도(최대 300만)가 적용됩니다.',
    'card-market': '전통시장·대중교통 사용액은 40% 높은 공제율과 추가 공제 한도가 적용되어 공제 한도를 채우는 데 매우 유리합니다.',
    'is-homeless-head': '월세 세액공제, 주택청약저축, 전세대출 원리금 공제는 과세기간 종료일(12/31) 기준 무주택 세대주여야 적용됩니다.',
    'monthly-rent': '총급여 8,000만원 이하 무주택 세대주는 연 1,000만원 한도로 17%(5,500만 이하) 또는 15%를 세금에서 직접 공제받습니다. (최대 170만원 절세)',
    'housing-savings': '총급여 7,000만원 이하 무주택 세대주는 연 300만원 한도로 납입액의 40%(최대 120만원)를 소득공제받습니다.',
    'jeonse-loan': '무주택 세대주가 전세자금대출 원리금을 상환하면 상환액의 40%(청약저축과 합산 연 400만원 한도)를 소득공제받습니다.',
    'mortgage-interest': '무주택 또는 1주택 세대주가 장기주택저당차입금 이자를 상환하면 상환 조건에 따라 연 600만~2,000만원까지 이자 전액을 소득공제받습니다.',
    'pension-saving': '연 600만원 한도로 납입액의 13.2%(총급여 5,500만 이하 16.5%, 지방세 포함)를 세금에서 바로 깎아주는 대표 절세 상품입니다.',
    'irp': '연금저축과 합산해 연 900만원까지 13.2%~16.5%(지방세 포함) 세액공제됩니다. 연금저축 600만 + IRP 300만 조합 시 최대 148.5만원 절세됩니다.',
    'insurance': '본인·부양가족의 보장성 보험료는 연 100만원 한도로 12%(지방세 포함 13.2%, 최대 13.2만원) 세액공제됩니다.',
    'medical': '총급여의 3%를 초과해 지출한 의료비에 대해 15%(700만원 한도, 본인·장애인·65세 이상 한도 없음) 세액공제됩니다. 실손보험 수령액은 제외됩니다.',
    'education': '본인 교육비는 전액, 자녀 교육비(초중고 300만·대학 900만 한도)는 15% 세액공제됩니다.',
    'donation': '지정·법정 기부금은 1,000만원 이하 15%, 1,000만원 초과분 30%가 세액공제됩니다.',
    'hometown-donation': '10만원까지는 지방소득세 포함 100% 전액 세액공제(+3만원 답례품)되어 사실상 10만원 내고 13만원 혜택을 받으며, 초과분은 15% 공제됩니다.'
  };

  function initHelpTooltips() {
    for (const [id, text] of Object.entries(HELP_TEXTS)) {
      const targetEl = document.getElementById(id);
      if (!targetEl) continue;

      let anchor = document.querySelector(`label[for="${id}"]`);
      if (!anchor && targetEl.type === 'checkbox') {
        anchor = targetEl.closest('label.toggle-chip');
      }
      if (!anchor) continue;

      const wrap = document.createElement('span');
      wrap.className = 'help-wrap';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'help-btn';
      btn.setAttribute('aria-label', '절세 도움말');
      btn.textContent = '?';

      const popover = document.createElement('div');
      popover.className = 'help-popover';
      popover.setAttribute('role', 'tooltip');
      popover.textContent = text;

      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const wasOpen = wrap.classList.contains('is-open');
        document.querySelectorAll('.help-wrap.is-open').forEach((el) => el.classList.remove('is-open'));
        if (!wasOpen) wrap.classList.add('is-open');
      });

      wrap.appendChild(btn);
      wrap.appendChild(popover);

      if (anchor.classList.contains('toggle-chip')) {
        anchor.parentElement.insertBefore(wrap, anchor.nextSibling);
      } else {
        anchor.appendChild(wrap);
      }
    }

    document.addEventListener('click', () => {
      document.querySelectorAll('.help-wrap.is-open').forEach((el) => el.classList.remove('is-open'));
    });
  }

  // Init
  initHelpTooltips();
  syncInputsFromState();
  render();
})();
