import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { datasets, users } from './schema.ts';

export async function getOrCreateUser(uid: string, email: string) {
  try {
    const result = await db
      .insert(users)
      .values({ uid, email })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Unable to synchronize workspace profile.', { cause: error });
  }
}

export async function getUserDatasets(userId: number) {
  try {
    return await db
      .select()
      .from(datasets)
      .where(eq(datasets.userId, userId))
      .orderBy(desc(datasets.updatedAt));
  } catch (error) {
    console.error('Database query failed in getUserDatasets:', error);
    throw new Error('Unable to load saved datasets.', { cause: error });
  }
}

export async function getUserDatasetSummaries(userId: number) {
  try {
    return await db
      .select({
        id: datasets.id,
        clientKey: datasets.clientKey,
        kind: datasets.kind,
        fileName: datasets.fileName,
        sheetName: datasets.sheetName,
        rowCount: datasets.rowCount,
        updatedAt: datasets.updatedAt,
      })
      .from(datasets)
      .where(eq(datasets.userId, userId))
      .orderBy(desc(datasets.updatedAt));
  } catch (error) {
    console.error('Database query failed in getUserDatasetSummaries:', error);
    throw new Error('Unable to load account dataset summaries.', { cause: error });
  }
}

export interface SaveDatasetInput {
  userId: number;
  clientKey: string;
  kind: string;
  fileName: string;
  sheetName: string;
  availableSheets: string[];
  headers: string[];
  mapping: Record<string, string>;
  rawRows: Record<string, unknown>[];
  rowCount: number;
}

export async function upsertUserDataset(input: SaveDatasetInput) {
  try {
    // For single-slot kinds (purchase_orders, inventory, shipments), replace existing slot for this workspace
    if (input.kind !== 'other') {
      await db
        .delete(datasets)
        .where(and(eq(datasets.userId, input.userId), eq(datasets.kind, input.kind)));
    } else {
      await db
        .delete(datasets)
        .where(and(eq(datasets.userId, input.userId), eq(datasets.clientKey, input.clientKey)));
    }

    const inserted = await db
      .insert(datasets)
      .values({
        userId: input.userId,
        clientKey: input.clientKey,
        kind: input.kind,
        fileName: input.fileName,
        sheetName: input.sheetName,
        availableSheets: input.availableSheets,
        headers: input.headers,
        mapping: input.mapping,
        rawRows: input.rawRows,
        rowCount: input.rowCount,
        updatedAt: new Date(),
      })
      .returning();

    return inserted[0];
  } catch (error) {
    console.error('Database query failed in upsertUserDataset:', error);
    throw new Error('Unable to save dataset to workspace.', { cause: error });
  }
}

export async function deleteUserDataset(
  userId: number,
  kind: string,
  clientKey?: string
) {
  try {
    if (clientKey) {
      await db
        .delete(datasets)
        .where(and(eq(datasets.userId, userId), eq(datasets.clientKey, clientKey)));
    } else {
      await db
        .delete(datasets)
        .where(and(eq(datasets.userId, userId), eq(datasets.kind, kind)));
    }
  } catch (error) {
    console.error('Database query failed in deleteUserDataset:', error);
    throw new Error('Unable to remove dataset.', { cause: error });
  }
}
