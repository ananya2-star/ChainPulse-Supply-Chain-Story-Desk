import {
  AlertThresholds,
  DashboardKPIs,
  DelayReasonMetric,
  FilterState,
  InventoryCategoryMetric,
  InventoryRow,
  MonthlyDelayReasonPoint,
  MonthlyTrendPoint,
  OtherDataRow,
  PurchaseOrderRow,
  ShipmentRow,
  StoryInsight,
  SupplierMetric,
  TopActionItem,
  TransportMetric,
} from '../types/supplyChain';

export interface FilterOptions {
  suppliers: string[];
  warehouses: string[];
  products: string[];
  categories: string[];
  transportModes: string[];
}

export function extractFilterOptions(
  pos: PurchaseOrderRow[],
  inv: InventoryRow[],
  ships: ShipmentRow[],
  other: OtherDataRow[]
): FilterOptions {
  const suppliers = new Set<string>();
  const warehouses = new Set<string>();
  const products = new Set<string>();
  const categories = new Set<string>();
  const transportModes = new Set<string>();

  const add = (set: Set<string>, val: string) => {
    if (val && val !== 'Unspecified') set.add(val);
  };

  // Build suppliers ONLY from Purchase_Orders Supplier column (never mix carriers or other sheets)
  for (const r of pos) {
    add(suppliers, r.supplier);
    add(warehouses, r.warehouse);
    add(products, r.product);
    add(categories, r.category);
    add(transportModes, r.transportMode);
  }
  for (const r of inv) {
    add(warehouses, r.warehouse);
    add(products, r.product);
    add(categories, r.category);
  }
  for (const r of ships) {
    add(warehouses, r.warehouse);
    add(products, r.product);
    add(categories, r.category);
    add(transportModes, r.transportMode);
  }
  for (const r of other) {
    add(warehouses, r.warehouse);
    add(products, r.product);
    add(categories, r.category);
  }

  return {
    suppliers: Array.from(suppliers).sort((a, b) => a.localeCompare(b)),
    warehouses: Array.from(warehouses).sort((a, b) => a.localeCompare(b)),
    products: Array.from(products).sort((a, b) => a.localeCompare(b)),
    categories: Array.from(categories).sort((a, b) => a.localeCompare(b)),
    transportModes: Array.from(transportModes).sort((a, b) => a.localeCompare(b)),
  };
}

function matchesCommonFilters(
  row: { supplier: string; warehouse: string; product: string; category: string },
  filters: FilterState,
  dateVal: string | null
): boolean {
  if (filters.supplier !== 'all' && row.supplier !== filters.supplier) return false;
  if (filters.warehouse !== 'all' && row.warehouse !== filters.warehouse) return false;
  if (filters.product !== 'all' && row.product !== filters.product) return false;
  if (filters.category !== 'all' && row.category !== filters.category) return false;

  if (dateVal) {
    if (filters.dateFrom && dateVal < filters.dateFrom) return false;
    if (filters.dateTo && dateVal > filters.dateTo) return false;
  }

  if (filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    const haystack = `${row.supplier} ${row.warehouse} ${row.product} ${row.category}`.toLowerCase();
    if (!haystack.includes(q)) return false;
  }
  return true;
}

export function applyFilters(
  pos: PurchaseOrderRow[],
  inv: InventoryRow[],
  ships: ShipmentRow[],
  other: OtherDataRow[],
  filters: FilterState
) {
  const q = filters.search.trim().toLowerCase();

  const filteredPOs = pos.filter((r) => {
    if (filters.transportMode !== 'all' && r.transportMode !== filters.transportMode) {
      return false;
    }
    const dateVal = r.orderDate || r.deliveredDate || r.expectedDate;
    if (!matchesCommonFilters(r, filters, dateVal)) {
      if (
        q &&
        (r.poId.toLowerCase().includes(q) ||
          r.carrier.toLowerCase().includes(q) ||
          r.transportMode.toLowerCase().includes(q)) &&
        (filters.supplier === 'all' || r.supplier === filters.supplier) &&
        (filters.warehouse === 'all' || r.warehouse === filters.warehouse) &&
        (filters.product === 'all' || r.product === filters.product) &&
        (filters.category === 'all' || r.category === filters.category)
      ) {
        return true;
      }
      return false;
    }
    return true;
  });

  const filteredInv = inv.filter((r) => {
    if (!matchesCommonFilters(r, filters, r.lastUpdated)) {
      if (
        q &&
        r.sku.toLowerCase().includes(q) &&
        (filters.supplier === 'all' || r.supplier === filters.supplier) &&
        (filters.warehouse === 'all' || r.warehouse === filters.warehouse) &&
        (filters.product === 'all' || r.product === filters.product) &&
        (filters.category === 'all' || r.category === filters.category)
      ) {
        return true;
      }
      return false;
    }
    return true;
  });

  const filteredShips = ships.filter((r) => {
    if (filters.transportMode !== 'all' && r.transportMode !== filters.transportMode) {
      return false;
    }
    const dateVal = r.shipDate || r.actualArrival || r.expectedArrival;
    if (!matchesCommonFilters(r, filters, dateVal)) {
      if (
        q &&
        (r.shipmentId.toLowerCase().includes(q) ||
          r.carrier.toLowerCase().includes(q) ||
          r.transportMode.toLowerCase().includes(q)) &&
        (filters.supplier === 'all' || r.supplier === filters.supplier) &&
        (filters.warehouse === 'all' || r.warehouse === filters.warehouse) &&
        (filters.product === 'all' || r.product === filters.product) &&
        (filters.category === 'all' || r.category === filters.category)
      ) {
        return true;
      }
      return false;
    }
    return true;
  });

  const filteredOther = other.filter((r) => matchesCommonFilters(r, filters, r.date));

  return { filteredPOs, filteredInv, filteredShips, filteredOther };
}

export function computeKPIs(
  pos: PurchaseOrderRow[],
  inv: InventoryRow[],
  ships: ShipmentRow[]
): DashboardKPIs {
  const hasOtifData = pos.some((r) => r.otif !== null);
  const otifNumerator = pos.filter((r) => r.otif === true).length;
  const otifDenominator = hasOtifData ? pos.length : 0;
  const otifPct = otifDenominator > 0 ? (otifNumerator / otifDenominator) * 100 : null;

  const hasInFullData = pos.some((r) => r.inFull !== null);
  const inFullNumerator = pos.filter((r) => r.inFull === true).length;
  const inFullDenominator = hasInFullData ? pos.length : 0;
  const inFullPct = inFullDenominator > 0 ? (inFullNumerator / inFullDenominator) * 100 : null;

  // On-Time Delivery uses POs primarily; if POs have no on-time values, fallback to Shipments
  const poHasOnTime = pos.some((r) => r.onTime !== null);
  const shipOnTimeEligible = ships.filter((r) => r.onTime !== null);
  const onTimeNumerator = poHasOnTime
    ? pos.filter((r) => r.onTime === true).length
    : shipOnTimeEligible.filter((r) => r.onTime === true).length;
  const onTimeDenominator = poHasOnTime ? pos.length : shipOnTimeEligible.length;
  const onTimePct = onTimeDenominator > 0 ? (onTimeNumerator / onTimeDenominator) * 100 : null;

  // Defect rate = sum(Defective_Qty) / sum(Received_Qty) * 100
  const totalDefectiveUnits = pos.reduce((acc, r) => acc + r.defectiveQty, 0);
  const totalReceivedUnits = pos.reduce((acc, r) => acc + r.receivedQty, 0);
  const defectRatePct =
    pos.length > 0 && totalReceivedUnits > 0
      ? (totalDefectiveUnits / totalReceivedUnits) * 100
      : null;

  const totalOrderValue = pos.reduce((acc, r) => acc + r.orderValue, 0);
  const avgOrderValue = pos.length > 0 ? totalOrderValue / pos.length : null;

  const hasInv = inv.length > 0;
  const invValues = inv.filter((r) => r.stockValue !== null);
  const totalInventoryValue =
    invValues.length > 0 ? invValues.reduce((acc, r) => acc + (r.stockValue ?? 0), 0) : null;
  const totalUnitsOnHand = hasInv ? inv.reduce((acc, r) => acc + r.stockOnHand, 0) : null;
  const belowReorderCount = inv.filter((r) => r.status !== 'Healthy').length;
  const outOfStockCount = inv.filter((r) => r.status === 'Out of Stock').length;

  // Freight cost & Freight % = sum(Freight_Cost_INR) / sum(Order_Value_INR) * 100
  const poFreightValues = pos
    .filter((p) => p.freightCost !== null)
    .map((p) => p.freightCost as number);
  const shipFreightValues = ships
    .filter((s) => s.freightCost !== null)
    .map((s) => s.freightCost as number);
  const activeFreightValues = poFreightValues.length > 0 ? poFreightValues : shipFreightValues;
  const totalFreightCost =
    activeFreightValues.length > 0 ? activeFreightValues.reduce((a, b) => a + b, 0) : null;

  const freightPct =
    totalFreightCost !== null && totalOrderValue > 0
      ? (totalFreightCost / totalOrderValue) * 100
      : null;

  const transitValues =
    ships.filter((s) => s.transitDays !== null).length > 0
      ? ships.filter((s) => s.transitDays !== null).map((s) => s.transitDays as number)
      : pos.filter((p) => p.transitDays !== null).map((p) => p.transitDays as number);
  const avgTransitDays =
    transitValues.length > 0
      ? transitValues.reduce((a, b) => a + b, 0) / transitValues.length
      : null;

  return {
    otifPct,
    otifNumerator,
    otifDenominator,
    inFullPct,
    inFullNumerator,
    inFullDenominator,
    onTimePct,
    onTimeNumerator,
    onTimeDenominator,
    defectRatePct,
    totalDefectiveUnits,
    totalInspectedUnits: totalReceivedUnits,
    totalOrderValue,
    avgOrderValue,
    totalPurchaseOrders: pos.length,
    totalInventoryValue,
    totalUnitsOnHand,
    belowReorderCount,
    outOfStockCount,
    totalInventorySkus: inv.length,
    totalShipments: ships.length,
    totalFreightCost,
    freightPct,
    avgTransitDays,
  };
}

export function computeMonthlyTrends(
  pos: PurchaseOrderRow[],
  ships: ShipmentRow[]
): MonthlyTrendPoint[] {
  const buckets = new Map<
    string,
    {
      orderValue: number;
      orderCount: number;
      otifTrue: number;
      otifTotal: number;
      onTimeTrue: number;
      onTimeTotal: number;
      defects: number;
      received: number;
    }
  >();

  const ensure = (month: string) => {
    if (!buckets.has(month)) {
      buckets.set(month, {
        orderValue: 0,
        orderCount: 0,
        otifTrue: 0,
        otifTotal: 0,
        onTimeTrue: 0,
        onTimeTotal: 0,
        defects: 0,
        received: 0,
      });
    }
    return buckets.get(month)!;
  };

  for (const r of pos) {
    const dateStr = r.orderDate || r.deliveredDate || r.expectedDate;
    if (!dateStr || dateStr.length < 7) continue;
    const month = dateStr.slice(0, 7);
    const b = ensure(month);
    b.orderValue += r.orderValue;
    b.orderCount += 1;
    if (r.otif !== null) {
      b.otifTotal += 1;
      if (r.otif) b.otifTrue += 1;
    }
    if (r.onTime !== null) {
      b.onTimeTotal += 1;
      if (r.onTime) b.onTimeTrue += 1;
    }
    b.defects += r.defectiveQty;
    b.received += r.receivedQty;
  }

  if (buckets.size === 0) {
    for (const s of ships) {
      const dateStr = s.shipDate || s.actualArrival || s.expectedArrival;
      if (!dateStr || dateStr.length < 7) continue;
      const month = dateStr.slice(0, 7);
      const b = ensure(month);
      b.orderCount += 1;
      if (s.freightCost) b.orderValue += s.freightCost;
      if (s.onTime !== null) {
        b.onTimeTotal += 1;
        if (s.onTime) b.onTimeTrue += 1;
      }
    }
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, b]) => {
      const [y, m] = month.split('-');
      const d = new Date(Number(y), Number(m) - 1, 1);
      const monthLabel = Number.isNaN(d.getTime())
        ? month
        : d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });

      return {
        month,
        monthLabel,
        orderValue: Number(b.orderValue.toFixed(2)),
        orderCount: b.orderCount,
        otifPct: b.otifTotal > 0 ? Number(((b.otifTrue / b.otifTotal) * 100).toFixed(2)) : null,
        onTimePct:
          b.onTimeTotal > 0 ? Number(((b.onTimeTrue / b.onTimeTotal) * 100).toFixed(2)) : null,
        defectRatePct:
          b.received > 0 ? Number(((b.defects / b.received) * 100).toFixed(2)) : null,
      };
    });
}

export function isLatePurchaseOrder(r: PurchaseOrderRow): boolean {
  if (r.delayDays !== null) return r.delayDays > 0;
  return r.onTime === false;
}

export function computeDelayReasons(pos: PurchaseOrderRow[]): {
  items: DelayReasonMetric[];
  totalLate: number;
} {
  const lateOrders = pos.filter(isLatePurchaseOrder);
  const totalLate = lateOrders.length;
  if (totalLate === 0) return { items: [], totalLate: 0 };

  const counts = new Map<string, number>();
  for (const r of lateOrders) {
    const reason =
      r.delayReason && r.delayReason !== 'Unspecified' ? r.delayReason : 'Not Specified';
    counts.set(reason, (counts.get(reason) || 0) + 1);
  }

  const items: DelayReasonMetric[] = Array.from(counts.entries())
    .map(([reason, count]) => ({
      reason,
      count,
      pct: Number(((count / totalLate) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.count - a.count);

  return { items, totalLate };
}

export function computeMonthlyDelayReasons(pos: PurchaseOrderRow[]): {
  points: MonthlyDelayReasonPoint[];
  reasons: string[];
} {
  const lateOrders = pos.filter(isLatePurchaseOrder);
  if (lateOrders.length === 0) return { points: [], reasons: [] };

  const reasonTotals = new Map<string, number>();
  const monthBuckets = new Map<string, Map<string, number>>();

  for (const r of lateOrders) {
    const dateStr = r.orderDate || r.deliveredDate || r.expectedDate;
    if (!dateStr || dateStr.length < 7) continue;
    const month = dateStr.slice(0, 7);
    const reason =
      r.delayReason && r.delayReason !== 'Unspecified' ? r.delayReason : 'Not Specified';

    reasonTotals.set(reason, (reasonTotals.get(reason) || 0) + 1);
    if (!monthBuckets.has(month)) monthBuckets.set(month, new Map<string, number>());
    const mMap = monthBuckets.get(month)!;
    mMap.set(reason, (mMap.get(reason) || 0) + 1);
  }

  const reasons = Array.from(reasonTotals.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([reason]) => reason);

  const points: MonthlyDelayReasonPoint[] = Array.from(monthBuckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, mMap]) => {
      const [y, m] = month.split('-');
      const d = new Date(Number(y), Number(m) - 1, 1);
      const monthLabel = Number.isNaN(d.getTime())
        ? month
        : d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });

      let totalLate = 0;
      const entry: MonthlyDelayReasonPoint = { month, monthLabel, totalLate: 0 };
      for (const reason of reasons) {
        const count = mMap.get(reason) || 0;
        entry[reason] = count;
        totalLate += count;
      }
      entry.totalLate = totalLate;
      return entry;
    });

  return { points, reasons };
}

export function computeSupplierMetrics(
  pos: PurchaseOrderRow[],
  thresholds: AlertThresholds
): SupplierMetric[] {
  const map = new Map<
    string,
    {
      orderCount: number;
      orderValue: number;
      otifTrue: number;
      otifTotal: number;
      onTimeTrue: number;
      onTimeTotal: number;
      inFullTrue: number;
      inFullTotal: number;
      defects: number;
      received: number;
      freightSum: number;
      freightCount: number;
      lateOrders: number;
    }
  >();

  for (const r of pos) {
    const key = r.supplier || 'Unspecified';
    if (!map.has(key)) {
      map.set(key, {
        orderCount: 0,
        orderValue: 0,
        otifTrue: 0,
        otifTotal: 0,
        onTimeTrue: 0,
        onTimeTotal: 0,
        inFullTrue: 0,
        inFullTotal: 0,
        defects: 0,
        received: 0,
        freightSum: 0,
        freightCount: 0,
        lateOrders: 0,
      });
    }
    const b = map.get(key)!;
    b.orderCount += 1;
    b.orderValue += r.orderValue;
    if (r.otif !== null) {
      b.otifTotal += 1;
      if (r.otif) b.otifTrue += 1;
    }
    if (r.onTime !== null) {
      b.onTimeTotal += 1;
      if (r.onTime) b.onTimeTrue += 1;
      else b.lateOrders += 1;
    }
    if (r.inFull !== null) {
      b.inFullTotal += 1;
      if (r.inFull) b.inFullTrue += 1;
    }
    if (r.freightCost !== null) {
      b.freightSum += r.freightCost;
      b.freightCount += 1;
    }
    b.defects += r.defectiveQty;
    b.received += r.receivedQty;
  }

  return Array.from(map.entries())
    .map(([supplier, b]) => {
      const otifPct = b.otifTotal > 0 ? Number(((b.otifTrue / b.otifTotal) * 100).toFixed(2)) : null;
      const onTimePct =
        b.onTimeTotal > 0 ? Number(((b.onTimeTrue / b.onTimeTotal) * 100).toFixed(2)) : null;
      const inFullPct =
        b.inFullTotal > 0 ? Number(((b.inFullTrue / b.inFullTotal) * 100).toFixed(2)) : null;
      const defectRatePct =
        b.received > 0 ? Number(((b.defects / b.received) * 100).toFixed(2)) : null;
      const totalFreightCost =
        b.freightCount > 0 ? Number(b.freightSum.toFixed(2)) : null;
      const freightPct =
        b.freightCount > 0 && b.orderValue > 0
          ? Number(((b.freightSum / b.orderValue) * 100).toFixed(2))
          : null;

      const reasons: string[] = [];
      if (otifPct !== null && otifPct < thresholds.minOtifPct) {
        reasons.push(`OTIF ${otifPct}% < ${thresholds.minOtifPct}% target`);
      }
      if (onTimePct !== null && onTimePct < thresholds.minOnTimePct) {
        reasons.push(`On-Time ${onTimePct}% < ${thresholds.minOnTimePct}% target`);
      }
      if (defectRatePct !== null && defectRatePct > thresholds.maxDefectPct) {
        reasons.push(`Defect ${defectRatePct}% > ${thresholds.maxDefectPct}% limit`);
      }

      return {
        supplier,
        orderCount: b.orderCount,
        orderValue: Number(b.orderValue.toFixed(2)),
        otifPct,
        onTimePct,
        inFullPct,
        defectRatePct,
        totalFreightCost,
        freightPct,
        lateOrders: b.lateOrders,
        defectiveUnits: b.defects,
        isUnderperforming: reasons.length > 0,
        reasons,
      };
    })
    .sort((a, b) => b.orderValue - a.orderValue);
}

export function computeTransportMetrics(
  ships: ShipmentRow[],
  pos: PurchaseOrderRow[]
): { byCarrier: TransportMetric[]; byMode: TransportMetric[] } {
  const aggregate = (
    items: Array<{
      key: string;
      otif: boolean | null;
      onTime: boolean | null;
      transitDays: number | null;
      orderValue: number;
      freightCost: number | null;
      damageCount: number;
    }>,
    kind: 'carrier' | 'mode'
  ): TransportMetric[] => {
    const map = new Map<
      string,
      {
        count: number;
        otifTrue: number;
        otifTotal: number;
        onTimeTrue: number;
        onTimeTotal: number;
        transitSum: number;
        transitCount: number;
        orderValueSum: number;
        freightSum: number;
        freightCount: number;
        damages: number;
      }
    >();

    for (const item of items) {
      if (!item.key || item.key === 'Unspecified') continue;
      if (!map.has(item.key)) {
        map.set(item.key, {
          count: 0,
          otifTrue: 0,
          otifTotal: 0,
          onTimeTrue: 0,
          onTimeTotal: 0,
          transitSum: 0,
          transitCount: 0,
          orderValueSum: 0,
          freightSum: 0,
          freightCount: 0,
          damages: 0,
        });
      }
      const b = map.get(item.key)!;
      b.count += 1;
      if (item.otif !== null) {
        b.otifTotal += 1;
        if (item.otif) b.otifTrue += 1;
      }
      if (item.onTime !== null) {
        b.onTimeTotal += 1;
        if (item.onTime) b.onTimeTrue += 1;
      }
      if (item.transitDays !== null) {
        b.transitSum += item.transitDays;
        b.transitCount += 1;
      }
      b.orderValueSum += item.orderValue;
      if (item.freightCost !== null) {
        b.freightSum += item.freightCost;
        b.freightCount += 1;
      }
      b.damages += item.damageCount;
    }

    return Array.from(map.entries())
      .map(([label, b]) => ({
        label,
        kind,
        shipmentCount: b.count,
        otifPct:
          b.otifTotal > 0 ? Number(((b.otifTrue / b.otifTotal) * 100).toFixed(2)) : null,
        onTimePct:
          b.onTimeTotal > 0 ? Number(((b.onTimeTrue / b.onTimeTotal) * 100).toFixed(2)) : null,
        avgTransitDays:
          b.transitCount > 0 ? Number((b.transitSum / b.transitCount).toFixed(1)) : null,
        orderValue: Number(b.orderValueSum.toFixed(2)),
        totalFreightCost: Number(b.freightSum.toFixed(2)),
        avgFreightCost:
          b.freightCount > 0 ? Number((b.freightSum / b.freightCount).toFixed(2)) : null,
        freightPct:
          b.freightCount > 0 && b.orderValueSum > 0
            ? Number(((b.freightSum / b.orderValueSum) * 100).toFixed(2))
            : null,
        damageCount: b.damages,
      }))
      .sort((a, b) => b.shipmentCount - a.shipmentCount);
  };

  const poById = new Map<string, PurchaseOrderRow>();
  for (const p of pos) {
    if (p.poId) poById.set(p.poId, p);
  }

  const poHasMode = pos.some((p) => Boolean(p.transportMode && p.transportMode !== 'Unspecified'));
  const poHasCarrier = pos.some((p) => Boolean(p.carrier && p.carrier !== 'Unspecified'));

  const modeSource = poHasMode
    ? pos
        .filter((p) => Boolean(p.transportMode))
        .map((p) => ({
          key: p.transportMode,
          otif: p.otif,
          onTime: p.onTime,
          transitDays: p.transitDays,
          orderValue: p.orderValue,
          freightCost: p.freightCost,
          damageCount: p.defectiveQty,
        }))
    : ships.map((s) => {
        const linkedPo = s.poId ? poById.get(s.poId) : undefined;
        return {
          key: s.transportMode,
          otif: linkedPo?.otif ?? s.onTime,
          onTime: s.onTime,
          transitDays: s.transitDays,
          orderValue: linkedPo?.orderValue ?? 0,
          freightCost: s.freightCost,
          damageCount: s.damageCount,
        };
      });

  const carrierSource =
    ships.length > 0 && ships.some((s) => Boolean(s.carrier && s.carrier !== 'Unspecified'))
      ? ships.map((s) => {
          const linkedPo = s.poId ? poById.get(s.poId) : undefined;
          return {
            key: s.carrier,
            otif: linkedPo?.otif ?? s.onTime,
            onTime: s.onTime,
            transitDays: s.transitDays,
            orderValue: linkedPo?.orderValue ?? 0,
            freightCost: s.freightCost,
            damageCount: s.damageCount,
          };
        })
      : poHasCarrier
        ? pos
            .filter((p) => Boolean(p.carrier))
            .map((p) => ({
              key: p.carrier,
              otif: p.otif,
              onTime: p.onTime,
              transitDays: p.transitDays,
              orderValue: p.orderValue,
              freightCost: p.freightCost,
              damageCount: p.defectiveQty,
            }))
        : [];

  return {
    byCarrier: aggregate(carrierSource, 'carrier'),
    byMode: aggregate(modeSource, 'mode'),
  };
}

export function computeInventoryBreakdown(
  inv: InventoryRow[],
  groupBy: 'category' | 'warehouse'
): InventoryCategoryMetric[] {
  const map = new Map<
    string,
    {
      skuCount: number;
      stockOnHand: number;
      reorderPointTotal: number;
      belowReorderCount: number;
      outOfStockCount: number;
      stockValue: number;
    }
  >();

  for (const r of inv) {
    const key = (groupBy === 'category' ? r.category : r.warehouse) || 'Unspecified';
    if (!map.has(key)) {
      map.set(key, {
        skuCount: 0,
        stockOnHand: 0,
        reorderPointTotal: 0,
        belowReorderCount: 0,
        outOfStockCount: 0,
        stockValue: 0,
      });
    }
    const b = map.get(key)!;
    b.skuCount += 1;
    b.stockOnHand += r.stockOnHand;
    b.reorderPointTotal += r.reorderPoint;
    if (r.status !== 'Healthy') b.belowReorderCount += 1;
    if (r.status === 'Out of Stock') b.outOfStockCount += 1;
    b.stockValue += r.stockValue ?? 0;
  }

  return Array.from(map.entries())
    .map(([group, b]) => ({
      group,
      ...b,
      stockValue: Number(b.stockValue.toFixed(2)),
    }))
    .sort((a, b) => b.stockOnHand - a.stockOnHand);
}

export function formatCurrency(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: value >= 1000 ? 0 : 2,
  }).format(value);
}

export function formatINRCrore(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—';
  const crores = value / 10_000_000;
  return `₹${crores.toFixed(2)} Cr`;
}

export function formatNumber(value: number | null, decimals = 0): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatPercent(value: number | null, maxDecimals = 2): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return `${Number(value.toFixed(maxDecimals))}%`;
}

export function generateTop3Actions(params: {
  kpis: DashboardKPIs;
  pos: PurchaseOrderRow[];
  invAlerts: InventoryRow[];
  suppliers: SupplierMetric[];
  transport: { byCarrier: TransportMetric[]; byMode: TransportMetric[] };
  delayReasons: { items: DelayReasonMetric[]; totalLate: number };
  thresholds: AlertThresholds;
}): TopActionItem[] {
  const { kpis, pos, invAlerts, suppliers, transport, delayReasons, thresholds } = params;
  const candidates: Array<Omit<TopActionItem, 'rank'> & { priority: number }> = [];

  // 1. Worst OTIF Supplier
  const otifSuppliers = [...suppliers]
    .filter((s) => s.otifPct !== null)
    .sort((a, b) => (a.otifPct ?? 100) - (b.otifPct ?? 100));

  if (otifSuppliers.length > 0) {
    const worst = otifSuppliers[0];
    const isBelow = (worst.otifPct ?? 100) < thresholds.minOtifPct;
    const gap = Math.max(0, thresholds.minOtifPct - (worst.otifPct ?? 0));
    candidates.push({
      priority: isBelow ? 100 + gap : 45,
      title: `Restore OTIF reliability with ${worst.supplier}`,
      targetEntity: `${worst.supplier} (${formatNumber(worst.orderCount)} orders · ${formatINRCrore(worst.orderValue)})`,
      owner: 'Procurement Manager',
      timeframe: isBelow ? 'Within 14 days' : 'Next 30 days',
      currentKpi: `OTIF ${worst.otifPct}% (${formatNumber(worst.lateOrders)} late orders)`,
      targetKpi: `OTIF ≥ ${thresholds.minOtifPct}%`,
      successKpi: `Monthly OTIF % & On-Time % for ${worst.supplier}`,
      rationale: `Conduct an SLA review on dispatch adherence and short-shipments for ${worst.supplier}.`,
    });
  }

  // 2. Urgent Inventory Below Reorder Point
  if (invAlerts.length > 0) {
    const urgent = invAlerts[0];
    const isOut = urgent.status === 'Out of Stock';
    candidates.push({
      priority: isOut ? 110 : 85,
      title: `Replenish ${urgent.product} (${urgent.sku})`,
      targetEntity: `${urgent.product} (${urgent.sku}) @ ${urgent.warehouse}`,
      owner: 'Inventory Planner',
      timeframe: isOut ? 'Within 48 hours' : 'Within 7 days',
      currentKpi: `${formatNumber(urgent.stockOnHand)} on hand vs ${formatNumber(urgent.reorderPoint)} ROP (-${formatNumber(urgent.deficit)} deficit)`,
      targetKpi: `Stock ≥ ${formatNumber(urgent.reorderPoint)} units across ${invAlerts.length} at-risk SKUs`,
      successKpi: `Below-Reorder SKU Count (reduce from ${invAlerts.length} to 0)`,
      rationale: `Release priority purchase orders covering the ${formatNumber(urgent.deficit)}-unit deficit at ${urgent.warehouse}.`,
    });
  }

  // 3. Transport Mode Freight % vs OTIF % Optimization
  const modesWithMetrics = transport.byMode.filter(
    (m) => m.otifPct !== null || m.freightPct !== null
  );
  if (modesWithMetrics.length > 0) {
    const targetMode = [...modesWithMetrics].sort((a, b) => {
      const aScore = (a.freightPct ?? 0) * 10 - (a.otifPct ?? 100);
      const bScore = (b.freightPct ?? 0) * 10 - (b.otifPct ?? 100);
      return bScore - aScore;
    })[0];
    const portfolioFreight = kpis.freightPct;
    const targetFreight =
      portfolioFreight !== null
        ? Number(Math.max(0.5, portfolioFreight * 0.9).toFixed(2))
        : targetMode.freightPct;

    candidates.push({
      priority:
        (targetMode.otifPct !== null && targetMode.otifPct < thresholds.minOtifPct) ||
        (targetMode.freightPct !== null &&
          portfolioFreight !== null &&
          targetMode.freightPct > portfolioFreight)
          ? 80
          : 50,
      title: `Rebalance ${targetMode.label} lane cost and reliability`,
      targetEntity: `${targetMode.label} transport mode (${formatNumber(targetMode.shipmentCount)} orders)`,
      owner: 'Logistics Coordinator',
      timeframe: 'Next 21 days',
      currentKpi: `OTIF ${targetMode.otifPct ?? '—'}% · Freight ${targetMode.freightPct ?? '—'}% (${formatINRCrore(targetMode.totalFreightCost)})`,
      targetKpi: `OTIF ≥ ${thresholds.minOtifPct}%${targetFreight !== null ? ` & Freight ≤ ${targetFreight}%` : ''}`,
      successKpi: `${targetMode.label} OTIF % and Freight %`,
      rationale: `Benchmark carrier rates and shift non-urgent shipments off high-cost or lower-OTIF schedules on ${targetMode.label}.`,
    });
  }

  // 4. Quality / Defect Concentration
  const defectSuppliers = [...suppliers]
    .filter((s) => s.defectRatePct !== null)
    .sort((a, b) => (b.defectRatePct ?? 0) - (a.defectRatePct ?? 0));
  if (defectSuppliers.length > 0) {
    const worstDef = defectSuppliers[0];
    const exceeds = (worstDef.defectRatePct ?? 0) > thresholds.maxDefectPct;
    candidates.push({
      priority: exceeds ? 92 : 40,
      title: `Tighten QA inspection for ${worstDef.supplier}`,
      targetEntity: `${worstDef.supplier} (${formatNumber(worstDef.defectiveUnits)} defective units)`,
      owner: 'Quality Assurance Lead',
      timeframe: exceeds ? 'Within 7 days' : 'Next 30 days',
      currentKpi: `Defect Rate ${worstDef.defectRatePct}%`,
      targetKpi: `Defect Rate ≤ ${thresholds.maxDefectPct}%`,
      successKpi: `Incoming Defect Rate % for ${worstDef.supplier}`,
      rationale: `Institute pre-dispatch sampling and issue a corrective quality audit for ${worstDef.supplier}.`,
    });
  }

  // 5. Top Delay Reason Remediation (fallback / supplemental if POs have delay reasons)
  if (delayReasons.items.length > 0 && pos.length > 0) {
    const topReason = delayReasons.items[0];
    const affectedSuppliers = new Map<string, number>();
    for (const r of pos) {
      if (!isLatePurchaseOrder(r)) continue;
      const reason =
        r.delayReason && r.delayReason !== 'Unspecified' ? r.delayReason : 'Not Specified';
      if (reason === topReason.reason) {
        affectedSuppliers.set(r.supplier, (affectedSuppliers.get(r.supplier) || 0) + 1);
      }
    }
    const topSupForReason = Array.from(affectedSuppliers.entries()).sort((a, b) => b[1] - a[1])[0];
    const targetPct = Number(Math.max(5, topReason.pct * 0.7).toFixed(1));

    candidates.push({
      priority: 65,
      title: `Address ${topReason.reason} delays`,
      targetEntity: topSupForReason
        ? `${topReason.reason} (highest volume at ${topSupForReason[0]})`
        : topReason.reason,
      owner: 'Supply Chain Operations Manager',
      timeframe: 'Next 30 days',
      currentKpi: `${formatNumber(topReason.count)} late orders (${topReason.pct}% of delays)`,
      targetKpi: `Reduce ${topReason.reason} share ≤ ${targetPct}%`,
      successKpi: `Monthly Late Orders tagged ${topReason.reason} & Overall OTIF %`,
      rationale: `Standardize exception pre-alerts and buffer lead times where ${topReason.reason} is concentrated.`,
    });
  }

  return candidates
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 3)
    .map((item, idx) => ({
      rank: (idx + 1) as 1 | 2 | 3,
      title: item.title,
      targetEntity: item.targetEntity,
      owner: item.owner,
      timeframe: item.timeframe,
      currentKpi: item.currentKpi,
      targetKpi: item.targetKpi,
      successKpi: item.successKpi,
      rationale: item.rationale,
    }));
}

export function generateDataDrivenInsights(
  kpis: DashboardKPIs,
  pos: PurchaseOrderRow[],
  inv: InventoryRow[],
  suppliers: SupplierMetric[],
  transport: { byCarrier: TransportMetric[]; byMode: TransportMetric[] },
  monthly: MonthlyTrendPoint[],
  thresholds: AlertThresholds,
  delayReasons?: { items: DelayReasonMetric[]; totalLate: number },
  monthlyDelays?: { points: MonthlyDelayReasonPoint[]; reasons: string[] }
): StoryInsight[] {
  const insights: StoryInsight[] = [];

  // 1. OTIF & Supplier Performance
  if (pos.length > 0 && kpis.otifPct !== null) {
    const underperformingByOtif = suppliers
      .filter((s) => s.otifPct !== null && s.otifPct < thresholds.minOtifPct)
      .sort((a, b) => (a.otifPct ?? 100) - (b.otifPct ?? 100));

    if (underperformingByOtif.length > 0) {
      const worst = underperformingByOtif[0];
      const topPerformer = [...suppliers]
        .filter((s) => s.otifPct !== null && s.orderCount >= 1)
        .sort((a, b) => (b.otifPct ?? 0) - (a.otifPct ?? 0))[0];

      insights.push({
        id: 'otif_bottleneck',
        domain: 'Delivery & OTIF',
        severity: kpis.otifPct < thresholds.minOtifPct ? 'critical' : 'warning',
        title: `${worst.supplier} shows the lowest OTIF reliability at ${worst.otifPct}%`,
        context: `Across ${formatNumber(kpis.otifDenominator)} evaluated purchase orders, portfolio OTIF stands at ${formatPercent(kpis.otifPct)} (In-Full ${formatPercent(kpis.inFullPct)}) against a ${thresholds.minOtifPct}% target.`,
        insight: `${worst.supplier} recorded ${worst.otifPct}% OTIF across ${formatNumber(worst.orderCount)} orders (${formatINRCrore(worst.orderValue)} spend), which is associated with ${formatNumber(worst.lateOrders)} late deliveries.${topPerformer && topPerformer.supplier !== worst.supplier ? ` By contrast, ${topPerformer.supplier} is associated with ${topPerformer.otifPct}% OTIF.` : ''}`,
        action: `Schedule an SLA review with ${worst.supplier}, require advance shipping notices 48 hours prior to dispatch, and evaluate shifting 20–30% of safety-critical volume to ${topPerformer && topPerformer.supplier !== worst.supplier ? topPerformer.supplier : 'higher-OTIF backup suppliers'}.`,
        metricBadge: `${worst.otifPct}% OTIF`,
      });
    } else {
      insights.push({
        id: 'otif_healthy',
        domain: 'Delivery & OTIF',
        severity: 'positive',
        title: 'All active suppliers are meeting OTIF targets',
        context: `Across ${formatNumber(kpis.otifDenominator)} evaluated purchase orders, overall OTIF is ${formatPercent(kpis.otifPct)} (target ${thresholds.minOtifPct}%).`,
        insight: `Every supplier in the current filtered view meets or exceeds the ${thresholds.minOtifPct}% OTIF threshold, with ${formatNumber(kpis.otifNumerator)} of ${formatNumber(kpis.otifDenominator)} orders arriving both on time and in full.`,
        action: 'Maintain current replenishment cadence and consider consolidating secondary spot orders with top-performing vendors to capture volume discounts.',
        metricBadge: `${formatPercent(kpis.otifPct)} OTIF`,
      });
    }
  }

  // 2. Delay Reasons & Seasonal Pattern
  if (pos.length > 0 && delayReasons && delayReasons.totalLate > 0) {
    const topReason = delayReasons.items[0];
    const secondReason = delayReasons.items[1];
    const points = monthlyDelays?.points ?? [];
    const peakMonth = [...points].sort((a, b) => b.totalLate - a.totalLate)[0];
    const troughMonth = [...points].sort((a, b) => a.totalLate - b.totalLate)[0];

    let peakReasonLabel = topReason.reason;
    let peakReasonCount = 0;
    if (peakMonth && monthlyDelays) {
      for (const r of monthlyDelays.reasons) {
        const cnt = Number(peakMonth[r] || 0);
        if (cnt > peakReasonCount) {
          peakReasonCount = cnt;
          peakReasonLabel = r;
        }
      }
    }

    insights.push({
      id: 'delay_reasons_seasonal',
      domain: 'Delay Patterns',
      severity: delayReasons.totalLate / Math.max(1, pos.length) > 0.25 ? 'warning' : 'neutral',
      title: `${topReason.reason} is associated with ${topReason.pct}% of late deliveries`,
      context: `In the filtered scope, ${formatNumber(delayReasons.totalLate)} of ${formatNumber(pos.length)} purchase orders arrived late (Delay_Days > 0) across ${delayReasons.items.length} recorded delay reason${delayReasons.items.length === 1 ? '' : 's'}.`,
      insight: `${topReason.reason} accounts for ${formatNumber(topReason.count)} late orders (${topReason.pct}%)${secondReason ? `, followed by ${secondReason.reason} at ${secondReason.pct}% (${formatNumber(secondReason.count)} orders)` : ''}.${peakMonth ? ` Seasonally, ${peakMonth.monthLabel} is associated with the highest delay volume (${formatNumber(peakMonth.totalLate)} late orders, led by ${peakReasonLabel} with ${formatNumber(peakReasonCount)})${troughMonth && troughMonth.month !== peakMonth.month ? ` compared with ${formatNumber(troughMonth.totalLate)} in ${troughMonth.monthLabel}` : ''}.` : ''}`,
      action: `Build pre-season buffer lead time ahead of ${peakMonth ? peakMonth.monthLabel : 'peak delay months'} and prioritize exception tracking workflows for ${topReason.reason} bookings.`,
      metricBadge: `${topReason.pct}% ${topReason.reason}`,
    });
  }

  // 3. Freight Cost by Transport Mode & Supplier
  if (pos.length > 0 && kpis.totalFreightCost !== null && kpis.freightPct !== null) {
    const modesWithFreight = transport.byMode
      .filter((m) => m.freightPct !== null)
      .sort((a, b) => (b.freightPct ?? 0) - (a.freightPct ?? 0));
    const suppliersWithFreight = suppliers
      .filter((s) => s.freightPct !== null)
      .sort((a, b) => (b.freightPct ?? 0) - (a.freightPct ?? 0));

    const expensiveMode = modesWithFreight[0];
    const economicalMode =
      modesWithFreight.length > 1 ? modesWithFreight[modesWithFreight.length - 1] : undefined;
    const highestFreightSupplier = suppliersWithFreight[0];

    if (expensiveMode || highestFreightSupplier) {
      const modeClause = expensiveMode
        ? `${expensiveMode.label} carries the highest freight ratio at ${expensiveMode.freightPct}% (${formatINRCrore(expensiveMode.totalFreightCost)}, OTIF ${expensiveMode.otifPct ?? '—'}%)${economicalMode ? `, whereas ${economicalMode.label} is associated with ${economicalMode.freightPct}% freight (${formatINRCrore(economicalMode.totalFreightCost)}, OTIF ${economicalMode.otifPct ?? '—'}%)` : ''}.`
        : '';
      const supClause = highestFreightSupplier
        ? ` Among suppliers, ${highestFreightSupplier.supplier} is associated with the highest freight share at ${highestFreightSupplier.freightPct}% (${formatINRCrore(highestFreightSupplier.totalFreightCost)} across ${formatNumber(highestFreightSupplier.orderCount)} orders).`
        : '';

      insights.push({
        id: 'freight_mode_supplier',
        domain: 'Transport & Logistics',
        severity: kpis.freightPct > 5 ? 'warning' : 'neutral',
        title: expensiveMode
          ? `${expensiveMode.label} freight ratio reaches ${expensiveMode.freightPct}% against ${kpis.freightPct.toFixed(2)}% portfolio average`
          : `Freight cost averages ${kpis.freightPct.toFixed(2)}% of order spend`,
        context: `Total freight expenditure in the active selection is ${formatINRCrore(kpis.totalFreightCost)} on ${formatINRCrore(kpis.totalOrderValue)} of procurement value (${kpis.freightPct.toFixed(2)}% Freight %).`,
        insight: `${modeClause}${supClause}`.trim(),
        action: `Audit spot vs. contracted tariffs on ${expensiveMode ? expensiveMode.label : 'high-freight lanes'}${highestFreightSupplier ? ` and review order consolidation minimums with ${highestFreightSupplier.supplier}` : ''}.`,
        metricBadge: `${kpis.freightPct.toFixed(2)}% Freight`,
      });
    }
  }

  // 4. Quality & Defect Concentration
  if (pos.length > 0 && kpis.defectRatePct !== null) {
    const highDefectSuppliers = suppliers
      .filter((s) => s.defectRatePct !== null && s.defectRatePct > thresholds.maxDefectPct)
      .sort((a, b) => (b.defectRatePct ?? 0) - (a.defectRatePct ?? 0));

    if (highDefectSuppliers.length > 0) {
      const worst = highDefectSuppliers[0];
      const shareOfDefects =
        kpis.totalDefectiveUnits > 0
          ? ((worst.defectiveUnits / kpis.totalDefectiveUnits) * 100).toFixed(0)
          : '0';

      insights.push({
        id: 'quality_defects',
        domain: 'Quality & Defects',
        severity: 'critical',
        title: `Elevated defect rate is associated with ${worst.supplier}`,
        context: `Total received volume is ${formatNumber(kpis.totalInspectedUnits)} units with ${formatNumber(kpis.totalDefectiveUnits)} defective units (${kpis.defectRatePct.toFixed(2)}% overall defect rate).`,
        insight: `${worst.supplier} is associated with a ${worst.defectRatePct}% defect rate (${formatNumber(worst.defectiveUnits)} units), representing ${shareOfDefects}% of all defects in the filtered dataset and exceeding the ${thresholds.maxDefectPct}% limit.`,
        action: `Place incoming batches from ${worst.supplier} on 100% receiving QA hold, issue a formal Corrective Action Request (CAR), and audit pre-shipment inspection records.`,
        metricBadge: `${worst.defectRatePct}% Defect Rate`,
      });
    } else if (kpis.totalDefectiveUnits > 0) {
      insights.push({
        id: 'quality_within_limit',
        domain: 'Quality & Defects',
        severity: 'positive',
        title: 'Quality defect rates remain within tolerance',
        context: `Out of ${formatNumber(kpis.totalInspectedUnits)} received units, ${formatNumber(kpis.totalDefectiveUnits)} units were flagged as defective (${kpis.defectRatePct.toFixed(2)}%).`,
        insight: `No supplier exceeds the ${thresholds.maxDefectPct}% defect threshold in the active scope, which is associated with consistent manufacturing and packaging quality.`,
        action: 'Keep standard sampling QA checks at receiving docks and track batch-level defect logs monthly.',
        metricBadge: `${kpis.defectRatePct.toFixed(2)}% Defect Rate`,
      });
    }
  }

  // 5. Inventory Reorder Risk
  if (inv.length > 0) {
    const atRisk = inv.filter((r) => r.status !== 'Healthy');
    if (atRisk.length > 0) {
      const outCount = inv.filter((r) => r.status === 'Out of Stock').length;
      const totalDeficit = atRisk.reduce((acc, r) => acc + r.deficit, 0);
      const warehouseCounts = new Map<string, number>();
      atRisk.forEach((r) => {
        warehouseCounts.set(r.warehouse, (warehouseCounts.get(r.warehouse) || 0) + 1);
      });
      const topWarehouse = Array.from(warehouseCounts.entries()).sort((a, b) => b[1] - a[1])[0];
      const topUrgent = [...atRisk].sort((a, b) => b.deficit - a.deficit).slice(0, 3);

      insights.push({
        id: 'inventory_reorder_risk',
        domain: 'Inventory Risk',
        severity: outCount > 0 ? 'critical' : 'warning',
        title: `${atRisk.length} SKU${atRisk.length === 1 ? '' : 's'} below reorder point${outCount > 0 ? ` (${outCount} stocked out)` : ''}`,
        context: `Monitoring ${inv.length} inventory records holding ${formatNumber(kpis.totalUnitsOnHand)} total units on hand.`,
        insight: `${atRisk.length} SKUs sit strictly below their reorder points (Stock_On_Hand < Reorder_Point) with a combined replenishment deficit of ${formatNumber(totalDeficit)} units. ${topWarehouse ? `${topWarehouse[0]} is associated with the highest concentration (${topWarehouse[1]} at-risk items). ` : ''}Largest deficits: ${topUrgent.map((i) => `${i.product} (-${formatNumber(i.deficit)})`).join(', ')}.`,
        action: `Release emergency replenishment POs for at least ${formatNumber(totalDeficit)} units prioritizing out-of-stock SKUs first, and verify in-transit deliveries for ${topWarehouse ? topWarehouse[0] : 'affected warehouses'}.`,
        metricBadge: `${atRisk.length} At-Risk SKUs`,
      });
    } else {
      insights.push({
        id: 'inventory_healthy',
        domain: 'Inventory Risk',
        severity: 'positive',
        title: 'All tracked inventory SKUs sit at or above reorder points',
        context: `Evaluated ${inv.length} inventory SKUs totaling ${formatNumber(kpis.totalUnitsOnHand)} units.`,
        insight: 'Zero SKUs are currently below their defined reorder points (Stock_On_Hand < Reorder_Point) in the active view.',
        action: 'Review slow-moving stock ratios against max thresholds to avoid excess holding costs.',
        metricBadge: '0 Stock Alerts',
      });
    }
  }

  // 6. Spend & Category Concentration
  if (pos.length >= 3 && kpis.totalOrderValue > 0) {
    const catSpend = new Map<string, number>();
    pos.forEach((p) => {
      if (p.category && p.category !== 'Unspecified') {
        catSpend.set(p.category, (catSpend.get(p.category) || 0) + p.orderValue);
      }
    });
    const topCat = Array.from(catSpend.entries()).sort((a, b) => b[1] - a[1])[0];
    if (topCat) {
      const share = (topCat[1] / kpis.totalOrderValue) * 100;
      insights.push({
        id: 'spend_concentration',
        domain: 'Spend & Portfolio',
        severity: share >= 60 ? 'warning' : 'neutral',
        title: `${topCat[0]} represents ${share.toFixed(1)}% of total procurement spend`,
        context: `Filtered purchase orders represent ${formatINRCrore(kpis.totalOrderValue)} across ${formatNumber(pos.length)} orders.`,
        insight: `Category ${topCat[0]} totals ${formatINRCrore(topCat[1])}, which is associated with the largest share of working capital in the active selection.`,
        action:
          share >= 60
            ? `Audit dual-sourcing coverage within ${topCat[0]} and lock quarterly volume pricing agreements to mitigate single-category price volatility.`
            : `Leverage ${topCat[0]} order volume during quarterly supplier negotiations for freight or payment-term improvements.`,
        metricBadge: `${share.toFixed(0)}% Spend Share`,
      });
    }
  }

  // 7. Monthly Trend Delta
  if (monthly.length >= 2) {
    const first = monthly[monthly.length - 2];
    const latest = monthly[monthly.length - 1];
    if (first.otifPct !== null && latest.otifPct !== null) {
      const delta = Number((latest.otifPct - first.otifPct).toFixed(2));
      insights.push({
        id: 'monthly_trend',
        domain: 'Monthly Trend',
        severity: delta < -3 ? 'warning' : delta > 2 ? 'positive' : 'neutral',
        title: `OTIF shifted ${delta >= 0 ? `+${delta}` : delta} pts in ${latest.monthLabel}`,
        context: `Comparing ${latest.monthLabel} (${formatNumber(latest.orderCount)} orders, ${formatINRCrore(latest.orderValue)}) against ${first.monthLabel} (${formatNumber(first.orderCount)} orders, ${formatINRCrore(first.orderValue)}).`,
        insight: `Monthly OTIF moved from ${first.otifPct}% in ${first.monthLabel} to ${latest.otifPct}% in ${latest.monthLabel}, while monthly order volume moved from ${formatNumber(first.orderCount)} to ${formatNumber(latest.orderCount)} orders.`,
        action:
          delta < 0
            ? `Review late purchase orders in ${latest.monthLabel} alongside delay reasons and transport mode mixes to identify associated schedule slippage.`
            : `Document the scheduling and carrier mix used in ${latest.monthLabel} as the operating baseline for upcoming cycles.`,
        metricBadge: `${delta >= 0 ? '+' : ''}${delta} pts MoM`,
      });
    }
  }

  return insights;
}
