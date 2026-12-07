import React from 'react';
import { X, LogOut, User as UserIcon, FileSpreadsheet, RefreshCw } from 'lucide-react';
import { DatasetKind } from '../types/supplyChain';

export interface AccountDatasetSummary {
  id: number;
  clientKey: string;
  kind: string;
  fileName: string;
  sheetName: string;
  rowCount: number;
  updatedAt: string;
}

export interface AccountDetails {
  uid: string;
  email: string;
  name: string;
  picture: string;
  datasets: AccountDatasetSummary[];
}

interface AccountDetailsModalProps {
  onClose: () => void;
  account: AccountDetails | null;
  fallbackName: string;
  fallbackEmail: string;
  fallbackUid: string;
  fallbackPicture: string;
  isLoading: boolean;
  onRefresh: () => void;
  onSignOut: () => Promise<void>;
}

const KIND_LABELS: Record<DatasetKind | string, string> = {
  purchase_orders: 'Purchase Orders',
  inventory: 'Inventory Levels',
  shipments: 'Transport & Shipments',
  other: 'Additional Data',
};

function isSafeHttpsUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const AccountDetailsModal: React.FC<AccountDetailsModalProps> = ({
  onClose,
  account,
  fallbackName,
  fallbackEmail,
  fallbackUid,
  fallbackPicture,
  isLoading,
  onRefresh,
  onSignOut,
}) => {
  const displayName = account?.name || fallbackName || 'Signed-in User';
  const email = account?.email || fallbackEmail || 'No email provided';
  const uid = account?.uid || fallbackUid;
  const picture = account?.picture || fallbackPicture;
  const datasets = account?.datasets || [];

  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden shadow-lg">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="account-modal-title" className="text-base font-semibold text-slate-900">
              Account Details
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Your profile and personal workspace datasets
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account details"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Profile Summary */}
          <div className="flex items-center gap-4">
            {picture && isSafeHttpsUrl(picture) ? (
              <img
                src={picture}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-teal-50 text-teal-800 border border-teal-200 flex items-center justify-center text-sm font-semibold shrink-0">
                {initials || <UserIcon className="w-5 h-5" />}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">{displayName}</p>
              <p className="text-xs text-slate-600 truncate">{email}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 text-xs">
            <div>
              <span className="text-slate-500 block">Account Email</span>
              <span className="font-medium text-slate-900 break-all">{email}</span>
            </div>
            <div>
              <span className="text-slate-500 block">User ID</span>
              <span className="font-mono text-slate-700 break-all">{uid}</span>
            </div>
          </div>

          {/* Saved Datasets */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-700">
                Saved Datasets ({datasets.length})
              </p>
              <button
                type="button"
                onClick={onRefresh}
                disabled={isLoading}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            {isLoading && datasets.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-slate-100">
                Loading your saved details...
              </div>
            ) : datasets.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-slate-100">
                No datasets saved to this account yet. Upload an Excel workbook or CSV while signed in to save it here.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg max-h-52 overflow-y-auto">
                {datasets.map((ds) => (
                  <div
                    key={ds.id}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileSpreadsheet className="w-4 h-4 text-teal-700 shrink-0" />
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 truncate">
                          {KIND_LABELS[ds.kind] || ds.kind}
                        </p>
                        <p className="text-slate-500 truncate">
                          {ds.fileName} → {ds.sheetName}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono tabular-nums font-medium text-slate-800">
                        {ds.rowCount.toLocaleString()} rows
                      </p>
                      <p className="text-[11px] text-slate-400 tabular-nums">
                        {new Date(ds.updatedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 border border-red-200 bg-white rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 border border-slate-200 bg-white rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
