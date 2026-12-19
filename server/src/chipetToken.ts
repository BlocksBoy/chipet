/**
 * Chipet 演示 $CHIPET：按钱包同步。链上销毁不走这张表。
 */
import { getAdminDb } from './adminDb.ts';
import { normalizeAddress } from './walletUsers.ts';

export interface ChipetTokenState {
  address: string;
  demoBal: number;
  burned: number;
  faucetDay: string;
  walkPassDay: string;
  migratedBem: boolean;
  log: { at: number; sku: string; price: number; via: 'demo' | 'chain'; note?: string }[];
  updatedAt: number;
  exists: boolean;
}

function ensureTable() {
  getAdminDb().exec(`
    CREATE TABLE IF NOT EXISTS chipet_wallet_token (
      address TEXT PRIMARY KEY,
      demo_bal REAL NOT NULL DEFAULT 0,
      burned REAL NOT NULL DEFAULT 0,
      faucet_day TEXT NOT NULL DEFAULT '',
      walk_pass_day TEXT NOT NULL DEFAULT '',
      migrated_bem INTEGER NOT NULL DEFAULT 0,
      log_json TEXT NOT NULL DEFAULT '[]',
      updated_at INTEGER NOT NULL
    );
  `);
}

function parseLog(raw: string): ChipetTokenState['log'] {
  try {
    const v = JSON.parse(raw) as unknown;
    return Array.isArray(v) ? v.slice(0, 40) as ChipetTokenState['log'] : [];
  } catch {
    return [];
  }
}

export function getWalletToken(address: string): ChipetTokenState {
  ensureTable();
  const addr = normalizeAddress(address);
  if (!addr) throw new Error('invalid address');
  const row = getAdminDb().prepare(`SELECT * FROM chipet_wallet_token WHERE address = ?`).get(addr) as Record<string, unknown> | undefined;
  if (!row) {
    return {
      address: addr,
      demoBal: 0,
      burned: 0,
      faucetDay: '',
      walkPassDay: '',
      migratedBem: false,
      log: [],
      updatedAt: 0,
      exists: false,
    };
  }
  return {
    address: addr,
    demoBal: Math.max(0, Number(row.demo_bal) || 0),
    burned: Math.max(0, Number(row.burned) || 0),
    faucetDay: String(row.faucet_day ?? ''),
    walkPassDay: String(row.walk_pass_day ?? ''),
    migratedBem: Number(row.migrated_bem) === 1,
    log: parseLog(String(row.log_json ?? '[]')),
    updatedAt: Number(row.updated_at) || 0,
    exists: true,
  };
}

export function putWalletToken(input: {
  address: string;
  demoBal?: number;
  burned?: number;
  faucetDay?: string;
  walkPassDay?: string;
  migratedBem?: boolean;
  log?: ChipetTokenState['log'];
}): ChipetTokenState {
  ensureTable();
  const addr = normalizeAddress(input.address);
  if (!addr) throw new Error('invalid address');
  const prev = getWalletToken(addr);
  const now = Date.now();
  const next = {
    demoBal: Math.max(0, Number(input.demoBal ?? prev.demoBal) || 0),
    burned: Math.max(0, Number(input.burned ?? prev.burned) || 0),
    faucetDay: String(input.faucetDay ?? prev.faucetDay),
    walkPassDay: String(input.walkPassDay ?? prev.walkPassDay),
    migratedBem: input.migratedBem ?? prev.migratedBem,
    log: (input.log ?? prev.log).slice(0, 40),
  };
  getAdminDb().prepare(`
    INSERT INTO chipet_wallet_token (address, demo_bal, burned, faucet_day, walk_pass_day, migrated_bem, log_json, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(address) DO UPDATE SET
      demo_bal = excluded.demo_bal,
      burned = excluded.burned,
      faucet_day = excluded.faucet_day,
      walk_pass_day = excluded.walk_pass_day,
      migrated_bem = excluded.migrated_bem,
      log_json = excluded.log_json,
      updated_at = excluded.updated_at
  `).run(
    addr, next.demoBal, next.burned, next.faucetDay, next.walkPassDay,
    next.migratedBem ? 1 : 0, JSON.stringify(next.log), now,
  );
  return { ...getWalletToken(addr), exists: true };
}
