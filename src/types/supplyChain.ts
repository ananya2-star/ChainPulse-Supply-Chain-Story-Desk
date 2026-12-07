export type DatasetKind = 'purchase_orders' | 'inventory' | 'shipments' | 'other';

export interface FieldDefinition {
  key: string;
  label: string;
  required?: boolean;
  description: string;
  aliases: string[];
}

export interface UploadedFileMeta {
  id: string;
  kind: DatasetKind;
  fileName: string;
  sheetName: string;
  availableSheets: string[];
  uploadedAt: string;
  rowCount: number;
  headers: string[];
  rawRows: Record<string, unknown>[];
  mapping: Record<string, string>;
  workbookSheets?: Record<string, Record<string, unknown>[]>;
}

export interface PurchaseOrderRow {
  id: string;
  poId: string;
  orderDate: string | null;
  expectedDate: string | null;
  deliveredDate: string | null;
  supplier: string;
  warehouse: string;
  product: string;
  category: string;
  orderedQty: number;
  receivedQty: number;
  defectiveQty: number;
  unitPrice: number;
  orderValue: number;
  onTime: boolean | null;
  inFull: boolean | null;
  otif: boolean | null;
  transportMode: string;
  carrier: string;
  transitDays: number | null;
  delayDays: number | null;
  delayReason: string;
  freightCost: number | null;
  status: string;
  raw: Record<string, unknown>;
}

export interface InventoryRow {
  id: string;
  sku: string;
  product: string;
  category: string;
  warehouse: string;
  supplier: string;
  stockOnHand: number;
  reorderPoint: number;
  maxStock: number | null;
  unitCost: number | null;
  stockValue: number | null;
  leadTimeDays: number | null;
  lastUpdated: string | null;
  deficit: number;
  status: 'Out of Stock' | 'Below Reorder' | 'Healthy';
  raw: Record<string, unknown>;
}

export interface ShipmentRow {
  id: string;
  shipmentId: string;
  poId: string;
  shipDate: string | null;
  expectedArrival: string | null;
  actualArrival: string | null;
  carrier: string;
  transportMode: string;
  supplier: string;
  warehouse: string;
  product: string;
  category: string;
  freightCost: number | null;
  weightKg: number | null;
  transitDays: number | null;
  onTime: boolean | null;
  damageCount: number;
  raw: Record<string, unknown>;
}

export interface OtherDataRow {
  id: string;
  datasetName: string;
  date: string | null;
  supplier: string;
  warehouse: string;
  product: string;
  category: string;
  metricLabel: string;
  metricValue: number | null;
  status: string;
  raw: Record<string, unknown>;
}

export interface FilterState {
  supplier: string;
  warehouse: string;
  product: string;
  category: string;
  transportMode: string;
  search: string;
  dateFrom: string;
  dateTo: string;
}

export interface AlertThresholds {
  minOtifPct: number;
  minOnTimePct: number;
  maxDefectPct: number;
}

export interface DashboardKPIs {
  otifPct: number | null;
  otifNumerator: number;
  otifDenominator: number;
  inFullPct: number | null;
  inFullNumerator: number;
  inFullDenominator: number;
  onTimePct: number | null;
  onTimeNumerator: number;
  onTimeDenominator: number;
  defectRatePct: number | null;
  totalDefectiveUnits: number;
  totalInspectedUnits: number;
  totalOrderValue: number;
  avgOrderValue: number | null;
  totalPurchaseOrders: number;
  totalInventoryValue: number | null;
  totalUnitsOnHand: number | null;
  belowReorderCount: number;
  outOfStockCount: number;
  totalInventorySkus: number;
  totalShipments: number;
  totalFreightCost: number | null;
  freightPct: number | null;
  avgTransitDays: number | null;
}

export interface MonthlyTrendPoint {
  month: string;
  monthLabel: string;
  orderValue: number;
  orderCount: number;
  otifPct: number | null;
  onTimePct: number | null;
  defectRatePct: number | null;
}

export interface DelayReasonMetric {
  reason: string;
  count: number;
  pct: number;
}

export interface MonthlyDelayReasonPoint {
  month: string;
  monthLabel: string;
  totalLate: number;
  [reason: string]: string | number;
}

export interface SupplierMetric {
  supplier: string;
  orderCount: number;
  orderValue: number;
  otifPct: number | null;
  onTimePct: number | null;
  inFullPct: number | null;
  defectRatePct: number | null;
  totalFreightCost: number | null;
  freightPct: number | null;
  lateOrders: number;
  defectiveUnits: number;
  isUnderperforming: boolean;
  reasons: string[];
}

export interface TransportMetric {
  label: string;
  kind: 'carrier' | 'mode';
  shipmentCount: number;
  otifPct: number | null;
  onTimePct: number | null;
  avgTransitDays: number | null;
  orderValue: number;
  totalFreightCost: number;
  avgFreightCost: number | null;
  freightPct: number | null;
  damageCount: number;
}

export interface InventoryCategoryMetric {
  group: string;
  skuCount: number;
  stockOnHand: number;
  reorderPointTotal: number;
  belowReorderCount: number;
  outOfStockCount: number;
  stockValue: number;
}

export interface TopActionItem {
  rank: 1 | 2 | 3;
  title: string;
  targetEntity: string;
  owner: string;
  timeframe: string;
  currentKpi: string;
  targetKpi: string;
  successKpi: string;
  rationale: string;
}

export interface StoryInsight {
  id: string;
  domain:
    | 'Delivery & OTIF'
    | 'Delay Patterns'
    | 'Quality & Defects'
    | 'Inventory Risk'
    | 'Transport & Logistics'
    | 'Spend & Portfolio'
    | 'Monthly Trend';
  severity: 'critical' | 'warning' | 'positive' | 'neutral';
  title: string;
  context: string;
  insight: string;
  action: string;
  metricBadge: string;
}
