import Link from "next/link";

const FAMILY_SITES = [
  {
    name: "정부지원금·정책자금 허브",
    host: "gov.beesvia.com",
    href: "https://gov.beesvia.com",
    desc: "소상공인 정책자금 및 지원사업 조회",
  },
  {
    name: "정밀 이미지 변환기",
    host: "exact-img.beesvia.com",
    href: "https://exact-img.beesvia.com",
    desc: "매장 홍보·배달앱 규격 이미지 최적화",
  },
  {
    name: "금융·세금 계산기",
    host: "fin.beesvia.com",
    href: "https://fin.beesvia.com",
    desc: "창업 자금 대출 이자·부가세·소득세 시뮬레이션",
  },
  {
    name: "SEO 진단·분석 도구",
    host: "seo.beesvia.com",
    href: "https://seo.beesvia.com",
    desc: "브랜드 홈페이지 및 검색 노출 최적화 점검",
  },
] as const;

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-slate-200 bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-12">
          {/* 서비스 소개 및 데이터 출처 */}
          <div className="md:col-span-7 space-y-4">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-600 text-xs font-bold text-white">
                B
              </span>
              <span className="text-base font-bold text-white">
                비즈비아 프랜차이즈 창업 데이터 허브 (biz.beesvia.com)
              </span>
            </div>

            <p className="text-sm leading-relaxed text-slate-400">
              본 서비스는 공정거래위원회 가맹사업거래(franchise.ftc.go.kr)에
              등록된 가맹본부 정보공개서 공식 공시 자료를 바탕으로 예비
              창업자가 브랜드별 초기 창업비용, 가맹점 평균 매출액, 폐업률을
              객관적으로 비교할 수 있도록 구성한 정보 제공 허브입니다.
            </p>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs leading-relaxed text-slate-400">
              <p className="font-semibold text-slate-200 mb-1">
                공식 데이터 출처 및 면책 조항
              </p>
              <p>
                데이터 출처: 공정거래위원회 가맹점 현황 공식 통계(브랜드 목록·브랜드별
                가맹점 현황 Open API) 및 업종 표준 창업비용 기준. 표기된 가맹점 수·평균
                매출액·폐업률은 공정거래위원회 공식 통계이며, 가맹비·교육비·인테리어비 등
                세부 초기 창업비용은 업종중분류별 표준 기준치와 면적당 매출을 연동한 추정치입니다.
                점포 임대 보증금, 권리금, 철거·전기증설·냉난방 등 별도 공사비와 상권 특성에 따라
                실제 금액과 차이가 발생할 수 있으므로, 최종 가맹 계약 체결 전 반드시 해당
                가맹본부의 최신 정보공개서 원본과 인근 가맹점 현황 문서를 직접 확인하시기 바랍니다.
              </p>
            </div>
          </div>

          {/* 패밀리 사이트 링크 */}
          <div className="md:col-span-5">
            <h2 className="text-sm font-bold text-white mb-4">
              비즈비아(Beesvia) 패밀리 사이트
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2 md:grid-cols-1">
              {FAMILY_SITES.map((site) => (
                <li key={site.host}>
                  <a
                    href={site.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-start justify-between rounded-lg border border-slate-800 bg-slate-800/40 px-3.5 py-2.5 transition-colors hover:border-blue-500/60 hover:bg-slate-800"
                  >
                    <div>
                      <div className="text-sm font-semibold text-slate-100 group-hover:text-blue-400 transition-colors">
                        {site.name}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {site.desc}
                      </div>
                    </div>
                    <span className="text-[11px] font-mono text-slate-500 group-hover:text-slate-300 shrink-0 ml-2">
                      {site.host} ↗
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {currentYear} Beesvia. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/" className="hover:text-slate-300 transition-colors">
              홈으로
            </Link>
            <Link
              href="/#ftc-guide"
              className="hover:text-slate-300 transition-colors"
            >
              창업비용 산정 기준
            </Link>
            <a
              href="https://franchise.ftc.go.kr"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-300 transition-colors"
            >
              공정위 가맹사업거래 ↗
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
