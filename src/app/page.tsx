import { Suspense } from "react";
import FranchiseExplorer from "@/components/FranchiseExplorer";
import { getAllFranchises } from "@/lib/franchise";

export default function HomePage() {
  const franchises = getAllFranchises();

  return (
    <div>
      <Suspense fallback={<div className="min-h-[420px] bg-slate-900" />}>
        <FranchiseExplorer franchises={franchises} />
      </Suspense>

      {/* 하단 SEO 안내 영역: 공정거래위원회 정보공개서 읽는 법 및 창업비용 산정 기준 해설 (600자 이상) */}
      <section
        id="ftc-guide"
        aria-labelledby="ftc-guide-heading"
        className="mx-auto max-w-6xl px-4 pb-8 sm:px-6"
      >
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 shadow-xs">
          <div className="border-b border-slate-100 pb-5">
            <span className="text-xs font-bold text-blue-700">
              예비 창업자 필수 체크리스트
            </span>
            <h2
              id="ftc-guide-heading"
              className="mt-1 text-xl sm:text-2xl font-extrabold text-slate-900"
            >
              공정거래위원회 정보공개서 읽는 법 및 프랜차이즈 창업비용 산정 기준
            </h2>
          </div>

          <div className="mt-6 grid gap-8 md:grid-cols-2 text-sm leading-relaxed text-slate-700">
            <div className="space-y-4">
              <h3 className="text-base font-bold text-slate-900">
                1. 정보공개서에서 반드시 확인해야 할 핵심 지표 3가지
              </h3>
              <p>
                공정거래위원회 가맹사업거래에 등록되는{" "}
                <strong>정보공개서</strong>는 가맹본부의 재무 건전성, 가맹점
                증감 추이, 가맹점 사업자의 부담 비용, 평균 매출액 등 창업
                의사결정에 필수적인 법정 공시 문서입니다. 예비 창업자는 본사
                영업 담당자의 구두 설명에만 의존하지 말고, 반드시 정보공개서상{" "}
                <strong>가맹점 평균 매출액</strong>과{" "}
                <strong>3.3㎡(1평)당 매출액</strong>을 함께 대조해야 합니다.
                대형 매장 위주 브랜드는 점포당 연매출이 높게 보이지만 임대료와
                인건비 부담 역시 크기 때문에 평당 매출 효율을 함께 따져보는 것이
                정확합니다.
              </p>
              <p>
                또한 <strong>신규 개점 수</strong>와{" "}
                <strong>계약 해지·종료(폐업) 수</strong>의 비율인 폐업률을
                확인하면 브랜드의 실제 생존력을 가늠할 수 있습니다. 신규 출점이
                빠르게 늘더라도 폐업률이 동종 업종 평균을 크게 웃돈다면 상권
                포화나 수익성 악화 신호일 수 있으므로, 계약 체결 전 최근 3개년
                추이와 인근 가맹점 현황 문서를 함께 검토하는 것이 안전합니다.
              </p>
            </div>

            <div className="space-y-4">
              <h3 className="text-base font-bold text-slate-900">
                2. 초기 창업비용 산정 기준과 숨은 별도 비용 주의사항
              </h3>
              <p>
                비즈비아 창업허브에서 제공하는 초기 창업비용 시뮬레이션은
                공정거래위원회 표준 항목인{" "}
                <strong>
                  가맹비(가입비) + 교육비 + 계약이행보증금 + (희망 평수 × 평당
                  인테리어비) + 기타비용
                </strong>
                의 합산 공식으로 산출됩니다. 여기서 기타비용에는 주방 기기,
                커피머신·튀김기 등 주요 설비, 내외부 간판, 포스(POS)·키오스크,
                초도 물품 대금이 포함됩니다.
              </p>
              <p>
                다만 정보공개서상 초기 창업비용에는{" "}
                <strong>
                  점포 임대차 보증금, 권리금, 철거 공사, 전기 증설, 가스·급배수
                  배관, 냉난방기 설치, 외부 테라스 및 어닝 공사비
                </strong>
                와 같은 부동산·별도 공사 항목이 제외되어 있습니다. 따라서 실제
                총 창업 자금을 계획할 때는 시뮬레이션 결과 금액에 점포 보증금과
                예비 운영자금(최소 3~6개월치 고정비)을 더해 보수적으로 자금
                계획을 수립하고, 대출 활용 시 월 원리금 상환액이 예상 순수익의
                적정 범위 이내인지 사전에 점검하시기 바랍니다.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
