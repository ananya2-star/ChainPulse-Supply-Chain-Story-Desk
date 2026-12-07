import React from 'react';
import { X, FileSpreadsheet, FileText, Download, Printer } from 'lucide-react';
import {
  AlertThresholds,
  DashboardKPIs,
  FilterState,
  InventoryRow,
  OtherDataRow,
  PurchaseOrderRow,
  ShipmentRow,
  StoryInsight,
  SupplierMetric,
  TopActionItem,
} from '../types/supplyChain';
import {
  exportFilteredDatasetCSV,
  exportFilteredOrdersCSV,
  exportFullReportWorkbook,
  exportMarkdownBrief,
  exportStoryText,
} from '../utils/export';

interface ExportModalProps {
  onClose: () => void;
  filters: FilterState;
  thresholds: AlertThresholds;
  kpis: DashboardKPIs;
  pos: PurchaseOrderRow[];
  inv: InventoryRow[];
  ships: ShipmentRow[];
  other: OtherDataRow[];
  suppliers: SupplierMetric[];
  topActions: TopActionItem[];
  insights: StoryInsight[];
  invAlerts: InventoryRow[];
  hasPO: boolean;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  onClose,
  filters,
  thresholds,
  kpis,
  pos,
  inv,
  ships,
  other,
  suppliers,
  topActions,
  insights,
  invAlerts,
  hasPO,
}) => {
  const stamp = new Date().toISOString().slice(0, 10);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl overflow-hidden shadow-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="export-modal-title" className="text-base font-semibold text-slate-900">
              Export Filtered Data & Story Reports
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              All exports reflect your active supplier, warehouse, category, and product filters.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Primary Executive Exports */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-500">Complete Reports</p>

            <button
              type="button"
              onClick={() =>
                exportFullReportWorkbook({
                  filters,
                  thresholds,
                  kpis,
                  pos,
                  inv,
                  ships,
                  other,
                  suppliers,
                  insights,
                })
              }
              className="w-full flex items-center justify-between gap-4 p-3.5 border border-slate-200 hover:border-teal-600 hover:bg-teal-50/30 rounded-lg text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <FileSpreadsheet className="w-5 h-5 text-teal-700 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Multi-Sheet Executive Workbook (.xlsx)
                  </p>
                  <p className="text-xs text-slate-500">
                    KPI summary, Story Insights, Supplier Scorecard, and all filtered tables
                  </p>
                </div>
              </div>
              <Download className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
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
              className="w-full flex items-center justify-between gap-4 p-3.5 border border-slate-200 hover:border-teal-600 hover:bg-teal-50/30 rounded-lg text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-teal-700 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Supply Chain Story (.txt)
                  </p>
                  <p className="text-xs text-slate-500">
                    Top 3 Actions, Context-Insight-Action findings, KPIs, and alerts for active filters
                  </p>
                </div>
              </div>
              <Download className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() =>
                exportMarkdownBrief({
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
              className="w-full flex items-center justify-between gap-4 p-3.5 border border-slate-200 hover:border-teal-600 hover:bg-teal-50/30 rounded-lg text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-slate-700 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Story Desk Brief (.md)
                  </p>
                  <p className="text-xs text-slate-500">
                    Markdown brief with Top 3 Actions, narrative insights, and alerts
                  </p>
                </div>
              </div>
              <Download className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                setTimeout(() => window.print(), 150);
              }}
              className="w-full flex items-center justify-between gap-4 p-3.5 border border-slate-200 hover:border-slate-400 rounded-lg text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Printer className="w-5 h-5 text-slate-700 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Print / Save Dashboard as PDF
                  </p>
                  <p className="text-xs text-slate-500">
                    Uses browser print layout for the currently active view
                  </p>
                </div>
              </div>
              <Download className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          </div>

          {/* Individual CSV Downloads */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-500">Filtered CSV Extracts</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={pos.length === 0}
                onClick={() => exportFilteredOrdersCSV(pos)}
                className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 text-left flex items-center justify-between cursor-pointer"
              >
                <span>Filtered Orders ({pos.length})</span>
                <Download className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <button
                type="button"
                disabled={invAlerts.length === 0}
                onClick={() =>
                  exportFilteredDatasetCSV(
                    `chainpulse_reorder_alerts_${stamp}`,
                    invAlerts.map((r) => ({
                      SKU: r.sku,
                      Product: r.product,
                      Warehouse: r.warehouse,
                      Supplier: r.supplier,
                      Stock_On_Hand: r.stockOnHand,
                      Reorder_Point: r.reorderPoint,
                      Deficit: r.deficit,
                      Status: r.status,
                    }))
                  )
                }
                className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 text-left flex items-center justify-between cursor-pointer"
              >
                <span>Reorder Alerts ({invAlerts.length})</span>
                <Download className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <button
                type="button"
                disabled={suppliers.length === 0}
                onClick={() =>
                  exportFilteredDatasetCSV(
                    `chainpulse_supplier_scorecard_${stamp}`,
                    suppliers.map((s) => ({
                      Supplier: s.supplier,
                      Orders: s.orderCount,
                      Order_Value: s.orderValue,
                      OTIF_Pct: s.otifPct ?? '',
                      On_Time_Pct: s.onTimePct ?? '',
                      Defect_Rate_Pct: s.defectRatePct ?? '',
                      Underperforming: s.isUnderperforming ? 'Yes' : 'No',
                    }))
                  )
                }
                className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 text-left flex items-center justify-between cursor-pointer"
              >
                <span>Supplier Scorecard ({suppliers.length})</span>
                <Download className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <button
                type="button"
                disabled={ships.length === 0}
                onClick={() =>
                  exportFilteredDatasetCSV(
                    `chainpulse_shipments_filtered_${stamp}`,
                    ships.map((s) => ({
                      Shipment_ID: s.shipmentId,
                      Carrier: s.carrier,
                      Mode: s.transportMode,
                      Warehouse: s.warehouse,
                      Transit_Days: s.transitDays ?? '',
                      Freight_Cost: s.freightCost ?? '',
                      On_Time: s.onTime === null ? '' : s.onTime ? 'Yes' : 'No',
                    }))
                  )
                }
                className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 text-left flex items-center justify-between cursor-pointer"
              >
                <span>Shipments ({ships.length})</span>
                <Download className="w-3.5 h-3.5 text-slate-400" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
