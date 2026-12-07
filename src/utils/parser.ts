import * as XLSX from 'xlsx';
import {
  DatasetKind,
  FieldDefinition,
  InventoryRow,
  OtherDataRow,
  PurchaseOrderRow,
  ShipmentRow,
  UploadedFileMeta,
} from '../types/supplyChain';

export const DATASET_FIELDS: Record<DatasetKind, FieldDefinition[]> = {
  purchase_orders: [
    {
      key: 'poId',
      label: 'PO / Order ID',
      required: false,
      description: 'Unique purchase order number or reference',
      aliases: ['po_id', 'po_number', 'order_id', 'order_no', 'po', 'purchase_order', 'id', 'reference'],
    },
    {
      key: 'orderDate',
      label: 'Order Date',
      description: 'Date purchase order was placed',
      aliases: ['order_date', 'po_date', 'created_date', 'date', 'issue_date'],
    },
    {
      key: 'expectedDate',
      label: 'Expected / Promised Date',
      description: 'Promised or scheduled delivery date',
      aliases: ['expected_date', 'promised_date', 'due_date', 'eta', 'scheduled_date', 'target_date'],
    },
    {
      key: 'deliveredDate',
      label: 'Actual Delivery Date',
      description: 'Date the order was actually received',
      aliases: ['delivered_date', 'actual_delivery_date', 'received_date', 'delivery_date', 'actual_date', 'receipt_date'],
    },
    {
      key: 'supplier',
      label: 'Supplier',
      description: 'Vendor or supplier name',
      aliases: ['supplier', 'supplier_name', 'vendor', 'vendor_name', 'manufacturer'],
    },
    {
      key: 'warehouse',
      label: 'Warehouse / Facility',
      description: 'Receiving warehouse, plant, or distribution center',
      aliases: ['warehouse', 'warehouse_name', 'facility', 'dc', 'distribution_center', 'location', 'site', 'destination'],
    },
    {
      key: 'product',
      label: 'Product / SKU',
      description: 'Item name or SKU identifier',
      aliases: ['product', 'product_name', 'sku', 'item', 'item_name', 'material', 'part_name'],
    },
    {
      key: 'category',
      label: 'Category',
      description: 'Product category or commodity group',
      aliases: ['category', 'product_category', 'commodity', 'department', 'group', 'segment'],
    },
    {
      key: 'orderedQty',
      label: 'Ordered Quantity',
      description: 'Units ordered on the PO',
      aliases: ['ordered_qty', 'quantity_ordered', 'order_qty', 'qty_ordered', 'qty', 'quantity'],
    },
    {
      key: 'receivedQty',
      label: 'Received Quantity',
      description: 'Units actually delivered/received',
      aliases: ['received_qty', 'quantity_received', 'delivered_qty', 'qty_received', 'actual_qty'],
    },
    {
      key: 'defectiveQty',
      label: 'Defective / Rejected Qty',
      description: 'Units rejected or damaged on inspection',
      aliases: ['defective_qty', 'defect_qty', 'rejected_qty', 'damaged_qty', 'defects', 'defect_count', 'scrap_qty'],
    },
    {
      key: 'unitPrice',
      label: 'Unit Price (INR)',
      description: 'Cost per unit',
      aliases: ['unit_price_inr', 'unit_price', 'price', 'unit_cost_inr', 'unit_cost', 'cost_per_unit'],
    },
    {
      key: 'orderValue',
      label: 'Order Value / Total Spend (INR)',
      description: 'Total monetary value of the PO',
      aliases: ['order_value_inr', 'order_value', 'total_value_inr', 'total_value', 'total_amount', 'amount', 'spend', 'po_value', 'total_cost', 'value'],
    },
    {
      key: 'delayDays',
      label: 'Delay Days (Optional)',
      description: 'Delivery variance in days (<= 0 means on-time)',
      aliases: ['delay_days', 'delay', 'days_delayed', 'late_days', 'delivery_delay_days'],
    },
    {
      key: 'delayReason',
      label: 'Delay Reason (Optional)',
      description: 'Reason recorded for late deliveries',
      aliases: ['delay_reason', 'reason', 'late_reason', 'delay_cause', 'root_cause', 'exception_reason'],
    },
    {
      key: 'onTime',
      label: 'On-Time Flag (Optional)',
      description: 'Explicit Yes/No/True/False on-time indicator if Delay Days/dates are absent',
      aliases: ['on_time', 'is_on_time', 'ontime', 'on_time_delivery'],
    },
    {
      key: 'inFull',
      label: 'In-Full Flag (Optional)',
      description: 'Explicit Yes/No/True/False in-full indicator',
      aliases: ['in_full', 'is_in_full', 'infull', 'complete'],
    },
    {
      key: 'transportMode',
      label: 'Transport Mode (Optional)',
      description: 'Road, Rail, Sea, Air',
      aliases: ['transport_mode', 'shipping_mode', 'mode', 'freight_mode', 'shipping_method'],
    },
    {
      key: 'carrier',
      label: 'Carrier (Optional)',
      description: 'Freight carrier or logistics partner',
      aliases: ['carrier', 'carrier_name', 'logistics_provider', 'courier', 'forwarder'],
    },
    {
      key: 'transitDays',
      label: 'Transit Days (Optional)',
      description: 'Shipping duration in days',
      aliases: ['transit_days', 'lead_time_days', 'lead_time', 'shipping_days'],
    },
    {
      key: 'freightCost',
      label: 'Freight Cost (INR)',
      description: 'Shipping / freight expense in INR',
      aliases: ['freight_cost_inr', 'freight_cost', 'shipping_cost_inr', 'shipping_cost', 'logistics_cost'],
    },
    {
      key: 'status',
      label: 'Order Status (Optional)',
      description: 'Delivered, In Transit, Delayed, Cancelled',
      aliases: ['status', 'order_status', 'po_status', 'state'],
    },
  ],
  inventory: [
    {
      key: 'sku',
      label: 'SKU / Item Code',
      description: 'Unique stock keeping unit code',
      aliases: ['sku', 'item_code', 'part_number', 'material_id', 'product_id', 'id'],
    },
    {
      key: 'product',
      label: 'Product Name',
      description: 'Item description or product name',
      aliases: ['product', 'product_name', 'item', 'item_name', 'description', 'sku'],
    },
    {
      key: 'category',
      label: 'Category',
      description: 'Product category or family',
      aliases: ['category', 'product_category', 'commodity', 'group', 'department'],
    },
    {
      key: 'warehouse',
      label: 'Warehouse / Location',
      description: 'Storage facility or distribution center',
      aliases: ['warehouse', 'warehouse_name', 'facility', 'location', 'dc', 'site', 'bin'],
    },
    {
      key: 'supplier',
      label: 'Primary Supplier',
      description: 'Preferred vendor for replenishment',
      aliases: ['supplier', 'supplier_name', 'vendor', 'vendor_name', 'primary_supplier'],
    },
    {
      key: 'stockOnHand',
      label: 'Stock On Hand',
      description: 'Current available inventory units',
      aliases: ['stock_on_hand', 'on_hand', 'qty_on_hand', 'current_stock', 'inventory_qty', 'available_qty', 'stock', 'quantity'],
    },
    {
      key: 'reorderPoint',
      label: 'Reorder Point (ROP)',
      description: 'Minimum stock threshold before reordering',
      aliases: ['reorder_point', 'rop', 'min_stock', 'minimum_stock', 'reorder_level', 'safety_stock', 'threshold'],
    },
    {
      key: 'maxStock',
      label: 'Max / Target Stock',
      description: 'Target or maximum stock capacity',
      aliases: ['max_stock', 'target_stock', 'maximum_stock', 'capacity'],
    },
    {
      key: 'unitCost',
      label: 'Unit Cost (INR)',
      description: 'Valuation cost per unit in INR',
      aliases: ['unit_cost_inr', 'unit_cost', 'unit_price_inr', 'unit_price', 'cost', 'price'],
    },
    {
      key: 'stockValue',
      label: 'Stock Value (INR)',
      description: 'Total inventory valuation in INR',
      aliases: ['stock_value_inr', 'stock_value', 'inventory_value_inr', 'inventory_value', 'total_value', 'valuation', 'value'],
    },
    {
      key: 'leadTimeDays',
      label: 'Lead Time (Days)',
      description: 'Replenishment lead time in days',
      aliases: ['lead_time_days', 'lead_time', 'replenishment_days'],
    },
    {
      key: 'lastUpdated',
      label: 'Last Updated Date',
      description: 'Snapshot or count date',
      aliases: ['last_updated', 'snapshot_date', 'date', 'count_date', 'updated_at'],
    },
  ],
  shipments: [
    {
      key: 'shipmentId',
      label: 'Shipment / Tracking ID',
      description: 'Waybill or shipment identifier',
      aliases: ['shipment_id', 'tracking_id', 'waybill', 'awb', 'bol', 'id'],
    },
    {
      key: 'poId',
      label: 'PO Reference',
      description: 'Associated purchase order number',
      aliases: ['po_id', 'po_number', 'order_id', 'reference'],
    },
    {
      key: 'shipDate',
      label: 'Ship / Dispatch Date',
      description: 'Date shipment departed origin',
      aliases: ['ship_date', 'dispatch_date', 'departure_date', 'date', 'pickup_date'],
    },
    {
      key: 'expectedArrival',
      label: 'Expected Arrival (ETA)',
      description: 'Scheduled arrival date',
      aliases: ['expected_arrival', 'eta', 'promised_date', 'scheduled_arrival', 'expected_date'],
    },
    {
      key: 'actualArrival',
      label: 'Actual Arrival Date',
      description: 'Date shipment arrived at destination',
      aliases: ['actual_arrival', 'delivered_date', 'arrival_date', 'actual_date', 'delivery_date'],
    },
    {
      key: 'carrier',
      label: 'Carrier / Logistics Partner',
      description: 'Freight carrier or 3PL provider',
      aliases: ['carrier', 'carrier_name', 'transport_partner', 'logistics_provider', 'courier', 'forwarder'],
    },
    {
      key: 'transportMode',
      label: 'Transport Mode',
      description: 'Ocean, Air, Road, Rail, Parcel',
      aliases: ['transport_mode', 'mode', 'shipping_mode', 'freight_mode', 'method'],
    },
    {
      key: 'supplier',
      label: 'Supplier / Origin',
      description: 'Origin supplier or shipper',
      aliases: ['supplier', 'origin', 'shipper', 'vendor'],
    },
    {
      key: 'warehouse',
      label: 'Destination Warehouse',
      description: 'Destination facility',
      aliases: ['warehouse', 'destination', 'facility', 'dc', 'location'],
    },
    {
      key: 'product',
      label: 'Product / SKU',
      description: 'Primary item in shipment',
      aliases: ['product', 'sku', 'item', 'product_name'],
    },
    {
      key: 'category',
      label: 'Category',
      description: 'Cargo category',
      aliases: ['category', 'product_category', 'commodity'],
    },
    {
      key: 'freightCost',
      label: 'Freight Cost (INR)',
      description: 'Total shipping fee in INR',
      aliases: ['freight_cost_inr', 'freight_cost', 'shipping_cost_inr', 'shipping_cost', 'cost', 'charge', 'amount'],
    },
    {
      key: 'weightKg',
      label: 'Weight (kg)',
      description: 'Shipment gross weight',
      aliases: ['weight_kg', 'weight', 'gross_weight'],
    },
    {
      key: 'transitDays',
      label: 'Transit Days',
      description: 'Actual days in transit',
      aliases: ['transit_days', 'actual_days', 'duration_days', 'lead_time'],
    },
    {
      key: 'onTime',
      label: 'On-Time Flag (Optional)',
      description: 'Yes/No on-time indicator',
      aliases: ['on_time', 'is_on_time', 'ontime'],
    },
    {
      key: 'damageCount',
      label: 'Damage / Incident Count',
      description: 'Number of damaged units or claims',
      aliases: ['damage_count', 'damaged_qty', 'incidents', 'claims'],
    },
  ],
  other: [
    {
      key: 'date',
      label: 'Date',
      description: 'Record or event date',
      aliases: ['date', 'record_date', 'created_at', 'month', 'period'],
    },
    {
      key: 'supplier',
      label: 'Supplier',
      description: 'Supplier name if applicable',
      aliases: ['supplier', 'vendor', 'supplier_name', 'partner'],
    },
    {
      key: 'warehouse',
      label: 'Warehouse',
      description: 'Warehouse or facility if applicable',
      aliases: ['warehouse', 'facility', 'location', 'dc', 'site'],
    },
    {
      key: 'product',
      label: 'Product / SKU',
      description: 'Product or SKU if applicable',
      aliases: ['product', 'sku', 'item', 'product_name'],
    },
    {
      key: 'category',
      label: 'Category',
      description: 'Category or department',
      aliases: ['category', 'group', 'department', 'type'],
    },
    {
      key: 'metricValue',
      label: 'Primary Metric Value',
      description: 'Numeric measure (e.g. cost, score, returns, forecast qty)',
      aliases: ['value', 'amount', 'cost', 'score', 'qty', 'quantity', 'count', 'returns', 'forecast'],
    },
    {
      key: 'status',
      label: 'Status / Notes',
      description: 'Status label or finding',
      aliases: ['status', 'state', 'result', 'rating', 'reason'],
    },
  ],
};

function normalizeHeaderName(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function autoDetectMapping(
  headers: string[],
  kind: DatasetKind
): Record<string, string> {
  const fields = DATASET_FIELDS[kind];
  const mapping: Record<string, string> = {};
  const usedHeaders = new Set<string>();
  const normalizedHeaders = headers.map((h) => ({
    raw: h,
    norm: normalizeHeaderName(h),
  }));

  // Pass 1: exact alias matches
  for (const field of fields) {
    for (const alias of field.aliases) {
      const match = normalizedHeaders.find(
        (h) => !usedHeaders.has(h.raw) && h.norm === alias
      );
      if (match) {
        mapping[field.key] = match.raw;
        usedHeaders.add(match.raw);
        break;
      }
    }
  }

  // Pass 2: partial/contains matches for unmapped fields
  for (const field of fields) {
    if (mapping[field.key]) continue;
    for (const alias of field.aliases) {
      if (alias.length < 3) continue;
      const match = normalizedHeaders.find(
        (h) =>
          !usedHeaders.has(h.raw) &&
          (h.norm.includes(alias) || alias.includes(h.norm))
      );
      if (match) {
        mapping[field.key] = match.raw;
        usedHeaders.add(match.raw);
        break;
      }
    }
  }

  return mapping;
}

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;
const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeSheetRows(
  rows: Record<string, unknown>[]
): Record<string, unknown>[] {
  return rows.map((row) => {
    const clean: Record<string, unknown> = Object.create(null);
    for (const [k, v] of Object.entries(row)) {
      if (!BLOCKED_KEYS.has(k)) {
        clean[k] = v;
      }
    }
    return { ...clean };
  });
}

export async function parseSpreadsheetFile(
  file: File,
  kind: DatasetKind
): Promise<UploadedFileMeta> {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('File exceeds the 20 MB upload limit.');
  }
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const sheetNames = workbook.SheetNames;

  if (!sheetNames || sheetNames.length === 0) {
    throw new Error('The uploaded file does not contain any readable sheets.');
  }

  const workbookSheets: Record<string, Record<string, unknown>[]> = {};
  for (const name of sheetNames) {
    const sheet = workbook.Sheets[name];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: '',
      raw: true,
    });
    workbookSheets[name] = sanitizeSheetRows(rows);
  }

  // Choose first non-empty sheet or first sheet matching kind
  let selectedSheet = sheetNames[0];
  const kindKeywords: Record<DatasetKind, string[]> = {
    purchase_orders: ['po', 'purchase', 'order'],
    inventory: ['inv', 'stock', 'warehouse'],
    shipments: ['ship', 'transport', 'freight', 'logistics', 'carrier'],
    other: ['other', 'return', 'quality', 'audit', 'forecast'],
  };
  const matchedByName = sheetNames.find((s) =>
    kindKeywords[kind].some((kw) => s.toLowerCase().includes(kw))
  );
  if (matchedByName && workbookSheets[matchedByName]?.length > 0) {
    selectedSheet = matchedByName;
  } else {
    const firstNonEmpty = sheetNames.find((s) => workbookSheets[s]?.length > 0);
    if (firstNonEmpty) selectedSheet = firstNonEmpty;
  }

  const rawRows = workbookSheets[selectedSheet] || [];
  const headers = rawRows.length > 0 ? Object.keys(rawRows[0]) : [];
  const mapping = autoDetectMapping(headers, kind);

  return {
    id: `${kind}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    kind,
    fileName: file.name,
    sheetName: selectedSheet,
    availableSheets: sheetNames,
    uploadedAt: new Date().toISOString(),
    rowCount: rawRows.length,
    headers,
    rawRows,
    mapping,
    workbookSheets,
  };
}

function classifySheetKind(
  sheetName: string,
  headers: string[]
): DatasetKind {
  const lower = sheetName.toLowerCase();
  if (/(purchase|po\b|orders|procurement)/i.test(lower)) return 'purchase_orders';
  if (/(inventory|stock|warehouse|sku|rop)/i.test(lower)) return 'inventory';
  if (/(ship|transport|freight|carrier|logistics|transit)/i.test(lower)) return 'shipments';
  if (/(other|return|audit|quality|forecast)/i.test(lower)) return 'other';

  // Fallback: score headers against each dataset kind's field definitions
  const candidates: DatasetKind[] = ['purchase_orders', 'inventory', 'shipments'];
  let bestKind: DatasetKind = 'other';
  let bestScore = 0;

  for (const candidate of candidates) {
    const detected = autoDetectMapping(headers, candidate);
    let score = Object.keys(detected).length;
    if (candidate === 'inventory' && (detected.stockOnHand || detected.reorderPoint)) {
      score += 3;
    }
    if (candidate === 'purchase_orders' && (detected.orderedQty || detected.orderValue || detected.poId)) {
      score += 3;
    }
    if (candidate === 'shipments' && (detected.carrier || detected.shipmentId || detected.transportMode)) {
      score += 3;
    }
    if (score > bestScore) {
      bestScore = score;
      bestKind = candidate;
    }
  }

  return bestScore >= 2 ? bestKind : 'purchase_orders';
}

export async function parseMasterWorkbook(file: File): Promise<UploadedFileMeta[]> {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('File exceeds the 20 MB upload limit.');
  }
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const sheetNames = workbook.SheetNames;

  if (!sheetNames || sheetNames.length === 0) {
    throw new Error('The uploaded file does not contain any readable sheets.');
  }

  const workbookSheets: Record<string, Record<string, unknown>[]> = {};
  for (const name of sheetNames) {
    const sheet = workbook.Sheets[name];
    workbookSheets[name] = sanitizeSheetRows(
      XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
        defval: '',
        raw: true,
      })
    );
  }

  const nonEmptySheets = sheetNames.filter((name) => workbookSheets[name]?.length > 0);
  if (nonEmptySheets.length === 0) {
    throw new Error('All sheets in the uploaded workbook are empty.');
  }

  const assignedCoreKinds = new Set<DatasetKind>();
  const results: UploadedFileMeta[] = [];

  for (const sheetName of nonEmptySheets) {
    const rawRows = workbookSheets[sheetName];
    const headers = rawRows.length > 0 ? Object.keys(rawRows[0]) : [];
    let kind = classifySheetKind(sheetName, headers);

    // Avoid colliding two sheets onto the same single-slot core kind; route extras to 'other'
    if (kind !== 'other') {
      if (assignedCoreKinds.has(kind)) {
        kind = 'other';
      } else {
        assignedCoreKinds.add(kind);
      }
    }

    const mapping = autoDetectMapping(headers, kind);
    results.push({
      id: `${kind}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      kind,
      fileName: file.name,
      sheetName,
      availableSheets: sheetNames,
      uploadedAt: new Date().toISOString(),
      rowCount: rawRows.length,
      headers,
      rawRows,
      mapping,
      workbookSheets,
    });
  }

  return results;
}

export function parseNumberValue(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : null;
  }
  const str = String(val).trim();
  if (!str) return null;
  const cleaned = str.replace(/[₹$€£¥,\s%]/g, '');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function parseDateValue(val: unknown): string | null {
  if (val === null || val === undefined || val === '') return null;

  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  if (typeof val === 'number' && val > 20000 && val < 70000) {
    // Excel serial date
    const utcDays = Math.floor(val - 25569);
    const utcDate = new Date(utcDays * 86400 * 1000);
    if (!Number.isNaN(utcDate.getTime())) {
      const y = utcDate.getUTCFullYear();
      const m = String(utcDate.getUTCMonth() + 1).padStart(2, '0');
      const d = String(utcDate.getUTCDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
  }

  const str = String(val).trim();
  if (!str) return null;

  // ISO format YYYY-MM-DD
  const isoMatch = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
  }

  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  return null;
}

export function parseBooleanValue(val: unknown): boolean | null {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val !== 0;
  const s = String(val).trim().toLowerCase();
  if (['true', 'yes', 'y', '1', 'on time', 'on-time', 'ontime', 'in full', 'in-full', 'complete', 'passed', 'pass'].includes(s)) {
    return true;
  }
  if (['false', 'no', 'n', '0', 'late', 'delayed', 'overdue', 'partial', 'short', 'failed', 'fail'].includes(s)) {
    return false;
  }
  return null;
}

function parseStringValue(val: unknown, fallback = 'Unspecified'): string {
  if (val === null || val === undefined) return fallback;
  const s = String(val).trim();
  return s.length > 0 ? s : fallback;
}

function diffDays(startIso: string | null, endIso: string | null): number | null {
  if (!startIso || !endIso) return null;
  const start = new Date(`${startIso}T00:00:00Z`).getTime();
  const end = new Date(`${endIso}T00:00:00Z`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return null;
  const days = Math.round((end - start) / 86400000);
  return days >= 0 ? days : null;
}

function getField(row: Record<string, unknown>, mapping: Record<string, string>, key: string): unknown {
  const col = mapping[key];
  if (!col) return undefined;
  return row[col];
}

export function normalizePurchaseOrders(meta: UploadedFileMeta | null): PurchaseOrderRow[] {
  if (!meta) return [];
  const { rawRows, mapping } = meta;
  return rawRows.map((row, index) => {
    const orderDate = parseDateValue(getField(row, mapping, 'orderDate'));
    const expectedDate = parseDateValue(getField(row, mapping, 'expectedDate'));
    const deliveredDate = parseDateValue(getField(row, mapping, 'deliveredDate'));

    const orderedQty = parseNumberValue(getField(row, mapping, 'orderedQty')) ?? 0;
    const rawReceived = parseNumberValue(getField(row, mapping, 'receivedQty'));
    const receivedQty = rawReceived !== null ? rawReceived : orderedQty;
    const defectiveQty = Math.max(0, parseNumberValue(getField(row, mapping, 'defectiveQty')) ?? 0);
    const unitPrice = parseNumberValue(getField(row, mapping, 'unitPrice')) ?? 0;
    const rawValue = parseNumberValue(getField(row, mapping, 'orderValue'));
    const orderValue = rawValue !== null ? rawValue : orderedQty * unitPrice;

    const delayDays = parseNumberValue(getField(row, mapping, 'delayDays'));

    // On-time rule: Delay_Days <= 0 when Delay_Days is present; fallback to explicit flag or date comparison
    let onTime: boolean | null = null;
    if (delayDays !== null) {
      onTime = delayDays <= 0;
    } else {
      onTime = parseBooleanValue(getField(row, mapping, 'onTime'));
      if (onTime === null && expectedDate && deliveredDate) {
        onTime = deliveredDate <= expectedDate;
      }
    }

    // In-full rule: Received_Qty = Ordered_Qty (defective units do NOT affect in-full)
    let inFull: boolean | null = null;
    if (rawReceived !== null && orderedQty > 0) {
      inFull = Math.abs(receivedQty - orderedQty) < 1e-6;
    } else {
      inFull = parseBooleanValue(getField(row, mapping, 'inFull'));
    }

    const otif =
      onTime !== null && inFull !== null
        ? onTime && inFull
        : onTime !== null && rawReceived === null
          ? onTime
          : null;

    const rawTransit = parseNumberValue(getField(row, mapping, 'transitDays'));
    const transitDays = rawTransit !== null ? rawTransit : diffDays(orderDate, deliveredDate);

    return {
      id: `po_${index}`,
      poId: parseStringValue(getField(row, mapping, 'poId'), `PO-${index + 1}`),
      orderDate,
      expectedDate,
      deliveredDate,
      supplier: parseStringValue(getField(row, mapping, 'supplier')),
      warehouse: parseStringValue(getField(row, mapping, 'warehouse')),
      product: parseStringValue(getField(row, mapping, 'product')),
      category: parseStringValue(getField(row, mapping, 'category')),
      orderedQty,
      receivedQty,
      defectiveQty,
      unitPrice,
      orderValue,
      onTime,
      inFull,
      otif,
      transportMode: parseStringValue(getField(row, mapping, 'transportMode'), ''),
      carrier: parseStringValue(getField(row, mapping, 'carrier'), ''),
      transitDays,
      delayDays,
      delayReason: parseStringValue(getField(row, mapping, 'delayReason'), ''),
      freightCost: parseNumberValue(getField(row, mapping, 'freightCost')),
      status: parseStringValue(getField(row, mapping, 'status'), ''),
      raw: row,
    };
  });
}

export function normalizeInventory(meta: UploadedFileMeta | null): InventoryRow[] {
  if (!meta) return [];
  const { rawRows, mapping } = meta;
  return rawRows.map((row, index) => {
    const sku = parseStringValue(getField(row, mapping, 'sku'), `SKU-${index + 1}`);
    const product = parseStringValue(getField(row, mapping, 'product'), sku);
    const stockOnHand = Math.max(0, parseNumberValue(getField(row, mapping, 'stockOnHand')) ?? 0);
    const reorderPoint = Math.max(0, parseNumberValue(getField(row, mapping, 'reorderPoint')) ?? 0);
    const maxStock = parseNumberValue(getField(row, mapping, 'maxStock'));
    const unitCost = parseNumberValue(getField(row, mapping, 'unitCost'));
    const rawValue = parseNumberValue(getField(row, mapping, 'stockValue'));
    const stockValue =
      rawValue !== null ? rawValue : unitCost !== null ? stockOnHand * unitCost : null;

    const deficit = stockOnHand < reorderPoint ? Math.max(0, reorderPoint - stockOnHand) : 0;
    const status: InventoryRow['status'] =
      stockOnHand < reorderPoint
        ? stockOnHand <= 0
          ? 'Out of Stock'
          : 'Below Reorder'
        : 'Healthy';

    return {
      id: `inv_${index}`,
      sku,
      product,
      category: parseStringValue(getField(row, mapping, 'category')),
      warehouse: parseStringValue(getField(row, mapping, 'warehouse')),
      supplier: parseStringValue(getField(row, mapping, 'supplier')),
      stockOnHand,
      reorderPoint,
      maxStock,
      unitCost,
      stockValue,
      leadTimeDays: parseNumberValue(getField(row, mapping, 'leadTimeDays')),
      lastUpdated: parseDateValue(getField(row, mapping, 'lastUpdated')),
      deficit,
      status,
      raw: row,
    };
  });
}

export function normalizeShipments(meta: UploadedFileMeta | null): ShipmentRow[] {
  if (!meta) return [];
  const { rawRows, mapping } = meta;
  return rawRows.map((row, index) => {
    const shipDate = parseDateValue(getField(row, mapping, 'shipDate'));
    const expectedArrival = parseDateValue(getField(row, mapping, 'expectedArrival'));
    const actualArrival = parseDateValue(getField(row, mapping, 'actualArrival'));

    let onTime = parseBooleanValue(getField(row, mapping, 'onTime'));
    if (onTime === null && expectedArrival && actualArrival) {
      onTime = actualArrival <= expectedArrival;
    }

    const rawTransit = parseNumberValue(getField(row, mapping, 'transitDays'));
    const transitDays = rawTransit !== null ? rawTransit : diffDays(shipDate, actualArrival);

    return {
      id: `ship_${index}`,
      shipmentId: parseStringValue(getField(row, mapping, 'shipmentId'), `SHP-${index + 1}`),
      poId: parseStringValue(getField(row, mapping, 'poId'), ''),
      shipDate,
      expectedArrival,
      actualArrival,
      carrier: parseStringValue(getField(row, mapping, 'carrier')),
      transportMode: parseStringValue(getField(row, mapping, 'transportMode')),
      supplier: parseStringValue(getField(row, mapping, 'supplier')),
      warehouse: parseStringValue(getField(row, mapping, 'warehouse')),
      product: parseStringValue(getField(row, mapping, 'product')),
      category: parseStringValue(getField(row, mapping, 'category')),
      freightCost: parseNumberValue(getField(row, mapping, 'freightCost')),
      weightKg: parseNumberValue(getField(row, mapping, 'weightKg')),
      transitDays,
      onTime,
      damageCount: Math.max(0, parseNumberValue(getField(row, mapping, 'damageCount')) ?? 0),
      raw: row,
    };
  });
}

export function normalizeOtherData(metas: UploadedFileMeta[]): OtherDataRow[] {
  const rows: OtherDataRow[] = [];
  for (const meta of metas) {
    const { rawRows, mapping, fileName } = meta;
    const metricLabel = mapping.metricValue || 'Value';
    rawRows.forEach((row, index) => {
      rows.push({
        id: `${meta.id}_${index}`,
        datasetName: fileName,
        date: parseDateValue(getField(row, mapping, 'date')),
        supplier: parseStringValue(getField(row, mapping, 'supplier')),
        warehouse: parseStringValue(getField(row, mapping, 'warehouse')),
        product: parseStringValue(getField(row, mapping, 'product')),
        category: parseStringValue(getField(row, mapping, 'category')),
        metricLabel,
        metricValue: parseNumberValue(getField(row, mapping, 'metricValue')),
        status: parseStringValue(getField(row, mapping, 'status'), ''),
        raw: row,
      });
    });
  }
  return rows;
}
