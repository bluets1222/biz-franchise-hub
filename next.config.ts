import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Vercel 무료 플랜 배포 및 정적 페이지(SSG) 최적화 설정
  poweredByHeader: false,
  compress: true,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
