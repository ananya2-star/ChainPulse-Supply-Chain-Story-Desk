import * as XLSX from 'xlsx';
import {
  AlertThresholds,
  DashboardKPIs,
  DatasetKind,
  FilterState,
  InventoryRow,
  OtherDataRow,
  PurchaseOrderRow,
  ShipmentRow,
  StoryInsight,
  SupplierMetric,
  TopActionItem,
} from '../types/supplyChain';
import { formatINRCrore, formatNumber, formatPercent } from './analytics';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadBlankTemplate(kind: DatasetKind) {
  const headersByKind: Record<DatasetKind, string[]> = {
    purchase_orders: [
      'po_id',
      'order_date',
      'expected_date',
      'delivered_date',
      'supplier',
      'warehouse',
      'product',
      'category',
      'ordered_qty',
      'received_qty',
      'defective_qty',
      'unit_price_inr',
      'order_value_inr',
      'delay_days',
      'transport_mode',
      'carrier',
      'freight_cost_inr',
      'delay_reason',
      'status',
    ],
    inventory: [
      'sku',
      'product',
      'category',
      'warehouse',
      'supplier',
      'stock_on_hand',
      'reorder_point',
      'max_stock',
      'unit_cost',
      'stock_value',
      'lead_time_days',
      'last_updated',
    ],
    shipments: [
      'shipment_id',
      'po_id',
      'ship_date',
      'expected_arrival',
      'actual_arrival',
      'carrier',
      'transport_mode',
      'supplier',
      'warehouse',
      'product',
      'category',
      'freight_cost',
      'weight_kg',
      'transit_days',
      'damage_count',
    ],
    other: ['date', 'supplier', 'warehouse', 'product', 'category', 'metric_value', 'status'],
  };

  const csvContent = `${headersByKind[kind].join(',')}\n`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `chainpulse_${kind}_template.csv`);
}

export function downloadMasterExcelTemplate() {
  const wb = XLSX.utils.book_new();
  const sheets: Array<{ name: string; headers: string[] }> = [
    {
      name: 'Purchase Orders',
      headers: [
        'po_id',
        'order_date',
        'expected_date',
        'delivered_date',
        'supplier',
        'warehouse',
        'product',
        'category',
        'ordered_qty',
        'received_qty',
        'defective_qty',
        'unit_price_inr',
        'order_value_inr',
        'delay_days',
        'transport_mode',
        'carrier',
        'freight_cost_inr',
        'delay_reason',
        'status',
      ],
    },
    {
      name: 'Inventory',
      headers: [
        'sku',
        'product',
        'category',
        'warehouse',
        'supplier',
        'stock_on_hand',
        'reorder_point',
        'max_stock',
        'unit_cost',
        'stock_value',
        'lead_time_days',
        'last_updated',
      ],
    },
    {
      name: 'Shipments',
      headers: [
        'shipment_id',
        'po_id',
        'ship_date',
        'expected_arrival',
        'actual_arrival',
        'carrier',
        'transport_mode',
        'supplier',
        'warehouse',
        'product',
        'category',
        'freight_cost',
        'weight_kg',
        'transit_days',
        'damage_count',
      ],
    },
  ];

  for (const s of sheets) {
    const ws = XLSX.utils.aoa_to_sheet([s.headers]);
    XLSX.utils.book_append_sheet(wb, ws, s.name);
  }

  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([out], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownload(blob, 'ChainPulse_Master_Workbook_Template.xlsx');
}

export function exportFilteredDatasetCSV(
  name: string,
  rows: Record<string, unknown>[]
) {
  if (rows.length === 0) return;
  const sheet = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(sheet);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `${name}.csv`);
}

export function exportFullReportWorkbook(params: {
  filters: FilterState;
  thresholds: AlertThresholds;
  kpis: DashboardKPIs;
  pos: PurchaseOrderRow[];
  inv: InventoryRow[];
  ships: ShipmentRow[];
  other: OtherDataRow[];
  suppliers: SupplierMetric[];
  insights: StoryInsight[];
}) {
  const { filters, thresholds, kpis, pos, inv, ships, other, suppliers, insights } = params;
  const wb = XLSX.utils.book_new();

  // Sheet 1: Executive KPIs & Active Filters
  const summaryRows = [
    { Section: 'Active Filters', Metric: 'Supplier', Value: filters.supplier },
    { Section: 'Active Filters', Metric: 'Warehouse', Value: filters.warehouse },
    { Section: 'Active Filters', Metric: 'Product', Value: filters.product },
    { Section: 'Active Filters', Metric: 'Category', Value: filters.category },
    { Section: 'Active Filters', Metric: 'Transport Mode', Value: filters.transportMode },
    { Section: 'Active Filters', Metric: 'Date Range', Value: `${filters.dateFrom || 'Start'} to ${filters.dateTo || 'Latest'}` },
    { Section: 'SLA Thresholds', Metric: 'Min OTIF Target (%)', Value: thresholds.minOtifPct },
    { Section: 'SLA Thresholds', Metric: 'Min On-Time Target (%)', Value: thresholds.minOnTimePct },
    { Section: 'SLA Thresholds', Metric: 'Max Defect Limit (%)', Value: thresholds.maxDefectPct },
    { Section: 'KPI Summary', Metric: 'OTIF %', Value: formatPercent(kpis.otifPct, 2) },
    { Section: 'KPI Summary', Metric: 'In-Full %', Value: formatPercent(kpis.inFullPct, 2) },
    { Section: 'KPI Summary', Metric: 'On-Time Delivery %', Value: formatPercent(kpis.onTimePct, 2) },
    { Section: 'KPI Summary', Metric: 'Defect Rate %', Value: kpis.defectRatePct !== null ? `${kpis.defectRatePct.toFixed(2)}%` : 'N/A' },
    { Section: 'KPI Summary', Metric: 'Total Order Value', Value: formatINRCrore(kpis.totalOrderValue) },
    { Section: 'KPI Summary', Metric: 'Total Purchase Orders', Value: kpis.totalPurchaseOrders },
    { Section: 'KPI Summary', Metric: 'Inventory Value', Value: formatINRCrore(kpis.totalInventoryValue) },
    { Section: 'KPI Summary', Metric: 'Items Below Reorder Point', Value: kpis.belowReorderCount },
    { Section: 'KPI Summary', Metric: 'Total Freight Cost', Value: formatINRCrore(kpis.totalFreightCost) },
    { Section: 'KPI Summary', Metric: 'Freight %', Value: kpis.freightPct !== null ? `${kpis.freightPct.toFixed(2)}%` : 'N/A' },
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), 'Executive Summary');

  // Sheet 2: Context-Insight-Action Stories
  if (insights.length > 0) {
    const insightRows = insights.map((i) => ({
      Domain: i.domain,
      Severity: i.severity.toUpperCase(),
      Headline: i.title,
      Metric: i.metricBadge,
      Context: i.context,
      Insight: i.insight,
      Action: i.action,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(insightRows), 'Story Insights');
  }

  // Sheet 3: Supplier Scorecard
  if (suppliers.length > 0) {
    const supRows = suppliers.map((s) => ({
      Supplier: s.supplier,
      Orders: s.orderCount,
      OrderValue: s.orderValue,
      'OTIF %': s.otifPct ?? '',
      'On-Time %': s.onTimePct ?? '',
      'In-Full %': s.inFullPct ?? '',
      'Defect Rate %': s.defectRatePct ?? '',
      'Late Orders': s.lateOrders,
      'Defective Units': s.defectiveUnits,
      Status: s.isUnderperforming ? 'Alert' : 'Nominal',
      'Alert Reasons': s.reasons.join('; '),
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(supRows), 'Supplier Scorecard');
  }

  // Sheet 4: Filtered Purchase Orders
  if (pos.length > 0) {
    const poExport = pos.map((p) => ({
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
      Order_Value_INR: p.orderValue,
      Freight_Cost_INR: p.freightCost ?? '',
      Delay_Days: p.delayDays ?? '',
      Delay_Reason: p.delayReason,
      On_Time: p.onTime === null ? '' : p.onTime ? 'Yes' : 'No',
      In_Full: p.inFull === null ? '' : p.inFull ? 'Yes' : 'No',
      OTIF: p.otif === null ? '' : p.otif ? 'Yes' : 'No',
      Carrier: p.carrier,
      Transport_Mode: p.transportMode,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(poExport), 'Purchase Orders');
  }

  // Sheet 5: Filtered Inventory & Alerts
  if (inv.length > 0) {
    const invExport = inv.map((r) => ({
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
      Lead_Time_Days: r.leadTimeDays ?? '',
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(invExport), 'Inventory');
  }

  // Sheet 6: Shipments
  if (ships.length > 0) {
    const shipExport = ships.map((s) => ({
      Shipment_ID: s.shipmentId,
      PO_ID: s.poId,
      Ship_Date: s.shipDate ?? '',
      Expected_Arrival: s.expectedArrival ?? '',
      Actual_Arrival: s.actualArrival ?? '',
      Carrier: s.carrier,
      Transport_Mode: s.transportMode,
      Supplier: s.supplier,
      Warehouse: s.warehouse,
      Freight_Cost: s.freightCost ?? '',
      Transit_Days: s.transitDays ?? '',
      On_Time: s.onTime === null ? '' : s.onTime ? 'Yes' : 'No',
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(shipExport), 'Shipments');
  }

  // Sheet 7: Other Supply Chain Data
  if (other.length > 0) {
    const otherExport = other.map((o) => ({
      Source_File: o.datasetName,
      Date: o.date ?? '',
      Supplier: o.supplier,
      Warehouse: o.warehouse,
      Product: o.product,
      Category: o.category,
      Metric_Value: o.metricValue ?? '',
      Status: o.status,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(otherExport), 'Additional Data');
  }

  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([out], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `ChainPulse_SupplyChain_Report_${stamp}.xlsx`);
}

export function exportFilteredOrdersCSV(pos: PurchaseOrderRow[]) {
  if (pos.length === 0) return;
  const stamp = new Date().toISOString().slice(0, 10);
  exportFilteredDatasetCSV(
    `chainpulse_filtered_orders_${stamp}`,
    pos.map((p) => ({
      PO_ID: p.poId,
      Order_Date: p.orderDate ?? '',
      Expected_Date: p.expectedDate ?? '',
      Delivered_Date: p.deliveredDate ?? '',
      Supplier: p.supplier,
      Warehouse: p.warehouse,
      Product: p.product,
      Category: p.category,
      Transport_Mode: p.transportMode,
      Carrier: p.carrier,
      Ordered_Qty: p.orderedQty,
      Received_Qty: p.receivedQty,
      Defective_Qty: p.defectiveQty,
      Delay_Days: p.delayDays ?? '',
      Delay_Reason: p.delayReason,
      Order_Value_INR: p.orderValue,
      Freight_Cost_INR: p.freightCost ?? '',
      On_Time: p.onTime === null ? '' : p.onTime ? 'Yes' : 'No',
      In_Full: p.inFull === null ? '' : p.inFull ? 'Yes' : 'No',
      OTIF: p.otif === null ? '' : p.otif ? 'Yes' : 'No',
    }))
  );
}

export function exportStoryText(params: {
  filters: FilterState;
  kpis: DashboardKPIs;
  topActions: TopActionItem[];
  insights: StoryInsight[];
  suppliers: SupplierMetric[];
  invAlerts: InventoryRow[];
  hasPO: boolean;
  filteredOrderCount: number;
}) {
  const {
    filters,
    kpis,
    topActions,
    insights,
    suppliers,
    invAlerts,
    hasPO,
    filteredOrderCount,
  } = params;

  const lines: string[] = [
    'ChainPulse - Supply Chain Story Desk Report',
    `Generated: ${new Date().toLocaleString()}`,
    `Active Filters: Supplier=${filters.supplier} | Warehouse=${filters.warehouse} | Product=${filters.product} | Category=${filters.category} | Transport Mode=${filters.transportMode}${filters.search.trim() ? ` | Search="${filters.search.trim()}"` : ''}`,
    '',
  ];

  if (hasPO && filteredOrderCount < 30) {
    lines.push(
      `SMALL SAMPLE WARNING: Only ${filteredOrderCount} purchase order${filteredOrderCount === 1 ? '' : 's'} match the current filters (fewer than 30 orders). Percentages and patterns may fluctuate with small samples.`,
      ''
    );
  }

  lines.push(
    'EXECUTIVE KPIs',
    `- OTIF %: ${kpis.otifPct !== null ? `${formatPercent(kpis.otifPct, 2)} (${formatNumber(kpis.otifNumerator)} of ${formatNumber(kpis.otifDenominator)} orders)` : 'N/A'}`,
    `- In-Full %: ${kpis.inFullPct !== null ? `${formatPercent(kpis.inFullPct, 2)} (${formatNumber(kpis.inFullNumerator)} of ${formatNumber(kpis.inFullDenominator)} orders)` : 'N/A'}`,
    `- On-Time Delivery %: ${formatPercent(kpis.onTimePct, 2)}`,
    `- Defect Rate %: ${kpis.defectRatePct !== null ? `${kpis.defectRatePct.toFixed(2)}%` : 'N/A'}`,
    `- Order Value: ${formatINRCrore(kpis.totalOrderValue)} (${formatNumber(kpis.totalPurchaseOrders)} orders)`,
    `- Freight Cost: ${formatINRCrore(kpis.totalFreightCost)} (Freight %: ${kpis.freightPct !== null ? `${kpis.freightPct.toFixed(2)}%` : 'N/A'})`,
    `- Items Below Reorder Point: ${formatNumber(kpis.belowReorderCount)}`,
    ''
  );

  if (topActions.length > 0) {
    lines.push('TOP 3 ACTIONS');
    topActions.forEach((act) => {
      lines.push(
        `${act.rank}. ${act.title}`,
        `   Target: ${act.targetEntity}`,
        `   Owner: ${act.owner} | Timeframe: ${act.timeframe}`,
        `   Current KPI: ${act.currentKpi} -> Target KPI: ${act.targetKpi}`,
        `   Success KPI: ${act.successKpi}`,
        `   Action: ${act.rationale}`,
        ''
      );
    });
  }

  lines.push('SUPPLY CHAIN STORY INSIGHTS (Context · Insight · Action)');
  insights.forEach((story, idx) => {
    lines.push(
      `${idx + 1}. ${story.title} [${story.domain} · ${story.metricBadge}]`,
      `   Context: ${story.context}`,
      `   Insight: ${story.insight}`,
      `   Action: ${story.action}`,
      ''
    );
  });

  const poorSuppliers = suppliers.filter((s) => s.isUnderperforming);
  if (poorSuppliers.length > 0) {
    lines.push('FLAGGED SUPPLIERS');
    poorSuppliers.forEach((s) => {
      lines.push(
        `- ${s.supplier}: ${s.reasons.join(' · ')} (${formatNumber(s.orderCount)} orders, ${formatINRCrore(s.orderValue)})`
      );
    });
    lines.push('');
  }

  if (invAlerts.length > 0) {
    lines.push('ITEMS BELOW REORDER POINT');
    invAlerts.slice(0, 50).forEach((item) => {
      lines.push(
        `- ${item.product} (${item.sku}) @ ${item.warehouse}: On Hand ${item.stockOnHand} vs ROP ${item.reorderPoint} (Deficit: ${item.deficit} · ${item.status})`
      );
    });
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8;' });
  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `ChainPulse_Story_${stamp}.txt`);
}

export function exportMarkdownBrief(params: {
  filters: FilterState;
  kpis: DashboardKPIs;
  topActions?: TopActionItem[];
  insights: StoryInsight[];
  suppliers: SupplierMetric[];
  invAlerts: InventoryRow[];
  hasPO?: boolean;
  filteredOrderCount?: number;
}) {
  const {
    filters,
    kpis,
    topActions = [],
    insights,
    suppliers,
    invAlerts,
    hasPO = false,
    filteredOrderCount = 0,
  } = params;
  const lines: string[] = [
    '# ChainPulse – Supply Chain Story Report',
    `Generated: ${new Date().toLocaleString()}`,
    `Filters: Supplier=${filters.supplier} | Warehouse=${filters.warehouse} | Product=${filters.product} | Category=${filters.category} | Transport Mode=${filters.transportMode}`,
    '',
  ];

  if (hasPO && filteredOrderCount < 30) {
    lines.push(
      `> **Small sample warning:** Only ${filteredOrderCount} purchase order${filteredOrderCount === 1 ? '' : 's'} match the current filters (under 30 orders). Percentages and comparisons may fluctuate significantly.`,
      ''
    );
  }

  lines.push(
    '## Executive KPIs',
    `- OTIF %: ${kpis.otifPct !== null ? `${formatPercent(kpis.otifPct, 2)} (${kpis.otifNumerator}/${kpis.otifDenominator})` : 'N/A'}`,
    `- In-Full %: ${kpis.inFullPct !== null ? `${formatPercent(kpis.inFullPct, 2)} (${kpis.inFullNumerator}/${kpis.inFullDenominator})` : 'N/A'}`,
    `- On-Time Delivery %: ${formatPercent(kpis.onTimePct, 2)}`,
    `- Defect Rate %: ${kpis.defectRatePct !== null ? `${kpis.defectRatePct.toFixed(2)}%` : 'N/A'}`,
    `- Total Order Value: ${formatINRCrore(kpis.totalOrderValue)} (${kpis.totalPurchaseOrders} POs)`,
    `- Total Freight Cost: ${formatINRCrore(kpis.totalFreightCost)} (Freight %: ${kpis.freightPct !== null ? `${kpis.freightPct.toFixed(2)}%` : 'N/A'})`,
    `- Items Below Reorder Point: ${kpis.belowReorderCount}`,
    ''
  );

  if (topActions.length > 0) {
    lines.push('## Top 3 Actions');
    topActions.forEach((act) => {
      lines.push(`### ${act.rank}. ${act.title}`);
      lines.push(`- **Target:** ${act.targetEntity}`);
      lines.push(`- **Owner:** ${act.owner} · **Timeframe:** ${act.timeframe}`);
      lines.push(`- **Current KPI:** ${act.currentKpi} · **Target:** ${act.targetKpi}`);
      lines.push(`- **Success Metric:** ${act.successKpi}`);
      lines.push('');
    });
  }

  lines.push('## Supply Chain Stories (Context · Insight · Action)');

  insights.forEach((story, idx) => {
    lines.push(`### ${idx + 1}. ${story.title} (${story.domain} · ${story.metricBadge})`);
    lines.push(`- **Context:** ${story.context}`);
    lines.push(`- **Insight:** ${story.insight}`);
    lines.push(`- **Action:** ${story.action}`);
    lines.push('');
  });

  const poorSuppliers = suppliers.filter((s) => s.isUnderperforming);
  if (poorSuppliers.length > 0) {
    lines.push('## Underperforming Supplier Alerts');
    poorSuppliers.forEach((s) => {
      lines.push(`- **${s.supplier}**: ${s.reasons.join(' · ')} (${s.orderCount} orders, ${formatINRCrore(s.orderValue)})`);
    });
    lines.push('');
  }

  if (invAlerts.length > 0) {
    lines.push('## Inventory Reorder Alerts');
    invAlerts.slice(0, 50).forEach((item) => {
      lines.push(`- **${item.product} (${item.sku})** @ ${item.warehouse}: On Hand ${item.stockOnHand} vs ROP ${item.reorderPoint} (Deficit: ${item.deficit} · ${item.status})`);
    });
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8;' });
  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `ChainPulse_Story_Brief_${stamp}.md`);
}
