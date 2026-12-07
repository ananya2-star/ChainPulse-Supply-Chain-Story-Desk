import React, { useState } from 'react';
import { Download, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  InventoryRow,
  OtherDataRow,
  PurchaseOrderRow,
  ShipmentRow,
} from '../types/supplyChain';
import { formatCurrency, formatNumber } from '../utils/analytics';
import { exportFilteredDatasetCSV } from '../utils/export';

interface DataExplorerProps {
  pos: PurchaseOrderRow[];
  inv: InventoryRow[];
  ships: ShipmentRow[];
  other: OtherDataRow[];
}

type TabKind = 'purchase_orders' | 'inventory' | 'shipments' | 'other';

const PAGE_SIZE = 20;

export const DataExplorer: React.FC<DataExplorerProps> = ({ pos, inv, ships, other }) => {
  const defaultTab: TabKind =
    pos.length > 0
      ? 'purchase_orders'
      : inv.length > 0
        ? 'inventory'
        : ships.length > 0
          ? 'shipments'
          : 'other';

  const [tab, setTab] = useState<TabKind>(defaultTab);
  const [page, setPage] = useState(1);

  const handleTabChange = (next: TabKind) => {
    setTab(next);
    setPage(1);
  };

  const activeCount =
    tab === 'purchase_orders'
      ? pos.length
      : tab === 'inventory'
        ? inv.length
        : tab === 'shipments'
          ? ships.length
          : other.length;

  const totalPages = Math.max(1, Math.ceil(activeCount / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * PAGE_SIZE;

  const handleExportCurrent = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (tab === 'purchase_orders') {
      exportFilteredDatasetCSV(
        `chainpulse_filtered_purchase_orders_${stamp}`,
        pos.map((p) => ({
          PO_ID: p.poId,
          Order_Date: p.orderDate ?? '',
          Expected_Date: p.expectedDate ?? '',
          Delivered_Date: p.deliveredDate ?? '',
          Supplier: p.supplier,
          Warehouse: p.warehouse,
          Product: p.product,
          Category: p.category,
          Ordered_Qty: p.orderedQty,
          Received_Qty: p.receivedQty,
          Defective_Qty: p.defectiveQty,
          Order_Value: p.orderValue,
          On_Time: p.onTime === null ? '' : p.onTime ? 'Yes' : 'No',
          In_Full: p.inFull === null ? '' : p.inFull ? 'Yes' : 'No',
          OTIF: p.otif === null ? '' : p.otif ? 'Yes' : 'No',
        }))
      );
    } else if (tab === 'inventory') {
      exportFilteredDatasetCSV(
        `chainpulse_filtered_inventory_${stamp}`,
        inv.map((r) => ({
          SKU: r.sku,
          Product: r.product,
          Category: r.category,
          Warehouse: r.warehouse,
          Supplier: r.supplier,
          Stock_On_Hand: r.stockOnHand,
          Reorder_Point: r.reorderPoint,
          Deficit: r.deficit,
          Status: r.status,
          Stock_Value: r.stockValue ?? '',
        }))
      );
    } else if (tab === 'shipments') {
      exportFilteredDatasetCSV(
        `chainpulse_filtered_shipments_${stamp}`,
        ships.map((s) => ({
          Shipment_ID: s.shipmentId,
          PO_ID: s.poId,
          Carrier: s.carrier,
          Transport_Mode: s.transportMode,
          Supplier: s.supplier,
          Warehouse: s.warehouse,
          Ship_Date: s.shipDate ?? '',
          Expected_Arrival: s.expectedArrival ?? '',
          Actual_Arrival: s.actualArrival ?? '',
          Transit_Days: s.transitDays ?? '',
          Freight_Cost: s.freightCost ?? '',
          On_Time: s.onTime === null ? '' : s.onTime ? 'Yes' : 'No',
        }))
      );
    } else {
      exportFilteredDatasetCSV(
        `chainpulse_filtered_additional_data_${stamp}`,
        other.map((o) => o.raw)
      );
    }
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => handleTabChange('purchase_orders')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'purchase_orders'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Purchase Orders ({pos.length})
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('inventory')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'inventory'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Inventory ({inv.length})
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('shipments')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'shipments'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Shipments ({ships.length})
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('other')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'other'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Other Data ({other.length})
          </button>
        </div>

        <button
          type="button"
          disabled={activeCount === 0}
          onClick={handleExportCurrent}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 hover:bg-slate-50 disabled:opacity-40 text-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download Filtered CSV</span>
        </button>
      </div>

      {activeCount === 0 ? (
        <div className="p-10 text-center text-sm text-slate-500">
          No records match the current filter criteria in this table.
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            {tab === 'purchase_orders' && (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4">PO ID</th>
                    <th className="py-2.5 px-3">Order Date</th>
                    <th className="py-2.5 px-3">Supplier</th>
                    <th className="py-2.5 px-3">Product</th>
                    <th className="py-2.5 px-3">Warehouse</th>
                    <th className="py-2.5 px-3 text-right">Qty</th>
                    <th className="py-2.5 px-3 text-right">Defects</th>
                    <th className="py-2.5 px-3 text-right">Value</th>
                    <th className="py-2.5 px-4 text-right">OTIF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {pos.slice(startIdx, startIdx + PAGE_SIZE).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-4 font-mono text-slate-900">{r.poId}</td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600">
                        {r.orderDate ?? '—'}
                      </td>
                      <td className="py-2.5 px-3 text-slate-800">{r.supplier}</td>
                      <td className="py-2.5 px-3 text-slate-700">{r.product}</td>
                      <td className="py-2.5 px-3 text-slate-600">{r.warehouse}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800">
                        {formatNumber(r.receivedQty)}/{formatNumber(r.orderedQty)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {formatNumber(r.defectiveQty)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                        {formatCurrency(r.orderValue)}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        {r.otif === null ? (
                          <span className="text-slate-400">—</span>
                        ) : r.otif ? (
                          <span className="font-medium text-emerald-700">OTIF</span>
                        ) : (
                          <span className="font-medium text-red-700">Missed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {tab === 'inventory' && (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4">SKU</th>
                    <th className="py-2.5 px-3">Product</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Warehouse</th>
                    <th className="py-2.5 px-3 text-right">On Hand</th>
                    <th className="py-2.5 px-3 text-right">Reorder Pt</th>
                    <th className="py-2.5 px-3 text-right">Valuation</th>
                    <th className="py-2.5 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {inv.slice(startIdx, startIdx + PAGE_SIZE).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-4 font-mono text-slate-900">{r.sku}</td>
                      <td className="py-2.5 px-3 text-slate-800">{r.product}</td>
                      <td className="py-2.5 px-3 text-slate-600">{r.category}</td>
                      <td className="py-2.5 px-3 text-slate-600">{r.warehouse}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                        {formatNumber(r.stockOnHand)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                        {formatNumber(r.reorderPoint)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                        {formatCurrency(r.stockValue)}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <span
                          className={`font-medium ${
                            r.status === 'Out of Stock'
                              ? 'text-red-700'
                              : r.status === 'Below Reorder'
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {tab === 'shipments' && (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4">Shipment ID</th>
                    <th className="py-2.5 px-3">Carrier</th>
                    <th className="py-2.5 px-3">Mode</th>
                    <th className="py-2.5 px-3">Origin / Supplier</th>
                    <th className="py-2.5 px-3">Destination</th>
                    <th className="py-2.5 px-3 text-right">Transit</th>
                    <th className="py-2.5 px-3 text-right">Freight Cost</th>
                    <th className="py-2.5 px-4 text-right">On-Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {ships.slice(startIdx, startIdx + PAGE_SIZE).map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-4 font-mono text-slate-900">{s.shipmentId}</td>
                      <td className="py-2.5 px-3 text-slate-800">{s.carrier}</td>
                      <td className="py-2.5 px-3 text-slate-600">{s.transportMode}</td>
                      <td className="py-2.5 px-3 text-slate-700">{s.supplier}</td>
                      <td className="py-2.5 px-3 text-slate-600">{s.warehouse}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800">
                        {s.transitDays !== null ? `${s.transitDays}d` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                        {formatCurrency(s.freightCost)}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        {s.onTime === null ? (
                          <span className="text-slate-400">—</span>
                        ) : s.onTime ? (
                          <span className="font-medium text-emerald-700">On-Time</span>
                        ) : (
                          <span className="font-medium text-red-700">Delayed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {tab === 'other' && (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4">Source File</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Supplier</th>
                    <th className="py-2.5 px-3">Warehouse</th>
                    <th className="py-2.5 px-3">Product</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3 text-right">Metric</th>
                    <th className="py-2.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {other.slice(startIdx, startIdx + PAGE_SIZE).map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-4 text-slate-700 truncate max-w-[180px]">
                        {o.datasetName}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600">
                        {o.date ?? '—'}
                      </td>
                      <td className="py-2.5 px-3 text-slate-800">{o.supplier}</td>
                      <td className="py-2.5 px-3 text-slate-600">{o.warehouse}</td>
                      <td className="py-2.5 px-3 text-slate-700">{o.product}</td>
                      <td className="py-2.5 px-3 text-slate-600">{o.category}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                        {o.metricValue !== null ? formatNumber(o.metricValue, 2) : '—'}
                      </td>
                      <td className="py-2.5 px-4 text-slate-700">{o.status || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span className="tabular-nums">
                Showing {startIdx + 1}–{Math.min(startIdx + PAGE_SIZE, activeCount)} of{' '}
                {activeCount.toLocaleString()}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage(currentPage - 1)}
                  aria-label="Previous page"
                  className="p-1.5 rounded-md border border-slate-200 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-mono tabular-nums">
                  {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage(currentPage + 1)}
                  aria-label="Next page"
                  className="p-1.5 rounded-md border border-slate-200 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
};
