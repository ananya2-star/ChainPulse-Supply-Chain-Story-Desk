import express from 'express';
import * as dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  deleteUserDataset,
  getOrCreateUser,
  getUserDatasets,
  upsertUserDataset,
} from './src/db/users.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '25mb' }));

async function getWorkspaceUser() {
  return getOrCreateUser('default_workspace', 'workspace@chainpulse.local');
}

// Workspace Dataset Persistence Routes (no login required)
app.get('/api/datasets', async (_req, res) => {
  try {
    const workspace = await getWorkspaceUser();
    const rows = await getUserDatasets(workspace.id);
    res.json({ datasets: rows });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to load datasets.',
    });
  }
});

app.post('/api/datasets', async (req, res) => {
  try {
    const {
      clientKey,
      kind,
      fileName,
      sheetName,
      availableSheets,
      headers,
      mapping,
      rawRows,
      rowCount,
    } = req.body ?? {};

    if (
      typeof clientKey !== 'string' ||
      !['purchase_orders', 'inventory', 'shipments', 'other'].includes(kind) ||
      typeof fileName !== 'string' ||
      typeof sheetName !== 'string' ||
      !Array.isArray(availableSheets) ||
      !Array.isArray(headers) ||
      typeof mapping !== 'object' ||
      !Array.isArray(rawRows)
    ) {
      return res.status(400).json({ error: 'Invalid dataset payload.' });
    }

    const workspace = await getWorkspaceUser();
    const saved = await upsertUserDataset({
      userId: workspace.id,
      clientKey,
      kind,
      fileName,
      sheetName,
      availableSheets,
      headers,
      mapping,
      rawRows,
      rowCount: typeof rowCount === 'number' ? rowCount : rawRows.length,
    });

    res.json({ dataset: saved });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to save dataset.',
    });
  }
});

app.delete('/api/datasets/:kind', async (req, res) => {
  try {
    const kind = String(req.params.kind || '');
    const clientKey =
      typeof req.query.clientKey === 'string' ? req.query.clientKey : undefined;

    if (!['purchase_orders', 'inventory', 'shipments', 'other'].includes(kind)) {
      return res.status(400).json({ error: 'Invalid dataset category.' });
    }

    const workspace = await getWorkspaceUser();
    await deleteUserDataset(workspace.id, kind, clientKey);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to delete dataset.',
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ChainPulse server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
