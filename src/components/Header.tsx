import Link from "next/link";

export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-slate-900 hover:opacity-90 transition-opacity"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-700 text-sm font-bold text-white shadow-sm">
            B
          </span>
          <div className="flex flex-col">
            <span className="text-base font-bold tracking-tight leading-tight">
              비즈비아 창업허브
            </span>
            <span className="text-[11px] font-medium text-slate-500 leading-tight">
              공정위 정보공개서 공식 비교
            </span>
          </div>
        </Link>

        <nav
          aria-label="주요 메뉴"
          className="flex items-center gap-4 sm:gap-6 text-sm font-medium text-slate-600"
        >
          <Link
            href="/#brand-directory"
            className="hover:text-blue-700 transition-colors"
          >
            브랜드 비교
          </Link>
          <Link
            href="/#ftc-guide"
            className="hidden sm:inline hover:text-blue-700 transition-colors"
          >
            정보공개서 가이드
          </Link>
          <a
            href="https://fin.beesvia.com"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
          >
            대출·세금 계산기
          </a>
        </nav>
      </div>
    </header>
  );
}
