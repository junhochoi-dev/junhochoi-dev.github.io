/**
 * 대한민국 근로소득 연말정산 모의 계산 엔진 (2025년 귀속 세법 기준)
 * 모든 금액 단위는 '원(KRW)'입니다.
 */

(function (global) {
  'use strict';

  // 과세표준 세율표 (2023년~ 현재)
  const TAX_BRACKETS = [
    { limit: 14_000_000, rate: 0.06, deduction: 0, label: '1,400만원 이하 (6%)' },
    { limit: 50_000_000, rate: 0.15, deduction: 1_260_000, label: '1,400만~5,000만원 (15%)' },
    { limit: 88_000_000, rate: 0.24, deduction: 5_760_000, label: '5,000만~8,800만원 (24%)' },
    { limit: 150_000_000, rate: 0.35, deduction: 15_440_000, label: '8,800만~1.5억원 (35%)' },
    { limit: 300_000_000, rate: 0.38, deduction: 19_940_000, label: '1.5억~3억원 (38%)' },
    { limit: 500_000_000, rate: 0.40, deduction: 25_940_000, label: '3억~5억원 (40%)' },
    { limit: 1_000_000_000, rate: 0.42, deduction: 35_940_000, label: '5억~10억원 (42%)' },
    { limit: Infinity, rate: 0.45, deduction: 65_940_000, label: '10억원 초과 (45%)' }
  ];

  function clamp(val, min, max) {
    return Math.min(Math.max(val, min), max);
  }

  /**
   * 1. 근로소득공제 계산
   */
  function calcEarnedIncomeDeduction(grossSalary) {
    if (grossSalary <= 0) return 0;
    let deduction = 0;
    if (grossSalary <= 5_000_000) {
      deduction = grossSalary * 0.7;
    } else if (grossSalary <= 15_000_000) {
      deduction = 3_500_000 + (grossSalary - 5_000_000) * 0.4;
    } else if (grossSalary <= 45_000_000) {
      deduction = 7_500_000 + (grossSalary - 15_000_000) * 0.15;
    } else if (grossSalary <= 100_000_000) {
      deduction = 12_000_000 + (grossSalary - 45_000_000) * 0.05;
    } else {
      deduction = 14_750_000 + (grossSalary - 100_000_000) * 0.02;
    }
    return Math.min(Math.floor(deduction), 20_000_000);
  }

  /**
   * 2. 4대보험(연금/건강/고용) 연간 추정액
   */
  function estimateSocialInsurance(grossSalary) {
    if (grossSalary <= 0) return { pension: 0, healthAndEmp: 0 };
    const monthly = grossSalary / 12;
    // 국민연금 기준소득월액 상하한 근사 (39만 ~ 617만)
    const pensionBase = clamp(monthly, 390_000, 6_170_000);
    const pension = Math.floor(pensionBase * 0.045 * 12);

    // 건강보험(3.545%) + 장기요양(건보료의 12.95%) + 고용보험(0.9%)
    const healthRate = 0.03545 * 1.1295;
    const empRate = 0.009;
    const healthAndEmp = Math.floor(grossSalary * (healthRate + empRate));
    return { pension, healthAndEmp };
  }

  /**
   * 3. 과세표준 -> 산출세액 및 적용 구간
   */
  function calcCalculatedTax(taxBase) {
    if (taxBase <= 0) {
      return { tax: 0, bracket: TAX_BRACKETS[0] };
    }
    for (const bracket of TAX_BRACKETS) {
      if (taxBase <= bracket.limit) {
        const tax = Math.max(0, Math.floor(taxBase * bracket.rate - bracket.deduction));
        return { tax, bracket };
      }
    }
    const last = TAX_BRACKETS[TAX_BRACKETS.length - 1];
    return {
      tax: Math.max(0, Math.floor(taxBase * last.rate - last.deduction)),
      bracket: last
    };
  }

  /**
   * 4. 근로소득세액공제
   */
  function calcEarnedIncomeTaxCredit(grossSalary, calculatedTax) {
    if (calculatedTax <= 0) return 0;
    let credit = 0;
    if (calculatedTax <= 1_300_000) {
      credit = calculatedTax * 0.55;
    } else {
      credit = 715_000 + (calculatedTax - 1_300_000) * 0.30;
    }

    let limit = 740_000;
    if (grossSalary <= 33_000_000) {
      limit = 740_000;
    } else if (grossSalary <= 70_000_000) {
      limit = Math.max(660_000, 740_000 - (grossSalary - 33_000_000) * 0.008);
    } else if (grossSalary <= 120_000_000) {
      limit = Math.max(500_000, 660_000 - (grossSalary - 70_000_000) * 0.5);
    } else {
      limit = Math.max(200_000, 500_000 - (grossSalary - 120_000_000) * 0.5);
    }
    return Math.floor(Math.min(credit, limit));
  }

  /**
   * 5. 신용카드 등 사용금액 소득공제 (문화비·수영장·헬스장 30% 포함)
   */
  function calcCardDeduction(grossSalary, cardCredit, cardDebitCash, cardCultureSports, cardMarketTransit) {
    const threshold = Math.floor(grossSalary * 0.25);
    const cultureEligible = grossSalary > 0 && grossSalary <= 70_000_000;
    const effectiveCulture = cultureEligible ? cardCultureSports : 0;
    const totalSpent = cardCredit + cardDebitCash + cardCultureSports + cardMarketTransit;
    if (grossSalary <= 0 || totalSpent <= threshold) {
      return {
        deduction: 0,
        threshold,
        totalSpent,
        excess: 0,
        baseLimit: grossSalary <= 70_000_000 ? 3_000_000 : 2_500_000
      };
    }

    // 공제율이 낮은 순서대로 최저사용금액(총급여 25%)을 채움:
    // 신용카드(15%) -> 체크/현금(30%) -> 문화비·체육시설(30%, 7천만 이하) -> 전통시장/대중교통(40%)
    let remThreshold = threshold;

    const usedCredit = Math.min(cardCredit, remThreshold);
    remThreshold -= usedCredit;
    const dedCreditBase = (cardCredit - usedCredit) * 0.15;

    const usedDebit = Math.min(cardDebitCash, remThreshold);
    remThreshold -= usedDebit;
    const dedDebitBase = (cardDebitCash - usedDebit) * 0.30;

    const usedCulture = Math.min(effectiveCulture, remThreshold);
    remThreshold -= usedCulture;
    const dedCultureBase = (effectiveCulture - usedCulture) * 0.30;

    const usedMarket = Math.min(cardMarketTransit, remThreshold);
    const dedMarketBase = (cardMarketTransit - usedMarket) * 0.40;

    const baseLimit = grossSalary <= 70_000_000 ? 3_000_000 : 2_500_000;
    const extraLimit = grossSalary <= 70_000_000 ? 3_000_000 : 2_000_000;

    const rawGeneral = dedCreditBase + dedDebitBase;
    const generalDed = Math.min(rawGeneral, baseLimit);
    const overflow = Math.max(0, rawGeneral - baseLimit);

    // 추가한도(문화비·체육시설·전통시장·대중교통)
    const extraRaw = dedCultureBase + dedMarketBase;
    const extraDed = Math.min(extraRaw + Math.min(overflow, extraRaw), extraLimit);
    const totalDed = Math.floor(generalDed + extraDed);

    return {
      deduction: totalDed,
      threshold,
      totalSpent,
      excess: totalSpent - threshold,
      baseLimit
    };
  }

  /**
   * 6. 기납부세액 자동 추정 (모름 선택 시, 부양가족 수 반영 간이세액 근사)
   * 실제 원천징수는 기본공제 + 근로소득공제 + 4대보험 + 표준세액공제 수준으로 매월 징수됨
   */
  function estimatePrepaidTax(grossSalary, dependentsCount) {
    if (grossSalary <= 0) return 0;
    const earnedDed = calcEarnedIncomeDeduction(grossSalary);
    const earnedIncome = Math.max(0, grossSalary - earnedDed);
    const { pension, healthAndEmp } = estimateSocialInsurance(grossSalary);
    const personalDed = Math.max(1, dependentsCount) * 1_500_000;
    // 간이세액표 내포 특별소득/세액공제 근사치
    const stdSpecial = grossSalary <= 30_000_000 ? 3_100_000 : grossSalary <= 45_000_000 ? 3_600_000 : 4_000_000;
    const taxBase = Math.max(0, earnedIncome - personalDed - pension - healthAndEmp - stdSpecial);
    const { tax: calcTax } = calcCalculatedTax(taxBase);
    const earnedCredit = calcEarnedIncomeTaxCredit(grossSalary, calcTax);
    const nationalTax = Math.max(0, calcTax - earnedCredit - 130_000);
    // 지방소득세 10% 포함
    return Math.floor(nationalTax * 1.1);
  }

  /**
   * 전체 연말정산 계산
   */
  function calculateYearEndTax(input) {
    const grossSalary = Math.max(0, input.grossSalary || 0);
    const dependents = Math.max(1, Math.floor(input.dependents || 1));
    const children = Math.max(0, Math.floor(input.children || 0));

    // 1. 근로소득금액
    const earnedIncomeDeduction = calcEarnedIncomeDeduction(grossSalary);
    const earnedIncome = Math.max(0, grossSalary - earnedIncomeDeduction);

    // 2. 소득공제 항목
    const personalDeduction = dependents * 1_500_000;

    const estSocial = estimateSocialInsurance(grossSalary);
    const pensionDeduction = input.autoSocialInsurance
      ? estSocial.pension
      : Math.max(0, input.pensionPaid || 0);
    const healthEmpDeduction = input.autoSocialInsurance
      ? estSocial.healthAndEmp
      : Math.max(0, input.healthEmpPaid || 0);

    const cardResult = calcCardDeduction(
      grossSalary,
      Math.max(0, input.cardCredit || 0),
      Math.max(0, input.cardDebitCash || 0),
      Math.max(0, input.cardCultureSports || 0),
      Math.max(0, input.cardMarketTransit || 0)
    );

    // 주택청약종합저축: 총급여 7,000만 이하 무주택 세대주, 연 300만 한도 40%
    const housingSavingsEligible = grossSalary > 0 && grossSalary <= 70_000_000 && !!input.isHomelessHead;
    const housingSavingsDeduction = housingSavingsEligible
      ? Math.floor(Math.min(Math.max(0, input.housingSavings || 0), 3_000_000) * 0.4)
      : 0;

    // 주택임차차입금(전세대출) 원리금 상환액: 무주택 세대주, 상환액 40% (청약저축과 합산 연 400만 한도)
    const jeonseEligible = grossSalary > 0 && !!input.isHomelessHead;
    const rawJeonseDed = jeonseEligible
      ? Math.floor(Math.max(0, input.jeonseLoanRepay || 0) * 0.4)
      : 0;
    const housingTotalCap = Math.min(housingSavingsDeduction + rawJeonseDed, 4_000_000);
    const jeonseDeduction = Math.max(0, housingTotalCap - housingSavingsDeduction);

    // 장기주택저당차입금(주담대) 이자 상환액: 1주택 이하 세대주, 연 600만원(고정·비거치 등 최대 2,000만원) 한도 근사
    const mortgageInterestDeduction = grossSalary > 0
      ? Math.min(Math.max(0, input.mortgageInterest || 0), 20_000_000)
      : 0;

    const totalIncomeDeduction =
      personalDeduction +
      pensionDeduction +
      healthEmpDeduction +
      cardResult.deduction +
      housingSavingsDeduction +
      jeonseDeduction +
      mortgageInterestDeduction;

    // 3. 과세표준 및 산출세액
    const taxBase = Math.max(0, earnedIncome - totalIncomeDeduction);
    const { tax: calculatedTax, bracket } = calcCalculatedTax(taxBase);

    // 중소기업 취업자 소득세 감면 (청년 90%, 고령·장애·경력단절 70%, 연 200만원 한도)
    let smeRate = 0;
    if (input.smeReduction === 'youth') smeRate = 0.9;
    else if (input.smeReduction === 'general') smeRate = 0.7;
    const smeReductionAmount =
      smeRate > 0 && calculatedTax > 0
        ? Math.min(2_000_000, Math.floor(calculatedTax * smeRate))
        : 0;

    // 4. 세액공제 항목
    const rawEarnedTaxCredit = calcEarnedIncomeTaxCredit(grossSalary, calculatedTax);
    // 세액감면 적용 시 감면비율만큼 근로소득세액공제 축소
    const earnedTaxCredit =
      calculatedTax > 0
        ? Math.floor(rawEarnedTaxCredit * (1 - smeReductionAmount / calculatedTax))
        : 0;

    // 자녀세액공제 (2026 귀속: 9세 이상 1명 25만, 2명 55만, 3명 이상 55만 + (n-2)*40만)
    let childTaxCredit = 0;
    if (children === 1) childTaxCredit = 250_000;
    else if (children === 2) childTaxCredit = 550_000;
    else if (children >= 3) childTaxCredit = 550_000 + (children - 2) * 400_000;

    // 결혼세액공제 (2024~2026년 혼인신고 시 본인 50만원, 생애 1회)
    const marriageTaxCredit = grossSalary > 0 && input.isNewlyMarried ? 500_000 : 0;

    // 연금계좌 세액공제 (연금저축 max 600만 + IRP 합산 max 900만)
    const pensionSavingCap = Math.min(Math.max(0, input.pensionSaving || 0), 6_000_000);
    const irpAmount = Math.max(0, input.irp || 0);
    const totalPensionAccount = Math.min(pensionSavingCap + irpAmount, 9_000_000);
    const pensionCreditRate = grossSalary <= 55_000_000 ? 0.15 : 0.12; // 국세 기준 (지방세 10% 자동 가산 효과)
    const pensionAccountCredit = Math.floor(totalPensionAccount * pensionCreditRate);

    // 월세 세액공제 (총급여 8,000만 이하 무주택 세대주, 연 1,000만 한도)
    const rentEligible = grossSalary > 0 && grossSalary <= 80_000_000 && !!input.isHomelessHead;
    const rentCap = Math.min(Math.max(0, input.monthlyRent || 0), 10_000_000);
    const rentRate = grossSalary <= 55_000_000 ? 0.17 : 0.15;
    const rentCredit = rentEligible ? Math.floor(rentCap * rentRate) : 0;

    // 보장성 보험료 (연 100만 한도 12%)
    const insuranceCredit = Math.floor(Math.min(Math.max(0, input.insurance || 0), 1_000_000) * 0.12);

    // 의료비 (총급여 3% 초과분, 일반 700만 한도 15%)
    const medicalThreshold = Math.floor(grossSalary * 0.03);
    const medicalExcess = Math.max(0, (input.medical || 0) - medicalThreshold);
    const medicalCredit = Math.floor(Math.min(medicalExcess, 7_000_000) * 0.15);

    // 교육비 (15%)
    const educationCredit = Math.floor(Math.max(0, input.education || 0) * 0.15);

    // 일반 기부금 (1,000만 이하 15%, 초과 30%)
    const donationAmt = Math.max(0, input.donation || 0);
    const donationCredit =
      donationAmt <= 10_000_000
        ? Math.floor(donationAmt * 0.15)
        : Math.floor(10_000_000 * 0.15 + (donationAmt - 10_000_000) * 0.30);

    // 고향사랑기부금 (연 2,000만 한도: 10만원 이하 국세 100/110 = 지방세 포함 전액공제, 초과분 15%)
    const hometownAmt = Math.min(Math.max(0, input.hometownDonation || 0), 20_000_000);
    const hometownCredit =
      hometownAmt <= 100_000
        ? Math.floor((hometownAmt * 100) / 110)
        : Math.floor((100_000 * 100) / 110 + (hometownAmt - 100_000) * 0.15);

    // 표준세액공제(13만원) vs 특별세액공제(보험+의료+교육+기부+월세)
    const specialTaxCredits = insuranceCredit + medicalCredit + educationCredit + donationCredit + rentCredit;
    const usedStandardCredit = specialTaxCredits < 130_000 && grossSalary > 0;
    const appliedSpecialOrStd = usedStandardCredit ? 130_000 : specialTaxCredits;

    const rawTaxCredits =
      smeReductionAmount +
      earnedTaxCredit +
      childTaxCredit +
      marriageTaxCredit +
      pensionAccountCredit +
      hometownCredit +
      appliedSpecialOrStd;
    const appliedTaxCredits = Math.min(calculatedTax, rawTaxCredits);

    // 5. 결정세액 (국세 + 지방소득세 10%)
    const determinedNationalTax = Math.max(0, calculatedTax - appliedTaxCredits);
    const determinedLocalTax = Math.floor(determinedNationalTax * 0.1);
    const determinedTotalTax = determinedNationalTax + determinedLocalTax;

    // 6. 기납부세액 & 차감징수세액 (음수면 환급, 양수면 추가납부)
    const prepaidTotalTax = input.autoPrepaidTax
      ? estimatePrepaidTax(grossSalary, dependents)
      : Math.max(0, input.prepaidTax || 0);

    const settlementDiff = prepaidTotalTax - determinedTotalTax; // +면 환급, -면 추가납부

    // 7. 맞춤 절세 팁 생성
    const tips = generateTips({
      grossSalary,
      taxBase,
      bracket,
      cardResult,
      totalPensionAccount,
      pensionCreditRate,
      housingSavingsEligible,
      housingSavings: input.housingSavings || 0,
      rentEligible,
      monthlyRent: input.monthlyRent || 0,
      determinedTotalTax
    });

    return {
      grossSalary,
      earnedIncomeDeduction,
      earnedIncome,
      incomeDeductions: {
        personal: personalDeduction,
        pension: pensionDeduction,
        healthEmp: healthEmpDeduction,
        card: cardResult.deduction,
        housingSavings: housingSavingsDeduction,
        jeonse: jeonseDeduction,
        mortgageInterest: mortgageInterestDeduction,
        total: totalIncomeDeduction
      },
      taxBase,
      bracket,
      calculatedTax,
      smeReductionAmount,
      taxCredits: {
        earned: earnedTaxCredit,
        child: childTaxCredit,
        marriage: marriageTaxCredit,
        pensionAccount: pensionAccountCredit,
        rent: rentCredit,
        insurance: insuranceCredit,
        medical: medicalCredit,
        education: educationCredit,
        donation: donationCredit,
        hometown: hometownCredit,
        standardApplied: usedStandardCredit ? 130_000 : 0,
        total: appliedTaxCredits
      },
      determinedNationalTax,
      determinedLocalTax,
      determinedTotalTax,
      prepaidTotalTax,
      settlementDiff,
      cardResult,
      tips
    };
  }

  function generateTips(ctx) {
    const tips = [];
    if (ctx.grossSalary <= 0) {
      return [{ type: 'info', title: '총급여를 입력해 주세요', desc: '연봉을 입력하면 실시간으로 환급 예상액과 절세 포인트를 분석해 드립니다.' }];
    }

    // 1) 카드 사용 전략
    if (ctx.cardResult.totalSpent < ctx.cardResult.threshold) {
      const gap = ctx.cardResult.threshold - ctx.cardResult.totalSpent;
      tips.push({
        type: 'card',
        title: `카드 공제 문턱까지 ${Math.round(gap / 10000).toLocaleString()}만원 남았어요`,
        desc: `총급여의 25%(${Math.round(ctx.cardResult.threshold / 10000).toLocaleString()}만원)까지는 혜택이 좋은 신용카드를 쓰고, 초과분부터 체크카드·현금영수증(30%)을 쓰면 유리합니다.`
      });
    } else if (ctx.cardResult.deduction < ctx.cardResult.baseLimit) {
      tips.push({
        type: 'card',
        title: '체크카드·전통시장 비중을 높여보세요',
        desc: '이미 총급여의 25%를 넘겼습니다. 추가 지출은 신용카드(15%)보다 체크카드·현금영수증(30%)이나 전통시장·대중교통(40%)을 이용하면 공제 한도를 빠르게 채울 수 있어요.'
      });
    }

    // 2) 연금저축 / IRP
    if (ctx.totalPensionAccount < 9_000_000 && ctx.determinedTotalTax > 0) {
      const remaining = 9_000_000 - ctx.totalPensionAccount;
      const effectiveRate = ctx.grossSalary <= 55_000_000 ? 0.165 : 0.132;
      const extraRefund = Math.floor(remaining * effectiveRate);
      tips.push({
        type: 'pension',
        title: `연금저축·IRP ${Math.round(remaining / 10000).toLocaleString()}만원 더 납입 시 최대 +${Math.round(extraRefund / 10000).toLocaleString()}만원 절세`,
        desc: `세액공제 한도(합산 900만원)까지 여유가 있습니다. 지방소득세 포함 ${ctx.grossSalary <= 55_000_000 ? '16.5%' : '13.2%'}가 그대로 세금에서 차감됩니다.`
      });
    }

    // 3) 주택청약
    if (ctx.housingSavingsEligible && ctx.housingSavings < 3_000_000) {
      tips.push({
        type: 'housing',
        title: '무주택 세대주라면 주택청약 납입 한도(연 300만원)를 활용하세요',
        desc: '총급여 7,000만원 이하 무주택 세대주는 납입액의 40%(최대 120만원)까지 소득공제를 받을 수 있습니다.'
      });
    }

    // 4) 결정세액 0원 안내
    if (ctx.determinedTotalTax === 0) {
      tips.push({
        type: 'info',
        title: '결정세액이 0원입니다 (전액 환급 상태)',
        desc: '이미 납부한 세금(기납부세액)을 100% 돌려받는 구간입니다. 추가 공제 항목을 늘려도 환급액이 더 커지지는 않습니다.'
      });
    }

    return tips;
  }

  global.YearEndTaxEngine = {
    TAX_BRACKETS,
    calculateYearEndTax,
    estimateSocialInsurance,
    estimatePrepaidTax
  };
})(window);
