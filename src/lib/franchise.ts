import franchisesRaw from "@/data/franchises.json";
import {
  CategoryBenchmark,
  Franchise,
  FranchiseCategory,
  FranchiseFaqItem,
} from "@/types/franchise";

const franchises = franchisesRaw as Franchise[];

/** 전체 프랜차이즈 목록 반환 */
export function getAllFranchises(): Franchise[] {
  return franchises;
}

/** 슬러그로 특정 프랜차이즈 조회 */
export function getFranchiseBySlug(slug: string): Franchise | undefined {
  return franchises.find((item) => item.slug === slug);
}

/**
 * 희망 평수 기준 예상 초기 창업비용 계산
 * 공식: 가맹비 + 교육비 + 보증금 + (평수 × 평당 인테리어비) + 기타비용
 */
export function calculateStartupCost(
  franchise: Franchise,
  pyeong: number = 15,
): number {
  return (
    franchise.franchiseFee +
    franchise.educationFee +
    franchise.deposit +
    pyeong * franchise.interiorPerPyeong +
    franchise.otherCost
  );
}

/**
 * 금액(원)을 한국어 화폐 단위로 포맷팅
 * 예: 125500000 -> "1억 2,550만 원", 42500000 -> "4,250만 원"
 */
export function formatKRW(amount: number): string {
  if (amount <= 0) {
    return "0원";
  }

  const manWon = Math.round(amount / 10000);
  const eok = Math.floor(manWon / 10000);
  const remainMan = manWon % 10000;

  if (eok > 0 && remainMan > 0) {
    return `${eok.toLocaleString("ko-KR")}억 ${remainMan.toLocaleString("ko-KR")}만 원`;
  }
  if (eok > 0) {
    return `${eok.toLocaleString("ko-KR")}억 원`;
  }
  return `${remainMan.toLocaleString("ko-KR")}만 원`;
}

/** 매출액 포맷팅 (0원인 경우 공정위 미공시 안내) */
export function formatRevenueKRW(amount: number): string {
  if (!amount || amount <= 0) {
    return "미공시";
  }
  return formatKRW(amount);
}

/** 원 단위 전체 콤마 포맷팅 (표 상세 금액용) */
export function formatExactKRW(amount: number): string {
  return `${Math.round(amount).toLocaleString("ko-KR")}원`;
}

/** 업종별 매출 대비 비용 구조 (비율, 0~1) */
interface CostStructure {
  /** 재료·상품 매입 원가 (본사 배분분 포함) */
  cogs: number;
  /** 인건비 (점주 본인 노동 제외 기준 일반 수준) */
  labor: number;
  /** 임대료 */
  rent: number;
  /** 로열티·배달/카드 수수료·공과금·감가상각 등 기타 */
  other: number;
}

const COST_BY_SUBCATEGORY: Record<string, CostStructure> = {
  커피: { cogs: 0.35, labor: 0.2, rent: 0.11, other: 0.16 },
  "음료 (커피 외)": { cogs: 0.34, labor: 0.19, rent: 0.11, other: 0.16 },
  "아이스크림/빙수": { cogs: 0.38, labor: 0.17, rent: 0.11, other: 0.15 },
  제과제빵: { cogs: 0.4, labor: 0.2, rent: 0.1, other: 0.14 },
  치킨: { cogs: 0.42, labor: 0.14, rent: 0.08, other: 0.22 },
  편의점: { cogs: 0.78, labor: 0.07, rent: 0.03, other: 0.03 },
  한식: { cogs: 0.38, labor: 0.22, rent: 0.1, other: 0.15 },
  분식: { cogs: 0.38, labor: 0.18, rent: 0.1, other: 0.16 },
  피자: { cogs: 0.36, labor: 0.14, rent: 0.08, other: 0.24 },
  패스트푸드: { cogs: 0.36, labor: 0.22, rent: 0.1, other: 0.18 },
  일식: { cogs: 0.4, labor: 0.22, rent: 0.1, other: 0.14 },
  중식: { cogs: 0.38, labor: 0.22, rent: 0.09, other: 0.15 },
  서양식: { cogs: 0.38, labor: 0.23, rent: 0.1, other: 0.15 },
  주점: { cogs: 0.36, labor: 0.21, rent: 0.11, other: 0.16 },
  "기타 외식": { cogs: 0.38, labor: 0.22, rent: 0.1, other: 0.15 },
  "기타 외국식": { cogs: 0.38, labor: 0.22, rent: 0.1, other: 0.15 },
  세탁: { cogs: 0.08, labor: 0.04, rent: 0.15, other: 0.38 },
  "교육 (교과)": { cogs: 0.1, labor: 0.4, rent: 0.12, other: 0.18 },
  "교육 (외국어)": { cogs: 0.1, labor: 0.4, rent: 0.12, other: 0.18 },
  "기타 교육": { cogs: 0.1, labor: 0.4, rent: 0.12, other: 0.18 },
  이미용: { cogs: 0.15, labor: 0.4, rent: 0.12, other: 0.15 },
  안경: { cogs: 0.45, labor: 0.18, rent: 0.08, other: 0.14 },
  약국: { cogs: 0.72, labor: 0.1, rent: 0.04, other: 0.06 },
  "자동차 관련": { cogs: 0.45, labor: 0.2, rent: 0.08, other: 0.12 },
  "PC방": { cogs: 0.15, labor: 0.1, rent: 0.25, other: 0.3 },
  기타도소매: { cogs: 0.68, labor: 0.1, rent: 0.06, other: 0.08 },
  "부동산 중개": { cogs: 0.05, labor: 0.4, rent: 0.15, other: 0.15 },
};

const COST_BY_CATEGORY: Record<FranchiseCategory, CostStructure> = {
  "커피/음료": { cogs: 0.35, labor: 0.2, rent: 0.11, other: 0.16 },
  치킨: { cogs: 0.42, labor: 0.14, rent: 0.08, other: 0.22 },
  편의점: { cogs: 0.78, labor: 0.07, rent: 0.03, other: 0.03 },
  한식: { cogs: 0.38, labor: 0.22, rent: 0.1, other: 0.15 },
  무인매장: { cogs: 0.2, labor: 0.05, rent: 0.15, other: 0.35 },
  "분식/패스트푸드": { cogs: 0.37, labor: 0.19, rent: 0.1, other: 0.17 },
  "외식/주점": { cogs: 0.38, labor: 0.22, rent: 0.1, other: 0.15 },
  "서비스/도소매": { cogs: 0.35, labor: 0.25, rent: 0.1, other: 0.15 },
};

export interface NetMarginEstimate {
  /** 월 평균 매출 (원) */
  monthlyRevenue: number;
  cogsRate: number;
  laborRate: number;
  rentRate: number;
  otherRate: number;
  /** 추정 순마진율 (%) */
  netRate: number;
  /** 추정 월 순이익 (원) */
  monthlyNet: number;
  /** 추정 연 순이익 (원) */
  annualNet: number;
  /** 권장 평수 기준 창업비용 (원) */
  startupCost: number;
  /** 투자금 회수 기간 (개월), 순이익이 없으면 null */
  paybackMonths: number | null;
}

/**
 * 업종별 표준 비용 구조로 추정한 순마진·순이익.
 * 공정거래위원회 통계에는 순이익이 없으므로 평균 매출에 업종 비용 비율을 적용한 추정치입니다.
 * 매출이 공시되지 않은 브랜드는 null을 반환합니다.
 */
export function estimateNetMargin(
  franchise: Franchise,
): NetMarginEstimate | null {
  if (!franchise.avgAnnualRevenue || franchise.avgAnnualRevenue <= 0) {
    return null;
  }

  const cost =
    COST_BY_SUBCATEGORY[franchise.subCategory ?? ""] ??
    COST_BY_CATEGORY[franchise.category];

  const costSum = cost.cogs + cost.labor + cost.rent + cost.other;
  const netRateRatio = 1 - costSum;
  const annualNet = Math.round(franchise.avgAnnualRevenue * netRateRatio);
  const monthlyNet = Math.round(annualNet / 12);
  const startupCost = calculateStartupCost(
    franchise,
    franchise.recommendedPyeong,
  );

  return {
    monthlyRevenue: Math.round(franchise.avgAnnualRevenue / 12),
    cogsRate: cost.cogs,
    laborRate: cost.labor,
    rentRate: cost.rent,
    otherRate: cost.other,
    netRate: Number((netRateRatio * 100).toFixed(1)),
    monthlyNet,
    annualNet,
    startupCost,
    paybackMonths: monthlyNet > 0 ? Math.round(startupCost / monthlyNet) : null,
  };
}

/** 업종 평균 벤치마크 지표 계산 (매출 평균은 매출 공시 브랜드 기준) */
export function getCategoryBenchmark(
  category: FranchiseCategory,
): CategoryBenchmark {
  const peers = franchises.filter((item) => item.category === category);
  const count = peers.length || 1;

  const revenuePeers = peers.filter((item) => item.avgAnnualRevenue > 0);
  const revenueCount = revenuePeers.length || 1;

  const avgStartupCost15 = Math.round(
    peers.reduce((sum, item) => sum + calculateStartupCost(item, 15), 0) /
      count,
  );
  const avgAnnualRevenue = Math.round(
    revenuePeers.reduce((sum, item) => sum + item.avgAnnualRevenue, 0) /
      revenueCount,
  );
  const avgClosureRate = Number(
    (
      peers.reduce((sum, item) => sum + item.closureRate, 0) / count
    ).toFixed(1),
  );
  const avgStoreCount = Math.round(
    peers.reduce((sum, item) => sum + item.storeCount, 0) / count,
  );

  return {
    category,
    brandCount: peers.length,
    avgStartupCost15,
    avgAnnualRevenue,
    avgClosureRate,
    avgStoreCount,
  };
}

/** 동일 업종 내 다른 브랜드 추천 목록 (가맹점 수 비슷한 인기 브랜드 우선) */
export function getRelatedFranchises(
  franchise: Franchise,
  limit = 3,
): Franchise[] {
  return franchises
    .filter(
      (item) =>
        item.category === franchise.category && item.slug !== franchise.slug,
    )
    .sort(
      (a, b) =>
        Math.abs(a.storeCount - franchise.storeCount) -
        Math.abs(b.storeCount - franchise.storeCount),
    )
    .slice(0, limit);
}

/**
 * Thin Content 방지용 브랜드별 600~800자 자동 조합 창업 분석 해설 생성
 */
export function generateBrandAnalysisParagraphs(
  franchise: Franchise,
  benchmark: CategoryBenchmark,
): string[] {
  const cost15 = calculateStartupCost(franchise, 15);
  const costRec = calculateStartupCost(franchise, franchise.recommendedPyeong);
  const hasRevenue = franchise.avgAnnualRevenue > 0;
  const monthlyAvgRevenue = hasRevenue
    ? Math.round(franchise.avgAnnualRevenue / 12)
    : 0;

  const costDiffPercent =
    benchmark.avgStartupCost15 > 0
      ? Math.round(
          ((cost15 - benchmark.avgStartupCost15) / benchmark.avgStartupCost15) *
            100,
        )
      : 0;
  const closureDiff = Number(
    (franchise.closureRate - benchmark.avgClosureRate).toFixed(1),
  );

  const costComparisonText =
    costDiffPercent > 3
      ? `업종 표준 15평 창업비용 평균(${formatKRW(benchmark.avgStartupCost15)}) 대비 약 ${costDiffPercent}% 높은 편이므로 초기 자금 여유분과 대출 상환 계획을 보수적으로 세우는 것이 안전합니다.`
      : costDiffPercent < -3
        ? `업종 표준 15평 창업비용 평균(${formatKRW(benchmark.avgStartupCost15)}) 대비 약 ${Math.abs(costDiffPercent)}% 합리적인 수준으로 초기 투자 부담을 상대적으로 낮출 수 있습니다.`
        : `업종 표준 15평 창업비용 평균(${formatKRW(benchmark.avgStartupCost15)})과 유사한 구간에 형성되어 있어 표준적인 투자 규모로 창업을 준비할 수 있습니다.`;

  const stabilityText =
    closureDiff <= 0
      ? `${franchise.name}의 최근 기준 연도 폐업률은 ${franchise.closureRate}%로, ${franchise.category} 업종 평균(${benchmark.avgClosureRate}%)보다 ${Math.abs(closureDiff)}%p 낮아 가맹점 생존 안정성이 우수한 편에 속합니다.`
      : `${franchise.name}의 최근 기준 연도 폐업률은 ${franchise.closureRate}%로, ${franchise.category} 업종 평균(${benchmark.avgClosureRate}%) 대비 ${closureDiff}%p 다소 높게 집계되었습니다. 출점 전 반경 내 동종 경쟁 매장 밀집도와 배달·유동인구 상권 분석을 더욱 꼼꼼히 점검해야 합니다.`;

  let revenueParagraph = "";
  if (hasRevenue && benchmark.avgAnnualRevenue > 0) {
    const revenueDiffPercent = Math.round(
      ((franchise.avgAnnualRevenue - benchmark.avgAnnualRevenue) /
        benchmark.avgAnnualRevenue) *
        100,
    );
    const revenueComparisonText =
      revenueDiffPercent >= 5
        ? `동일한 ${franchise.category} 업종 평균(${formatKRW(benchmark.avgAnnualRevenue)}) 대비 약 ${revenueDiffPercent}% 높은 수준으로, 브랜드 인지도와 객단가·회전율 측면에서 경쟁 우위를 보이고 있습니다.`
        : revenueDiffPercent <= -5
          ? `동일한 ${franchise.category} 업종 평균(${formatKRW(benchmark.avgAnnualRevenue)})보다 약 ${Math.abs(revenueDiffPercent)}% 낮게 형성되어 있으므로, 임대료와 인건비를 최소화할 수 있는 효율형 상권 선정이 수익성 확보의 핵심입니다.`
          : `동일한 ${franchise.category} 업종 평균(${formatKRW(benchmark.avgAnnualRevenue)})과 유사한 수준을 유지하고 있어, 입지 조건과 점주 운영 역량에 따라 안정적인 매출 구간을 기대할 수 있습니다.`;

    const pyeongRevText =
      franchise.avgRevenuePerPyeong > 0
        ? `, 3.3㎡(1평)당 연평균 매출액은 ${formatKRW(franchise.avgRevenuePerPyeong)}`
        : "";

    revenueParagraph = `수익성과 운영 안정성 측면에서 ${franchise.name} 가맹점의 공정거래위원회 공식 연평균 매출액은 ${formatKRW(franchise.avgAnnualRevenue)}(월 환산 약 ${formatKRW(monthlyAvgRevenue)})${pyeongRevText}으로 집계되었습니다. 이는 ${revenueComparisonText} ${stabilityText} 아울러 로열티는 '${franchise.royaltyNote}' 수준을 참고하되, 실제 순수익 계산 시 원가율·임대료·인건비·플랫폼 수수료와 함께 월 고정비를 반드시 합산해 손익분기점을 검증하시기 바랍니다.`;
  } else {
    revenueParagraph = `수익성과 운영 안정성 측면에서 ${franchise.name}의 ${franchise.baseYear}년 기준 평균 매출액은 공정거래위원회 정보공개서상 미공시(또는 가맹점 수 기준 제외) 상태로 확인됩니다. 이 경우 동일 ${franchise.category} 업종 평균 연매출(${formatKRW(benchmark.avgAnnualRevenue)})을 1차 벤치마크로 삼고, 가맹본부로부터 인근 가맹점 현황 문서와 예상매출액 산정서를 직접 교부받아 검증해야 합니다. ${stabilityText} 최종 계약 전에는 '${franchise.royaltyNote}' 기준 및 본사 정보공개서 원본의 세부 부담금을 반드시 확인하시기 바랍니다.`;
  }

  const subCatText = franchise.subCategory
    ? `(${franchise.majorCategory || "기타"} > ${franchise.subCategory})`
    : "";

  const paragraph1 = `${franchise.name}(가맹본부: ${franchise.companyName})은 공정거래위원회 ${franchise.baseYear}년 가맹점 현황 공식 통계 기준 전국 ${franchise.storeCount.toLocaleString("ko-KR")}개 가맹점을 운영 중인 ${franchise.category}${subCatText} 브랜드입니다. 최근 1년간 신규 개점은 ${franchise.newStoreCount.toLocaleString("ko-KR")}개, 계약 해지 및 종료는 ${franchise.closedStoreCount.toLocaleString("ko-KR")}개로 집계되었습니다. ${franchise.summaryNote}`;

  const paragraph2 = `업종 표준 창업비용 산정 모델을 적용한 ${franchise.name}의 15평 기준 예상 초기 창업비용은 약 ${formatKRW(cost15)}(가맹비 ${formatKRW(franchise.franchiseFee)}, 교육비 ${formatKRW(franchise.educationFee)}, 보증금 ${formatKRW(franchise.deposit)}, 인테리어비 ${formatKRW(franchise.interiorPerPyeong * 15)}, 기타 설비·초도비용 ${formatKRW(franchise.otherCost)})입니다. 권장 평수인 ${franchise.recommendedPyeong}평 기준으로는 약 ${formatKRW(costRec)}이 소요되며, 점포 임대 보증금·권리금·철거·전기증설 등 별도 공사비는 포함되지 않은 추정치입니다. ${costComparisonText}`;

  return [paragraph1, paragraph2, revenueParagraph];
}

/** 브랜드별 수치 기반 자동 생성 FAQ 3종 (JSON-LD FAQPage 연동) */
export function generateBrandFaqs(
  franchise: Franchise,
  benchmark: CategoryBenchmark,
): FranchiseFaqItem[] {
  const cost15 = calculateStartupCost(franchise, 15);
  const costRec = calculateStartupCost(franchise, franchise.recommendedPyeong);
  const hasRevenue = franchise.avgAnnualRevenue > 0;
  const monthlyRevenue = hasRevenue
    ? Math.round(franchise.avgAnnualRevenue / 12)
    : 0;

  return [
    {
      question: `${franchise.name} 창업비용은 총 얼마가 드나요?`,
      answer: `공정거래위원회 가맹점 현황 공식 통계 및 업종 표준 창업비용 기준 ${franchise.name}의 15평 예상 초기 창업비용은 약 ${formatKRW(cost15)}이며, 권장 평수(${franchise.recommendedPyeong}평) 기준으로는 약 ${formatKRW(costRec)}입니다. 가맹비(${formatKRW(franchise.franchiseFee)}), 교육비(${formatKRW(franchise.educationFee)}), 보증금(${formatKRW(franchise.deposit)}), 평당 인테리어비(${formatKRW(franchise.interiorPerPyeong)}), 기타비용(${formatKRW(franchise.otherCost)}) 합산 추정치이며 점포 보증금·권리금·별도 공사비는 제외되어 있습니다.`,
    },
    {
      question: `${franchise.name} 가맹점 평균 매출과 로열티는 어느 정도인가요?`,
      answer: hasRevenue
        ? `${franchise.baseYear}년 공정거래위원회 공식 통계 기준 ${franchise.name} 가맹점의 연평균 매출액은 ${formatKRW(franchise.avgAnnualRevenue)}(월평균 약 ${formatKRW(monthlyRevenue)})이며, 3.3㎡당 연평균 매출은 ${formatRevenueKRW(franchise.avgRevenuePerPyeong)}입니다. 동일 ${franchise.category} 업종 평균 연매출(${formatKRW(benchmark.avgAnnualRevenue)})과 비교해 목표 매출을 설정해 보세요. 로열티는 '${franchise.royaltyNote}' 수준을 참고하되 본사 정보공개서 원본을 확인해야 합니다.`
        : `${franchise.baseYear}년 공정거래위원회 공시 기준 ${franchise.name}의 가맹점 평균 매출액은 미공시 상태입니다. 동일 ${franchise.category} 업종 평균 연매출(${formatKRW(benchmark.avgAnnualRevenue)})을 참고 지표로 활용하시고, 계약 전 본사에 예상매출액 산정서를 요청해 확인하시기 바랍니다.`,
    },
    {
      question: `${franchise.name}의 폐업률과 가맹점 안정성은 어떤가요?`,
      answer: `${franchise.baseYear}년 공정거래위원회 공식 통계 기준 ${franchise.name}의 전국 가맹점 수는 ${franchise.storeCount.toLocaleString("ko-KR")}개이며 최근 연도 폐업률은 ${franchise.closureRate}%입니다. ${franchise.category} 업종 평균 폐업률(${benchmark.avgClosureRate}%) 대비 ${franchise.closureRate <= benchmark.avgClosureRate ? "낮은 수준으로 안정적인 편" : "다소 높은 편이므로 상권과 고정비 검증이 필수적"}입니다. 신규 개점(${franchise.newStoreCount}개)과 계약 종료·해지(${franchise.closedStoreCount}개) 추이를 함께 확인해 보시기 바랍니다.`,
    },
  ];
}
