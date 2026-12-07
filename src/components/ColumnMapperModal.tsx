import React, { useState } from 'react';
import { X, Check } from 'lucide-react';
import { UploadedFileMeta } from '../types/supplyChain';
import { DATASET_FIELDS, autoDetectMapping } from '../utils/parser';

interface ColumnMapperModalProps {
  meta: UploadedFileMeta;
  onClose: () => void;
  onSave: (updated: UploadedFileMeta) => void;
}

export const ColumnMapperModal: React.FC<ColumnMapperModalProps> = ({
  meta,
  onClose,
  onSave,
}) => {
  const [selectedSheet, setSelectedSheet] = useState(meta.sheetName);
  const [headers, setHeaders] = useState(meta.headers);
  const [rawRows, setRawRows] = useState(meta.rawRows);
  const [mapping, setMapping] = useState<Record<string, string>>(meta.mapping);

  const fields = DATASET_FIELDS[meta.kind];

  const handleSheetChange = (sheetName: string) => {
    setSelectedSheet(sheetName);
    const nextRows = meta.workbookSheets?.[sheetName] || [];
    const nextHeaders = nextRows.length > 0 ? Object.keys(nextRows[0]) : [];
    setRawRows(nextRows);
    setHeaders(nextHeaders);
    setMapping(autoDetectMapping(nextHeaders, meta.kind));
  };

  const handleFieldChange = (fieldKey: string, columnHeader: string) => {
    setMapping((prev) => {
      const next = { ...prev };
      if (!columnHeader) {
        delete next[fieldKey];
      } else {
        next[fieldKey] = columnHeader;
      }
      return next;
    });
  };

  const handleSave = () => {
    onSave({
      ...meta,
      sheetName: selectedSheet,
      headers,
      rawRows,
      rowCount: rawRows.length,
      mapping,
    });
    onClose();
  };

  const sampleRow = rawRows[0] || {};

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mapper-title"
    >
      <div className="bg-white rounded-xl border border-slate-200 w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden shadow-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="mapper-title" className="text-base font-semibold text-slate-900">
              Column Mapping & Sheet Selection
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {meta.fileName} · {rawRows.length.toLocaleString()} rows detected
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close mapping dialog"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {meta.availableSheets.length > 1 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <label htmlFor="sheet-select" className="text-sm font-medium text-slate-900">
                  Workbook Sheet
                </label>
                <p className="text-xs text-slate-500">
                  This workbook has {meta.availableSheets.length} sheets. Choose which sheet to analyze.
                </p>
              </div>
              <select
                id="sheet-select"
                value={selectedSheet}
                onChange={(e) => handleSheetChange(e.target.value)}
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                {meta.availableSheets.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="divide-y divide-slate-100">
            {fields.map((field) => {
              const selectedCol = mapping[field.key] || '';
              const previewVal = selectedCol ? String(sampleRow[selectedCol] ?? '') : '';

              return (
                <div
                  key={field.key}
                  className="py-3 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
                >
                  <div className="md:col-span-5">
                    <p className="text-sm font-medium text-slate-900">{field.label}</p>
                    <p className="text-xs text-slate-500">{field.description}</p>
                  </div>
                  <div className="md:col-span-4">
                    <select
                      aria-label={`Map ${field.label}`}
                      value={selectedCol}
                      onChange={(e) => handleFieldChange(field.key, e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    >
                      <option value="">— Not mapped —</option>
                      {headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-3 text-xs text-slate-500 truncate font-mono">
                    {previewVal ? `e.g. ${previewVal}` : '—'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-teal-700 hover:bg-teal-800 text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Apply Mapping</span>
          </button>
        </div>
      </div>
    </div>
  );
};
