"use client";

import { useState } from "react";
import { Franchise } from "@/types/franchise";
import {
  calculateStartupCost,
  formatExactKRW,
  formatKRW,
} from "@/lib/franchise";

const QUICK_PYEONG_OPTIONS = [10, 15, 20, 30, 40, 50] as const;

interface StartupCostSimulatorProps {
  franchise: Franchise;
}

export default function StartupCostSimulator({
  franchise,
}: StartupCostSimulatorProps) {
  const initialPyeong = Math.min(
    50,
    Math.max(10, franchise.recommendedPyeong || 15),
  );
  const [pyeong, setPyeong] = useState<number>(initialPyeong);

  const interiorCost = pyeong * franchise.interiorPerPyeong;
  const totalCost = calculateStartupCost(franchise, pyeong);
  const sqm = (pyeong * 3.3058).toFixed(1);

  const finParams = new URLSearchParams({
    amount: String(totalCost),
    brand: franchise.name,
    pyeong: String(pyeong),
    source: "biz-franchise-hub",
  });
  const finCalculatorUrl = `https://fin.beesvia.com?${finParams.toString()}`;

  const breakdownRows = [
    {
      label: "가맹비 (가입비)",
      note: "브랜드 상표권 및 영업 노하우 사용 대가 (업종 표준 기준)",
      amount: franchise.franchiseFee,
    },
    {
      label: "교육비",
      note: "조리·서비스·매장 운영 실무 교육 비용 (업종 표준 기준)",
      amount: franchise.educationFee,
    },
    {
      label: "계약이행보증금",
      note: "물품 대금 및 계약 이행 담보 (종료 시 반환 조건 확인)",
      amount: franchise.deposit,
    },
    {
      label: `인테리어 비용 (${pyeong}평 × ${formatKRW(franchise.interiorPerPyeong)})`,
      note: "희망 매장 평수에 비례해 실시간 반영되는 업종 표준 시공비",
      amount: interiorCost,
      highlight: true,
    },
    {
      label: "기타 비용 (설비·간판·초도물품 등)",
      note: "주방·매장 전용 기기, POS, 간판 등 업종 표준 기타 부담금",
      amount: franchise.otherCost,
    },
  ];

  return (
    <section
      aria-labelledby="simulator-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 shadow-xs"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-100 pb-5">
        <div>
          <span className="inline-flex items-center rounded-md bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
            공정거래위원회 가맹점 현황 공식 통계 및 업종 표준 창업비용 기준
          </span>
          <h2
            id="simulator-heading"
            className="mt-2 text-xl sm:text-2xl font-extrabold text-slate-900"
          >
            {franchise.name} 평수별 초기 창업비용 계산기
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            희망 매장 평수(10평~50평)를 조절하면 인테리어비와 총 예상 초기
            투자금이 즉시 재계산됩니다.
          </p>
        </div>

        <div className="rounded-xl bg-blue-50/80 border border-blue-100 px-4 py-3 text-right">
          <div className="text-xs font-semibold text-blue-700">
            선택 평수 ({pyeong}평 / 약 {sqm}㎡) 합계
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-blue-900 tracking-tight mt-0.5">
            {formatKRW(totalCost)}
          </div>
        </div>
      </div>

      {/* 평수 슬라이더 & 빠른 선택 버튼 */}
      <div className="mt-6 rounded-xl bg-slate-50 p-4 sm:p-5 border border-slate-200/70">
        <div className="flex items-center justify-between text-sm font-bold text-slate-800">
          <label htmlFor="pyeong-slider">희망 매장 평수 선택</label>
          <span className="rounded-lg bg-white px-3 py-1 text-blue-700 border border-blue-200 shadow-2xs">
            {pyeong}평 (약 {sqm}㎡)
          </span>
        </div>

        <input
          id="pyeong-slider"
          type="range"
          min={10}
          max={50}
          step={1}
          value={pyeong}
          onChange={(e) => setPyeong(Number(e.target.value))}
          className="mt-4 h-2.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-blue-700"
        />

        <div className="mt-2 flex justify-between text-[11px] font-medium text-slate-400">
          <span>10평 (소형)</span>
          <span>권장 {franchise.recommendedPyeong}평</span>
          <span>30평 (중형)</span>
          <span>50평 (대형)</span>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {QUICK_PYEONG_OPTIONS.map((option) => {
            const isSelected = pyeong === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => setPyeong(option)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-blue-700 text-white shadow-xs"
                    : "bg-white text-slate-700 border border-slate-200 hover:border-blue-300 hover:text-blue-700"
                }`}
              >
                {option}평
                {option === franchise.recommendedPyeong ? " (권장)" : ""}
              </button>
            );
          })}
        </div>
      </div>

      {/* 항목별 실시간 합산 표 */}
      <div className="mt-6 overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
              <th className="py-3 px-4">창업비용 항목</th>
              <th className="py-3 px-4 hidden sm:table-cell">산정 기준 안내</th>
              <th className="py-3 px-4 text-right">예상 금액</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {breakdownRows.map((row) => (
              <tr
                key={row.label}
                className={row.highlight ? "bg-blue-50/40" : "bg-white"}
              >
                <td className="py-3.5 px-4 font-semibold text-slate-900">
                  {row.label}
                  <div className="mt-0.5 text-xs font-normal text-slate-500 sm:hidden">
                    {row.note}
                  </div>
                </td>
                <td className="py-3.5 px-4 text-xs text-slate-500 hidden sm:table-cell">
                  {row.note}
                </td>
                <td className="py-3.5 px-4 text-right font-bold text-slate-900 whitespace-nowrap">
                  <div>{formatKRW(row.amount)}</div>
                  <div className="text-[11px] font-normal text-slate-400">
                    {formatExactKRW(row.amount)}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-slate-900 bg-slate-900 text-white">
              <td className="py-4 px-4 font-bold sm:hidden">
                총 예상 초기 창업비용 ({pyeong}평 기준, 점포 보증금·권리금 제외)
              </td>
              <td className="py-4 px-4 font-bold hidden sm:table-cell" colSpan={2}>
                총 예상 초기 창업비용 ({pyeong}평 기준, 점포 보증금·권리금 제외)
              </td>
              <td className="py-4 px-4 text-right whitespace-nowrap">
                <div className="text-lg font-extrabold text-amber-300">
                  {formatKRW(totalCost)}
                </div>
                <div className="text-[11px] text-slate-300">
                  {formatExactKRW(totalCost)}
                </div>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* 기준 안내 문구 */}
      <p className="mt-3 text-xs text-slate-500">
        ※ 본 시뮬레이터는{" "}
        <strong>
          공정거래위원회 가맹점 현황 공식 통계 및 업종 표준 창업비용 기준
        </strong>
        으로 산출된 참고 추정치이며, 실제 계약 시에는 가맹본부의 최신
        정보공개서 원본과 별도 공사비를 반드시 확인하시기 바랍니다.
      </p>

      {/* 시너지 연동 CTA 버튼 */}
      <div className="mt-5 flex flex-col gap-4 rounded-xl border border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-bold text-slate-900">
            예상 초기 창업비용{" "}
            <span className="text-blue-700">{formatKRW(totalCost)}</span>, 대출
            이자와 세금은 얼마일까요?
          </p>
          <p className="mt-1 text-xs text-slate-600">
            계산된 금액을 비즈비아 금융 계산기로 바로 전달해 월 원리금 상환액과
            예상 세 부담을 시뮬레이션할 수 있습니다.
          </p>
        </div>

        <a
          href={finCalculatorUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center justify-center rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-800"
        >
          창업 자금 대출 이자·세금 계산하기 ↗
        </a>
      </div>
    </section>
  );
}
