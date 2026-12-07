import React, { useRef, useState } from 'react';
import {
  FileSpreadsheet,
  Upload,
  SlidersHorizontal,
  Trash2,
  Download,
  CheckCircle2,
  AlertCircle,
  CircleDashed,
  ArrowRight,
  LogIn,
  User as UserIcon,
} from 'lucide-react';
import { DatasetKind, UploadedFileMeta } from '../types/supplyChain';
import { downloadBlankTemplate, downloadMasterExcelTemplate } from '../utils/export';

interface UploadDeskProps {
  poFile: UploadedFileMeta | null;
  inventoryFile: UploadedFileMeta | null;
  shipmentFile: UploadedFileMeta | null;
  otherFiles: UploadedFileMeta[];
  onUploadMasterWorkbook: (file: File) => Promise<void>;
  onUploadFile: (file: File, kind: DatasetKind) => Promise<void>;
  onRemoveFile: (kind: DatasetKind, id?: string) => void;
  onReassignKind: (meta: UploadedFileMeta, nextKind: DatasetKind) => void;
  onOpenMapper: (meta: UploadedFileMeta) => void;
  onGoToDashboard?: () => void;
  hasAnyData: boolean;
  hasPoTransportFields: boolean;
  uploadError: string | null;
  userEmail: string | null;
  onSignIn: () => void;
  onOpenAccount: () => void;
}

export const UploadDesk: React.FC<UploadDeskProps> = ({
  poFile,
  inventoryFile,
  shipmentFile,
  otherFiles,
  onUploadMasterWorkbook,
  onUploadFile,
  onRemoveFile,
  onReassignKind,
  onOpenMapper,
  onGoToDashboard,
  hasAnyData,
  hasPoTransportFields,
  uploadError,
  userEmail,
  onSignIn,
  onOpenAccount,
}) => {
  const [isDraggingMaster, setIsDraggingMaster] = useState(false);
  const [loadingTarget, setLoadingTarget] = useState<string | null>(null);

  const masterInputRef = useRef<HTMLInputElement>(null);
  const slotInputRefs = {
    purchase_orders: useRef<HTMLInputElement>(null),
    inventory: useRef<HTMLInputElement>(null),
    shipments: useRef<HTMLInputElement>(null),
    other: useRef<HTMLInputElement>(null),
  };

  const handleMasterFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setLoadingTarget('master');
    try {
      await onUploadMasterWorkbook(files[0]);
    } finally {
      setLoadingTarget(null);
      if (masterInputRef.current) masterInputRef.current.value = '';
    }
  };

  const handleSlotFiles = async (files: FileList | null, kind: DatasetKind) => {
    if (!files || files.length === 0) return;
    setLoadingTarget(kind);
    try {
      await onUploadFile(files[0], kind);
    } finally {
      setLoadingTarget(null);
      const ref = slotInputRefs[kind].current;
      if (ref) ref.value = '';
    }
  };

  const checklistRows: Array<{
    kind: DatasetKind;
    label: string;
    unlocks: string;
    meta: UploadedFileMeta | null;
    derivedNote?: string;
  }> = [
    {
      kind: 'purchase_orders',
      label: 'Purchase Orders',
      unlocks: 'OTIF %, On-Time Delivery, Defect Rate, Order Value, Monthly Trends, Supplier Scorecard',
      meta: poFile,
    },
    {
      kind: 'inventory',
      label: 'Inventory Levels',
      unlocks: 'Stock On Hand vs. Reorder Point Chart, Stock Valuation, Low-Stock & Out-of-Stock Alerts',
      meta: inventoryFile,
    },
    {
      kind: 'shipments',
      label: 'Transport & Shipments',
      unlocks: 'Carrier Reliability, Transport Mode Comparison, Average Transit Days, Freight Spend',
      meta: shipmentFile,
      derivedNote:
        !shipmentFile && hasPoTransportFields
          ? 'Using carrier & transport columns from Purchase Orders'
          : undefined,
    },
  ];

  const loadedCoreCount = [poFile, inventoryFile, shipmentFile].filter(Boolean).length;

  return (
    <div className="max-w-5xl mx-auto space-y-7">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-medium text-teal-700">Data Ingestion & Coverage Check</p>
          <h1 className="text-2xl md:text-3xl font-semibold text-slate-900 tracking-tight text-balance">
            {hasAnyData
              ? 'Your uploaded supply chain data status'
              : 'Upload one Excel workbook or CSV file to start'}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Upload a single Excel workbook containing your sheets (or separate CSV files). Below,
            you can always see exactly which datasets are loaded and which metrics are still
            waiting for data.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {userEmail ? (
            <button
              type="button"
              onClick={onOpenAccount}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <UserIcon className="w-3.5 h-3.5 text-teal-700" />
              <span>Account ({userEmail})</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In (Optional)</span>
            </button>
          )}

          {hasAnyData && onGoToDashboard && (
            <button
              type="button"
              onClick={onGoToDashboard}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Open Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {uploadError && (
        <div
          role="alert"
          className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800"
        >
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-red-900">Could not read spreadsheet</p>
            <p className="text-red-700 mt-0.5">{uploadError}</p>
          </div>
        </div>
      )}

      {/* Unified Primary Excel / CSV Upload Box */}
      <section
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingMaster(true);
        }}
        onDragLeave={() => setIsDraggingMaster(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDraggingMaster(false);
          handleMasterFiles(e.dataTransfer.files);
        }}
        className={`bg-white rounded-xl border p-6 md:p-7 transition-colors ${
          isDraggingMaster
            ? 'border-teal-600 bg-teal-50/40'
            : 'border-dashed border-slate-300 hover:border-slate-400'
        }`}
      >
        <input
          ref={masterInputRef}
          type="file"
          accept=".xlsx,.xls,.csv,.ods"
          className="hidden"
          onChange={(e) => handleMasterFiles(e.target.files)}
        />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5 text-teal-700" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-slate-900">
                Upload One Master Excel Workbook (.xlsx / .xls) or CSV
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed max-w-xl">
                Drop a multi-sheet Excel workbook (e.g., tabs for Purchase Orders, Inventory, and
                Shipments) or a single-sheet file. Every non-empty sheet is detected automatically so
                you never have to upload sheets one by one unless you prefer to.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={downloadMasterExcelTemplate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Blank Excel Template</span>
            </button>
            <button
              type="button"
              disabled={loadingTarget === 'master'}
              onClick={() => masterInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{loadingTarget === 'master' ? 'Reading Workbook...' : 'Select Excel / CSV File'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Clear Manager Status Board: What Data You Have vs. What Is Missing */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Dataset Coverage Checklist
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {loadedCoreCount} of 3 core supply chain datasets loaded · Shows exactly what data is
              present and what is missing
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {checklistRows.map((row) => {
            const meta = row.meta;
            const isLoaded = Boolean(meta);

            return (
              <div
                key={row.kind}
                className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  {isLoaded ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  ) : row.derivedNote ? (
                    <CheckCircle2 className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
                  ) : (
                    <CircleDashed className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                  )}

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-sm font-semibold text-slate-900">{row.label}</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      {isLoaded && meta ? (
                        <span className="text-xs font-medium text-emerald-700">
                          Loaded ({meta.rowCount.toLocaleString()} rows from {meta.fileName} →{' '}
                          {meta.sheetName})
                        </span>
                      ) : row.derivedNote ? (
                        <span className="text-xs font-medium text-teal-700">
                          {row.derivedNote}
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-amber-700">
                          Not uploaded yet
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-500">
                      <span className="font-medium text-slate-600">Powers: </span>
                      {row.unlocks}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 pl-8 lg:pl-0">
                  <input
                    ref={slotInputRefs[row.kind]}
                    type="file"
                    accept=".csv,.xlsx,.xls,.ods"
                    className="hidden"
                    onChange={(e) => handleSlotFiles(e.target.files, row.kind)}
                  />

                  <button
                    type="button"
                    disabled={loadingTarget === row.kind}
                    onClick={() => slotInputRefs[row.kind].current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {loadingTarget === row.kind
                        ? 'Reading...'
                        : isLoaded
                          ? 'Replace Sheet'
                          : 'Upload File'}
                    </span>
                  </button>

                  {!isLoaded && (
                    <button
                      type="button"
                      onClick={() => downloadBlankTemplate(row.kind)}
                      className="px-2.5 py-1.5 text-xs text-slate-500 hover:text-teal-700 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      CSV Template
                    </button>
                  )}

                  {meta && (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenMapper(meta)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>Map Columns</span>
                      </button>

                      <select
                        aria-label={`Change role for ${meta.sheetName}`}
                        value={meta.kind}
                        onChange={(e) => onReassignKind(meta, e.target.value as DatasetKind)}
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700"
                      >
                        <option value="purchase_orders">Role: Purchase Orders</option>
                        <option value="inventory">Role: Inventory</option>
                        <option value="shipments">Role: Shipments</option>
                        <option value="other">Role: Other Data</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => onRemoveFile(row.kind)}
                        aria-label={`Remove ${row.label}`}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}

          {/* Additional / Other Sheets */}
          <div className="p-4 sm:px-5 space-y-3 bg-slate-50/40">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Additional Supply Chain Sheets ({otherFiles.length})
                </p>
                <p className="text-xs text-slate-500">
                  Extra workbook tabs, supplier quality audits, returns, or forecasts appear here.
                </p>
              </div>
              <div>
                <input
                  ref={slotInputRefs.other}
                  type="file"
                  accept=".csv,.xlsx,.xls,.ods"
                  className="hidden"
                  onChange={(e) => handleSlotFiles(e.target.files, 'other')}
                />
                <button
                  type="button"
                  disabled={loadingTarget === 'other'}
                  onClick={() => slotInputRefs.other.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{loadingTarget === 'other' ? 'Reading...' : 'Add Extra File'}</span>
                </button>
              </div>
            </div>

            {otherFiles.length > 0 && (
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white">
                {otherFiles.map((file) => (
                  <div
                    key={file.id}
                    className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 truncate">
                        {file.fileName} → Sheet: {file.sheetName}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {file.rowCount.toLocaleString()} rows · {Object.keys(file.mapping).length}{' '}
                        fields mapped
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        aria-label={`Assign role for ${file.sheetName}`}
                        value={file.kind}
                        onChange={(e) => onReassignKind(file, e.target.value as DatasetKind)}
                        className="px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-md text-slate-700"
                      >
                        <option value="other">Role: Other Data</option>
                        <option value="purchase_orders">Move to Purchase Orders</option>
                        <option value="inventory">Move to Inventory</option>
                        <option value="shipments">Move to Shipments</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => onOpenMapper(file)}
                        className="px-2.5 py-1 text-xs font-medium border border-slate-200 rounded-md hover:bg-slate-50 text-slate-700 cursor-pointer"
                      >
                        Map Columns
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveFile('other', file.id)}
                        aria-label={`Remove ${file.fileName}`}
                        className="p-1 text-slate-500 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
