import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { AlertThresholds, DatasetKind, UploadedFileMeta } from '../types/supplyChain';
import { db, handleFirestoreError, OperationType } from './firebase';

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const VALID_KINDS: ReadonlySet<DatasetKind> = new Set([
  'purchase_orders',
  'inventory',
  'shipments',
  'other',
]);

function clampId(rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned && VALID_ID_REGEX.test(cleaned) ? cleaned : 'default';
}

function clampString(val: string | null | undefined, maxLen: number): string {
  return (val ?? '').trim().slice(0, maxLen);
}

function safeHttpsPhotoUrl(url: string | null | undefined): string {
  if (!url) return '';
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:') {
      return url.slice(0, 512);
    }
  } catch {
    // Ignore invalid URL
  }
  return '';
}

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value * 100) / 100));
}

function clampRowCount(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(10000000, Math.max(0, Math.floor(value)));
}

export async function ensureUserProfile(user: User): Promise<void> {
  if (!user.emailVerified) return;
  const uid = clampId(user.uid);
  const profilePath = `users/${uid}`;
  const profileRef = doc(db, 'users', uid);

  const email = clampString(user.email, 254);
  const displayName = clampString(user.displayName, 120);
  const photoUrl = safeHttpsPhotoUrl(user.photoURL);

  let snap;
  try {
    snap = await getDoc(profileRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  if (!snap.exists()) {
    try {
      await setDoc(profileRef, {
        uid,
        email,
        displayName,
        photoUrl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, profilePath);
    }
    return;
  }

  const existingData = snap.data();
  if (
    existingData?.email === email &&
    existingData?.displayName === displayName &&
    existingData?.photoUrl === photoUrl
  ) {
    return;
  }

  try {
    await updateDoc(profileRef, {
      email,
      displayName,
      photoUrl,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, profilePath);
  }
}

export function subscribeAlertPreferences(
  uid: string,
  onUpdate: (thresholds: AlertThresholds) => void
): () => void {
  const safeUid = clampId(uid);
  const prefPath = `users/${safeUid}/preferences/alerts`;
  const prefRef = doc(db, 'users', safeUid, 'preferences', 'alerts');

  return onSnapshot(
    prefRef,
    (snapshot) => {
      if (!snapshot.exists()) return;
      const data = snapshot.data();
      if (
        typeof data.minOtifPct === 'number' &&
        typeof data.minOnTimePct === 'number' &&
        typeof data.maxDefectPct === 'number'
      ) {
        onUpdate({
          minOtifPct: clampPct(data.minOtifPct),
          minOnTimePct: clampPct(data.minOnTimePct),
          maxDefectPct: clampPct(data.maxDefectPct),
        });
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, prefPath);
    }
  );
}

export async function saveAlertPreferences(
  user: User,
  thresholds: AlertThresholds
): Promise<void> {
  if (!user.emailVerified) return;
  const safeUid = clampId(user.uid);
  const prefPath = `users/${safeUid}/preferences/alerts`;
  const prefRef = doc(db, 'users', safeUid, 'preferences', 'alerts');

  const minOtifPct = clampPct(thresholds.minOtifPct);
  const minOnTimePct = clampPct(thresholds.minOnTimePct);
  const maxDefectPct = clampPct(thresholds.maxDefectPct);

  let snap;
  try {
    snap = await getDoc(prefRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, prefPath);
  }

  if (!snap.exists()) {
    try {
      await setDoc(prefRef, {
        ownerId: safeUid,
        minOtifPct,
        minOnTimePct,
        maxDefectPct,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, prefPath);
    }
    return;
  }

  const existingData = snap.data();
  if (
    existingData?.minOtifPct === minOtifPct &&
    existingData?.minOnTimePct === minOnTimePct &&
    existingData?.maxDefectPct === maxDefectPct
  ) {
    return;
  }

  try {
    await updateDoc(prefRef, {
      minOtifPct,
      minOnTimePct,
      maxDefectPct,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, prefPath);
  }
}

export async function syncDatasetSummaryToFirestore(
  user: User,
  meta: UploadedFileMeta
): Promise<void> {
  if (!user.emailVerified) return;
  const safeUid = clampId(user.uid);
  const clientKey = clampId(meta.id);
  const kind: DatasetKind = VALID_KINDS.has(meta.kind) ? meta.kind : 'other';
  const fileName = clampString(meta.fileName, 255) || 'workbook.xlsx';
  const sheetName = clampString(meta.sheetName, 128) || 'Sheet1';
  const rowCount = clampRowCount(meta.rowCount);

  const docPath = `users/${safeUid}/datasets/${clientKey}`;
  const docRef = doc(db, 'users', safeUid, 'datasets', clientKey);

  let snap;
  try {
    snap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  if (!snap.exists()) {
    try {
      await setDoc(docRef, {
        ownerId: safeUid,
        clientKey,
        kind,
        fileName,
        sheetName,
        rowCount,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
    return;
  }

  const existingData = snap.data();
  if (
    existingData?.kind === kind &&
    existingData?.fileName === fileName &&
    existingData?.sheetName === sheetName &&
    existingData?.rowCount === rowCount
  ) {
    return;
  }

  try {
    await updateDoc(docRef, {
      kind,
      fileName,
      sheetName,
      rowCount,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteDatasetSummaryFromFirestore(
  user: User,
  clientKeyRaw: string
): Promise<void> {
  if (!user.emailVerified) return;
  const safeUid = clampId(user.uid);
  const clientKey = clampId(clientKeyRaw);
  const docPath = `users/${safeUid}/datasets/${clientKey}`;
  const docRef = doc(db, 'users', safeUid, 'datasets', clientKey);

  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function fetchFirestoreDatasetSummaries(uid: string): Promise<
  Array<{
    clientKey: string;
    kind: string;
    fileName: string;
    sheetName: string;
    rowCount: number;
  }>
> {
  const safeUid = clampId(uid);
  const collectionPath = `users/${safeUid}/datasets`;
  try {
    const q = query(
      collection(db, collectionPath),
      where('ownerId', '==', safeUid),
      limit(50)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => {
      const data = d.data();
      return {
        clientKey: String(data.clientKey || d.id),
        kind: String(data.kind || 'other'),
        fileName: String(data.fileName || ''),
        sheetName: String(data.sheetName || ''),
        rowCount: Number(data.rowCount || 0),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionPath);
  }
}
