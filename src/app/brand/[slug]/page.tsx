import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import StartupCostSimulator from "@/components/StartupCostSimulator";
import {
  calculateStartupCost,
  estimateNetMargin,
  formatKRW,
  formatRevenueKRW,
  generateBrandAnalysisParagraphs,
  generateBrandFaqs,
  getAllFranchises,
  getCategoryBenchmark,
  getFranchiseBySlug,
  getRelatedFranchises,
} from "@/lib/franchise";

interface BrandPageProps {
  params: Promise<{ slug: string }>;
}

/** 모든 브랜드 상세 페이지를 빌드 시 정적(SSG) 생성 */
export async function generateStaticParams() {
  const franchises = getAllFranchises();
  return franchises.map((franchise) => ({
    slug: franchise.slug,
  }));
}

/** 브랜드별 동적 SEO 메타데이터 생성 */
export async function generateMetadata({
  params,
}: BrandPageProps): Promise<Metadata> {
  const { slug } = await params;
  const franchise = getFranchiseBySlug(slug);

  if (!franchise) {
    return {
      title: "브랜드 정보를 찾을 수 없습니다",
      description: "요청하신 프랜차이즈 브랜드 정보가 존재하지 않습니다.",
    };
  }

  const cost15 = calculateStartupCost(franchise, 15);
  const revenueText = formatRevenueKRW(franchise.avgAnnualRevenue);
  const fullTitle = `${franchise.name} 창업비용·평균매출·폐업률 총정리 (2026년 정보공개서) | Beesvia Biz`;
  const description = `공정거래위원회 공식 데이터 기준 ${franchise.name}의 15평 예상 창업비용(${formatKRW(cost15)}), 가맹점 연평균 매출액(${revenueText}), 폐업률 및 평수별 개설비용을 한눈에 확인하세요.`;
  const canonicalUrl = `https://biz.beesvia.com/brand/${franchise.slug}`;

  return {
    title: {
      absolute: fullTitle,
    },
    description,
    keywords: [
      `${franchise.name} 창업비용`,
      `${franchise.name} 매출`,
      `${franchise.name} 폐업률`,
      `${franchise.name} 가맹비`,
      `${franchise.name} 인테리어 비용`,
      `${franchise.category} 프랜차이즈 창업`,
    ],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "article",
      locale: "ko_KR",
      url: canonicalUrl,
      title: fullTitle,
      description,
      siteName: "비즈비아 프랜차이즈 창업 허브",
    },
  };
}

export default async function BrandDetailPage({ params }: BrandPageProps) {
  const { slug } = await params;
  const franchise = getFranchiseBySlug(slug);

  if (!franchise) {
    notFound();
  }

  const benchmark = getCategoryBenchmark(franchise.category);
  const relatedFranchises = getRelatedFranchises(franchise, 3);
  const analysisParagraphs = generateBrandAnalysisParagraphs(
    franchise,
    benchmark,
  );
  const faqItems = generateBrandFaqs(franchise, benchmark);

  const cost15 = calculateStartupCost(franchise, 15);
  const margin = estimateNetMargin(franchise);
  const hasRevenue = franchise.avgAnnualRevenue > 0;
  const monthlyAvgRevenue = hasRevenue
    ? Math.round(franchise.avgAnnualRevenue / 12)
    : 0;

  // 업종 평균 대비 비교 항목
  const revenueDiff = hasRevenue
    ? franchise.avgAnnualRevenue - benchmark.avgAnnualRevenue
    : null;
  const costDiff = cost15 - benchmark.avgStartupCost15;
  const closureDiff = Number(
    (franchise.closureRate - benchmark.avgClosureRate).toFixed(1),
  );

  // JSON-LD: Dataset + FAQPage 구조화 데이터
  const datasetJsonLd = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: `${franchise.name} 프랜차이즈 창업비용·평균매출·폐업률 데이터 (${franchise.baseYear}년)`,
    description: `공정거래위원회 가맹점 현황 공식 통계 및 업종 표준 창업비용 기준 ${franchise.name}(${franchise.companyName})의 가맹점 수, 평균 연매출, 폐업률 및 초기 창업비용 비교 데이터`,
    url: `https://biz.beesvia.com/brand/${franchise.slug}`,
    creator: {
      "@type": "Organization",
      name: "비즈비아 프랜차이즈 창업 허브",
      url: "https://biz.beesvia.com",
    },
    temporalCoverage: String(franchise.baseYear),
    spatialCoverage: "KR",
    variableMeasured: [
      {
        "@type": "PropertyValue",
        name: "15평 예상 초기 창업비용 (업종 표준)",
        value: cost15,
        unitCode: "KRW",
      },
      ...(hasRevenue
        ? [
            {
              "@type": "PropertyValue",
              name: "가맹점 연평균 매출액",
              value: franchise.avgAnnualRevenue,
              unitCode: "KRW",
            },
          ]
        : []),
      {
        "@type": "PropertyValue",
        name: "가맹점 폐업률",
        value: franchise.closureRate,
        unitText: "%",
      },
      {
        "@type": "PropertyValue",
        name: "전체 가맹점 수",
        value: franchise.storeCount,
        unitText: "개",
      },
    ],
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqItems.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 space-y-8">
      {/* JSON-LD 스키마 삽입 */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(datasetJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* 브레드크럼 네비게이션 */}
      <nav aria-label="현재 위치" className="text-xs font-medium text-slate-500">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link href="/" className="hover:text-blue-700">
              프랜차이즈 비교 허브
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>{franchise.category}</li>
          {franchise.subCategory && (
            <>
              <li aria-hidden="true">/</li>
              <li>{franchise.subCategory}</li>
            </>
          )}
          <li aria-hidden="true">/</li>
          <li className="font-semibold text-slate-900">{franchise.name}</li>
        </ol>
      </nav>

      {/* 상단 브랜드 요약 헤더 */}
      <header className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-xs font-bold text-blue-800">
            {franchise.category}
          </span>
          {franchise.subCategory && (
            <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {franchise.majorCategory ? `${franchise.majorCategory} > ` : ""}
              {franchise.subCategory}
            </span>
          )}
          <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
            {franchise.baseYear}년 공정위 공식 통계
          </span>
          <span className="text-xs text-slate-400">
            관리번호 {franchise.registrationNumber}
          </span>
        </div>

        <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          {franchise.name} 창업비용·평균매출·폐업률 분석
        </h1>

        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          가맹본부:{" "}
          <strong className="text-slate-900">{franchise.companyName}</strong>
          {franchise.majorProduct && (
            <>
              {" "}
              · 주요 상품:{" "}
              <strong className="text-slate-900">
                {franchise.majorProduct}
              </strong>
            </>
          )}
          {franchise.businessStartDate && (
            <>
              {" "}
              · 가맹사업 개시일:{" "}
              <strong className="text-slate-900">
                {franchise.businessStartDate}
              </strong>
            </>
          )}
        </p>

        <p className="mt-1.5 text-xs font-medium text-blue-700">
          ※ 공정거래위원회 가맹점 현황 공식 통계 및 업종 표준 창업비용 기준으로
          제공됩니다.
        </p>

        {/* 핵심 지표 KPI 4종 */}
        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <dt className="text-xs font-medium text-slate-500">
              15평 예상 창업비용
            </dt>
            <dd className="mt-1.5 text-lg sm:text-xl font-extrabold text-slate-900">
              {formatKRW(cost15)}
            </dd>
            <div className="mt-1 text-[11px] text-slate-500">
              권장 {franchise.recommendedPyeong}평 기준{" "}
              {formatKRW(
                calculateStartupCost(franchise, franchise.recommendedPyeong),
              )}
            </div>
          </div>

          <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4">
            <dt className="text-xs font-medium text-blue-700">
              가맹점 평균 연매출
            </dt>
            <dd className="mt-1.5 text-lg sm:text-xl font-extrabold text-blue-900">
              {formatRevenueKRW(franchise.avgAnnualRevenue)}
            </dd>
            <div className="mt-1 text-[11px] text-blue-700/80">
              {hasRevenue
                ? `월평균 약 ${formatKRW(monthlyAvgRevenue)}`
                : "공정위 정보공개서 미공시"}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <dt className="text-xs font-medium text-slate-500">
              최근 연도 폐업률
            </dt>
            <dd className="mt-1.5 text-lg sm:text-xl font-extrabold text-slate-900">
              {franchise.closureRate.toFixed(1)}%
            </dd>
            <div className="mt-1 text-[11px] text-slate-500">
              신규 {franchise.newStoreCount.toLocaleString("ko-KR")}개 / 종료·해지{" "}
              {franchise.closedStoreCount.toLocaleString("ko-KR")}개
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <dt className="text-xs font-medium text-slate-500">
              전국 전체 가맹점 수
            </dt>
            <dd className="mt-1.5 text-lg sm:text-xl font-extrabold text-slate-900">
              {franchise.storeCount.toLocaleString("ko-KR")}개
            </dd>
            <div className="mt-1 text-[11px] text-slate-500">
              평당 연매출 {formatRevenueKRW(franchise.avgRevenuePerPyeong)}
            </div>
          </div>
        </dl>
      </header>

      {/* 인터랙티브 창업비용 시뮬레이터 */}
      <StartupCostSimulator franchise={franchise} />

      {/* 추정 손익 구조 (순마진) */}
      <section
        aria-labelledby="margin-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 shadow-xs"
      >
        <div className="border-b border-slate-100 pb-4">
          <h2
            id="margin-heading"
            className="text-xl font-extrabold text-slate-900"
          >
            {franchise.name} 추정 순마진·월 순이익
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            공정거래위원회 통계에는 순이익이 없어, 공시된 평균 매출에{" "}
            {franchise.subCategory || franchise.category} 업종 표준 비용
            비율을 적용해 계산한 추정치입니다. 실제 순이익은 입지, 점주 직접
            근무 여부, 임대 조건에 따라 크게 달라집니다.
          </p>
        </div>

        {margin ? (
          <>
            <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
                <dt className="text-xs font-medium text-emerald-700">
                  추정 순마진율
                </dt>
                <dd className="mt-1.5 text-xl font-extrabold text-emerald-900">
                  {margin.netRate}%
                </dd>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <dt className="text-xs font-medium text-slate-500">
                  추정 월 순이익
                </dt>
                <dd className="mt-1.5 text-xl font-extrabold text-slate-900">
                  {formatKRW(margin.monthlyNet)}
                </dd>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <dt className="text-xs font-medium text-slate-500">
                  추정 연 순이익
                </dt>
                <dd className="mt-1.5 text-xl font-extrabold text-slate-900">
                  {formatKRW(margin.annualNet)}
                </dd>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <dt className="text-xs font-medium text-slate-500">
                  투자금 회수 기간
                </dt>
                <dd className="mt-1.5 text-xl font-extrabold text-slate-900">
                  {margin.paybackMonths !== null
                    ? `약 ${margin.paybackMonths}개월`
                    : "산정 불가"}
                </dd>
                <div className="mt-1 text-[11px] text-slate-500">
                  권장 {franchise.recommendedPyeong}평 창업비용{" "}
                  {formatKRW(margin.startupCost)} 기준
                </div>
              </div>
            </dl>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                    <th className="py-3 px-4">월 손익 항목</th>
                    <th className="py-3 px-4 text-right">매출 대비 비율</th>
                    <th className="py-3 px-4 text-right">월 금액</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      월 평균 매출 (공정위 공식 통계)
                    </td>
                    <td className="py-3 px-4 text-right text-slate-600">100%</td>
                    <td className="py-3 px-4 text-right font-bold text-blue-700">
                      {formatKRW(margin.monthlyRevenue)}
                    </td>
                  </tr>
                  {[
                    { label: "재료·상품 원가", rate: margin.cogsRate },
                    { label: "인건비", rate: margin.laborRate },
                    { label: "임대료", rate: margin.rentRate },
                    {
                      label: "로열티·수수료·공과금·기타",
                      rate: margin.otherRate,
                    },
                  ].map((row) => (
                    <tr key={row.label}>
                      <td className="py-3 px-4 text-slate-700">
                        - {row.label} (추정)
                      </td>
                      <td className="py-3 px-4 text-right text-slate-600">
                        {Math.round(row.rate * 100)}%
                      </td>
                      <td className="py-3 px-4 text-right text-slate-700">
                        {formatKRW(Math.round(margin.monthlyRevenue * row.rate))}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-900 bg-slate-900 text-white">
                    <td className="py-3.5 px-4 font-bold">추정 월 순이익</td>
                    <td className="py-3.5 px-4 text-right font-bold">
                      {margin.netRate}%
                    </td>
                    <td className="py-3.5 px-4 text-right font-extrabold text-amber-300">
                      {formatKRW(margin.monthlyNet)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        ) : (
          <p className="mt-5 text-sm text-slate-600">
            {franchise.baseYear}년 공정거래위원회 통계에 평균 매출이 공시되지
            않아 순마진을 추정할 수 없습니다. 가맹본부에 예상매출액 산정서를
            요청해 직접 확인해 주세요.
          </p>
        )}
      </section>

      {/* 동종 업종 평균 대비 비교표 */}
      <section
        aria-labelledby="benchmark-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 shadow-xs"
      >
        <div className="border-b border-slate-100 pb-4">
          <h2
            id="benchmark-heading"
            className="text-xl font-extrabold text-slate-900"
          >
            {franchise.name} vs {franchise.category} 업종 평균 비교표
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            동일 업종({franchise.category}, 분석 브랜드{" "}
            {benchmark.brandCount.toLocaleString("ko-KR")}개)의 평균 수치와
            비교한 상대 경쟁력 지표입니다.
          </p>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[480px] sm:min-w-0 border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                <th className="py-3 px-4">비교 항목</th>
                <th className="py-3 px-4 text-right">{franchise.name}</th>
                <th className="py-3 px-4 text-right">
                  {franchise.category} 업종 평균
                </th>
                <th className="py-3 px-4 text-right">업종 평균 대비 차이</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-3.5 px-4 font-semibold text-slate-800">
                  가맹점 평균 연매출
                </td>
                <td className="py-3.5 px-4 text-right font-bold text-slate-900">
                  {formatRevenueKRW(franchise.avgAnnualRevenue)}
                </td>
                <td className="py-3.5 px-4 text-right text-slate-600">
                  {formatRevenueKRW(benchmark.avgAnnualRevenue)}
                </td>
                <td className="py-3.5 px-4 text-right font-bold">
                  {revenueDiff === null ? (
                    <span className="text-slate-400">비교 불가</span>
                  ) : (
                    <span
                      className={
                        revenueDiff >= 0 ? "text-emerald-700" : "text-rose-600"
                      }
                    >
                      {revenueDiff >= 0 ? "+" : "-"}
                      {formatKRW(Math.abs(revenueDiff))}
                    </span>
                  )}
                </td>
              </tr>

              <tr>
                <td className="py-3.5 px-4 font-semibold text-slate-800">
                  15평 예상 초기 창업비용
                </td>
                <td className="py-3.5 px-4 text-right font-bold text-slate-900">
                  {formatKRW(cost15)}
                </td>
                <td className="py-3.5 px-4 text-right text-slate-600">
                  {formatKRW(benchmark.avgStartupCost15)}
                </td>
                <td className="py-3.5 px-4 text-right font-bold">
                  <span
                    className={
                      costDiff <= 0 ? "text-emerald-700" : "text-amber-700"
                    }
                  >
                    {costDiff >= 0 ? "+" : "-"}
                    {formatKRW(Math.abs(costDiff))}
                  </span>
                </td>
              </tr>

              <tr>
                <td className="py-3.5 px-4 font-semibold text-slate-800">
                  최근 연도 폐업률
                </td>
                <td className="py-3.5 px-4 text-right font-bold text-slate-900">
                  {franchise.closureRate.toFixed(1)}%
                </td>
                <td className="py-3.5 px-4 text-right text-slate-600">
                  {benchmark.avgClosureRate.toFixed(1)}%
                </td>
                <td className="py-3.5 px-4 text-right font-bold">
                  <span
                    className={
                      closureDiff <= 0 ? "text-emerald-700" : "text-rose-600"
                    }
                  >
                    {closureDiff > 0 ? `+${closureDiff}` : closureDiff}%p
                  </span>
                </td>
              </tr>

              <tr>
                <td className="py-3.5 px-4 font-semibold text-slate-800">
                  전체 가맹점 규모
                </td>
                <td className="py-3.5 px-4 text-right font-bold text-slate-900">
                  {franchise.storeCount.toLocaleString("ko-KR")}개
                </td>
                <td className="py-3.5 px-4 text-right text-slate-600">
                  {benchmark.avgStoreCount.toLocaleString("ko-KR")}개
                </td>
                <td className="py-3.5 px-4 text-right text-slate-700 font-semibold">
                  {franchise.storeCount >= benchmark.avgStoreCount
                    ? "평균 이상"
                    : "평균 미만"}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Thin Content 방지 필수 섹션: 600~800자 자동 조합 브랜드 창업 분석 해설 */}
      <section
        aria-labelledby="analysis-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 shadow-xs"
      >
        <h2
          id="analysis-heading"
          className="text-xl font-extrabold text-slate-900"
        >
          {franchise.name} 창업 타당성 및 핵심 데이터 심층 해설
        </h2>
        <div className="mt-4 space-y-4 text-sm sm:text-[15px] leading-relaxed text-slate-700">
          {analysisParagraphs.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>
      </section>

      {/* 자주 묻는 질문 (FAQ) 3종 */}
      <section
        aria-labelledby="faq-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 shadow-xs"
      >
        <h2 id="faq-heading" className="text-xl font-extrabold text-slate-900">
          {franchise.name} 창업 자주 묻는 질문 (FAQ)
        </h2>
        <div className="mt-5 divide-y divide-slate-100">
          {faqItems.map((faq) => (
            <div key={faq.question} className="py-4 first:pt-0 last:pb-0">
              <h3 className="text-base font-bold text-slate-900">
                Q. {faq.question}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 동일 업종 다른 브랜드 비교 링크 */}
      {relatedFranchises.length > 0 && (
        <section
          aria-labelledby="related-heading"
          className="rounded-2xl border border-slate-200 bg-slate-100/70 p-5 sm:p-7"
        >
          <div className="flex items-center justify-between">
            <h2
              id="related-heading"
              className="text-lg font-extrabold text-slate-900"
            >
              같은 {franchise.category} 업종 다른 브랜드 비교하기
            </h2>
            <Link
              href="/"
              className="text-xs font-bold text-blue-700 hover:underline"
            >
              전체 목록 보기 →
            </Link>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {relatedFranchises.map((peer) => (
              <Link
                key={peer.slug}
                href={`/brand/${peer.slug}`}
                className="rounded-xl border border-slate-200 bg-white p-4 transition-all hover:border-blue-300 hover:shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 line-clamp-1">
                    {peer.name}
                  </span>
                  <span className="text-xs text-slate-500 shrink-0">
                    폐업률 {peer.closureRate}%
                  </span>
                </div>
                <div className="mt-2.5 flex items-center justify-between text-xs text-slate-600">
                  <span>
                    15평 창업 {formatKRW(calculateStartupCost(peer, 15))}
                  </span>
                  <span className="font-semibold text-blue-700">
                    연매출 {formatRevenueKRW(peer.avgAnnualRevenue)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
