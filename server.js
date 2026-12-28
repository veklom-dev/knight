import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  blindSensitiveTokens,
  canonicalJsonRfc8785,
  computeMerkleRootHex,
  sha256Hex,
} from '../veklom-core-crypto-bridge/veklom-core-crypto-bridge/dist/src/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 9200;
const KNIGHT_PROFILE = process.env.KNIGHT_PROFILE === 'web3' ? 'web3' : 'core';
const distDir = path.join(__dirname, 'dist');
const dataDir = path.join(__dirname, 'data');
const ledgerPath = path.join(dataDir, 'audit-ledger.json');
const GENESIS_HASH = '0'.repeat(64);

app.use(express.json({ limit: '1mb' }));

function readLedger() {
  if (!fs.existsSync(ledgerPath)) {
    return [];
  }
  const raw = fs.readFileSync(ledgerPath, 'utf8');
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error('Audit ledger file is corrupted (expected JSON array).');
  }
  return parsed;
}

function writeLedger(entries) {
  fs.mkdirSync(dataDir, { recursive: true });
  const tmpPath = `${ledgerPath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(entries, null, 2), 'utf8');
  fs.renameSync(tmpPath, ledgerPath);
}

function verifyLedgerChain(entries) {
  let prevHash = GENESIS_HASH;
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    if (entry.prevHash !== prevHash) {
      return { verified: false, brokenAtIndex: i, reason: 'prevHash mismatch' };
    }
    const recomputed = sha256Hex(
      canonicalJsonRfc8785({
        seq: entry.seq,
        prevHash: entry.prevHash,
        recordedAt: entry.recordedAt,
        payload: entry.payload,
      })
    );
    if (entry.entryHash !== recomputed) {
      return { verified: false, brokenAtIndex: i, reason: 'entryHash mismatch' };
    }
    prevHash = entry.entryHash;
  }
  const merkleRoot =
    entries.length > 0
      ? computeMerkleRootHex(entries.map((e) => e.entryHash))
      : GENESIS_HASH;
  return { verified: true, count: entries.length, merkleRoot };
}

app.get('/api/health', (_req, res) => {
  try {
    const entries = readLedger();
    const check = verifyLedgerChain(entries);
    res.json({
      status: check.verified ? 'ok' : 'degraded',
      profile: KNIGHT_PROFILE,
      ledgerCount: entries.length,
      merkleRoot: check.merkleRoot ?? null,
      chainVerified: check.verified,
    });
  } catch (err) {
    res.status(500).json({ status: 'error', error: err.message });
  }
});

app.get('/api/ledger', (_req, res) => {
  try {
    const entries = readLedger();
    const check = verifyLedgerChain(entries);
    res.json({
      entries,
      count: entries.length,
      merkleRoot: check.merkleRoot ?? null,
      verified: check.verified,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/ledger/verify', (_req, res) => {
  try {
    const entries = readLedger();
    const result = verifyLedgerChain(entries);
    res.status(result.verified ? 200 : 409).json(result);
  } catch (err) {
    res.status(500).json({ verified: false, error: err.message });
  }
});

app.post('/api/ledger/record', (req, res) => {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      res.status(400).json({ error: 'Request body must be a JSON object.' });
      return;
    }

    const entries = readLedger();
    const currentCheck = verifyLedgerChain(entries);
    if (!currentCheck.verified) {
      res.status(423).json({
        error: 'Audit ledger integrity check failed; writes are locked.',
        detail: currentCheck,
      });
      return;
    }

    const seq = entries.length + 1;
    const prevHash = entries.length > 0 ? entries[entries.length - 1].entryHash : GENESIS_HASH;
    const recordedAt = new Date().toISOString();
    const payload = blindSensitiveTokens(body);

    const entryHash = sha256Hex(
      canonicalJsonRfc8785({
        seq,
        prevHash,
        recordedAt,
        payload,
      })
    );

    const entry = {
      seq,
      prevHash,
      recordedAt,
      payload,
      entryHash,
    };

    entries.push(entry);
    writeLedger(entries);

    const merkleRoot = computeMerkleRootHex(entries.map((e) => e.entryHash));
    res.status(201).json({
      entry,
      merkleRoot,
      verified: true,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.use(express.static(distDir));

app.get('*', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});
