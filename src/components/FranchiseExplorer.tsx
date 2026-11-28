"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  FRANCHISE_CATEGORIES,
  Franchise,
  FranchiseCategory,
} from "@/types/franchise";
import {
  calculateStartupCost,
  formatKRW,
  formatRevenueKRW,
} from "@/lib/franchise";

type SortKey = "stores" | "sales" | "cost" | "closure";

const PAGE_STEP = 24;

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: "stores", label: "가맹점 수 많은 순" },
  { key: "sales", label: "평균 매출 높은 순" },
  { key: "cost", label: "초기 창업비용 낮은 순" },
  { key: "closure", label: "폐업률 낮은 순" },
];

/** 외부 공유용 영문 URL 슬러그 <-> 한글 업종 매핑 */
const CATEGORY_TO_PARAM: Record<FranchiseCategory, string> = {
  "커피/음료": "coffee",
  치킨: "chicken",
  편의점: "convenience",
  한식: "korean",
  무인매장: "unmanned",
  "분식/패스트푸드": "snack",
  "외식/주점": "dining",
  "서비스/도소매": "service",
};

const PARAM_TO_CATEGORY: Record<string, FranchiseCategory> = Object.fromEntries(
  Object.entries(CATEGORY_TO_PARAM).map(([ko, en]) => [en, ko as FranchiseCategory]),
);

function parseCategoryParam(raw: string | null): "전체" | FranchiseCategory {
  if (!raw || raw === "all") return "전체";
  const lower = raw.trim().toLowerCase();
  if (PARAM_TO_CATEGORY[lower]) return PARAM_TO_CATEGORY[lower];
  if ((FRANCHISE_CATEGORIES as readonly string[]).includes(raw)) {
    return raw as FranchiseCategory;
  }
  return "전체";
}

function parseSortParam(raw: string | null): SortKey {
  if (!raw) return "stores";
  const lower = raw.trim().toLowerCase();
  if (lower === "revenue") return "sales";
  if (
    lower === "stores" ||
    lower === "sales" ||
    lower === "cost" ||
    lower === "closure"
  ) {
    return lower;
  }
  return "stores";
}

const CATEGORY_BADGE_STYLES: Record<FranchiseCategory, string> = {
  "커피/음료": "bg-amber-50 text-amber-800 border-amber-200",
  치킨: "bg-orange-50 text-orange-800 border-orange-200",
  편의점: "bg-sky-50 text-sky-800 border-sky-200",
  한식: "bg-emerald-50 text-emerald-800 border-emerald-200",
  무인매장: "bg-violet-50 text-violet-800 border-violet-200",
  "분식/패스트푸드": "bg-rose-50 text-rose-800 border-rose-200",
  "외식/주점": "bg-teal-50 text-teal-800 border-teal-200",
  "서비스/도소매": "bg-slate-100 text-slate-700 border-slate-200",
};

interface FranchiseExplorerProps {
  franchises: Franchise[];
}

export default function FranchiseExplorer({
  franchises,
}: FranchiseExplorerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [searchQuery, setSearchQuery] = useState(() => searchParams.get("q") || "");
  const [selectedCategory, setSelectedCategory] = useState<
    "전체" | FranchiseCategory
  >(() => parseCategoryParam(searchParams.get("category")));
  const [sortKey, setSortKey] = useState<SortKey>(() =>
    parseSortParam(searchParams.get("sort")),
  );
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_STEP);
  const [copied, setCopied] = useState(false);

  // 브라우저 뒤로가기/앞으로가기 또는 외부 딥링크 진입 시 URL 파라미터 동기화
  useEffect(() => {
    setSelectedCategory(parseCategoryParam(searchParams.get("category")));
    setSortKey(parseSortParam(searchParams.get("sort")));
    setSearchQuery(searchParams.get("q") || "");
  }, [searchParams]);

  const syncUrlParams = useCallback(
    (
      nextCategory: "전체" | FranchiseCategory,
      nextSort: SortKey,
      nextQuery: string,
    ) => {
      const params = new URLSearchParams();
      if (nextCategory !== "전체") {
        params.set("category", CATEGORY_TO_PARAM[nextCategory]);
      }
      if (nextSort !== "stores") {
        params.set("sort", nextSort);
      }
      const trimmedQ = nextQuery.trim();
      if (trimmedQ) {
        params.set("q", trimmedQ);
      }

      const qs = params.toString();
      const targetUrl = qs ? `${pathname}?${qs}` : pathname;
      router.replace(targetUrl, { scroll: false });
    },
    [pathname, router],
  );

  const handleCopyShareLink = async () => {
    try {
      const shareUrl = window.location.href;
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // 클립보드 권한 미지원 환경 폴백
      const input = document.createElement("input");
      input.value = window.location.href;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { 전체: franchises.length };
    for (const item of franchises) {
      counts[item.category] = (counts[item.category] || 0) + 1;
    }
    return counts;
  }, [franchises]);

  const filteredAndSorted = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    const filtered = franchises.filter((item) => {
      const matchesCategory =
        selectedCategory === "전체" || item.category === selectedCategory;
      const matchesQuery =
        normalizedQuery.length === 0 ||
        item.name.toLowerCase().includes(normalizedQuery) ||
        item.companyName.toLowerCase().includes(normalizedQuery) ||
        item.category.toLowerCase().includes(normalizedQuery) ||
        (item.subCategory?.toLowerCase().includes(normalizedQuery) ?? false);

      return matchesCategory && matchesQuery;
    });

    return [...filtered].sort((a, b) => {
      switch (sortKey) {
        case "stores":
          return b.storeCount - a.storeCount;
        case "sales":
          return b.avgAnnualRevenue - a.avgAnnualRevenue;
        case "cost":
          return calculateStartupCost(a, 15) - calculateStartupCost(b, 15);
        case "closure":
          return a.closureRate - b.closureRate;
        default:
          return 0;
      }
    });
  }, [franchises, searchQuery, selectedCategory, sortKey]);

  const visibleItems = useMemo(
    () => filteredAndSorted.slice(0, visibleCount),
    [filteredAndSorted, visibleCount],
  );

  const totalStores = useMemo(
    () => franchises.reduce((sum, item) => sum + item.storeCount, 0),
    [franchises],
  );

  const latestYear = franchises[0]?.baseYear || 2025;

  const handleCategoryChange = (cat: "전체" | FranchiseCategory) => {
    setSelectedCategory(cat);
    setVisibleCount(PAGE_STEP);
    syncUrlParams(cat, sortKey, searchQuery);
  };

  const handleSortChange = (key: SortKey) => {
    setSortKey(key);
    setVisibleCount(PAGE_STEP);
    syncUrlParams(selectedCategory, key, searchQuery);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setVisibleCount(PAGE_STEP);
    syncUrlParams(selectedCategory, sortKey, value);
  };

  return (
    <>
      {/* 상단 히어로 섹션 */}
      <section className="border-b border-slate-200 bg-gradient-to-b from-slate-900 via-slate-900 to-blue-950 text-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-blue-500/15 px-3 py-1 text-xs font-semibold text-blue-200">
              {latestYear}년 공정거래위원회 가맹점 현황 공식 통계 및 업종 표준 창업비용 기준
            </span>
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-4xl leading-snug">
              프랜차이즈 창업비용·평균매출·폐업률
              <br className="hidden sm:inline" /> 공식 비교 허브
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
              공정거래위원회 공식 등록 주요{" "}
              <strong className="text-white">
                {franchises.length.toLocaleString("ko-KR")}개
              </strong>{" "}
              활성 프랜차이즈(총{" "}
              <strong className="text-white">
                {totalStores.toLocaleString("ko-KR")}개
              </strong>{" "}
              가맹점)의 평균 연매출·폐업률과 업종 표준 창업비용을 한눈에
              비교하고 평수별 창업비용을 시뮬레이션해 보세요.
            </p>
          </div>

          {/* 실시간 브랜드 검색 인풋 */}
          <div className="mt-7 max-w-2xl">
            <label htmlFor="brand-search" className="sr-only">
              브랜드명, 가맹본부, 업종 검색
            </label>
            <div className="relative">
              <input
                id="brand-search"
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="브랜드명, 가맹본부, 세부 업종을 입력하세요 (예: 메가, 교촌, CU, 파리바게뜨)"
                className="w-full rounded-xl border border-slate-700 bg-white px-4 py-3.5 pr-24 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 shadow-lg focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-200 cursor-pointer"
                >
                  초기화
                </button>
              ) : (
                <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                  실시간 검색
                </span>
              )}
            </div>
          </div>

          {/* 업종별 빠른 필터 탭 + 현재 조건 링크 복사 */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="업종별 빠른 필터"
              className="flex flex-wrap gap-2"
            >
              {(["전체", ...FRANCHISE_CATEGORIES] as const).map((category) => {
                const isActive = selectedCategory === category;
                const count = categoryCounts[category] || 0;

                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleCategoryChange(category)}
                    className={`rounded-full px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                      isActive
                        ? "bg-blue-600 text-white shadow-md ring-1 ring-blue-400"
                        : "bg-white/10 text-slate-200 hover:bg-white/20"
                    }`}
                  >
                    {category}{" "}
                    <span
                      className={`ml-1 text-[11px] ${
                        isActive ? "text-blue-100" : "text-slate-400"
                      }`}
                    >
                      {count.toLocaleString("ko-KR")}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3.5 py-2 text-xs font-bold text-emerald-100 transition-colors hover:bg-emerald-500/30 cursor-pointer shrink-0"
            >
              {copied ? "✓ 링크 복사 완료!" : "🔗 현재 조건 링크 복사"}
            </button>
          </div>
        </div>
      </section>

      {/* 정렬 컨트롤 & 브랜드 카드 그리드 */}
      <section
        id="brand-directory"
        className="mx-auto max-w-6xl px-4 py-10 sm:px-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              {selectedCategory === "전체"
                ? "전체 프랜차이즈 비교 목록"
                : `${selectedCategory} 업종 비교 목록`}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              검색 결과{" "}
              <strong className="text-slate-800">
                {filteredAndSorted.length.toLocaleString("ko-KR")}개
              </strong>{" "}
              브랜드 · 공정거래위원회 가맹점 현황 공식 통계 및 업종 표준 창업비용(15평) 기준
            </p>
          </div>

          {/* 정렬 토글 */}
          <div
            role="group"
            aria-label="브랜드 정렬 기준"
            className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs"
          >
            {SORT_OPTIONS.map((option) => {
              const isSelected = sortKey === option.key;
              return (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => handleSortChange(option.key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-slate-900 text-white shadow-xs"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 카드 그리드 */}
        {visibleItems.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <p className="text-base font-semibold text-slate-700">
              조건에 일치하는 프랜차이즈 브랜드가 없습니다.
            </p>
            <p className="mt-1.5 text-sm text-slate-500">
              검색어를 줄이거나 &apos;전체&apos; 업종 탭을 선택해 다시 확인해
              보세요.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("전체");
                setSortKey("stores");
                setVisibleCount(PAGE_STEP);
                syncUrlParams("전체", "stores", "");
              }}
              className="mt-5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
            >
              필터 초기화
            </button>
          </div>
        ) : (
          <>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleItems.map((franchise) => {
                const cost15 = calculateStartupCost(franchise, 15);
                const badgeStyle = CATEGORY_BADGE_STYLES[franchise.category];
                const isLowClosure = franchise.closureRate <= 3.0;

                return (
                  <article
                    key={franchise.slug}
                    className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${badgeStyle}`}
                          >
                            {franchise.category}
                          </span>
                          {franchise.subCategory && (
                            <span className="text-[11px] font-medium text-slate-400">
                              {franchise.subCategory}
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-semibold text-slate-600 shrink-0">
                          가맹점 {franchise.storeCount.toLocaleString("ko-KR")}개
                        </span>
                      </div>

                      <div className="mt-3">
                        <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-700 transition-colors line-clamp-1">
                          <Link href={`/brand/${franchise.slug}`}>
                            {franchise.name}
                          </Link>
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                          {franchise.companyName} · {franchise.baseYear}년 공시
                        </p>
                      </div>

                      <dl className="mt-5 space-y-2.5 rounded-xl bg-slate-50 p-3.5 text-sm">
                        <div className="flex items-center justify-between">
                          <dt className="text-slate-500 text-xs sm:text-sm">
                            15평 예상 창업비용
                          </dt>
                          <dd className="font-bold text-slate-900">
                            {formatKRW(cost15)}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between">
                          <dt className="text-slate-500 text-xs sm:text-sm">
                            가맹점 평균 연매출
                          </dt>
                          <dd
                            className={`font-bold ${
                              franchise.avgAnnualRevenue > 0
                                ? "text-blue-700"
                                : "text-slate-400"
                            }`}
                          >
                            {formatRevenueKRW(franchise.avgAnnualRevenue)}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between">
                          <dt className="text-slate-500 text-xs sm:text-sm">
                            최근 연도 폐업률
                          </dt>
                          <dd
                            className={`font-bold ${
                              isLowClosure
                                ? "text-emerald-700"
                                : franchise.closureRate >= 10
                                  ? "text-rose-600"
                                  : "text-slate-800"
                            }`}
                          >
                            {franchise.closureRate.toFixed(1)}%
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs text-slate-500">
                        권장 {franchise.recommendedPyeong}평 · 평당 인테리어{" "}
                        {formatKRW(franchise.interiorPerPyeong)}
                      </span>
                      <Link
                        href={`/brand/${franchise.slug}`}
                        className="inline-flex items-center text-xs font-bold text-blue-700 group-hover:text-blue-800 shrink-0"
                      >
                        상세 시뮬레이션 →
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* 대용량 리스트 점진적 로드 버튼 */}
            {visibleCount < filteredAndSorted.length && (
              <div className="mt-8 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_STEP)}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-800 shadow-xs transition-colors hover:border-blue-400 hover:bg-blue-50 hover:text-blue-800 cursor-pointer"
                >
                  브랜드 더 보기 (
                  {visibleItems.length.toLocaleString("ko-KR")} /{" "}
                  {filteredAndSorted.length.toLocaleString("ko-KR")}개 표시 중)
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </>
  );
}
