import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Bar,
  Line,
  PieChart,
  Pie,
  Cell,
  ScatterChart,
  Scatter,
  LabelList,
  ReferenceLine,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Upload } from 'lucide-react';
import {
  AlertThresholds,
  DelayReasonMetric,
  InventoryCategoryMetric,
  MonthlyDelayReasonPoint,
  MonthlyTrendPoint,
  SupplierMetric,
  TransportMetric,
} from '../types/supplyChain';
import { formatINRCrore, formatNumber } from '../utils/analytics';

interface ChartsSectionProps {
  monthlyTrends: MonthlyTrendPoint[];
  supplierMetrics: SupplierMetric[];
  transportMetrics: { byCarrier: TransportMetric[]; byMode: TransportMetric[] };
  inventoryByCategory: InventoryCategoryMetric[];
  inventoryByWarehouse: InventoryCategoryMetric[];
  delayReasons: { items: DelayReasonMetric[]; totalLate: number };
  monthlyDelays: { points: MonthlyDelayReasonPoint[]; reasons: string[] };
  thresholds: AlertThresholds;
  hasPO: boolean;
  hasInventory: boolean;
  onNavigateToUpload: () => void;
}

const CHART_PALETTE = [
  '#0f766e',
  '#d97706',
  '#2563eb',
  '#dc2626',
  '#475569',
  '#059669',
  '#7c3aed',
  '#db2777',
];

const EmptyChartNotice: React.FC<{
  title: string;
  description: string;
  onAction: () => void;
}> = ({ title, description, onAction }) => (
  <div className="h-64 flex flex-col items-center justify-center text-center px-6 border border-dashed border-slate-200 rounded-lg bg-slate-50/50">
    <p className="text-sm font-medium text-slate-800">{title}</p>
    <p className="text-xs text-slate-500 mt-1 max-w-sm">{description}</p>
    <button
      type="button"
      onClick={onAction}
      className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 hover:border-slate-300 text-slate-700 rounded-lg transition-colors cursor-pointer"
    >
      <Upload className="w-3.5 h-3.5" />
      <span>Upload Dataset</span>
    </button>
  </div>
);

const ChartTakeaway: React.FC<{ text: string }> = ({ text }) => (
  <p className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed tabular-nums">
    <span className="font-semibold text-slate-800">Takeaway: </span>
    {text}
  </p>
);

export const ChartsSection: React.FC<ChartsSectionProps> = ({
  monthlyTrends,
  supplierMetrics,
  transportMetrics,
  inventoryByCategory,
  inventoryByWarehouse,
  delayReasons,
  monthlyDelays,
  thresholds,
  hasPO,
  hasInventory,
  onNavigateToUpload,
}) => {
  const [trendMode, setTrendMode] = useState<'delivery' | 'defects'>('delivery');
  const [supplierChartMetric, setSupplierChartMetric] = useState<'reliability' | 'value'>('reliability');
  const [transportGroup, setTransportGroup] = useState<'mode' | 'carrier'>(
    transportMetrics.byMode.length > 0 ? 'mode' : 'carrier'
  );
  const [inventoryGroup, setInventoryGroup] = useState<'category' | 'warehouse'>('category');

  // Sort supplier comparison bar chart worst OTIF first
  const suppliersWorstOtifFirst = useMemo(
    () =>
      [...supplierMetrics]
        .sort((a, b) => (a.otifPct ?? 999) - (b.otifPct ?? 999))
        .slice(0, 12),
    [supplierMetrics]
  );

  const scatterSuppliers = useMemo(
    () =>
      supplierMetrics.filter(
        (s) => s.otifPct !== null && s.defectRatePct !== null
      ),
    [supplierMetrics]
  );

  const activeTransport =
    transportGroup === 'mode' && transportMetrics.byMode.length > 0
      ? transportMetrics.byMode
      : transportMetrics.byCarrier.length > 0
        ? transportMetrics.byCarrier
        : transportMetrics.byMode;

  const activeInventory =
    inventoryGroup === 'category' ? inventoryByCategory.slice(0, 8) : inventoryByWarehouse.slice(0, 8);

  // Code-calculated one-line takeaways strictly from currently filtered data
  const monthlyTakeaway = useMemo(() => {
    if (monthlyTrends.length === 0) return 'No monthly time-series available for the active filter.';
    if (trendMode === 'delivery') {
      const valid = monthlyTrends.filter((m) => m.otifPct !== null);
      if (valid.length === 0) return 'No monthly OTIF records available in the current view.';
      if (valid.length === 1) {
        return `${valid[0].monthLabel} recorded ${valid[0].otifPct}% OTIF across ${formatNumber(valid[0].orderCount)} orders (${formatINRCrore(valid[0].orderValue)}).`;
      }
      const lowest = [...valid].sort((a, b) => (a.otifPct ?? 100) - (b.otifPct ?? 100))[0];
      const highest = [...valid].sort((a, b) => (b.otifPct ?? 0) - (a.otifPct ?? 0))[0];
      return `OTIF peaked in ${highest.monthLabel} at ${highest.otifPct}% and dipped lowest in ${lowest.monthLabel} at ${lowest.otifPct}%.`;
    }
    const validDef = monthlyTrends.filter((m) => m.defectRatePct !== null);
    if (validDef.length === 0) return 'No monthly defect inspection data available in the current view.';
    const worstMonth = [...validDef].sort((a, b) => (b.defectRatePct ?? 0) - (a.defectRatePct ?? 0))[0];
    return `Defect rate peaked in ${worstMonth.monthLabel} at ${worstMonth.defectRatePct}% across ${formatNumber(worstMonth.orderCount)} orders.`;
  }, [monthlyTrends, trendMode]);

  const supplierBarTakeaway = useMemo(() => {
    if (suppliersWorstOtifFirst.length === 0) return 'No supplier purchase orders match the active filters.';
    if (supplierChartMetric === 'reliability') {
      const withOtif = suppliersWorstOtifFirst.filter((s) => s.otifPct !== null);
      if (withOtif.length === 0) return 'OTIF metrics require delivery schedule and quantity data.';
      const worst = withOtif[0];
      const best = withOtif[withOtif.length - 1];
      if (withOtif.length === 1) {
        return `${worst.supplier} achieved ${worst.otifPct}% OTIF across ${formatNumber(worst.orderCount)} orders.`;
      }
      return `${worst.supplier} has the lowest OTIF at ${worst.otifPct}% (${formatNumber(worst.orderCount)} orders), compared to ${best.supplier} at ${best.otifPct}%.`;
    }
    const topSpend = [...suppliersWorstOtifFirst].sort((a, b) => b.orderValue - a.orderValue)[0];
    return `${topSpend.supplier} holds the highest procurement value at ${formatINRCrore(topSpend.orderValue)} (${topSpend.otifPct ?? '—'}% OTIF).`;
  }, [suppliersWorstOtifFirst, supplierChartMetric]);

  const transportTakeaway = useMemo(() => {
    if (activeTransport.length === 0) return 'No transport mode or carrier records match the active filters.';
    const withOtif = activeTransport.filter((t) => t.otifPct !== null);
    const withFreight = activeTransport.filter((t) => t.freightPct !== null);
    if (withOtif.length >= 2) {
      const sortedOtif = [...withOtif].sort((a, b) => (b.otifPct ?? 0) - (a.otifPct ?? 0));
      const best = sortedOtif[0];
      const worst = sortedOtif[sortedOtif.length - 1];
      const maxFreight =
        withFreight.length > 0
          ? [...withFreight].sort((a, b) => (b.freightPct ?? 0) - (a.freightPct ?? 0))[0]
          : null;
      return `${best.label} leads OTIF at ${best.otifPct}% while ${worst.label} trails at ${worst.otifPct}%${maxFreight ? `; ${maxFreight.label} carries the highest Freight % at ${maxFreight.freightPct}%` : ''}.`;
    }
    const only = activeTransport[0];
    return `${only.label} handles ${formatNumber(only.shipmentCount)} orders with ${only.otifPct ?? '—'}% OTIF and ${only.freightPct !== null ? `${only.freightPct}% freight` : formatINRCrore(only.totalFreightCost)}.`;
  }, [activeTransport]);

  const scatterTakeaway = useMemo(() => {
    if (scatterSuppliers.length === 0) return 'Need supplier OTIF % and defect rate % values to plot quality vs. reliability.';
    const lowestOtif = [...scatterSuppliers].sort((a, b) => (a.otifPct ?? 100) - (b.otifPct ?? 100))[0];
    const highestDef = [...scatterSuppliers].sort((a, b) => (b.defectRatePct ?? 0) - (a.defectRatePct ?? 0))[0];
    if (lowestOtif.supplier === highestDef.supplier) {
      return `${lowestOtif.supplier} shows both the lowest OTIF (${lowestOtif.otifPct}%) and highest defect rate (${lowestOtif.defectRatePct}%).`;
    }
    return `${lowestOtif.supplier} has the lowest OTIF at ${lowestOtif.otifPct}%, while ${highestDef.supplier} records the highest defect rate at ${highestDef.defectRatePct}%.`;
  }, [scatterSuppliers]);

  const delayDonutTakeaway = useMemo(() => {
    if (delayReasons.items.length === 0) {
      return 'Zero late orders (Delay_Days > 0) match the active filters.';
    }
    const top = delayReasons.items[0];
    return `${top.reason} is associated with ${top.pct}% of all late deliveries (${formatNumber(top.count)} of ${formatNumber(delayReasons.totalLate)} delayed orders).`;
  }, [delayReasons]);

  const monthlyDelayTakeaway = useMemo(() => {
    if (monthlyDelays.points.length === 0) {
      return 'No monthly delay-reason breakdown is available for the active filter.';
    }
    const peak = [...monthlyDelays.points].sort((a, b) => b.totalLate - a.totalLate)[0];
    let topReason = monthlyDelays.reasons[0] || '';
    let topCount = 0;
    for (const r of monthlyDelays.reasons) {
      const val = Number(peak[r] || 0);
      if (val > topCount) {
        topCount = val;
        topReason = r;
      }
    }
    return `${peak.monthLabel} recorded the highest number of late orders (${formatNumber(peak.totalLate)}), led by ${topReason} (${formatNumber(topCount)} orders).`;
  }, [monthlyDelays]);

  const inventoryTakeaway = useMemo(() => {
    if (activeInventory.length === 0) return 'No inventory records match the active filters.';
    const top = activeInventory[0];
    const highestRisk = [...activeInventory].sort(
      (a, b) => b.belowReorderCount - a.belowReorderCount
    )[0];
    if (highestRisk && highestRisk.belowReorderCount > 0) {
      return `${highestRisk.group} carries the most reorder alerts (${formatNumber(highestRisk.belowReorderCount)} SKUs below reorder point), while ${top.group} holds ${formatNumber(top.stockOnHand)} units.`;
    }
    return `${top.group} holds the largest stock volume at ${formatNumber(top.stockOnHand)} units with zero SKUs below reorder point.`;
  }, [activeInventory]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      {/* 1. Monthly Trends */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Monthly Trends</h2>
            <p className="text-xs text-slate-500">
              {trendMode === 'delivery'
                ? 'Order spend volume (₹ Cr) vs. OTIF % and On-Time %'
                : 'Monthly order count vs. defect rate %'}
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setTrendMode('delivery')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                trendMode === 'delivery'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              OTIF & Spend
            </button>
            <button
              type="button"
              onClick={() => setTrendMode('defects')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                trendMode === 'defects'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Defect Rate
            </button>
          </div>
        </div>

        {monthlyTrends.length > 0 ? (
          <>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={monthlyTrends} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="monthLabel"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={{ stroke: '#e2e8f0' }}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="left"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) =>
                      trendMode === 'delivery'
                        ? `₹${(Number(v) / 10_000_000).toFixed(1)} Cr`
                        : `${v}`
                    }
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={trendMode === 'delivery' ? [0, 100] : [0, 'auto']}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                      boxShadow: '0 4px 12px rgba(15, 23, 42, 0.06)',
                    }}
                    formatter={(value: unknown, name?: string | number) => {
                      const num = typeof value === 'number' ? value : Number(value);
                      const label = String(name ?? '');
                      if (label === 'Order Value') return [formatINRCrore(num), label];
                      if (label.includes('%')) return [`${num}%`, label];
                      return [formatNumber(num), label];
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  {trendMode === 'delivery' ? (
                    <>
                      <Bar
                        yAxisId="left"
                        dataKey="orderValue"
                        name="Order Value"
                        fill="#cbd5e1"
                        radius={[4, 4, 0, 0]}
                        barSize={28}
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="otifPct"
                        name="OTIF %"
                        stroke="#0f766e"
                        strokeWidth={2.2}
                        dot={{ r: 3, fill: '#0f766e' }}
                        connectNulls
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="onTimePct"
                        name="On-Time %"
                        stroke="#3b82f6"
                        strokeWidth={2}
                        strokeDasharray="4 4"
                        dot={{ r: 2.5, fill: '#3b82f6' }}
                        connectNulls
                      />
                    </>
                  ) : (
                    <>
                      <Bar
                        yAxisId="left"
                        dataKey="orderCount"
                        name="Orders"
                        fill="#cbd5e1"
                        radius={[4, 4, 0, 0]}
                        barSize={28}
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="defectRatePct"
                        name="Defect Rate %"
                        stroke="#dc2626"
                        strokeWidth={2.2}
                        dot={{ r: 3, fill: '#dc2626' }}
                        connectNulls
                      />
                    </>
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <ChartTakeaway text={monthlyTakeaway} />
          </>
        ) : (
          <EmptyChartNotice
            title="No monthly date series available"
            description="Upload Purchase Orders or Shipments containing order or delivery dates to plot monthly trends."
            onAction={onNavigateToUpload}
          />
        )}
      </section>

      {/* 2. Supplier Comparison (Sorted worst OTIF first) */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Supplier Comparison</h2>
            <p className="text-xs text-slate-500">
              {supplierChartMetric === 'reliability'
                ? 'Sorted worst OTIF % first'
                : 'Order spend (₹ Cr) ordered by lowest OTIF % first'}
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setSupplierChartMetric('reliability')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                supplierChartMetric === 'reliability'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Reliability %
            </button>
            <button
              type="button"
              onClick={() => setSupplierChartMetric('value')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                supplierChartMetric === 'value'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Order Spend
            </button>
          </div>
        </div>

        {hasPO && suppliersWorstOtifFirst.length > 0 ? (
          <>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={suppliersWorstOtifFirst}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis
                    type="number"
                    domain={supplierChartMetric === 'reliability' ? [0, 100] : [0, 'auto']}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={{ stroke: '#e2e8f0' }}
                    tickLine={false}
                    tickFormatter={(v) =>
                      supplierChartMetric === 'reliability'
                        ? `${v}%`
                        : `₹${(Number(v) / 10_000_000).toFixed(1)} Cr`
                    }
                  />
                  <YAxis
                    type="category"
                    dataKey="supplier"
                    width={110}
                    tick={{ fontSize: 11, fill: '#334155' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                    formatter={(value: unknown, name?: string | number) => {
                      const num = typeof value === 'number' ? value : Number(value);
                      const label = String(name ?? '');
                      if (label === 'Order Value') return [formatINRCrore(num), label];
                      return [`${num}%`, label];
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  {supplierChartMetric === 'reliability' ? (
                    <>
                      <Bar dataKey="otifPct" name="OTIF %" fill="#0f766e" radius={[0, 4, 4, 0]} barSize={10} />
                      <Bar
                        dataKey="onTimePct"
                        name="On-Time %"
                        fill="#60a5fa"
                        radius={[0, 4, 4, 0]}
                        barSize={10}
                      />
                    </>
                  ) : (
                    <Bar
                      dataKey="orderValue"
                      name="Order Value"
                      fill="#334155"
                      radius={[0, 4, 4, 0]}
                      barSize={16}
                    />
                  )}
                </BarChart>
              </ResponsiveContainer>
            </div>
            <ChartTakeaway text={supplierBarTakeaway} />
          </>
        ) : (
          <EmptyChartNotice
            title="No supplier comparison data"
            description="Upload Purchase Orders with supplier names to benchmark delivery reliability and spend."
            onAction={onNavigateToUpload}
          />
        )}
      </section>

      {/* 3. Transport Performance (OTIF % bars + Freight % linear straight segments with markers) */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Transport Performance</h2>
            <p className="text-xs text-slate-500">
              OTIF % (bars) and Freight % of order value (straight line with markers)
            </p>
          </div>
          {transportMetrics.byCarrier.length > 0 && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setTransportGroup('mode')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  transportGroup === 'mode'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                By Mode
              </button>
              <button
                type="button"
                onClick={() => setTransportGroup('carrier')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  transportGroup === 'carrier'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                By Carrier
              </button>
            </div>
          )}
        </div>

        {activeTransport.length > 0 ? (
          <>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={activeTransport} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={{ stroke: '#e2e8f0' }}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="left"
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[0, 'auto']}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                    formatter={(value: unknown, name?: string | number) => {
                      const num = typeof value === 'number' ? value : Number(value);
                      const label = String(name ?? '');
                      if (label === 'OTIF %' || label === 'Freight %') return [`${num}%`, label];
                      return [formatNumber(num), label];
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar
                    yAxisId="left"
                    dataKey="otifPct"
                    name="OTIF %"
                    fill="#0f766e"
                    radius={[4, 4, 0, 0]}
                    barSize={32}
                  />
                  <Line
                    yAxisId="right"
                    type="linear"
                    dataKey="freightPct"
                    name="Freight %"
                    stroke="#d97706"
                    strokeWidth={2.2}
                    dot={{ r: 4.5, fill: '#d97706', stroke: '#ffffff', strokeWidth: 1.5 }}
                    activeDot={{ r: 6 }}
                    connectNulls
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <ChartTakeaway text={transportTakeaway} />
          </>
        ) : (
          <EmptyChartNotice
            title="No transport or carrier columns found"
            description="Upload Purchase Orders with Transport_Mode or a Shipments sheet to compare OTIF % and Freight %."
            onAction={onNavigateToUpload}
          />
        )}
      </section>

      {/* 4. Supplier OTIF % vs Defect Rate % Scatter Chart */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Supplier Reliability vs. Defect Rate
            </h2>
            <p className="text-xs text-slate-500">
              Each supplier plotted by OTIF % (x-axis) against Defect Rate % (y-axis)
            </p>
          </div>
        </div>

        {hasPO && scatterSuppliers.length > 0 ? (
          <>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 18, right: 24, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    type="number"
                    dataKey="otifPct"
                    name="OTIF %"
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={{ stroke: '#e2e8f0' }}
                    tickLine={false}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <YAxis
                    type="number"
                    dataKey="defectRatePct"
                    name="Defect Rate %"
                    domain={[0, 'auto']}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <ReferenceLine
                    x={thresholds.minOtifPct}
                    stroke="#94a3b8"
                    strokeDasharray="4 4"
                  />
                  <ReferenceLine
                    y={thresholds.maxDefectPct}
                    stroke="#fca5a5"
                    strokeDasharray="4 4"
                  />
                  <Tooltip
                    cursor={{ strokeDasharray: '3 3' }}
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const sup = payload[0]?.payload as SupplierMetric | undefined;
                      if (!sup) return null;
                      return (
                        <div className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs shadow-sm space-y-1">
                          <p className="font-semibold text-slate-900">{sup.supplier}</p>
                          <p className="text-slate-700 font-mono tabular-nums">
                            OTIF: {sup.otifPct}% · Defect Rate: {sup.defectRatePct}%
                          </p>
                          <p className="text-slate-500 font-mono tabular-nums">
                            {formatNumber(sup.orderCount)} orders · {formatINRCrore(sup.orderValue)}
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Scatter name="Suppliers" data={scatterSuppliers} fill="#0f766e">
                    <LabelList
                      dataKey="supplier"
                      position="top"
                      style={{ fontSize: 10, fill: '#334155', fontWeight: 500 }}
                    />
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            </div>
            <ChartTakeaway text={scatterTakeaway} />
          </>
        ) : (
          <EmptyChartNotice
            title="No supplier scatter data available"
            description="Upload Purchase Orders with OTIF and defective quantity columns to plot suppliers."
            onAction={onNavigateToUpload}
          />
        )}
      </section>

      {/* 5. Donut Chart: Late Orders by Delay Reason */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Late Orders by Delay Reason
            </h2>
            <p className="text-xs text-slate-500">
              Orders with Delay_Days &gt; 0 grouped by recorded delay reason
            </p>
          </div>
          {delayReasons.totalLate > 0 && (
            <span className="text-xs font-mono tabular-nums text-slate-600">
              {formatNumber(delayReasons.totalLate)} late orders
            </span>
          )}
        </div>

        {hasPO && delayReasons.items.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={delayReasons.items}
                      dataKey="count"
                      nameKey="reason"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={2}
                    >
                      {delayReasons.items.map((entry, idx) => (
                        <Cell
                          key={entry.reason}
                          fill={CHART_PALETTE[idx % CHART_PALETTE.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                      formatter={(value: unknown, _name?: string | number, props?: { payload?: DelayReasonMetric }) => {
                        const count = Number(value);
                        const pct = props?.payload?.pct ?? 0;
                        return [`${formatNumber(count)} orders (${pct}%)`, props?.payload?.reason ?? 'Count'];
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2">
                {delayReasons.items.map((item, idx) => (
                  <div
                    key={item.reason}
                    className="flex items-center justify-between gap-3 text-xs py-1 border-b border-slate-100 last:border-b-0"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: CHART_PALETTE[idx % CHART_PALETTE.length] }}
                      />
                      <span className="text-slate-800 truncate">{item.reason}</span>
                    </div>
                    <span className="font-mono tabular-nums text-slate-700 shrink-0">
                      {formatNumber(item.count)} ({item.pct}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <ChartTakeaway text={delayDonutTakeaway} />
          </>
        ) : (
          <EmptyChartNotice
            title="No late order delay reasons found"
            description="Upload Purchase Orders with Delay_Days > 0 and Delay_Reason to inspect delay drivers."
            onAction={onNavigateToUpload}
          />
        )}
      </section>

      {/* 6. Stacked Column Chart: Late Orders by Month stacked by Delay Reason */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Seasonal Late Orders by Delay Reason
            </h2>
            <p className="text-xs text-slate-500">
              Monthly late order count (Order_Date) stacked by Delay_Reason
            </p>
          </div>
        </div>

        {hasPO && monthlyDelays.points.length > 0 ? (
          <>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlyDelays.points}
                  margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="monthLabel"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={{ stroke: '#e2e8f0' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                    formatter={(value: unknown, name?: string | number) => [
                      `${formatNumber(Number(value))} late orders`,
                      String(name ?? ''),
                    ]}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  {monthlyDelays.reasons.map((reason, idx) => (
                    <Bar
                      key={reason}
                      dataKey={reason}
                      name={reason}
                      stackId="delayReasons"
                      fill={CHART_PALETTE[idx % CHART_PALETTE.length]}
                      barSize={26}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
            <ChartTakeaway text={monthlyDelayTakeaway} />
          </>
        ) : (
          <EmptyChartNotice
            title="No monthly delay breakdown available"
            description="Upload Purchase Orders with Order_Date, Delay_Days > 0, and Delay_Reason to view seasonal patterns."
            onAction={onNavigateToUpload}
          />
        )}
      </section>

      {/* 7. Inventory Analysis */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col xl:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Inventory Analysis</h2>
            <p className="text-xs text-slate-500">
              Current stock on hand compared against aggregate reorder thresholds
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setInventoryGroup('category')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                inventoryGroup === 'category'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              By Category
            </button>
            <button
              type="button"
              onClick={() => setInventoryGroup('warehouse')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                inventoryGroup === 'warehouse'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              By Warehouse
            </button>
          </div>
        </div>

        {hasInventory && activeInventory.length > 0 ? (
          <>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activeInventory} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="group"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={{ stroke: '#e2e8f0' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                    formatter={(value: unknown, name?: string | number) => [
                      `${formatNumber(Number(value))} units`,
                      String(name ?? ''),
                    ]}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar
                    dataKey="stockOnHand"
                    name="Stock On Hand"
                    fill="#0f766e"
                    radius={[4, 4, 0, 0]}
                    barSize={24}
                  />
                  <Bar
                    dataKey="reorderPointTotal"
                    name="Reorder Threshold"
                    fill="#f59e0b"
                    radius={[4, 4, 0, 0]}
                    barSize={24}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <ChartTakeaway text={inventoryTakeaway} />
          </>
        ) : (
          <EmptyChartNotice
            title="No inventory dataset uploaded"
            description="Upload an Inventory CSV or Excel file to track stock coverage across warehouses and categories."
            onAction={onNavigateToUpload}
          />
        )}
      </section>
    </div>
  );
};
