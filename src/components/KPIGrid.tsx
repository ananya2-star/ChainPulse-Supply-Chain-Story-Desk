import React from 'react';
import { AlertThresholds, DashboardKPIs } from '../types/supplyChain';
import { formatINRCrore, formatNumber, formatPercent } from '../utils/analytics';

interface KPIGridProps {
  kpis: DashboardKPIs;
  thresholds: AlertThresholds;
  hasPO: boolean;
  hasInventory: boolean;
  hasShipments: boolean;
}

export const KPIGrid: React.FC<KPIGridProps> = ({
  kpis,
  thresholds,
  hasPO,
  hasInventory,
  hasShipments,
}) => {
  const otifStatus =
    kpis.otifPct === null
      ? { label: 'No date/qty match', tone: 'text-slate-500' }
      : kpis.otifPct >= thresholds.minOtifPct
        ? { label: `Meets ${thresholds.minOtifPct}% target`, tone: 'text-emerald-700' }
        : { label: `Below ${thresholds.minOtifPct}% target`, tone: 'text-red-700' };

  const inFullStatus =
    kpis.inFullPct === null
      ? { label: 'Awaiting quantities', tone: 'text-slate-500' }
      : kpis.inFullPct >= thresholds.minOtifPct
        ? { label: `Meets ${thresholds.minOtifPct}% target`, tone: 'text-emerald-700' }
        : { label: `Below ${thresholds.minOtifPct}% target`, tone: 'text-amber-700' };

  const onTimeStatus =
    kpis.onTimePct === null
      ? { label: 'Awaiting delivery dates', tone: 'text-slate-500' }
      : kpis.onTimePct >= thresholds.minOnTimePct
        ? { label: `Meets ${thresholds.minOnTimePct}% target`, tone: 'text-emerald-700' }
        : { label: `Below ${thresholds.minOnTimePct}% target`, tone: 'text-amber-700' };

  const defectStatus =
    kpis.defectRatePct === null
      ? { label: 'No inspection data', tone: 'text-slate-500' }
      : kpis.defectRatePct <= thresholds.maxDefectPct
        ? { label: `Within ${thresholds.maxDefectPct}% limit`, tone: 'text-emerald-700' }
        : { label: `Exceeds ${thresholds.maxDefectPct}% limit`, tone: 'text-red-700' };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* KPI 1: OTIF % */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">OTIF %</span>
            <span className={`text-[11px] font-medium ${otifStatus.tone}`}>{otifStatus.label}</span>
          </div>
          <div className="mt-3">
            <p className="text-2xl xl:text-3xl font-semibold text-slate-900 font-mono tabular-nums tracking-tight">
              {formatPercent(kpis.otifPct, 2)}
            </p>
            <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
              {hasPO && kpis.otifDenominator > 0
                ? `${formatNumber(kpis.otifNumerator)} of ${formatNumber(kpis.otifDenominator)} orders`
                : 'Upload Purchase Orders'}
            </p>
          </div>
        </div>

        {/* KPI 2: In-Full % */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">In-Full %</span>
            <span className={`text-[11px] font-medium ${inFullStatus.tone}`}>{inFullStatus.label}</span>
          </div>
          <div className="mt-3">
            <p className="text-2xl xl:text-3xl font-semibold text-slate-900 font-mono tabular-nums tracking-tight">
              {formatPercent(kpis.inFullPct, 2)}
            </p>
            <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
              {hasPO && kpis.inFullDenominator > 0
                ? `${formatNumber(kpis.inFullNumerator)} of ${formatNumber(kpis.inFullDenominator)} orders full`
                : 'Received = Ordered qty'}
            </p>
          </div>
        </div>

        {/* KPI 3: On-Time Delivery % */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">On-Time Delivery</span>
            <span className={`text-[11px] font-medium ${onTimeStatus.tone}`}>{onTimeStatus.label}</span>
          </div>
          <div className="mt-3">
            <p className="text-2xl xl:text-3xl font-semibold text-slate-900 font-mono tabular-nums tracking-tight">
              {formatPercent(kpis.onTimePct, 2)}
            </p>
            <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
              {kpis.onTimeDenominator > 0
                ? `${formatNumber(kpis.onTimeNumerator)} of ${formatNumber(kpis.onTimeDenominator)} on schedule`
                : 'Delay Days <= 0'}
            </p>
          </div>
        </div>

        {/* KPI 4: Defect Rate % */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Defect Rate</span>
            <span className={`text-[11px] font-medium ${defectStatus.tone}`}>{defectStatus.label}</span>
          </div>
          <div className="mt-3">
            <p className="text-2xl xl:text-3xl font-semibold text-slate-900 font-mono tabular-nums tracking-tight">
              {kpis.defectRatePct !== null ? `${kpis.defectRatePct.toFixed(2)}%` : '—'}
            </p>
            <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
              {hasPO && kpis.totalInspectedUnits > 0
                ? `${formatNumber(kpis.totalDefectiveUnits)} / ${formatNumber(kpis.totalInspectedUnits)} received`
                : 'Defective / Received qty'}
            </p>
          </div>
        </div>

        {/* KPI 5: Order Value (INR Cr) */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Order Value</span>
            <span className="text-[11px] font-medium text-slate-600 tabular-nums">
              {hasPO ? `${formatNumber(kpis.totalPurchaseOrders)} orders` : 'No PO file'}
            </span>
          </div>
          <div className="mt-3">
            <p className="text-2xl xl:text-3xl font-semibold text-slate-900 font-mono tabular-nums tracking-tight">
              {hasPO ? formatINRCrore(kpis.totalOrderValue) : '—'}
            </p>
            <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
              {hasPO && kpis.avgOrderValue !== null
                ? `Avg ₹${formatNumber(kpis.avgOrderValue, 0)} / order`
                : 'Total PO spend in INR'}
            </p>
          </div>
        </div>

        {/* KPI 6: Freight Cost (INR Cr) & Freight % */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Freight Cost</span>
            <span className="text-[11px] font-medium text-slate-600 tabular-nums">
              {kpis.freightPct !== null ? `${kpis.freightPct.toFixed(2)}% of spend` : 'Logistics'}
            </span>
          </div>
          <div className="mt-3">
            <p className="text-2xl xl:text-3xl font-semibold text-slate-900 font-mono tabular-nums tracking-tight">
              {kpis.totalFreightCost !== null ? formatINRCrore(kpis.totalFreightCost) : '—'}
            </p>
            <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
              {kpis.freightPct !== null
                ? `Freight %: ${kpis.freightPct.toFixed(2)}%`
                : 'Freight_Cost_INR / Order_Value'}
            </p>
          </div>
        </div>
      </div>

      {/* Contextual Secondary Strip for Inventory & Transit when loaded */}
      {(hasInventory || hasShipments || kpis.avgTransitDays !== null) && (() => {
        const showInventoryValuation = hasInventory && kpis.totalInventoryValue !== null;
        return (
          <div
            className={`bg-white border border-slate-200 rounded-xl px-5 py-3.5 grid grid-cols-1 sm:grid-cols-2 ${
              showInventoryValuation ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
            } gap-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100`}
          >
            {showInventoryValuation && (
              <div className="pt-1 sm:pt-0 sm:pr-4">
                <p className="text-xs text-slate-500">Inventory Valuation</p>
                <p className="text-base font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                  {formatINRCrore(kpis.totalInventoryValue)}
                </p>
              </div>
            )}
            <div className={`pt-1 sm:pt-0 ${showInventoryValuation ? 'sm:px-4' : 'sm:pr-4'}`}>
              <p className="text-xs text-slate-500">Units On Hand</p>
              <p className="text-base font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                {hasInventory
                  ? `${formatNumber(kpis.totalUnitsOnHand)} (${formatNumber(kpis.totalInventorySkus)} SKUs)`
                  : '—'}
              </p>
            </div>
            <div className="pt-1 sm:pt-0 sm:px-4">
              <p className="text-xs text-slate-500">Reorder Point Alerts</p>
              <p
                className={`text-base font-semibold font-mono tabular-nums mt-0.5 ${
                  kpis.belowReorderCount > 0 ? 'text-amber-700' : 'text-slate-900'
                }`}
              >
                {hasInventory
                  ? `${formatNumber(kpis.belowReorderCount)} flagged (${formatNumber(kpis.outOfStockCount)} out)`
                  : '—'}
              </p>
            </div>
            <div className="pt-1 sm:pt-0 sm:pl-4">
              <p className="text-xs text-slate-500">Average Transit Time</p>
              <p className="text-base font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                {kpis.avgTransitDays !== null ? `${kpis.avgTransitDays.toFixed(1)} days` : '—'}
              </p>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
