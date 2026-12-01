#!/usr/bin/env node
/**
 * VentVelo <-> B.A.P. ("fix" / orders.bap.lv) 24-hour catalog sync script.
 *
 * Supports two official sync modes from B.A.P.:
 *   1. BAO XML API (`https://orders.bap.lv:8448/api/q`) using BAO_CUSTNO + BAO_APIKEY
 *      - Queries up to 100 BAO codes per request (limit: 100/query, 10,000/day).
 *      - Updates retail price (+21% VAT -> rounded EUR), customer price, and stock availability.
 *   2. Nightly `bap_2.txt` feed (local file path, HTTP/HTTPS URL, or pre-downloaded FTP/SFTP file)
 *      - Updates prices & stock of all existing BAO entries.
 *      - Marks items absent from the latest file as out of stock (inStockCount: 0).
 *      - Automatically classifies and adds newly appearing `01-*` bicycles/scooters.
 *
 * Usage:
 *   node scripts/sync-bap.mjs --file=path/to/bap_2.txt
 *   node scripts/sync-bap.mjs --mode=api
 *   node scripts/sync-bap.mjs                 (auto-detects env vars / args)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildBapEntry,
  calcRetailEurWithVat,
  parseBap2Text,
  parseBaoQueryResponseXml,
} from './bapParser.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CATALOG_PATH = path.join(ROOT_DIR, 'src', 'data', 'bapCatalog.json');
const BAO_QUERY_URL = process.env.BAO_API_URL || 'https://orders.bap.lv:8448/api/q';
const BAO_BATCH_SIZE = 100; // query_help.txt: limit of items per query - 100

function parseArgs(argv) {
  const args = {};
  for (const raw of argv.slice(2)) {
    if (raw.startsWith('--')) {
      const eq = raw.indexOf('=');
      if (eq === -1) args[raw.slice(2)] = true;
      else args[raw.slice(2, eq)] = raw.slice(eq + 1);
    }
  }
  return args;
}

function escapeXml(val) {
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildBaoQueryXml(custno, apikey, codes) {
  const itemsXml = codes
    .map((code) => `  <item>\n    <code>${escapeXml(code)}</code>\n    <amount>1</amount>\n  </item>`)
    .join('\n');

  return `<?xml version="1.0" encoding="utf-8"?>\n<XML_BAO_API>\n<auth>\n  <custno>${escapeXml(custno)}</custno>\n  <apikey>${escapeXml(apikey)}</apikey>\n</auth>\n<qrows>\n${itemsXml}\n</qrows>\n</XML_BAO_API>\n`;
}

async function syncFromBap2Text(text, existingCatalog, nowIso) {
  const rows = parseBap2Text(text);
  if (rows.length === 0) {
    throw new Error('Parsed 0 bicycle rows from bap_2.txt; aborting to protect catalog.');
  }

  const existingByCode = new Map(existingCatalog.map((e) => [e.baoCode, e]));
  const seenCodes = new Set();
  const nextCatalog = [];

  let added = 0;
  let updated = 0;

  for (const fields of rows) {
    const code = fields[0];
    seenCodes.add(code);
    const prev = existingByCode.get(code) || null;
    const entry = buildBapEntry(fields, prev, nowIso);
    if (!prev) {
      added++;
    } else if (
      prev.priceEur !== entry.priceEur ||
      prev.inStockCount !== entry.inStockCount ||
      prev.retPriceNoVat !== entry.retPriceNoVat
    ) {
      updated++;
    }
    nextCatalog.push(entry);
  }

  // Keep previously known entries that disappeared from today's drop as 0-stock so they hide cleanly
  // without losing enriched images/specs if they return later.
  let markedZero = 0;
  for (const prev of existingCatalog) {
    if (!seenCodes.has(prev.baoCode)) {
      if (prev.inStockCount !== 0) markedZero++;
      nextCatalog.push({
        ...prev,
        inStockCount: 0,
        availRaw: '0',
        lastSyncedAt: nowIso,
      });
    }
  }

  return {
    catalog: nextCatalog,
    stats: { mode: 'bap2_file', totalRows: rows.length, added, updated, markedZero },
  };
}

async function syncFromBaoApi(custno, apikey, existingCatalog, nowIso) {
  const codes = existingCatalog.map((e) => e.baoCode);
  if (codes.length === 0) {
    throw new Error('bapCatalog.json is empty — import initial bap_2.txt before running API sync.');
  }

  const apiResults = new Map();
  for (let i = 0; i < codes.length; i += BAO_BATCH_SIZE) {
    const batch = codes.slice(i, i + BAO_BATCH_SIZE);
    const xmlBody = buildBaoQueryXml(custno, apikey, batch);

    const res = await fetch(BAO_QUERY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        Accept: 'application/xml, text/xml, text/plain',
      },
      body: xmlBody,
    });

    const respText = await res.text();
    if (!res.ok) {
      throw new Error(`BAO API HTTP ${res.status}: ${respText.slice(0, 200)}`);
    }

    const batchMap = parseBaoQueryResponseXml(respText);
    for (const [k, v] of batchMap.entries()) {
      apiResults.set(k, v);
    }
  }

  let updated = 0;
  let notFound = 0;

  const nextCatalog = existingCatalog.map((entry) => {
    const res = apiResults.get(entry.baoCode);
    if (!res) return entry;

    if (res.notFound) {
      notFound++;
      if (entry.inStockCount !== 0) updated++;
      return {
        ...entry,
        inStockCount: 0,
        availRaw: '0',
        lastSyncedAt: nowIso,
      };
    }

    const retPriceNoVat = res.retPriceNoVat ?? entry.retPriceNoVat;
    const custPriceNoVat = res.custPriceNoVat ?? entry.custPriceNoVat;
    const priceEur = calcRetailEurWithVat(retPriceNoVat) || entry.priceEur;
    const inStockCount = res.totalAvail;
    const availRaw = res.availRaw;

    if (
      priceEur !== entry.priceEur ||
      inStockCount !== entry.inStockCount ||
      retPriceNoVat !== entry.retPriceNoVat
    ) {
      updated++;
    }

    return {
      ...entry,
      retPriceNoVat,
      custPriceNoVat,
      priceEur,
      inStockCount,
      availRaw,
      lastSyncedAt: nowIso,
    };
  });

  return {
    catalog: nextCatalog,
    stats: {
      mode: 'bao_api',
      queried: codes.length,
      batches: Math.ceil(codes.length / BAO_BATCH_SIZE),
      updated,
      notFound,
    },
  };
}

function catalogsEqualIgnoringTimestamp(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const x = { ...a[i], lastSyncedAt: '' };
    const y = { ...b[i], lastSyncedAt: '' };
    if (JSON.stringify(x) !== JSON.stringify(y)) return false;
  }
  return true;
}

async function main() {
  const args = parseArgs(process.argv);
  const nowIso = new Date().toISOString();
  const dryRun = Boolean(args['dry-run']);

  let existingCatalog = [];
  if (fs.existsSync(CATALOG_PATH)) {
    existingCatalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
  }

  const fileArg = args.file || process.env.BAP_FEED_FILE;
  const feedUrl = args.url || process.env.BAP_FEED_URL;
  const custno = process.env.BAO_CUSTNO;
  const apikey = process.env.BAO_APIKEY;
  const mode = args.mode || (fileArg || feedUrl ? 'file' : custno && apikey ? 'api' : null);

  if (!mode) {
    console.log(
      'No BAO sync source configured (need --file=path/to/bap_2.txt, BAP_FEED_URL, or BAO_CUSTNO + BAO_APIKEY). Skipping sync.'
    );
    process.exit(0);
  }

  let result;
  if (mode === 'file') {
    let text;
    if (fileArg) {
      text = fs.readFileSync(path.resolve(fileArg), 'utf8');
    } else if (feedUrl) {
      const headers = {};
      if (process.env.BAP_FEED_AUTH) headers.Authorization = process.env.BAP_FEED_AUTH;
      const res = await fetch(feedUrl, { headers });
      if (!res.ok) throw new Error(`Failed to fetch BAP_FEED_URL (${res.status})`);
      text = await res.text();
    } else {
      throw new Error('File sync mode selected, but neither --file nor BAP_FEED_URL is set.');
    }
    result = await syncFromBap2Text(text, existingCatalog, nowIso);
  } else if (mode === 'api') {
    if (!custno || !apikey) {
      throw new Error('API sync mode requires BAO_CUSTNO and BAO_APIKEY environment variables.');
    }
    result = await syncFromBaoApi(custno, apikey, existingCatalog, nowIso);
  } else {
    throw new Error(`Unknown sync mode: ${mode}`);
  }

  const unchanged = catalogsEqualIgnoringTimestamp(existingCatalog, result.catalog);
  console.log('Sync summary:', JSON.stringify(result.stats));

  if (dryRun) {
    console.log('Dry run enabled — not writing bapCatalog.json.');
    return;
  }

  if (unchanged && existingCatalog.length > 0) {
    console.log('No price, stock, or product changes detected. Leaving bapCatalog.json untouched.');
    return;
  }

  fs.mkdirSync(path.dirname(CATALOG_PATH), { recursive: true });
  fs.writeFileSync(CATALOG_PATH, JSON.stringify(result.catalog, null, 2) + '\n', 'utf8');
  console.log(`Updated ${CATALOG_PATH} (${result.catalog.length} total entries).`);
}

main().catch((err) => {
  console.error('B.A.P. sync failed:', err.message);
  process.exit(1);
});
