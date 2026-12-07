import React from 'react';
import { AlertTriangle, CheckCircle2, PackageX } from 'lucide-react';
import { AlertThresholds, InventoryRow, SupplierMetric } from '../types/supplyChain';
import { formatINRCrore, formatNumber } from '../utils/analytics';

interface AlertsPanelProps {
  inventoryAlerts: InventoryRow[];
  supplierMetrics: SupplierMetric[];
  thresholds: AlertThresholds;
  onThresholdsChange: (next: AlertThresholds) => void;
  hasPO: boolean;
  hasInventory: boolean;
  compact?: boolean;
}

export const AlertsPanel: React.FC<AlertsPanelProps> = ({
  inventoryAlerts,
  supplierMetrics,
  thresholds,
  onThresholdsChange,
  hasPO,
  hasInventory,
  compact = false,
}) => {
  const poorSuppliers = supplierMetrics.filter((s) => s.isUnderperforming);
  const displayedInv = compact ? inventoryAlerts.slice(0, 8) : inventoryAlerts;
  const displayedSup = compact ? poorSuppliers.slice(0, 8) : poorSuppliers;

  return (
    <div className="space-y-6">
      {!compact && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">SLA Alert Thresholds</h2>
            <p className="text-xs text-slate-500">
              Adjust performance limits to automatically flag underperforming suppliers.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <span>Min OTIF %</span>
              <input
                type="number"
                min={0}
                max={100}
                value={thresholds.minOtifPct}
                onChange={(e) =>
                  onThresholdsChange({ ...thresholds, minOtifPct: Number(e.target.value) || 0 })
                }
                className="w-16 px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md bg-slate-50"
              />
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <span>Min On-Time %</span>
              <input
                type="number"
                min={0}
                max={100}
                value={thresholds.minOnTimePct}
                onChange={(e) =>
                  onThresholdsChange({ ...thresholds, minOnTimePct: Number(e.target.value) || 0 })
                }
                className="w-16 px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md bg-slate-50"
              />
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <span>Max Defect %</span>
              <input
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={thresholds.maxDefectPct}
                onChange={(e) =>
                  onThresholdsChange({ ...thresholds, maxDefectPct: Number(e.target.value) || 0 })
                }
                className="w-16 px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md bg-slate-50"
              />
            </label>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Inventory Below Reorder Point */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Items Below Reorder Point
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {hasInventory
                  ? `${inventoryAlerts.length} SKU${inventoryAlerts.length === 1 ? '' : 's'} below reorder point`
                  : 'Upload Inventory file to monitor stock alerts'}
              </p>
            </div>
            {inventoryAlerts.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
                <PackageX className="w-4 h-4" />
                <span>Action Required</span>
              </span>
            ) : hasInventory ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                <span>Healthy</span>
              </span>
            ) : null}
          </div>

          {!hasInventory ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No inventory file uploaded yet.
            </div>
          ) : displayedInv.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              All filtered inventory items are currently above their reorder points.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4">Product / SKU</th>
                    <th className="py-2.5 px-3">Warehouse</th>
                    <th className="py-2.5 px-3 text-right">On Hand</th>
                    <th className="py-2.5 px-3 text-right">Reorder Pt</th>
                    <th className="py-2.5 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {displayedInv.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-2.5 px-4">
                        <p className="font-medium text-slate-900">{item.product}</p>
                        <p className="text-slate-500 font-mono">{item.sku}</p>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{item.warehouse}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                        {formatNumber(item.stockOnHand)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                        {formatNumber(item.reorderPoint)}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <span
                          className={`font-medium ${
                            item.status === 'Out of Stock' ? 'text-red-700' : 'text-amber-700'
                          }`}
                        >
                          {item.status} (-{formatNumber(item.deficit)})
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Poor Performing Suppliers */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Suppliers Flagged for Review
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {hasPO
                  ? `${poorSuppliers.length} supplier${poorSuppliers.length === 1 ? '' : 's'} breaching OTIF (${thresholds.minOtifPct}%), On-Time (${thresholds.minOnTimePct}%), or Defect (${thresholds.maxDefectPct}%) limits`
                  : 'Upload Purchase Orders to evaluate supplier SLAs'}
              </p>
            </div>
            {poorSuppliers.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
                <AlertTriangle className="w-4 h-4" />
                <span>{poorSuppliers.length} Flagged</span>
              </span>
            ) : hasPO ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                <span>On Target</span>
              </span>
            ) : null}
          </div>

          {!hasPO ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No Purchase Orders file uploaded yet.
            </div>
          ) : displayedSup.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No suppliers breached the active SLA thresholds in this filtered scope.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4">Supplier</th>
                    <th className="py-2.5 px-3 text-right">OTIF</th>
                    <th className="py-2.5 px-3 text-right">Defect</th>
                    <th className="py-2.5 px-3 text-right">Spend</th>
                    <th className="py-2.5 px-4">Breach Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {displayedSup.map((sup) => (
                    <tr key={sup.supplier} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-2.5 px-4">
                        <p className="font-medium text-slate-900">{sup.supplier}</p>
                        <p className="text-slate-500 tabular-nums">{sup.orderCount} orders</p>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                        {sup.otifPct !== null ? `${sup.otifPct}%` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                        {sup.defectRatePct !== null ? `${sup.defectRatePct}%` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {formatINRCrore(sup.orderValue)}
                      </td>
                      <td className="py-2.5 px-4 text-red-700">
                        {sup.reasons.join(' · ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
