import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
        404 오류
      </span>
      <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
        요청하신 프랜차이즈 페이지를 찾을 수 없습니다.
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        주소가 변경되었거나 아직 등록되지 않은 브랜드일 수 있습니다. 전체 비교
        허브에서 원하시는 브랜드를 검색해 보세요.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800 transition-colors"
      >
        프랜차이즈 비교 허브로 이동
      </Link>
    </div>
  );
}
