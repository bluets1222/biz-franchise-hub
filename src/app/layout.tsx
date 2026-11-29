import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://biz.beesvia.com"),
  title: {
    default: "프랜차이즈 창업비용·평균매출·폐업률 공식 비교 허브 | 비즈비아",
    template: "%s | 비즈비아 창업 데이터 허브",
  },
  description:
    "공정거래위원회 가맹정보 정보공개서 데이터를 바탕으로 국내 인기 프랜차이즈의 초기 창업비용, 가맹점 평균 연매출, 폐업률, 평수별 인테리어 비용을 한눈에 비교하고 시뮬레이션하세요.",
  keywords: [
    "프랜차이즈 창업비용",
    "가맹점 평균매출",
    "프랜차이즈 폐업률",
    "공정거래위원회 정보공개서",
    "카페 창업비용",
    "치킨집 창업비용",
    "편의점 창업비용",
    "무인매장 창업",
  ],
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: "https://biz.beesvia.com",
    siteName: "비즈비아 프랜차이즈 창업 허브",
    title: "프랜차이즈 창업비용·평균매출·폐업률 공식 비교 허브",
    description:
      "공정거래위원회 정보공개서 기준 프랜차이즈 초기 창업비용, 평균 연매출, 폐업률 비교 및 평수별 창업비용 시뮬레이터",
  },
  robots: {
    index: true,
    follow: true,
  },
  verification: {
    other: {
      "naver-site-verification": "307dbba3f0097ae31164754d67f5ac1ca6e9347d",
    },
  },
  alternates: {
    canonical: "https://biz.beesvia.com",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <Analytics />
      </body>
    </html>
  );
}
