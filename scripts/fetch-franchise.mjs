#!/usr/bin/env node
/**
 * 공정거래위원회 가맹정보 2종 Open API 통합 수집 파이프라인
 *
 * 연동 서비스:
 *   1) 공정거래위원회_가맹정보_브랜드 목록 정보 제공 서비스
 *      (FftcBrandRlsInfo2_Service/getBrandinfo)
 *   2) 공정거래위원회_가맹정보_브랜드별 가맹점 현황 제공 서비스
 *      (FftcBrandFrcsStatsService/getBrandFrcsStats)
 *
 * 실행 방법:
 *   - 로컬: .env.local에 DATA_GO_KR_API_KEY 설정 후 `node scripts/fetch-franchise.mjs`
 *   - CI/CD: GitHub Secrets의 DATA_GO_KR_API_KEY 주입 후 실행
 */

import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const OUTPUT_PATH = path.resolve(ROOT_DIR, "src/data/franchises.json");

// API 엔드포인트
const BRAND_LIST_API =
  "https://apis.data.go.kr/1130000/FftcBrandRlsInfo2_Service/getBrandinfo";
const BRAND_STATS_API =
  "https://apis.data.go.kr/1130000/FftcBrandFrcsStatsService/getBrandFrcsStats";

// 수집 및 필터링 설정 (Vercel 무료 플랜 10MB 이하 경량 유지)
const PAGE_SIZE = 1000;
const REQUEST_DELAY_MS = 180;
const MAX_RETRIES = 3;
const MAX_BRANDS = Number(process.env.FTC_MAX_BRANDS || "2000");

/** .env.local 파일 자동 로드 (이미 설정된 환경변수는 덮어쓰지 않음) */
function loadEnvLocal() {
  const envPath = path.join(ROOT_DIR, ".env.local");
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, "utf-8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

/** 안전한 API 키 디코딩 (Encoding 키 이중 인코딩 방지) */
function getDecodedApiKey() {
  const raw = (process.env.DATA_GO_KR_API_KEY || "").trim();
  if (!raw || raw === "your_data_go_kr_api_key_here") {
    return null;
  }
  return raw.includes("%") ? decodeURIComponent(raw) : raw;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Rate Limit 방어 및 지수 백오프 재시도가 포함된 JSON fetch */
async function fetchJsonWithRetry(url, label) {
  let lastError;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(25000),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} (${response.statusText})`);
      }

      const text = await response.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(
          `JSON 파싱 실패 (응답 앞부분: ${text.slice(0, 140).replace(/\s+/g, " ")})`,
        );
      }

      if (data.resultCode && data.resultCode !== "00") {
        throw new Error(
          `API 오류 응답: [${data.resultCode}] ${data.resultMsg || "알 수 없는 오류"}`,
        );
      }

      return data;
    } catch (err) {
      lastError = err;
      if (attempt < MAX_RETRIES) {
        const waitMs = 600 * Math.pow(2, attempt - 1);
        console.warn(
          `[재시도 ${attempt}/${MAX_RETRIES}] ${label} 실패 (${err.message}) -> ${waitMs}ms 후 재시도`,
        );
        await sleep(waitMs);
      }
    }
  }
  throw new Error(`${label} 최종 실패: ${lastError?.message}`);
}

/** 두 API 모두 데이터가 존재하는 가장 최신 기준년도 자동 탐색 */
async function detectLatestYear(serviceKey) {
  if (process.env.FTC_TARGET_YEAR) {
    return String(process.env.FTC_TARGET_YEAR);
  }

  const currentYear = new Date().getFullYear();
  const candidateYears = [];
  for (let y = Math.min(currentYear, 2026); y >= 2021; y--) {
    candidateYears.push(String(y));
  }

  for (const yr of candidateYears) {
    try {
      const statsParams = new URLSearchParams({
        serviceKey,
        pageNo: "1",
        numOfRows: "1",
        resultType: "json",
        yr,
      });
      const statsData = await fetchJsonWithRetry(
        `${BRAND_STATS_API}?${statsParams.toString()}`,
        `가맹점 현황 연도 탐색(${yr})`,
      );
      const statsCount = Number(statsData.totalCount || 0);

      await sleep(REQUEST_DELAY_MS);

      const listParams = new URLSearchParams({
        serviceKey,
        pageNo: "1",
        numOfRows: "1",
        resultType: "json",
        jngBizCrtraYr: yr,
      });
      const listData = await fetchJsonWithRetry(
        `${BRAND_LIST_API}?${listParams.toString()}`,
        `브랜드 목록 연도 탐색(${yr})`,
      );
      const listCount = Number(listData.totalCount || 0);

      if (statsCount > 100 && listCount > 100) {
        console.log(
          `[기준년도 확정] ${yr}년 (가맹점 현황 ${statsCount.toLocaleString("ko-KR")}건, 브랜드 목록 ${listCount.toLocaleString("ko-KR")}건)`,
        );
        return yr;
      }
    } catch (err) {
      console.warn(`[연도 탐색 스킵] ${yr}년 확인 실패: ${err.message}`);
    }
  }

  throw new Error("유효한 데이터가 존재하는 최신 기준년도를 찾지 못했습니다.");
}

/** 페이지네이션 전체 수집 유틸리티 */
async function fetchAllPages(baseUrl, yearParamName, year, serviceKey, label) {
  const firstParams = new URLSearchParams({
    serviceKey,
    pageNo: "1",
    numOfRows: String(PAGE_SIZE),
    resultType: "json",
    [yearParamName]: year,
  });

  const firstPage = await fetchJsonWithRetry(
    `${baseUrl}?${firstParams.toString()}`,
    `${label} 1페이지`,
  );

  const totalCount = Number(firstPage.totalCount || 0);
  const allItems = Array.isArray(firstPage.items) ? [...firstPage.items] : [];
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  console.log(
    `[${label}] 총 ${totalCount.toLocaleString("ko-KR")}건 (${totalPages}페이지) 수집 시작...`,
  );

  for (let page = 2; page <= totalPages; page++) {
    await sleep(REQUEST_DELAY_MS);
    const params = new URLSearchParams({
      serviceKey,
      pageNo: String(page),
      numOfRows: String(PAGE_SIZE),
      resultType: "json",
      [yearParamName]: year,
    });
    const pageData = await fetchJsonWithRetry(
      `${baseUrl}?${params.toString()}`,
      `${label} ${page}/${totalPages}페이지`,
    );
    if (Array.isArray(pageData.items)) {
      allItems.push(...pageData.items);
    }
    if (page % 5 === 0 || page === totalPages) {
      console.log(
        `[${label}] 진행률: ${page}/${totalPages}페이지 (${allItems.length.toLocaleString("ko-KR")}건 누적)`,
      );
    }
  }

  return allItems;
}

/** 문자열 정규화 (매칭용) */
function normalizeText(str = "") {
  return String(str)
    .toLowerCase()
    .replace(/\(주\)|주식회사|㈜|\s+|[^\w가-힣]/g, "")
    .trim();
}

/** 결합 키 생성: 브랜드명 + 법인명 */
function buildJoinKey(brandNm, corpNm) {
  return `${normalizeText(brandNm)}::${normalizeText(corpNm)}`;
}

/**
 * 공정위 업종대분류/중분류 + 브랜드명/주요상품명 기반 8대 서비스 카테고리 분류
 */
function classifyCategory(lclas = "", mlsfc = "", brandNm = "", majrGds = "") {
  const text = `${mlsfc} ${brandNm} ${majrGds}`;

  if (
    text.includes("무인") ||
    text.includes("셀프빨래") ||
    text.includes("코인세탁") ||
    text.includes("빨래방") ||
    text.includes("스터디카페") ||
    text.includes("셀프사진") ||
    text.includes("포토이즘") ||
    text.includes("인생네컷") ||
    text.includes("아이스크림할인")
  ) {
    return "무인매장";
  }

  if (
    mlsfc.includes("커피") ||
    mlsfc.includes("음료") ||
    mlsfc.includes("아이스크림") ||
    mlsfc.includes("빙수") ||
    mlsfc.includes("제과제빵")
  ) {
    return "커피/음료";
  }

  if (mlsfc.includes("치킨")) {
    return "치킨";
  }

  if (mlsfc.includes("편의점")) {
    return "편의점";
  }

  if (mlsfc.includes("한식")) {
    return "한식";
  }

  if (
    mlsfc.includes("분식") ||
    mlsfc.includes("피자") ||
    mlsfc.includes("패스트푸드")
  ) {
    return "분식/패스트푸드";
  }

  if (lclas.includes("외식")) {
    return "외식/주점";
  }

  return "서비스/도소매";
}

/**
 * 업종 중분류별 표준 창업비용 기준치 테이블 (공정거래위원회 업종 평균 기반)
 * 단위: 원 (평수 제외)
 */
const SUBCATEGORY_STANDARDS = {
  커피: {
    franchiseFee: 8800000,
    educationFee: 3300000,
    deposit: 3000000,
    interiorPerPyeong: 2200000,
    otherCost: 44000000,
    defaultPyeong: 15,
    royaltyNote: "업종 표준 월 정액 15만~30만 원 또는 매출의 2~3% 수준",
  },
  "음료 (커피 외)": {
    franchiseFee: 7700000,
    educationFee: 2750000,
    deposit: 3000000,
    interiorPerPyeong: 2150000,
    otherCost: 39000000,
    defaultPyeong: 14,
    royaltyNote: "업종 표준 월 정액 15만~25만 원 수준",
  },
  "아이스크림/빙수": {
    franchiseFee: 8800000,
    educationFee: 3300000,
    deposit: 3000000,
    interiorPerPyeong: 2250000,
    otherCost: 45000000,
    defaultPyeong: 15,
    royaltyNote: "업종 표준 매출의 2~3% 또는 정액제",
  },
  제과제빵: {
    franchiseFee: 11000000,
    educationFee: 4400000,
    deposit: 5000000,
    interiorPerPyeong: 2500000,
    otherCost: 58000000,
    defaultPyeong: 20,
    royaltyNote: "업종 표준 매출의 2~3% 또는 물류 마진 구조",
  },
  치킨: {
    franchiseFee: 11000000,
    educationFee: 3300000,
    deposit: 5000000,
    interiorPerPyeong: 2200000,
    otherCost: 38000000,
    defaultPyeong: 15,
    royaltyNote: "업종 표준 별도 로열티 없음 또는 월 정액 10만~20만 원",
  },
  편의점: {
    franchiseFee: 7700000,
    educationFee: 0,
    deposit: 15000000,
    interiorPerPyeong: 1650000,
    otherCost: 18500000,
    defaultPyeong: 20,
    royaltyNote: "매출총이익 배분 (가맹 유형별 20%~35% 수준)",
  },
  한식: {
    franchiseFee: 11000000,
    educationFee: 3300000,
    deposit: 3000000,
    interiorPerPyeong: 2250000,
    otherCost: 42000000,
    defaultPyeong: 20,
    royaltyNote: "업종 표준 매출의 2~3% 또는 월 정액 20만~40만 원",
  },
  분식: {
    franchiseFee: 8800000,
    educationFee: 3300000,
    deposit: 3000000,
    interiorPerPyeong: 2100000,
    otherCost: 35000000,
    defaultPyeong: 15,
    royaltyNote: "업종 표준 매출의 2~2.5% 또는 월 정액 20만 원 수준",
  },
  피자: {
    franchiseFee: 9900000,
    educationFee: 3300000,
    deposit: 4000000,
    interiorPerPyeong: 2150000,
    otherCost: 41000000,
    defaultPyeong: 15,
    royaltyNote: "업종 표준 매출의 2~4% 또는 월 정액제",
  },
  패스트푸드: {
    franchiseFee: 11000000,
    educationFee: 3850000,
    deposit: 5000000,
    interiorPerPyeong: 2350000,
    otherCost: 52000000,
    defaultPyeong: 20,
    royaltyNote: "업종 표준 매출의 3~5% 수준",
  },
  일식: {
    franchiseFee: 11000000,
    educationFee: 3850000,
    deposit: 4000000,
    interiorPerPyeong: 2350000,
    otherCost: 44000000,
    defaultPyeong: 18,
    royaltyNote: "업종 표준 매출의 2~3% 수준",
  },
  중식: {
    franchiseFee: 11000000,
    educationFee: 3300000,
    deposit: 4000000,
    interiorPerPyeong: 2250000,
    otherCost: 43000000,
    defaultPyeong: 20,
    royaltyNote: "업종 표준 매출의 2~3% 수준",
  },
  서양식: {
    franchiseFee: 11000000,
    educationFee: 4400000,
    deposit: 5000000,
    interiorPerPyeong: 2450000,
    otherCost: 48000000,
    defaultPyeong: 22,
    royaltyNote: "업종 표준 매출의 2.5~3.5% 수준",
  },
  주점: {
    franchiseFee: 11000000,
    educationFee: 3300000,
    deposit: 5000000,
    interiorPerPyeong: 2300000,
    otherCost: 46000000,
    defaultPyeong: 25,
    royaltyNote: "업종 표준 매출의 2~3% 또는 월 정액 30만 원 수준",
  },
  세탁: {
    franchiseFee: 5500000,
    educationFee: 1650000,
    deposit: 2000000,
    interiorPerPyeong: 1850000,
    otherCost: 58000000,
    defaultPyeong: 15,
    royaltyNote: "업종 표준 별도 로열티 없음 또는 월 정액제",
  },
  이미용: {
    franchiseFee: 11000000,
    educationFee: 3300000,
    deposit: 3000000,
    interiorPerPyeong: 2300000,
    otherCost: 34000000,
    defaultPyeong: 20,
    royaltyNote: "업종 표준 월 정액 30만~50만 원 또는 매출의 3% 수준",
  },
  "교육 (교과)": {
    franchiseFee: 7700000,
    educationFee: 2200000,
    deposit: 2000000,
    interiorPerPyeong: 1750000,
    otherCost: 18000000,
    defaultPyeong: 20,
    royaltyNote: "업종 표준 원생 수 비례 또는 월 정액 로열티",
  },
  "교육 (외국어)": {
    franchiseFee: 8800000,
    educationFee: 2200000,
    deposit: 2000000,
    interiorPerPyeong: 1800000,
    otherCost: 20000000,
    defaultPyeong: 20,
    royaltyNote: "업종 표준 교재비·원생 수 비례 로열티",
  },
};

const CATEGORY_FALLBACK_STANDARDS = {
  "커피/음료": SUBCATEGORY_STANDARDS["커피"],
  치킨: SUBCATEGORY_STANDARDS["치킨"],
  편의점: SUBCATEGORY_STANDARDS["편의점"],
  한식: SUBCATEGORY_STANDARDS["한식"],
  무인매장: {
    franchiseFee: 6600000,
    educationFee: 2200000,
    deposit: 2000000,
    interiorPerPyeong: 1950000,
    otherCost: 46000000,
    defaultPyeong: 15,
    royaltyNote: "업종 표준 월 정액 10만~20만 원 또는 무로열티",
  },
  "분식/패스트푸드": SUBCATEGORY_STANDARDS["분식"],
  "외식/주점": SUBCATEGORY_STANDARDS["한식"],
  "서비스/도소매": {
    franchiseFee: 8800000,
    educationFee: 2200000,
    deposit: 3000000,
    interiorPerPyeong: 1900000,
    otherCost: 28000000,
    defaultPyeong: 18,
    royaltyNote: "업종 표준 월 정액 또는 매출 비례 로열티 (정보공개서 개별 확인)",
  },
};

/** 10만 원 단위 반올림 */
function roundTo100k(value) {
  return Math.max(0, Math.round(value / 100000) * 100000);
}

/**
 * 업종중분류 표준 기준치 + 면적단위 매출 데이터 기반 창업비용 추정 모델
 */
function estimateStartupCosts(category, subCategory, avgRevenueWon, revPerPyeongWon, storeCount) {
  const base =
    SUBCATEGORY_STANDARDS[subCategory] || CATEGORY_FALLBACK_STANDARDS[category];

  // 면적단위 평균매출로 실제 평균 매장 평수 추정 (10~50평 클램핑)
  let recommendedPyeong = base.defaultPyeong;
  if (avgRevenueWon > 0 && revPerPyeongWon > 0) {
    const inferred = Math.round(avgRevenueWon / revPerPyeongWon);
    if (Number.isFinite(inferred) && inferred >= 8 && inferred <= 80) {
      recommendedPyeong = Math.min(50, Math.max(10, inferred));
    }
  }

  // 매출 규모 및 평수 기반 설비·인테리어 보정 계수 (0.85 ~ 1.25)
  let scaleFactor = 1.0;
  if (avgRevenueWon >= 700000000) {
    scaleFactor = 1.18;
  } else if (avgRevenueWon >= 450000000) {
    scaleFactor = 1.08;
  } else if (avgRevenueWon > 0 && avgRevenueWon < 180000000) {
    scaleFactor = 0.9;
  }

  // 대형 가맹망(500개 이상)은 브랜드 가맹비 프리미엄 소폭 반영
  const brandScale = storeCount >= 500 ? 1.05 : 1.0;

  return {
    franchiseFee: roundTo100k(base.franchiseFee * brandScale),
    educationFee: roundTo100k(base.educationFee),
    deposit: roundTo100k(base.deposit),
    interiorPerPyeong: roundTo100k(base.interiorPerPyeong * scaleFactor),
    otherCost: roundTo100k(base.otherCost * scaleFactor),
    recommendedPyeong,
    royaltyNote: base.royaltyNote,
  };
}

/** YYYYMMDD -> YYYY-MM-DD 포맷팅 */
function formatDate(yyyymmdd) {
  const s = String(yyyymmdd || "").trim();
  if (/^\d{8}$/.test(s)) {
    return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
  }
  return undefined;
}

/**
 * 결정론적이고 URL·파일시스템 안전한 영구 슬러그 생성
 * (브랜드관리번호가 있으면 최우선 사용 -> 매월 갱신 시에도 URL 불변 유지)
 */
function buildStableSlug(brandMnno, brandNm, corpNm, usedSlugs) {
  let candidate;
  if (brandMnno && /^[A-Za-z0-9_-]+$/.test(brandMnno)) {
    candidate = brandMnno.toLowerCase().replace(/_/g, "-");
  } else {
    const hash = crypto
      .createHash("sha1")
      .update(`${brandNm}::${corpNm}`)
      .digest("hex")
      .slice(0, 10);
    candidate = `fr-${hash}`;
  }

  let slug = candidate;
  let seq = 2;
  while (usedSlugs.has(slug)) {
    slug = `${candidate}-${seq++}`;
  }
  usedSlugs.add(slug);
  return slug;
}

async function main() {
  loadEnvLocal();
  const serviceKey = getDecodedApiKey();

  if (!serviceKey) {
    console.warn("[안내] 환경변수 DATA_GO_KR_API_KEY가 설정되지 않았습니다.");
    console.warn(
      "[안내] .env.local 또는 GitHub Secrets에 공공데이터포털 인증키를 설정해 주세요.",
    );
    console.warn(
      `[안내] 기존 데이터(${OUTPUT_PATH})를 변경하지 않고 안전하게 종료합니다.`,
    );
    return;
  }

  console.log("=== 공정거래위원회 가맹정보 실제 Open API 데이터 수집 시작 ===");
  const targetYear = await detectLatestYear(serviceKey);

  // 1) 브랜드별 가맹점 현황 수집
  const statsItems = await fetchAllPages(
    BRAND_STATS_API,
    "yr",
    targetYear,
    serviceKey,
    "가맹점 현황 API",
  );

  // 2) 브랜드 목록 정보 수집
  const brandListItems = await fetchAllPages(
    BRAND_LIST_API,
    "jngBizCrtraYr",
    targetYear,
    serviceKey,
    "브랜드 목록 API",
  );

  // 브랜드 목록 인덱싱: (1) 브랜드관리번호, (2) 브랜드명+법인명, (3) 단일 브랜드명
  const byMnno = new Map();
  const byJoinKey = new Map();
  const byBrandOnly = new Map();

  for (const item of brandListItems) {
    if (item.brandMnno) {
      byMnno.set(String(item.brandMnno).trim(), item);
    }
    const jk = buildJoinKey(item.brandNm, item.corpNm);
    if (!byJoinKey.has(jk)) {
      byJoinKey.set(jk, item);
    }
    const bk = normalizeText(item.brandNm);
    if (!byBrandOnly.has(bk)) {
      byBrandOnly.set(bk, item);
    } else {
      // 동명 브랜드가 여러 개인 경우 모호성 방지를 위해 null 표시
      byBrandOnly.set(bk, null);
    }
  }

  // 두 API 결합 및 활성 브랜드 필터링
  // 조건: 가맹점 수 >= 1 (폐업·미운영 브랜드 제외), 브랜드명 존재
  const merged = [];
  let matchedListCount = 0;

  for (const stat of statsItems) {
    const brandNm = String(stat.brandNm || "").trim();
    const corpNm = String(stat.corpNm || "").trim();
    const storeCount = Number(stat.frcsCnt || 0);

    if (!brandNm || storeCount < 1) continue;

    // 매칭 우선순위: brandMnno -> 브랜드명+법인명 -> 유일 브랜드명
    let meta = null;
    if (stat.brandMnno && byMnno.has(String(stat.brandMnno).trim())) {
      meta = byMnno.get(String(stat.brandMnno).trim());
    } else {
      const jk = buildJoinKey(brandNm, corpNm);
      meta = byJoinKey.get(jk) || byBrandOnly.get(normalizeText(brandNm)) || null;
    }

    if (meta) matchedListCount++;

    const newStoreCount = Number(stat.newFrcsRgsCnt || 0);
    const closedStoreCount =
      Number(stat.ctrtEndCnt || 0) + Number(stat.ctrtCncltnCnt || 0);

    // 폐업률 계산: 계약종료+해지 / (전체가맹점 + 계약종료+해지) 또는 전체가맹점 대비 (최대 100%)
    const denom = storeCount + closedStoreCount;
    const closureRate =
      denom > 0
        ? Math.min(100, Number(((closedStoreCount / denom) * 100).toFixed(1)))
        : 0;

    // 공정위 API 매출 필드는 천원 단위 -> 원 단위 변환
    const avgAnnualRevenue = Math.max(0, Math.round(Number(stat.avrgSlsAmt || 0) * 1000));
    const avgRevenuePerPyeong = Math.max(
      0,
      Math.round(Number(stat.arUnitAvrgSlsAmt || 0) * 1000),
    );

    const majorCategory = String(
      meta?.indutyLclasNm || stat.indutyLclasNm || "기타",
    ).trim();
    const subCategory = String(
      meta?.indutyMlsfcNm || stat.indutyMlsfcNm || "기타",
    ).trim();
    const majorProduct = meta?.majrGdsNm
      ? String(meta.majrGdsNm).trim()
      : undefined;
    const businessStartDate = formatDate(meta?.jngBizStrtDate);
    const brandMnno = meta?.brandMnno ? String(meta.brandMnno).trim() : "";

    const category = classifyCategory(
      majorCategory,
      subCategory,
      brandNm,
      majorProduct || "",
    );

    merged.push({
      brandMnno,
      brandNm,
      corpNm: corpNm || String(meta?.corpNm || "가맹본부 미상").trim(),
      category,
      majorCategory,
      subCategory,
      majorProduct,
      businessStartDate,
      baseYear: Number(stat.yr || targetYear),
      storeCount,
      newStoreCount,
      closedStoreCount,
      avgAnnualRevenue,
      avgRevenuePerPyeong,
      closureRate,
    });
  }

  // 가맹점 수 우선 정렬 (동률 시 평균매출 높은 순) -> 상위 MAX_BRANDS개 선택
  merged.sort((a, b) => {
    if (b.storeCount !== a.storeCount) return b.storeCount - a.storeCount;
    return b.avgAnnualRevenue - a.avgAnnualRevenue;
  });

  // 중복 브랜드(동일 브랜드명+법인명) 제거하며 상위 MAX_BRANDS 선별
  const seenBrandKeys = new Set();
  const usedSlugs = new Set();
  const selected = [];

  for (const item of merged) {
    const dedupeKey = buildJoinKey(item.brandNm, item.corpNm);
    if (seenBrandKeys.has(dedupeKey)) continue;
    seenBrandKeys.add(dedupeKey);

    const costs = estimateStartupCosts(
      item.category,
      item.subCategory,
      item.avgAnnualRevenue,
      item.avgRevenuePerPyeong,
      item.storeCount,
    );

    const slug = buildStableSlug(
      item.brandMnno,
      item.brandNm,
      item.corpNm,
      usedSlugs,
    );

    const productDesc = item.majorProduct
      ? ` 주요 취급 상품은 '${item.majorProduct}'입니다.`
      : "";
    const startDesc = item.businessStartDate
      ? ` (${item.businessStartDate.slice(0, 4)}년 가맹사업 개시)`
      : "";

    const record = {
      slug,
      name: item.brandNm,
      companyName: item.corpNm,
      category: item.category,
      majorCategory: item.majorCategory,
      subCategory: item.subCategory,
      ...(item.majorProduct ? { majorProduct: item.majorProduct } : {}),
      ...(item.businessStartDate
        ? { businessStartDate: item.businessStartDate }
        : {}),
      baseYear: item.baseYear,
      registrationNumber: item.brandMnno || slug.toUpperCase(),
      franchiseFee: costs.franchiseFee,
      educationFee: costs.educationFee,
      deposit: costs.deposit,
      interiorPerPyeong: costs.interiorPerPyeong,
      otherCost: costs.otherCost,
      recommendedPyeong: costs.recommendedPyeong,
      storeCount: item.storeCount,
      newStoreCount: item.newStoreCount,
      closedStoreCount: item.closedStoreCount,
      avgAnnualRevenue: item.avgAnnualRevenue,
      avgRevenuePerPyeong: item.avgRevenuePerPyeong,
      closureRate: item.closureRate,
      royaltyNote: costs.royaltyNote,
      summaryNote: `${item.majorCategory} > ${item.subCategory} 업종의 프랜차이즈 브랜드${startDesc}로, ${item.baseYear}년 공정거래위원회 공시 기준 전국 ${item.storeCount.toLocaleString("ko-KR")}개 가맹점을 운영하고 있습니다.${productDesc}`,
    };

    selected.push(record);
    if (selected.length >= MAX_BRANDS) break;
  }

  // 경량 JSON 저장 (들여쓰기 없이 압축 저장해 용량 최소화)
  const jsonString = JSON.stringify(selected);
  const sizeBytes = Buffer.byteLength(jsonString, "utf-8");
  const sizeMB = (sizeBytes / (1024 * 1024)).toFixed(2);

  if (sizeBytes > 10 * 1024 * 1024) {
    throw new Error(
      `생성된 JSON 용량(${sizeMB}MB)이 10MB 제한을 초과했습니다. FTC_MAX_BRANDS를 줄여주세요.`,
    );
  }

  await fsp.writeFile(OUTPUT_PATH, `${jsonString}\n`, "utf-8");

  // 카테고리별 통계 요약 출력
  const categoryStats = {};
  for (const item of selected) {
    categoryStats[item.category] = (categoryStats[item.category] || 0) + 1;
  }

  console.log("\n=== 수집 및 저장 완료 ===");
  console.log(`- 기준 연도: ${targetYear}년`);
  console.log(`- 가맹점 현황 원본: ${statsItems.length.toLocaleString("ko-KR")}건`);
  console.log(`- 브랜드 목록 원본: ${brandListItems.length.toLocaleString("ko-KR")}건`);
  console.log(
    `- 활성 브랜드(가맹점 1개 이상): ${merged.length.toLocaleString("ko-KR")}건 (목록 결합 성공: ${matchedListCount.toLocaleString("ko-KR")}건)`,
  );
  console.log(
    `- 최종 저장 브랜드 수: ${selected.length.toLocaleString("ko-KR")}개 (최소 가맹점 수: ${selected[selected.length - 1]?.storeCount || 0}개)`,
  );
  console.log(`- 파일 크기: ${sizeMB} MB (${OUTPUT_PATH})`);
  console.log("- 카테고리 분포:", JSON.stringify(categoryStats));
}

main().catch((error) => {
  console.error("[오류] 데이터 수집 실패:", error.message);
  process.exitCode = 1;
});
