import React from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { FilterState } from '../types/supplyChain';
import { FilterOptions } from '../utils/analytics';

interface FilterBarProps {
  filters: FilterState;
  options: FilterOptions;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  recordSummary: string;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  options,
  onChange,
  onReset,
  recordSummary,
}) => {
  const hasActiveFilter =
    filters.supplier !== 'all' ||
    filters.warehouse !== 'all' ||
    filters.product !== 'all' ||
    filters.category !== 'all' ||
    filters.transportMode !== 'all' ||
    filters.search.trim() !== '' ||
    filters.dateFrom !== '' ||
    filters.dateTo !== '';

  const update = (patch: Partial<FilterState>) => onChange({ ...filters, ...patch });

  return (
    <section
      aria-label="Dashboard Filters"
      className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="font-medium text-slate-800">Active Scope</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{recordSummary}</span>
        </div>

        <button
          type="button"
          onClick={onReset}
          disabled={!hasActiveFilter}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
            hasActiveFilter
              ? 'border-teal-700 text-teal-800 bg-teal-50/50 hover:bg-teal-50 cursor-pointer'
              : 'border-slate-200 text-slate-400 bg-slate-50 cursor-not-allowed'
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Clear filters</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
        {/* Search */}
        <div className="relative lg:col-span-2">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => update({ search: e.target.value })}
            placeholder="Search PO, SKU, carrier, supplier..."
            aria-label="Search records"
            className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-teal-600"
          />
        </div>

        {/* Supplier */}
        <select
          aria-label="Filter by supplier"
          value={filters.supplier}
          onChange={(e) => update({ supplier: e.target.value })}
          className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-teal-600"
        >
          <option value="all">All Suppliers ({options.suppliers.length})</option>
          {options.suppliers.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        {/* Warehouse */}
        <select
          aria-label="Filter by warehouse"
          value={filters.warehouse}
          onChange={(e) => update({ warehouse: e.target.value })}
          className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-teal-600"
        >
          <option value="all">All Warehouses ({options.warehouses.length})</option>
          {options.warehouses.map((w) => (
            <option key={w} value={w}>
              {w}
            </option>
          ))}
        </select>

        {/* Category */}
        <select
          aria-label="Filter by category"
          value={filters.category}
          onChange={(e) => update({ category: e.target.value })}
          className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-teal-600"
        >
          <option value="all">All Categories ({options.categories.length})</option>
          {options.categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        {/* Product */}
        <select
          aria-label="Filter by product"
          value={filters.product}
          onChange={(e) => update({ product: e.target.value })}
          className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-teal-600"
        >
          <option value="all">All Products ({options.products.length})</option>
          {options.products.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        {/* Transport Mode */}
        <select
          aria-label="Filter by transport mode"
          value={filters.transportMode}
          onChange={(e) => update({ transportMode: e.target.value })}
          className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-teal-600"
        >
          <option value="all">All Modes ({options.transportModes.length})</option>
          {options.transportModes.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>
    </section>
  );
};
