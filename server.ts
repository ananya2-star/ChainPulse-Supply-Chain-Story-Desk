import express from 'express';
import * as dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  deleteUserDataset,
  getOrCreateUser,
  getUserDatasetSummaries,
  getUserDatasets,
  upsertUserDataset,
} from './src/db/users.ts';
import { AuthRequest, optionalAuth, requireAuth } from './src/middleware/auth.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '25mb' }));

async function resolveTargetUser(req: AuthRequest) {
  if (req.dbUser) {
    return req.dbUser;
  }
  return getOrCreateUser('default_workspace', 'workspace@chainpulse.local');
}

// Authenticated user profile & saved dataset details
app.get('/api/account', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.dbUser || !req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    const datasetSummaries = await getUserDatasetSummaries(req.dbUser.id);
    res.json({
      account: {
        uid: req.dbUser.uid,
        email: req.dbUser.email || req.user.email || '',
        name: typeof req.user.name === 'string' ? req.user.name : '',
        picture: typeof req.user.picture === 'string' ? req.user.picture : '',
        datasets: datasetSummaries,
      },
    });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to load account details.',
    });
  }
});

// Workspace Dataset Persistence Routes (supports both signed-in user and no-login guest workspace)
app.get('/api/datasets', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const workspace = await resolveTargetUser(req);
    const rows = await getUserDatasets(workspace.id);
    res.json({ datasets: rows });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to load datasets.',
    });
  }
});

app.post('/api/datasets', optionalAuth, async (req: AuthRequest, res) => {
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

    const workspace = await resolveTargetUser(req);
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

app.delete('/api/datasets/:kind', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const kind = String(req.params.kind || '');
    const clientKey =
      typeof req.query.clientKey === 'string' ? req.query.clientKey : undefined;

    if (!['purchase_orders', 'inventory', 'shipments', 'other'].includes(kind)) {
      return res.status(400).json({ error: 'Invalid dataset category.' });
    }

    const workspace = await resolveTargetUser(req);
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
