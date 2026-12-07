import { useEffect, useMemo, useRef, useState } from 'react';
import type { ComponentType } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  AlertTriangle,
  Table2,
  UploadCloud,
  Download,
  Menu,
  X,
  LogIn,
  User as UserIcon,
} from 'lucide-react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleAuthProvider } from './lib/firebase';
import {
  deleteDatasetSummaryFromFirestore,
  ensureUserProfile,
  saveAlertPreferences,
  subscribeAlertPreferences,
  syncDatasetSummaryToFirestore,
} from './lib/firestoreSync';
import {
  AlertThresholds,
  DatasetKind,
  FilterState,
  UploadedFileMeta,
} from './types/supplyChain';
import {
  autoDetectMapping,
  normalizeInventory,
  normalizeOtherData,
  normalizePurchaseOrders,
  normalizeShipments,
  parseMasterWorkbook,
  parseSpreadsheetFile,
} from './utils/parser';
import {
  applyFilters,
  computeDelayReasons,
  computeInventoryBreakdown,
  computeKPIs,
  computeMonthlyDelayReasons,
  computeMonthlyTrends,
  computeSupplierMetrics,
  computeTransportMetrics,
  extractFilterOptions,
  generateDataDrivenInsights,
  generateTop3Actions,
} from './utils/analytics';
import { UploadDesk } from './components/UploadDesk';
import { ColumnMapperModal } from './components/ColumnMapperModal';
import { FilterBar } from './components/FilterBar';
import { KPIGrid } from './components/KPIGrid';
import { ChartsSection } from './components/ChartsSection';
import { AlertsPanel } from './components/AlertsPanel';
import { InsightsStoryDesk } from './components/InsightsStoryDesk';
import { DataExplorer } from './components/DataExplorer';
import { ExportModal } from './components/ExportModal';
import { AccountDetails, AccountDetailsModal } from './components/AccountDetailsModal';

type NavView = 'overview' | 'insights' | 'alerts' | 'explorer' | 'upload';

const INITIAL_FILTERS: FilterState = {
  supplier: 'all',
  warehouse: 'all',
  product: 'all',
  category: 'all',
  transportMode: 'all',
  search: '',
  dateFrom: '',
  dateTo: '',
};

const DEFAULT_THRESHOLDS: AlertThresholds = {
  minOtifPct: 85,
  minOnTimePct: 85,
  maxDefectPct: 3,
};

interface SavedDatasetApiRow {
  clientKey: string;
  kind: DatasetKind;
  fileName: string;
  sheetName: string;
  availableSheets: string[];
  headers: string[];
  mapping: Record<string, string>;
  rawRows: Record<string, unknown>[];
  rowCount: number;
  updatedAt: string;
}

export default function App() {
  const [poFile, setPoFile] = useState<UploadedFileMeta | null>(null);
  const [inventoryFile, setInventoryFile] = useState<UploadedFileMeta | null>(null);
  const [shipmentFile, setShipmentFile] = useState<UploadedFileMeta | null>(null);
  const [otherFiles, setOtherFiles] = useState<UploadedFileMeta[]>([]);

  const [activeView, setActiveView] = useState<NavView>('upload');
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [thresholds, setThresholds] = useState<AlertThresholds>(DEFAULT_THRESHOLDS);
  const [mapperTarget, setMapperTarget] = useState<UploadedFileMeta | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [accountDetails, setAccountDetails] = useState<AccountDetails | null>(null);
  const [isLoadingAccount, setIsLoadingAccount] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const lastSyncedThresholdsRef = useRef<string>(JSON.stringify(DEFAULT_THRESHOLDS));

  const hasAnyData = Boolean(
    poFile || inventoryFile || shipmentFile || otherFiles.length > 0
  );

  const getAuthHeaders = async (userOverride?: User | null): Promise<Record<string, string>> => {
    const activeUser = userOverride !== undefined ? userOverride : auth.currentUser;
    if (!activeUser) return {};
    try {
      const token = await activeUser.getIdToken();
      return { Authorization: `Bearer ${token}` };
    } catch {
      return {};
    }
  };

  const fetchAccountDetails = async (userOverride?: User | null) => {
    const activeUser = userOverride !== undefined ? userOverride : auth.currentUser;
    if (!activeUser) {
      setAccountDetails(null);
      return;
    }
    setIsLoadingAccount(true);
    try {
      const headers = await getAuthHeaders(activeUser);
      const res = await fetch('/api/account', { headers });
      if (res.ok) {
        const data = (await res.json()) as { account?: AccountDetails };
        if (data.account) {
          setAccountDetails(data.account);
        }
      }
    } catch {
      // Non-fatal
    } finally {
      setIsLoadingAccount(false);
    }
  };

  // Load workspace datasets on startup and whenever auth state changes (optional login)
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setCurrentUser(user);
      setAuthReady(true);
      setAuthError(null);

      try {
        if (user) {
          await ensureUserProfile(user);
        } else {
          lastSyncedThresholdsRef.current = JSON.stringify(DEFAULT_THRESHOLDS);
          setThresholds(DEFAULT_THRESHOLDS);
        }

        const headers = await getAuthHeaders(user);
        const dsRes = await fetch('/api/datasets', { headers });
        if (!active) return;

        if (dsRes.ok) {
          const dsData = (await dsRes.json()) as { datasets?: SavedDatasetApiRow[] };
          const saved = dsData.datasets || [];

          let nextPo: UploadedFileMeta | null = null;
          let nextInv: UploadedFileMeta | null = null;
          let nextShip: UploadedFileMeta | null = null;
          const nextOthers: UploadedFileMeta[] = [];

          for (const row of saved) {
            const meta: UploadedFileMeta = {
              id: row.clientKey,
              kind: row.kind,
              fileName: row.fileName,
              sheetName: row.sheetName,
              availableSheets: row.availableSheets,
              uploadedAt: row.updatedAt,
              rowCount: row.rowCount,
              headers: row.headers,
              rawRows: row.rawRows,
              mapping: row.mapping,
            };
            if (row.kind === 'purchase_orders') nextPo = meta;
            else if (row.kind === 'inventory') nextInv = meta;
            else if (row.kind === 'shipments') nextShip = meta;
            else nextOthers.push(meta);

            if (user) {
              await syncDatasetSummaryToFirestore(user, meta);
            }
          }

          setPoFile(nextPo);
          setInventoryFile(nextInv);
          setShipmentFile(nextShip);
          setOtherFiles(nextOthers);
          setFilters(INITIAL_FILTERS);

          if (saved.length > 0) {
            setActiveView((prev) => (prev === 'upload' ? 'overview' : prev));
          } else {
            setActiveView('upload');
          }
        }

        if (user) {
          await fetchAccountDetails(user);
        } else {
          setAccountDetails(null);
        }
      } catch {
        // Proceed smoothly with local session state if backend DB is unavailable
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Subscribe to SLA alert preferences in Firestore only when auth is ready and user is signed in
  const currentUid = currentUser?.uid ?? null;
  useEffect(() => {
    if (!authReady || !currentUid) return;
    const unsubscribe = subscribeAlertPreferences(currentUid, (remoteThresholds) => {
      lastSyncedThresholdsRef.current = JSON.stringify(remoteThresholds);
      setThresholds(remoteThresholds);
    });
    return unsubscribe;
  }, [authReady, currentUid]);

  // Debounce SLA alert preference saves to Firestore (>= 1s, skipping no-op writes)
  useEffect(() => {
    if (!authReady || !currentUser) return;
    const serialized = JSON.stringify(thresholds);
    if (serialized === lastSyncedThresholdsRef.current) return;

    const timer = window.setTimeout(() => {
      lastSyncedThresholdsRef.current = serialized;
      void saveAlertPreferences(currentUser, thresholds).catch(() => {
        // Non-fatal fallback
      });
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [authReady, currentUser, thresholds]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      setAuthError(
        err instanceof Error ? err.message : 'Unable to sign in right now. Please try again.'
      );
    }
  };

  const handleSignOut = async () => {
    setShowAccountModal(false);
    await signOut(auth);
  };

  const persistDataset = async (meta: UploadedFileMeta) => {
    try {
      const authHeaders = await getAuthHeaders();
      await fetch('/api/datasets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({
          clientKey: meta.id,
          kind: meta.kind,
          fileName: meta.fileName,
          sheetName: meta.sheetName,
          availableSheets: meta.availableSheets,
          headers: meta.headers,
          mapping: meta.mapping,
          rawRows: meta.rawRows,
          rowCount: meta.rowCount,
        }),
      });
      if (auth.currentUser) {
        await syncDatasetSummaryToFirestore(auth.currentUser, meta);
        await fetchAccountDetails(auth.currentUser);
      }
    } catch {
      // Non-fatal
    }
  };

  const deletePersistedDataset = async (kind: DatasetKind, clientKey?: string) => {
    try {
      const authHeaders = await getAuthHeaders();
      const query = clientKey ? `?clientKey=${encodeURIComponent(clientKey)}` : '';
      await fetch(`/api/datasets/${encodeURIComponent(kind)}${query}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      if (auth.currentUser) {
        if (clientKey) {
          await deleteDatasetSummaryFromFirestore(auth.currentUser, clientKey);
        }
        await fetchAccountDetails(auth.currentUser);
      }
    } catch {
      // Non-fatal
    }
  };

  // Normalize uploaded datasets
  const allPOs = useMemo(() => normalizePurchaseOrders(poFile), [poFile]);
  const allInventory = useMemo(() => normalizeInventory(inventoryFile), [inventoryFile]);
  const allShipments = useMemo(() => normalizeShipments(shipmentFile), [shipmentFile]);
  const allOther = useMemo(() => normalizeOtherData(otherFiles), [otherFiles]);

  const hasPoTransportFields = useMemo(
    () => allPOs.some((p) => Boolean(p.carrier || p.transportMode)),
    [allPOs]
  );

  // Dynamic filter dropdown options from uploaded records
  const filterOptions = useMemo(
    () => extractFilterOptions(allPOs, allInventory, allShipments, allOther),
    [allPOs, allInventory, allShipments, allOther]
  );

  // Apply global filters
  const { filteredPOs, filteredInv, filteredShips, filteredOther } = useMemo(
    () => applyFilters(allPOs, allInventory, allShipments, allOther, filters),
    [allPOs, allInventory, allShipments, allOther, filters]
  );

  // Analytics derived strictly from filtered uploaded data
  const kpis = useMemo(
    () => computeKPIs(filteredPOs, filteredInv, filteredShips),
    [filteredPOs, filteredInv, filteredShips]
  );

  const monthlyTrends = useMemo(
    () => computeMonthlyTrends(filteredPOs, filteredShips),
    [filteredPOs, filteredShips]
  );

  const delayReasons = useMemo(
    () => computeDelayReasons(filteredPOs),
    [filteredPOs]
  );

  const monthlyDelays = useMemo(
    () => computeMonthlyDelayReasons(filteredPOs),
    [filteredPOs]
  );

  const supplierMetrics = useMemo(
    () => computeSupplierMetrics(filteredPOs, thresholds),
    [filteredPOs, thresholds]
  );

  const transportMetrics = useMemo(
    () => computeTransportMetrics(filteredShips, filteredPOs),
    [filteredShips, filteredPOs]
  );

  const inventoryByCategory = useMemo(
    () => computeInventoryBreakdown(filteredInv, 'category'),
    [filteredInv]
  );

  const inventoryByWarehouse = useMemo(
    () => computeInventoryBreakdown(filteredInv, 'warehouse'),
    [filteredInv]
  );

  const inventoryAlerts = useMemo(
    () =>
      filteredInv
        .filter((r) => r.status !== 'Healthy')
        .sort((a, b) => {
          if (a.status === 'Out of Stock' && b.status !== 'Out of Stock') return -1;
          if (b.status === 'Out of Stock' && a.status !== 'Out of Stock') return 1;
          return b.deficit - a.deficit;
        }),
    [filteredInv]
  );

  const topActions = useMemo(
    () =>
      generateTop3Actions({
        kpis,
        pos: filteredPOs,
        invAlerts: inventoryAlerts,
        suppliers: supplierMetrics,
        transport: transportMetrics,
        delayReasons,
        thresholds,
      }),
    [kpis, filteredPOs, inventoryAlerts, supplierMetrics, transportMetrics, delayReasons, thresholds]
  );

  const insights = useMemo(
    () =>
      generateDataDrivenInsights(
        kpis,
        filteredPOs,
        filteredInv,
        supplierMetrics,
        transportMetrics,
        monthlyTrends,
        thresholds,
        delayReasons,
        monthlyDelays
      ),
    [
      kpis,
      filteredPOs,
      filteredInv,
      supplierMetrics,
      transportMetrics,
      monthlyTrends,
      thresholds,
      delayReasons,
      monthlyDelays,
    ]
  );

  // Sidebar Alerts count matches exact items below reorder point (Stock_On_Hand < Reorder_Point)
  const sidebarAlertsCount = inventoryAlerts.length;

  const handleUploadMasterWorkbook = async (file: File) => {
    setUploadError(null);
    try {
      const metas = await parseMasterWorkbook(file);
      const extraOthers: UploadedFileMeta[] = [];

      for (const meta of metas) {
        if (meta.kind === 'purchase_orders') setPoFile(meta);
        else if (meta.kind === 'inventory') setInventoryFile(meta);
        else if (meta.kind === 'shipments') setShipmentFile(meta);
        else extraOthers.push(meta);

        await persistDataset(meta);
      }

      if (extraOthers.length > 0) {
        setOtherFiles((prev) => [...prev, ...extraOthers]);
      }

      if (!hasAnyData && metas.length > 0) {
        setActiveView('overview');
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Could not parse Excel or CSV file.'
      );
    }
  };

  const handleUploadFile = async (file: File, kind: DatasetKind) => {
    setUploadError(null);
    try {
      const meta = await parseSpreadsheetFile(file, kind);
      if (meta.rowCount === 0) {
        setUploadError(`"${file.name}" appears to be empty (0 data rows detected).`);
        return;
      }
      if (kind === 'purchase_orders') setPoFile(meta);
      else if (kind === 'inventory') setInventoryFile(meta);
      else if (kind === 'shipments') setShipmentFile(meta);
      else setOtherFiles((prev) => [...prev, meta]);

      await persistDataset(meta);

      if (!hasAnyData) {
        setActiveView('overview');
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Could not parse spreadsheet file.'
      );
    }
  };

  const handleRemoveFile = async (kind: DatasetKind, id?: string) => {
    let remaining = true;
    if (kind === 'purchase_orders') {
      const oldId = poFile?.id;
      setPoFile(null);
      await deletePersistedDataset('purchase_orders', oldId);
      remaining = Boolean(inventoryFile || shipmentFile || otherFiles.length > 0);
    } else if (kind === 'inventory') {
      const oldId = inventoryFile?.id;
      setInventoryFile(null);
      await deletePersistedDataset('inventory', oldId);
      remaining = Boolean(poFile || shipmentFile || otherFiles.length > 0);
    } else if (kind === 'shipments') {
      const oldId = shipmentFile?.id;
      setShipmentFile(null);
      await deletePersistedDataset('shipments', oldId);
      remaining = Boolean(poFile || inventoryFile || otherFiles.length > 0);
    } else if (id) {
      const next = otherFiles.filter((f) => f.id !== id);
      setOtherFiles(next);
      await deletePersistedDataset('other', id);
      remaining = Boolean(poFile || inventoryFile || shipmentFile || next.length > 0);
    }

    if (!remaining) {
      setFilters(INITIAL_FILTERS);
      setActiveView('upload');
    }
  };

  const handleReassignKind = async (meta: UploadedFileMeta, nextKind: DatasetKind) => {
    if (meta.kind === nextKind) return;
    const updatedMeta: UploadedFileMeta = {
      ...meta,
      kind: nextKind,
      mapping: autoDetectMapping(meta.headers, nextKind),
    };

    if (meta.kind === 'purchase_orders') setPoFile(null);
    else if (meta.kind === 'inventory') setInventoryFile(null);
    else if (meta.kind === 'shipments') setShipmentFile(null);
    else setOtherFiles((prev) => prev.filter((f) => f.id !== meta.id));

    await deletePersistedDataset(meta.kind, meta.id);

    if (nextKind === 'purchase_orders') {
      if (poFile && poFile.id !== updatedMeta.id) {
        await deletePersistedDataset('purchase_orders', poFile.id);
      }
      setPoFile(updatedMeta);
    } else if (nextKind === 'inventory') {
      if (inventoryFile && inventoryFile.id !== updatedMeta.id) {
        await deletePersistedDataset('inventory', inventoryFile.id);
      }
      setInventoryFile(updatedMeta);
    } else if (nextKind === 'shipments') {
      if (shipmentFile && shipmentFile.id !== updatedMeta.id) {
        await deletePersistedDataset('shipments', shipmentFile.id);
      }
      setShipmentFile(updatedMeta);
    } else {
      setOtherFiles((prev) => [...prev, updatedMeta]);
    }

    await persistDataset(updatedMeta);
  };

  const handleSaveMapping = async (updated: UploadedFileMeta) => {
    if (updated.kind === 'purchase_orders') setPoFile(updated);
    else if (updated.kind === 'inventory') setInventoryFile(updated);
    else if (updated.kind === 'shipments') setShipmentFile(updated);
    else {
      setOtherFiles((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
    }
    await persistDataset(updated);
  };

  const recordSummaryParts: string[] = [];
  if (poFile) recordSummaryParts.push(`${filteredPOs.length}/${allPOs.length} POs`);
  if (inventoryFile)
    recordSummaryParts.push(`${filteredInv.length}/${allInventory.length} SKUs`);
  if (shipmentFile)
    recordSummaryParts.push(`${filteredShips.length}/${allShipments.length} Shipments`);
  if (otherFiles.length > 0)
    recordSummaryParts.push(`${filteredOther.length}/${allOther.length} Other rows`);
  const recordSummary =
    recordSummaryParts.length > 0 ? recordSummaryParts.join(' · ') : 'No datasets loaded';

  const navItems: Array<{
    id: NavView;
    label: string;
    icon: ComponentType<{ className?: string }>;
    badge?: number;
    disabled?: boolean;
  }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard, disabled: !hasAnyData },
    {
      id: 'insights',
      label: 'Story Insights',
      icon: BookOpen,
      badge: hasAnyData ? insights.length : undefined,
      disabled: !hasAnyData,
    },
    {
      id: 'alerts',
      label: 'Alerts',
      icon: AlertTriangle,
      badge: hasAnyData && inventoryFile ? sidebarAlertsCount : undefined,
      disabled: !hasAnyData,
    },
    { id: 'explorer', label: 'Data Tables', icon: Table2, disabled: !hasAnyData },
    { id: 'upload', label: 'Upload Data', icon: UploadCloud },
  ];

  const viewTitles: Record<NavView, string> = {
    overview: 'Executive Overview',
    insights: 'Supply Chain Story Insights',
    alerts: 'Operational Alerts',
    explorer: 'Filtered Data Explorer',
    upload: 'Data Ingestion & Coverage',
  };

  const selectView = (view: NavView) => {
    setActiveView(view);
    setMobileNavOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between p-4">
      <div className="space-y-6">
        <div className="px-2 pt-1">
          <p className="text-base font-bold tracking-tight text-slate-900 font-display whitespace-nowrap">
            ChainPulse
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Supply Chain Story Desk</p>
        </div>

        <nav aria-label="Primary Navigation" className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={item.disabled}
                onClick={() => selectView(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`font-mono tabular-nums text-[11px] ${
                      active ? 'text-slate-200' : 'text-slate-500'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-slate-200 px-2 space-y-1.5 text-xs">
        <p className="font-medium text-slate-700">Data Coverage</p>
        <p className={`tabular-nums ${poFile ? 'text-emerald-700' : 'text-slate-400'}`}>
          POs: {poFile ? `${poFile.rowCount.toLocaleString()} rows` : 'Missing'}
        </p>
        <p className={`tabular-nums ${inventoryFile ? 'text-emerald-700' : 'text-slate-400'}`}>
          Inventory: {inventoryFile ? `${inventoryFile.rowCount.toLocaleString()} rows` : 'Missing'}
        </p>
        <p
          className={`tabular-nums ${
            shipmentFile || hasPoTransportFields ? 'text-emerald-700' : 'text-slate-400'
          }`}
        >
          Transport:{' '}
          {shipmentFile
            ? `${shipmentFile.rowCount.toLocaleString()} rows`
            : hasPoTransportFields
              ? 'From PO sheet'
              : 'Missing'}
        </p>
        <p className={`tabular-nums ${otherFiles.length > 0 ? 'text-slate-700' : 'text-slate-400'}`}>
          Other: {otherFiles.length > 0 ? `${otherFiles.length} sheet(s)` : 'None'}
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white h-full border-r border-slate-200 z-10">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-3 right-3 p-2 text-slate-500 hover:text-slate-900"
            >
              <X className="w-4 h-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-semibold text-slate-900 truncate">
                {viewTitles[activeView]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {activeView !== 'upload' && (
              <button
                type="button"
                onClick={() => setActiveView('upload')}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Upload Workbook</span>
              </button>
            )}

            {hasAnyData && (
              <button
                type="button"
                onClick={() => setShowExportModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-teal-700 hover:bg-teal-800 text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Report</span>
              </button>
            )}

            {currentUser ? (
              <button
                type="button"
                onClick={() => {
                  setShowAccountModal(true);
                  fetchAccountDetails(currentUser);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[180px]"
              >
                <UserIcon className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                <span className="truncate">
                  {currentUser.displayName || currentUser.email || 'Account'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </header>

        {/* Viewport Body */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 space-y-6 max-w-[1400px] w-full mx-auto">
          {authError && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800"
            >
              <span>{authError}</span>
              <button
                type="button"
                onClick={() => setAuthError(null)}
                className="text-red-700 hover:text-red-900 font-medium cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {!hasAnyData || activeView === 'upload' ? (
            <UploadDesk
              poFile={poFile}
              inventoryFile={inventoryFile}
              shipmentFile={shipmentFile}
              otherFiles={otherFiles}
              onUploadMasterWorkbook={handleUploadMasterWorkbook}
              onUploadFile={handleUploadFile}
              onRemoveFile={handleRemoveFile}
              onReassignKind={handleReassignKind}
              onOpenMapper={(meta) => setMapperTarget(meta)}
              onGoToDashboard={hasAnyData ? () => setActiveView('overview') : undefined}
              hasAnyData={hasAnyData}
              hasPoTransportFields={hasPoTransportFields}
              uploadError={uploadError}
              userEmail={currentUser?.email || null}
              onSignIn={handleSignIn}
              onOpenAccount={() => {
                setShowAccountModal(true);
                fetchAccountDetails(currentUser);
              }}
            />
          ) : (
            <>
              <FilterBar
                filters={filters}
                options={filterOptions}
                onChange={setFilters}
                onReset={() => setFilters(INITIAL_FILTERS)}
                recordSummary={recordSummary}
              />

              {activeView === 'overview' && (
                <div className="space-y-6">
                  <KPIGrid
                    kpis={kpis}
                    thresholds={thresholds}
                    hasPO={Boolean(poFile)}
                    hasInventory={Boolean(inventoryFile)}
                    hasShipments={Boolean(shipmentFile)}
                  />

                  <ChartsSection
                    monthlyTrends={monthlyTrends}
                    supplierMetrics={supplierMetrics}
                    transportMetrics={transportMetrics}
                    inventoryByCategory={inventoryByCategory}
                    inventoryByWarehouse={inventoryByWarehouse}
                    delayReasons={delayReasons}
                    monthlyDelays={monthlyDelays}
                    thresholds={thresholds}
                    hasPO={Boolean(poFile)}
                    hasInventory={Boolean(inventoryFile)}
                    onNavigateToUpload={() => setActiveView('upload')}
                  />

                  <InsightsStoryDesk
                    insights={insights}
                    topActions={topActions}
                    filters={filters}
                    kpis={kpis}
                    pos={filteredPOs}
                    suppliers={supplierMetrics}
                    invAlerts={inventoryAlerts}
                    hasPO={Boolean(poFile)}
                  />

                  <AlertsPanel
                    inventoryAlerts={inventoryAlerts}
                    supplierMetrics={supplierMetrics}
                    thresholds={thresholds}
                    onThresholdsChange={setThresholds}
                    hasPO={Boolean(poFile)}
                    hasInventory={Boolean(inventoryFile)}
                    compact
                  />
                </div>
              )}

              {activeView === 'insights' && (
                <InsightsStoryDesk
                  insights={insights}
                  topActions={topActions}
                  filters={filters}
                  kpis={kpis}
                  pos={filteredPOs}
                  suppliers={supplierMetrics}
                  invAlerts={inventoryAlerts}
                  hasPO={Boolean(poFile)}
                />
              )}

              {activeView === 'alerts' && (
                <AlertsPanel
                  inventoryAlerts={inventoryAlerts}
                  supplierMetrics={supplierMetrics}
                  thresholds={thresholds}
                  onThresholdsChange={setThresholds}
                  hasPO={Boolean(poFile)}
                  hasInventory={Boolean(inventoryFile)}
                />
              )}

              {activeView === 'explorer' && (
                <DataExplorer
                  pos={filteredPOs}
                  inv={filteredInv}
                  ships={filteredShips}
                  other={filteredOther}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Column Mapper Modal */}
      {mapperTarget && (
        <ColumnMapperModal
          meta={mapperTarget}
          onClose={() => setMapperTarget(null)}
          onSave={handleSaveMapping}
        />
      )}

      {/* Export Modal */}
      {showExportModal && (
        <ExportModal
          onClose={() => setShowExportModal(false)}
          filters={filters}
          thresholds={thresholds}
          kpis={kpis}
          pos={filteredPOs}
          inv={filteredInv}
          ships={filteredShips}
          other={filteredOther}
          suppliers={supplierMetrics}
          topActions={topActions}
          insights={insights}
          invAlerts={inventoryAlerts}
          hasPO={Boolean(poFile)}
        />
      )}

      {/* Account Details Modal */}
      {showAccountModal && currentUser && (
        <AccountDetailsModal
          onClose={() => setShowAccountModal(false)}
          account={accountDetails}
          fallbackName={currentUser.displayName || ''}
          fallbackEmail={currentUser.email || ''}
          fallbackUid={currentUser.uid}
          fallbackPicture={currentUser.photoURL || ''}
          isLoading={isLoadingAccount}
          onRefresh={() => fetchAccountDetails(currentUser)}
          onSignOut={handleSignOut}
        />
      )}
    </div>
  );
}
