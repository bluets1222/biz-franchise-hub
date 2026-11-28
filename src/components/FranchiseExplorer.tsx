"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  FRANCHISE_CATEGORIES,
  Franchise,
  FranchiseCategory,
} from "@/types/franchise";
import {
  calculateStartupCost,
  estimateNetMargin,
  formatKRW,
  formatRevenueKRW,
} from "@/lib/franchise";

type SortKey = "stores" | "sales" | "profit" | "cost" | "closure";
type SizeKey = "all" | "large" | "mid" | "small" | "mini";
type ViewMode = "card" | "table";

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: "stores", label: "가맹점 수 많은 순" },
  { key: "sales", label: "평균 매출 높은 순" },
  { key: "profit", label: "추정 순이익 높은 순" },
  { key: "cost", label: "초기 창업비용 낮은 순" },
  { key: "closure", label: "폐업률 낮은 순" },
];

const SIZE_OPTIONS: { key: SizeKey; label: string }[] = [
  { key: "all", label: "전체 규모" },
  { key: "large", label: "대형 (500개 이상)" },
  { key: "mid", label: "중형 (100~499개)" },
  { key: "small", label: "소형 (30~99개)" },
  { key: "mini", label: "소규모 (29개 이하)" },
];

function matchesSize(storeCount: number, size: SizeKey): boolean {
  switch (size) {
    case "large":
      return storeCount >= 500;
    case "mid":
      return storeCount >= 100 && storeCount < 500;
    case "small":
      return storeCount >= 30 && storeCount < 100;
    case "mini":
      return storeCount < 30;
    default:
      return true;
  }
}

/** 외부 공유용 영문 URL 값 <-> 한글 업종 매핑 */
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
  Object.entries(CATEGORY_TO_PARAM).map(([ko, en]) => [
    en,
    ko as FranchiseCategory,
  ]),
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
    lower === "profit" ||
    lower === "cost" ||
    lower === "closure"
  ) {
    return lower;
  }
  return "stores";
}

function parseSizeParam(raw: string | null): SizeKey {
  if (raw === "large" || raw === "mid" || raw === "small" || raw === "mini") {
    return raw;
  }
  return "all";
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

  // URL 파라미터를 단일 기준으로 삼아 딥링크와 화면 상태를 일치시킴
  const selectedCategory = parseCategoryParam(searchParams.get("category"));
  const rawSub = searchParams.get("sub") || "";
  const sortKey = parseSortParam(searchParams.get("sort"));
  const size = parseSizeParam(searchParams.get("size"));
  const onlyRevenue = searchParams.get("rev") === "1";
  const viewMode: ViewMode =
    searchParams.get("view") === "table" ? "table" : "card";

  const [searchQuery, setSearchQuery] = useState(
    () => searchParams.get("q") || "",
  );
  const [extraCount, setExtraCount] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setSearchQuery(searchParams.get("q") || "");
  }, [searchParams]);

  const pageStep = viewMode === "table" ? 50 : 24;
  const visibleCount = pageStep + extraCount;

  const updateParams = (patch: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value === null || value === "") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    setExtraCount(0);
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      const input = document.createElement("input");
      input.value = window.location.href;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const estimates = useMemo(() => {
    const map = new Map<string, ReturnType<typeof estimateNetMargin>>();
    for (const item of franchises) {
      map.set(item.slug, estimateNetMargin(item));
    }
    return map;
  }, [franchises]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { 전체: franchises.length };
    for (const item of franchises) {
      counts[item.category] = (counts[item.category] || 0) + 1;
    }
    return counts;
  }, [franchises]);

  // 선택한 업종 안의 세부 업종(중분류) 목록
  const subCategories = useMemo(() => {
    if (selectedCategory === "전체") return [];
    const counts = new Map<string, number>();
    for (const item of franchises) {
      if (item.category !== selectedCategory) continue;
      const sub = item.subCategory || "기타";
      counts.set(sub, (counts.get(sub) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [franchises, selectedCategory]);

  const selectedSub = subCategories.some(([name]) => name === rawSub)
    ? rawSub
    : "";

  // 규모 필터를 제외한 기본 필터 결과
  const baseFiltered = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return franchises.filter((item) => {
      if (selectedCategory !== "전체" && item.category !== selectedCategory) {
        return false;
      }
      if (selectedSub && (item.subCategory || "기타") !== selectedSub) {
        return false;
      }
      if (onlyRevenue && item.avgAnnualRevenue <= 0) {
        return false;
      }
      if (normalizedQuery.length === 0) return true;
      return (
        item.name.toLowerCase().includes(normalizedQuery) ||
        item.companyName.toLowerCase().includes(normalizedQuery) ||
        item.category.toLowerCase().includes(normalizedQuery) ||
        (item.subCategory?.toLowerCase().includes(normalizedQuery) ?? false)
      );
    });
  }, [franchises, selectedCategory, selectedSub, onlyRevenue, searchQuery]);

  const sizeCounts = useMemo(() => {
    const counts: Record<SizeKey, number> = {
      all: baseFiltered.length,
      large: 0,
      mid: 0,
      small: 0,
      mini: 0,
    };
    for (const item of baseFiltered) {
      if (matchesSize(item.storeCount, "large")) counts.large++;
      else if (matchesSize(item.storeCount, "mid")) counts.mid++;
      else if (matchesSize(item.storeCount, "small")) counts.small++;
      else counts.mini++;
    }
    return counts;
  }, [baseFiltered]);

  const filteredAndSorted = useMemo(() => {
    const filtered = baseFiltered.filter((item) =>
      matchesSize(item.storeCount, size),
    );

    return [...filtered].sort((a, b) => {
      switch (sortKey) {
        case "stores":
          return b.storeCount - a.storeCount;
        case "sales":
          return b.avgAnnualRevenue - a.avgAnnualRevenue;
        case "profit":
          return (
            (estimates.get(b.slug)?.monthlyNet ?? -1) -
            (estimates.get(a.slug)?.monthlyNet ?? -1)
          );
        case "cost":
          return calculateStartupCost(a, 15) - calculateStartupCost(b, 15);
        case "closure":
          return a.closureRate - b.closureRate;
        default:
          return 0;
      }
    });
  }, [baseFiltered, size, sortKey, estimates]);

  const visibleItems = useMemo(
    () => filteredAndSorted.slice(0, visibleCount),
    [filteredAndSorted, visibleCount],
  );

  const totalStores = useMemo(
    () => franchises.reduce((sum, item) => sum + item.storeCount, 0),
    [franchises],
  );

  const latestYear = franchises[0]?.baseYear || 2025;

  const chipBase =
    "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer";
  const chipOn = "bg-slate-900 text-white shadow-xs";
  const chipOff =
    "bg-white text-slate-600 border border-slate-200 hover:border-slate-400 hover:text-slate-900";

  const listTitle = [
    selectedCategory === "전체" ? "전체" : selectedCategory,
    selectedSub,
  ]
    .filter(Boolean)
    .join(" · ");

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
              가맹점)의 평균 연매출·폐업률과 업종 표준 창업비용, 추정 순마진을
              한눈에 비교하고 평수별 창업비용을 시뮬레이션해 보세요.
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
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  updateParams({ q: e.target.value.trim() });
                }}
                placeholder="브랜드명, 가맹본부, 세부 업종을 입력하세요 (예: 메가, 교촌, CU, 파리바게뜨)"
                className="w-full rounded-xl border border-slate-700 bg-white px-4 py-3.5 pr-24 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 shadow-lg focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    updateParams({ q: null });
                  }}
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
                    onClick={() =>
                      updateParams({
                        category:
                          category === "전체"
                            ? null
                            : CATEGORY_TO_PARAM[category],
                        sub: null,
                      })
                    }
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

      {/* 세부 필터 · 정렬 · 보기 방식 */}
      <section
        id="brand-directory"
        className="mx-auto max-w-6xl px-4 py-10 sm:px-6"
      >
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
          {subCategories.length > 1 && (
            <div>
              <div className="mb-2 text-xs font-bold text-slate-500">
                세부 업종
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => updateParams({ sub: null })}
                  className={`${chipBase} ${selectedSub === "" ? chipOn : chipOff}`}
                >
                  {selectedCategory} 전체
                </button>
                {subCategories.map(([name, count]) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => updateParams({ sub: name })}
                    className={`${chipBase} ${selectedSub === name ? chipOn : chipOff}`}
                  >
                    {name}{" "}
                    <span className="opacity-60">
                      {count.toLocaleString("ko-KR")}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="mb-2 text-xs font-bold text-slate-500">
              가맹점 규모
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SIZE_OPTIONS.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() =>
                    updateParams({ size: option.key === "all" ? null : option.key })
                  }
                  className={`${chipBase} ${size === option.key ? chipOn : chipOff}`}
                >
                  {option.label}{" "}
                  <span className="opacity-60">
                    {sizeCounts[option.key].toLocaleString("ko-KR")}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 text-xs font-bold text-slate-500">정렬</div>
            <div className="flex flex-wrap gap-1.5">
              {SORT_OPTIONS.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() =>
                    updateParams({
                      sort: option.key === "stores" ? null : option.key,
                    })
                  }
                  className={`${chipBase} ${sortKey === option.key ? chipOn : chipOff}`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyRevenue}
                onChange={(e) =>
                  updateParams({ rev: e.target.checked ? "1" : null })
                }
                className="h-4 w-4 accent-blue-700"
              />
              평균 매출이 공시된 브랜드만 보기
            </label>

            <div
              role="group"
              aria-label="보기 방식"
              className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1"
            >
              {(
                [
                  { key: "card", label: "카드로 보기" },
                  { key: "table", label: "표로 보기" },
                ] as const
              ).map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() =>
                    updateParams({ view: option.key === "card" ? null : "table" })
                  }
                  className={`rounded-md px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                    viewMode === option.key
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">
            {listTitle} 프랜차이즈 비교 목록
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            검색 결과{" "}
            <strong className="text-slate-800">
              {filteredAndSorted.length.toLocaleString("ko-KR")}개
            </strong>{" "}
            브랜드 · 창업비용은 업종 표준 기준 15평, 순마진은 업종 비용 구조로
            계산한 추정치입니다.
          </p>
        </div>

        {visibleItems.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <p className="text-base font-semibold text-slate-700">
              조건에 일치하는 프랜차이즈 브랜드가 없습니다.
            </p>
            <p className="mt-1.5 text-sm text-slate-500">
              필터를 줄이거나 초기화한 뒤 다시 확인해 보세요.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                router.replace(pathname, { scroll: false });
                setExtraCount(0);
              }}
              className="mt-5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
            >
              필터 초기화
            </button>
          </div>
        ) : viewMode === "table" ? (
          <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full min-w-[860px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                  <th className="sticky left-0 z-10 bg-slate-50 py-3 px-4">브랜드</th>
                  <th className="py-3 px-3 text-right">가맹점 수</th>
                  <th className="py-3 px-3 text-right">15평 창업비용</th>
                  <th className="py-3 px-3 text-right">평균 연매출</th>
                  <th className="py-3 px-3 text-right">추정 순마진</th>
                  <th className="py-3 px-3 text-right">추정 월 순이익</th>
                  <th className="py-3 px-4 text-right">폐업률</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleItems.map((franchise) => {
                  const est = estimates.get(franchise.slug);
                  return (
                    <tr key={franchise.slug} className="hover:bg-blue-50/40">
                      <td className="sticky left-0 bg-white py-3 px-4 shadow-[1px_0_0_0_#f1f5f9]">
                        <Link
                          href={`/brand/${franchise.slug}`}
                          className="font-bold text-slate-900 hover:text-blue-700"
                        >
                          {franchise.name}
                        </Link>
                        <div className="text-[11px] text-slate-400">
                          {franchise.subCategory || franchise.category}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right text-slate-700">
                        {franchise.storeCount.toLocaleString("ko-KR")}개
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-slate-900">
                        {formatKRW(calculateStartupCost(franchise, 15))}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-blue-700">
                        {formatRevenueKRW(franchise.avgAnnualRevenue)}
                      </td>
                      <td className="py-3 px-3 text-right text-slate-700">
                        {est ? `${est.netRate}%` : "-"}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-emerald-700">
                        {est ? formatKRW(est.monthlyNet) : "-"}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-700">
                        {franchise.closureRate.toFixed(1)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleItems.map((franchise) => {
              const cost15 = calculateStartupCost(franchise, 15);
              const badgeStyle = CATEGORY_BADGE_STYLES[franchise.category];
              const isLowClosure = franchise.closureRate <= 3.0;
              const est = estimates.get(franchise.slug);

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
                          추정 순마진 · 월 순이익
                        </dt>
                        <dd className="font-bold text-emerald-700">
                          {est
                            ? `${est.netRate}% · ${formatKRW(est.monthlyNet)}`
                            : "-"}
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
        )}

        {visibleCount < filteredAndSorted.length && (
          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={() => setExtraCount((prev) => prev + pageStep)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-800 shadow-xs transition-colors hover:border-blue-400 hover:bg-blue-50 hover:text-blue-800 cursor-pointer"
            >
              브랜드 더 보기 ({visibleItems.length.toLocaleString("ko-KR")} /{" "}
              {filteredAndSorted.length.toLocaleString("ko-KR")}개 표시 중)
            </button>
          </div>
        )}
      </section>
    </>
  );
}
