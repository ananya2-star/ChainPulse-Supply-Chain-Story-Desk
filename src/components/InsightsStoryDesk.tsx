import React, { useState } from 'react';
import { AlertTriangle, Download } from 'lucide-react';
import {
  DashboardKPIs,
  FilterState,
  InventoryRow,
  PurchaseOrderRow,
  StoryInsight,
  SupplierMetric,
  TopActionItem,
} from '../types/supplyChain';
import { exportFilteredOrdersCSV, exportStoryText } from '../utils/export';

interface InsightsStoryDeskProps {
  insights: StoryInsight[];
  topActions: TopActionItem[];
  filters: FilterState;
  kpis: DashboardKPIs;
  pos: PurchaseOrderRow[];
  suppliers: SupplierMetric[];
  invAlerts: InventoryRow[];
  hasPO: boolean;
}

export const InsightsStoryDesk: React.FC<InsightsStoryDeskProps> = ({
  insights,
  topActions,
  filters,
  kpis,
  pos,
  suppliers,
  invAlerts,
  hasPO,
}) => {
  const [selectedDomain, setSelectedDomain] = useState<string>('all');

  const domains = ['all', ...Array.from(new Set(insights.map((i) => i.domain)))];
  const visible =
    selectedDomain === 'all' ? insights : insights.filter((i) => i.domain === selectedDomain);

  const isSmallSample = hasPO && pos.length < 30;

  const severityLabel = (sev: StoryInsight['severity']) => {
    switch (sev) {
      case 'critical':
        return { text: 'Priority Risk', cls: 'text-red-700' };
      case 'warning':
        return { text: 'Watchlist', cls: 'text-amber-700' };
      case 'positive':
        return { text: 'Strong Performance', cls: 'text-emerald-700' };
      default:
        return { text: 'Observation', cls: 'text-slate-600' };
    }
  };

  return (
    <section className="space-y-5">
      {/* Story Desk Header & Direct Downloads */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Supply Chain Story Desk
          </h2>
          <p className="text-xs text-slate-500">
            Findings structured in Context, Insight, and Action format calculated strictly from your active filtered data.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={insights.length === 0 && topActions.length === 0}
            onClick={() =>
              exportStoryText({
                filters,
                kpis,
                topActions,
                insights,
                suppliers,
                invAlerts,
                hasPO,
                filteredOrderCount: pos.length,
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 text-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Story (.txt)</span>
          </button>

          <button
            type="button"
            disabled={pos.length === 0}
            onClick={() => exportFilteredOrdersCSV(pos)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-teal-700 hover:bg-teal-800 disabled:opacity-40 text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Filtered Orders (.csv)</span>
          </button>
        </div>
      </div>

      {/* Small Sample Warning (< 30 filtered orders) */}
      {isSmallSample && (
        <div
          role="status"
          className="flex items-start gap-3 p-4 bg-amber-50/80 border border-amber-200 rounded-xl text-xs md:text-sm text-amber-900"
        >
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-semibold text-amber-950">
              Small sample warning ({pos.length} {pos.length === 1 ? 'order' : 'orders'} in view)
            </p>
            <p className="text-amber-800 text-xs leading-relaxed">
              Fewer than 30 purchase orders match your current filters. Rates and comparisons can
              swing sharply on small sample sizes; widen your filters before finalizing structural changes.
            </p>
          </div>
        </div>
      )}

      {/* Top 3 Actions Card */}
      {topActions.length > 0 && (
        <section
          aria-label="Top 3 Actions"
          className="bg-white border border-slate-200 rounded-xl overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Top 3 Actions</h3>
              <p className="text-xs text-slate-500">
                Prioritized owners, time frames, current KPIs, and targets computed from the filtered dataset
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {topActions.map((act) => (
              <div key={act.rank} className="p-5 space-y-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono tabular-nums text-xs font-semibold text-teal-800">
                      0{act.rank}.
                    </span>
                    <h4 className="text-sm md:text-base font-semibold text-slate-900">
                      {act.title}
                    </h4>
                  </div>
                  <span className="text-xs text-slate-600 font-medium">
                    {act.owner} · {act.timeframe}
                  </span>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">{act.rationale}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1 text-xs">
                  <div>
                    <span className="text-slate-500 block">Supplier / Route / Item</span>
                    <span className="font-medium text-slate-900">{act.targetEntity}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Current KPI</span>
                    <span className="font-mono tabular-nums font-medium text-slate-900">
                      {act.currentKpi}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Target</span>
                    <span className="font-mono tabular-nums font-medium text-teal-800">
                      {act.targetKpi}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Success KPI</span>
                    <span className="font-medium text-slate-800">{act.successKpi}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Domain Filter Strip */}
      {domains.length > 2 && (
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          {domains.map((dom) => (
            <button
              key={dom}
              type="button"
              onClick={() => setSelectedDomain(dom)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                selectedDomain === dom
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {dom === 'all' ? 'All Stories' : dom}
            </button>
          ))}
        </div>
      )}

      {/* Story Cards */}
      {visible.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          Upload Purchase Orders, Inventory, or Shipment records with measurable dates, quantities,
          or thresholds to generate Context-Insight-Action findings.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {visible.map((story) => {
            const sev = severityLabel(story.severity);
            return (
              <article
                key={story.id}
                className="bg-white border border-slate-200 rounded-xl p-5 md:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-medium text-slate-700">{story.domain}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-medium ${sev.cls}`}>{sev.text}</span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">{story.title}</h3>
                  </div>
                  <span className="text-xs font-mono tabular-nums font-medium text-slate-700">
                    {story.metricBadge}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-sm leading-relaxed">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-slate-500">Context</p>
                    <p className="text-slate-700 text-xs md:text-sm">{story.context}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-slate-500">Insight</p>
                    <p className="text-slate-900 text-xs md:text-sm font-medium">{story.insight}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-teal-800">Recommended Action</p>
                    <p className="text-slate-700 text-xs md:text-sm">{story.action}</p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
