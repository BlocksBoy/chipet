import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { formatUnits } from 'viem';
import { CHAIN_LABEL } from '@tapearena/chain';
import {
  ArrowUpRight, Cable, Coins, Egg, Fish, Flame, Footprints, History, Sparkles, Swords, Zap,
} from 'lucide-react';
import { Skeleton } from '../components/Skeleton.tsx';
import { Button, PAGE, PageHeader, Panel, SectionTitle, Tag, cn } from '../components/ui.tsx';
import { Link, go } from '../router.tsx';
import { useApp } from '../state.tsx';
import { txt, useT } from '../i18n.ts';
import { BEM_BRIDGE_HINT, BEM_BRIDGE_URL, BOND_SLOTS_MAX, bem } from '../chipet/bem.ts';
import {
  CHIPET_FAUCET, CHIPET_SKU_LIST, CHIPET_TICKER, chipetLive, chipetToken,
  getChipetTokenRev, subscribeChipetToken, type ChipetSku,
} from '../chipet/chipetToken.ts';
import { payChipet, useChainChipet } from '../chipet/payChipet.ts';
import { localChipet } from '../chipet/store.ts';
import { social } from '../chipet/social.ts';

const SKU_ICON = {
  egg_fancy: Egg,
  energy: Zap,
  fish5: Fish,
  bond_slot: Cable,
  walk_pass: Footprints,
  train_ranked: Swords,
} as const;

export function Shop() {
  const t = useT();
  const { chainId, pub, account, connect, signer, run, notify, refreshKey } = useApp();
  const tokenRev = useSyncExternalStore(subscribeChipetToken, getChipetTokenRev, getChipetTokenRev);
  const [busy, setBusy] = useState<ChipetSku | 'faucet' | null>(null);
  const [chainBal, setChainBal] = useState<bigint | null>(null);
  const [bemBal, setBemBal] = useState<bigint | null>(null);

  useEffect(() => { chipetToken.migrateBemOnce(); }, []);

  const st = useMemo(() => chipetToken.state(), [tokenRev, refreshKey]);
  const pets = useMemo(() => localChipet.list(), [tokenRev, refreshKey]);
  const bemNet = bem.forChain(chainId);
  const chainLabel = CHAIN_LABEL[chainId] ?? String(chainId);
  const chainPay = useChainChipet(chainId, account);
  const live = chipetLive();

  useEffect(() => {
    if (!account || !live) { setChainBal(null); return; }
    let alive = true;
    chipetToken.readBalance(pub, account).then((b) => { if (alive) setChainBal(b); }).catch(() => { if (alive) setChainBal(null); });
    return () => { alive = false; };
  }, [account, live, pub, refreshKey, tokenRev]);

  useEffect(() => {
    if (!account || !bemNet) { setBemBal(null); return; }
    let alive = true;
    bem.readBalance(pub, account, chainId).then((b) => { if (alive) setBemBal(b); }).catch(() => { if (alive) setBemBal(null); });
    return () => { alive = false; };
  }, [account, bemNet, chainId, pub, refreshKey]);

  const applySku = (sku: ChipetSku) => {
    if (sku === 'egg_fancy') {
      const n = bem.grantEggCredit();
      notify('ok', t(`限定彩蛋 ×1（待敲 ${n}）· 回家园敲蛋`, `Premium egg ×1 (${n} waiting) · crack it at Home`));
      return;
    }
    if (sku === 'energy') {
      const pet = pets[0];
      if (!pet) throw new Error(t('先孵一只芯喵再快充', 'Hatch a kitty before refilling energy'));
      localChipet.refillEnergy(pet.id);
      notify('ok', t(`「${pet.name}」能量已回满`, `${pet.name}'s energy is full`));
      return;
    }
    if (sku === 'fish5') {
      const n = social.addFish(5);
      notify('ok', t(`鱼干 +5，现在有 ${n} 条`, `+5 fish treats · now ${n}`));
      return;
    }
    if (sku === 'bond_slot') {
      const cap = bem.expandBondSlot();
      notify('ok', t(`线友上限扩到 ${cap}`, `Bond slots expanded to ${cap}`));
      return;
    }
    if (sku === 'walk_pass') {
      notify('ok', t('夜场已开启，今天遛猫鱼干翻倍', 'Night pass on · walk treats are doubled today'));
      return;
    }
    notify('ok', t('进阶场在训练场开打时扣费', 'Ranked bouts charge when you start the fight'));
  };

  const buy = async (sku: ChipetSku) => {
    if (sku === 'bond_slot' && !bem.canExpandBond()) {
      notify('err', t('线友位已经扩到上限了', 'Bond slots are already at the max'));
      return;
    }
    if (sku === 'energy' && pets.length === 0) {
      notify('err', t('先孵一只芯喵再快充', 'Hatch a kitty before refilling energy'));
      return;
    }
    if (sku === 'walk_pass' && chipetToken.hasWalkPass()) {
      notify('err', t('今天的夜场已经开过了', "Today's night pass is already active"));
      return;
    }
    if (sku === 'train_ranked') {
      go('/train');
      return;
    }
    setBusy(sku);
    try {
      if (chainPay) {
        const need = CHIPET_SKU_LIST.find((s) => s.id === sku)!.price;
        const bal = chainBal ?? 0n;
        if (bal < BigInt(need) * 10n ** 18n) {
          notify('err', t('钱包里的 CHIPET 不够', 'Not enough CHIPET in the wallet'));
          return;
        }
      }
      const ok = await payChipet(sku, { chainId, account, signer, run });
      if (ok) applySku(sku);
    } catch (e) {
      notify('err', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  const claimFaucet = () => {
    setBusy('faucet');
    try {
      const bal = chipetToken.faucet();
      notify('ok', t(`领到 ${CHIPET_FAUCET} 演示 CHIPET，余额 ${bal}`, `Claimed ${CHIPET_FAUCET} demo CHIPET · balance ${bal}`));
    } catch (e) {
      notify('err', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className={cn(PAGE, 'py-8 sm:py-10')}>
      <PageHeader
        eyebrow={t('商店 · CHIPET', 'Shop · CHIPET')}
        icon={Coins}
        title={t('CHIPET 商店', 'CHIPET Shop')}
        desc={t(
          '免费能玩完整闭环。进阶消费花 CHIPET，花掉即销毁。BEM 用来跨链和以后兑换。',
          'The free loop is complete. Premium spends burn CHIPET. BEM stays for bridging and later swaps.',
        )}
        right={<Button size="sm" variant="ghost" onClick={() => go('/token')}>{t('看经济', 'Economy')}</Button>}
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Panel className="p-5">
          <div className="font-mono text-[11px] text-faint">{live ? t('演示余额', 'Demo balance') : t('演示 CHIPET', 'Demo CHIPET')}</div>
          <div className="mt-1 flex items-end gap-2">
            <span className="font-display text-3xl font-bold tabular-nums text-ink">{st.demoBal}</span>
            <span className="mb-1 font-mono text-sm text-mute">{CHIPET_TICKER}</span>
          </div>
          <p className="mt-2 text-xs text-mute">
            {live
              ? t('代币已配置。主网连钱包后，购买会把链上 CHIPET 转到销毁地址。', 'Token configured. On mainnet with a wallet, purchases send CHIPET to the burn address.')
              : t('代币尚未发行。现在用演示余额跑通消耗和销毁，每天可领一次。', 'Token not launched yet. Demo balance runs the spend-and-burn loop; claim once a day.')}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" icon={Sparkles} disabled={busy !== null || !chipetToken.canFaucet()} onClick={claimFaucet}>
              {chipetToken.canFaucet()
                ? t(`领取 ${CHIPET_FAUCET} 演示 CHIPET`, `Claim ${CHIPET_FAUCET} demo CHIPET`)
                : live ? t('已改用链上余额', 'Using on-chain balance') : t('今日已领', 'Claimed today')}
            </Button>
            <Tag tone="copper"><Flame className="size-3" />{t(`已销毁 ${st.burned}`, `Burned ${st.burned}`)}</Tag>
          </div>
        </Panel>
        <Panel className="p-5">
          <div className="font-mono text-[11px] text-faint">{t(`${chainLabel} 链上 CHIPET`, `${chainLabel} on-chain CHIPET`)}</div>
          <div className="mt-1 flex items-end gap-2">
            {live && account && chainBal === null ? (
              <Skeleton className="mb-1 h-9 w-24 rounded-lg" />
            ) : (
              <span className="font-display text-3xl font-bold tabular-nums text-ink">
                {!live || !account ? '—' : Number(formatUnits(chainBal ?? 0n, 18)).toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </span>
            )}
            <span className="mb-1 font-mono text-sm text-mute">{CHIPET_TICKER}</span>
          </div>
          <p className="mt-2 text-xs text-mute">
            {chainPay
              ? t('当前购买从钱包转出 CHIPET，并销毁。', 'Purchases transfer CHIPET from your wallet and burn it.')
              : t('发币并写入合约地址后，这里显示链上余额。', 'After launch and the contract address is set, this shows the on-chain balance.')}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Tag tone="si">{t('线友位', 'Bond slots')} {bem.bondSlots()}/{BOND_SLOTS_MAX}</Tag>
            {chipetToken.hasWalkPass() && <Tag tone="copper">{t('今日夜场', 'Night pass today')}</Tag>}
            {!account && <Button size="sm" variant="ghost" onClick={connect}>{t('连接钱包', 'Connect wallet')}</Button>}
          </div>
        </Panel>
      </div>

      <Panel className="mt-4 p-5">
        <SectionTitle icon={Coins} title={t('BEM 入口', 'BEM on-ramp')} desc={t('BEM 不再直接买商品。跨链到账后，发币完成即可换成 CHIPET。', 'BEM no longer buys items directly. After bridging, swap into CHIPET once the token is live.')} />
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          <span className="font-mono tabular-nums text-ink">
            {bemNet && account && bemBal !== null
              ? `${Number(formatUnits(bemBal, bemNet.decimals)).toLocaleString(undefined, { maximumFractionDigits: 2 })} BEM`
              : t('链上 BEM —', 'On-chain BEM —')}
          </span>
          {chainId === 196 && (
            <Button
              size="sm"
              variant="ghost"
              icon={ArrowUpRight}
              onClick={() => {
                window.open(BEM_BRIDGE_URL, '_blank', 'noopener,noreferrer');
                notify('ok', t(BEM_BRIDGE_HINT.zh, BEM_BRIDGE_HINT.en));
              }}
            >
              {t('去官网跨链', 'Bridge on the official site')}
            </Button>
          )}
        </div>
      </Panel>

      <SectionTitle className="mt-10" icon={Coins} title={t('进阶商品', 'Premium items')} desc={t('价目与玩法手册、经济页一致。进阶场在训练场开打时扣。', 'Prices match the playbook and the economy page. Ranked bouts charge when the fight starts.')} />
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {CHIPET_SKU_LIST.map((sku) => {
          const I = SKU_ICON[sku.id];
          const disabled = busy !== null
            || (sku.id === 'bond_slot' && !bem.canExpandBond())
            || (sku.id === 'energy' && pets.length === 0)
            || (sku.id === 'walk_pass' && chipetToken.hasWalkPass())
            || (!chainPay && sku.id !== 'train_ranked' && st.demoBal < sku.price);
          return (
            <Panel key={sku.id} className="flex flex-col p-5">
              <div className="flex items-start gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-copper/10 text-copper ring-1 ring-copper/20">
                  <I className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg font-bold text-ink">{txt(sku.title)}</h3>
                    <Tag tone="copper">{sku.price} {CHIPET_TICKER}</Tag>
                  </div>
                  <p className="mt-1.5 text-sm text-pretty text-mute">{txt(sku.desc)}</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button size="sm" disabled={disabled && sku.id !== 'train_ranked'} onClick={() => void buy(sku.id)}>
                  {sku.id === 'train_ranked' ? t('去训练场', 'Go to Train') : busy === sku.id ? t('处理中…', 'Working…') : t('购买并销毁', 'Buy and burn')}
                </Button>
                {sku.id === 'egg_fancy' && (
                  <Button size="sm" variant="ghost" onClick={() => go('/')}>{t('去家园敲蛋', 'Crack at Home')}</Button>
                )}
              </div>
            </Panel>
          );
        })}
      </div>

      <Panel className="mt-8 p-5">
        <SectionTitle icon={History} title={t('最近销毁', 'Recent burns')} />
        {st.log.length === 0 ? (
          <p className="mt-3 text-sm text-mute">{t('还没有花过 CHIPET。先免费玩，上头了再来。', 'No CHIPET spent yet. Play for free first.')}</p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {st.log.slice(0, 8).map((row, i) => (
              <li key={`${row.at}-${i}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line/60 pt-2 first:border-0 first:pt-0">
                <span className="font-semibold text-ink">{row.note ?? row.sku}</span>
                <span className="font-mono text-[11px] text-mute">-{row.price} {CHIPET_TICKER}</span>
                <Tag tone={row.via === 'chain' ? 'si' : 'faint'}>{row.via === 'chain' ? t('链上销毁', 'On-chain burn') : t('演示销毁', 'Demo burn')}</Tag>
                <span className="ml-auto font-mono text-[11px] text-faint">{new Date(row.at).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-xs text-mute">
          <Link to="/guide/shop" className="font-semibold text-si-dim no-underline hover:text-si">{t('玩法手册 · 免费与 CHIPET', 'Playbook · Free & CHIPET')}</Link>
        </p>
      </Panel>
    </div>
  );
}
