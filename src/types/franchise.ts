export type FranchiseCategory =
  | "커피/음료"
  | "치킨"
  | "편의점"
  | "한식"
  | "무인매장"
  | "분식/패스트푸드"
  | "외식/주점"
  | "서비스/도소매";

export const FRANCHISE_CATEGORIES: readonly FranchiseCategory[] = [
  "커피/음료",
  "치킨",
  "편의점",
  "한식",
  "무인매장",
  "분식/패스트푸드",
  "외식/주점",
  "서비스/도소매",
] as const;

export interface Franchise {
  /** URL 슬러그 (브랜드관리번호 또는 고정 영문 슬러그) */
  slug: string;
  /** 브랜드명 */
  name: string;
  /** 가맹본부 법인명/상호 */
  companyName: string;
  /** 서비스 표준 업종 카테고리 */
  category: FranchiseCategory;
  /** 공정거래위원회 업종 대분류 (예: 외식, 서비스, 도소매) */
  majorCategory?: string;
  /** 공정거래위원회 업종 중분류 (예: 커피, 치킨, 한식, 편의점 등) */
  subCategory?: string;
  /** 주요 상품명 */
  majorProduct?: string;
  /** 가맹사업 개시일자 (YYYY-MM-DD) */
  businessStartDate?: string;
  /** 공정거래위원회 정보공개서 기준 연도 */
  baseYear: number;
  /** 브랜드관리번호 (예: BRD_20150100231) */
  registrationNumber: string;
  /** 추정 가맹비 (원, 업종 표준 기준) */
  franchiseFee: number;
  /** 추정 교육비 (원, 업종 표준 기준) */
  educationFee: number;
  /** 추정 계약이행보증금 (원, 업종 표준 기준) */
  deposit: number;
  /** 추정 3.3㎡(1평)당 인테리어 비용 (원, 업종 표준 기준) */
  interiorPerPyeong: number;
  /** 추정 기타 비용: 주방설비, 간판, POS, 초도물품 등 (원) */
  otherCost: number;
  /** 권장 기준 평수 (평, 면적당 매출 역산 및 업종 표준 반영) */
  recommendedPyeong: number;
  /** 전국 전체 가맹점 수 (개, 공정위 공식 통계) */
  storeCount: number;
  /** 기준 연도 신규 개점 수 (개, 공정위 공식 통계) */
  newStoreCount: number;
  /** 기준 연도 계약해지 및 종료 수 (개, 공정위 공식 통계) */
  closedStoreCount: number;
  /** 가맹점 평균 연매출액 (원, 공정위 공식 통계) */
  avgAnnualRevenue: number;
  /** 3.3㎡(1평)당 평균 연매출액 (원, 공정위 공식 통계) */
  avgRevenuePerPyeong: number;
  /** 최근 연도 기준 폐업률 (%, 공정위 공식 통계 산출) */
  closureRate: number;
  /** 로열티 부과 기준 요약 */
  royaltyNote: string;
  /** 브랜드 특징 요약 */
  summaryNote: string;
}

export interface CategoryBenchmark {
  category: FranchiseCategory;
  brandCount: number;
  avgStartupCost15: number;
  avgAnnualRevenue: number;
  avgClosureRate: number;
  avgStoreCount: number;
}

export interface FranchiseFaqItem {
  question: string;
  answer: string;
}
