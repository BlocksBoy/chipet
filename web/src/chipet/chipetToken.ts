/**
 * $CHIPET 游戏币：进阶消费用它支付，花掉即销毁。
 * 发币前用演示余额跑通；配置 VITE_CHIPET_TOKEN 后，主网连钱包改走链上转账到销毁地址。
 * 线友位、限定蛋次数仍记在 bem 权益里，支付币种换成 CHIPET。
 */
import { parseUnits, type Address, type PublicClient } from 'viem';
import { erc20Abi } from '@tapearena/chain';
import { both, tr, txt, type Txt } from '../i18n.ts';
import { bem, BOND_SLOTS_MAX } from './bem.ts';

export const CHIPET_TICKER = 'CHIPET';
export const CHIPET_DECIMALS = 18;
/** 销毁地址。发币后商店把 CHIPET 转到这里。 */
export const CHIPET_BURN = '0x000000000000000000000000000000000000dEaD' as Address;
export const CHIPET_FAUCET = 200;
/** 持有达到这个数量，商店显示「持芯人」。折扣等链上余额可读后再加。 */
export const CHIPET_HOLDER_MIN = 1000;
export const TAPELAUNCH_URL = 'https://tapelaunch.ai/';

/** 交易税分配，发币时锁定。 */
export const TAX_SPLIT = { prize: 40, buyback: 30, creator: 30 } as const;

export type ChipetSku = 'egg_fancy' | 'energy' | 'fish5' | 'bond_slot' | 'walk_pass' | 'train_ranked';

export interface ChipetSkuInfo {
  id: ChipetSku;
  price: number;
  title: Txt;
  desc: Txt;
  fish?: number;
}

export const CHIPET_SKUS: Record<ChipetSku, ChipetSkuInfo> = {
  egg_fancy: {
    id: 'egg_fancy',
    price: 80,
    title: both('限定彩蛋', 'Premium egg'),
    desc: both('保底珍奇，限定概率更高。支付的 CHIPET 销毁。免费普通蛋永远能敲。', 'Guaranteed Fancy, higher Exclusive odds. Spent CHIPET is burned. Free normal eggs stay free.'),
  },
  energy: {
    id: 'energy',
    price: 20,
    title: both('能量快充', 'Energy refill'),
    desc: both('无视喂食冷却，一次把能量回满。', 'Skip the feed cooldown and refill energy to full once.'),
  },
  fish5: {
    id: 'fish5',
    price: 30,
    fish: 5,
    title: both('鱼干礼包 ×5', 'Fish pack ×5'),
    desc: both('直接补 5 条小鱼干。', 'Get 5 fish treats now.'),
  },
  bond_slot: {
    id: 'bond_slot',
    price: 50,
    title: both('扩线友位 +1', 'Extra bond slot'),
    desc: both('线友上限 +1，最多扩到 5。基础 3 个永远免费。', '+1 wire-pal slot, up to 5. The base 3 slots stay free.'),
  },
  walk_pass: {
    id: 'walk_pass',
    price: 15,
    title: both('遛猫夜场', 'Night walk pass'),
    desc: both('当天遛猫鱼干翻倍，最多 8 条。免费闲逛一直开放。', 'Double fish treats from walks today, up to 8. Free strolls stay open.'),
  },
  train_ranked: {
    id: 'train_ranked',
    price: 10,
    title: both('训练场进阶场', 'Ranked bout'),
    desc: both('这一场胜利经验 ×1.5，并计入日榜候选。常规对战仍免费。', 'Win XP ×1.5 and a daily-board slot. Regular battles stay free.'),
  },
};

export const CHIPET_SKU_LIST = Object.values(CHIPET_SKUS);

export function chipetTokenAddress(): Address | null {
  const raw = String(import.meta.env.VITE_CHIPET_TOKEN ?? '').trim();
  return /^0x[0-9a-fA-F]{40}$/.test(raw) ? (raw as Address) : null;
}

export function chipetLive(): boolean {
  return chipetTokenAddress() !== null;
}

export function chipetAmount(units: number): bigint {
  return parseUnits(String(units), CHIPET_DECIMALS);
}

interface TokenState {
  demoBal: number;
  burned: number;
  faucetDay: string;
  walkPassDay: string;
  migratedBem: boolean;
  log: { at: number; sku: ChipetSku; price: number; via: 'demo' | 'chain'; note?: string }[];
}

const LEGACY_KEY = 'chipet.token.v1';

function DAY() {
  return new Date().toISOString().slice(0, 10);
}

let mem: TokenState | null = null;
let rev = 0;
const subs = new Set<() => void>();

function empty(): TokenState {
  return { demoBal: 0, burned: 0, faucetDay: '', walkPassDay: '', migratedBem: false, log: [] };
}

function normalize(raw: Partial<TokenState>): TokenState {
  return {
    demoBal: Math.max(0, Number(raw.demoBal) || 0),
    burned: Math.max(0, Number(raw.burned) || 0),
    faucetDay: typeof raw.faucetDay === 'string' ? raw.faucetDay : '',
    walkPassDay: typeof raw.walkPassDay === 'string' ? raw.walkPassDay : '',
    migratedBem: Boolean(raw.migratedBem),
    log: Array.isArray(raw.log) ? raw.log.slice(0, 40) : [],
  };
}

function load(): TokenState {
  if (mem) return mem;
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    if (raw) {
      mem = normalize(JSON.parse(raw) as Partial<TokenState>);
      return mem;
    }
  } catch { /* ignore */ }
  mem = empty();
  return mem;
}

function save(s: TokenState, opts?: { push?: boolean }) {
  mem = { ...s, log: s.log.slice(0, 40) };
  try { localStorage.setItem(LEGACY_KEY, JSON.stringify(mem)); } catch { /* 满了就不存 */ }
  rev += 1;
  subs.forEach((fn) => fn());
  if (opts?.push === false) return;
  void import('./cloudSync.ts').then(({ cloudSync }) => cloudSync.scheduleTokenPush());
}

export function subscribeChipetToken(fn: () => void) {
  subs.add(fn);
  return () => { subs.delete(fn); };
}

export function getChipetTokenRev() {
  return rev;
}

export const chipetToken = {
  state(): TokenState {
    return load();
  },
  demoBal(): number {
    return load().demoBal;
  },
  burned(): number {
    return load().burned;
  },
  hasWalkPass(): boolean {
    return load().walkPassDay === DAY();
  },
  canFaucet(): boolean {
    return !chipetLive() && load().faucetDay !== DAY();
  },
  /** 旧演示 BEM 按 1:10 兑成演示 CHIPET，只做一次。线友位和蛋次数留在原账户。 */
  migrateBemOnce() {
    const s = load();
    if (s.migratedBem) return;
    const old = bem.demoBal();
    s.migratedBem = true;
    if (old > 0) s.demoBal += old * 10;
    bem.clearDemoBal();
    save(s);
  },
  faucet(): number {
    if (chipetLive()) throw new Error(tr('代币已上线，请用钱包里的 CHIPET', 'The token is live. Use CHIPET in your wallet'));
    const s = load();
    if (s.faucetDay === DAY()) throw new Error(tr('今天的演示 CHIPET 已经领过了', "You already claimed today's demo CHIPET"));
    s.demoBal += CHIPET_FAUCET;
    s.faucetDay = DAY();
    save(s);
    return s.demoBal;
  },
  canAfford(sku: ChipetSku): boolean {
    return load().demoBal >= CHIPET_SKUS[sku].price;
  },
  spendDemo(sku: ChipetSku): TokenState {
    const info = CHIPET_SKUS[sku];
    const s = load();
    if (s.demoBal < info.price) {
      throw new Error(tr(`CHIPET 不够，还差 ${info.price - s.demoBal}`, `Not enough CHIPET — need ${info.price - s.demoBal} more`));
    }
    if (sku === 'bond_slot' && bem.bondSlots() >= BOND_SLOTS_MAX) {
      throw new Error(tr('线友位已经扩到上限了', 'Bond slots are already at the max'));
    }
    if (sku === 'walk_pass' && s.walkPassDay === DAY()) {
      throw new Error(tr('今天的夜场已经开过了', "Today's night pass is already active"));
    }
    s.demoBal -= info.price;
    s.burned += info.price;
    if (sku === 'walk_pass') s.walkPassDay = DAY();
    s.log.unshift({ at: Date.now(), sku, price: info.price, via: 'demo', note: txt(info.title) });
    save(s);
    return s;
  },
  recordChainBurn(sku: ChipetSku): TokenState {
    const info = CHIPET_SKUS[sku];
    const s = load();
    if (sku === 'bond_slot' && bem.bondSlots() >= BOND_SLOTS_MAX) {
      throw new Error(tr('线友位已经扩到上限了', 'Bond slots are already at the max'));
    }
    if (sku === 'walk_pass') s.walkPassDay = DAY();
    s.burned += info.price;
    s.log.unshift({ at: Date.now(), sku, price: info.price, via: 'chain', note: txt(info.title) });
    save(s);
    return s;
  },
  exportForCloud() {
    const s = load();
    const hasLocal = s.demoBal > 0 || s.burned > 0 || s.faucetDay !== '' || s.walkPassDay !== '' || s.migratedBem || s.log.length > 0;
    return { hasLocal, state: { ...s, log: s.log } };
  },
  applyCloud(p: Partial<TokenState>) {
    save(normalize(p), { push: false });
  },
  async readBalance(pub: PublicClient, account: Address): Promise<bigint> {
    const token = chipetTokenAddress();
    if (!token) return 0n;
    return pub.readContract({ address: token, abi: erc20Abi, functionName: 'balanceOf', args: [account] });
  },
};
