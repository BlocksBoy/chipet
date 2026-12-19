import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Coins, Crown, Flame, Trophy } from 'lucide-react';
import { Button, PAGE, PageHeader, Panel, SectionTitle, Tag, cn } from '../components/ui.tsx';
import { DataLoading, RankListSkeleton } from '../components/Skeleton.tsx';
import { go } from '../router.tsx';
import { txt, useT } from '../i18n.ts';
import { fetchChipetLeaderboard, type ChipetLeaderboardItemDto } from '../api.ts';
import { PetAvatar } from '../chipet/PetAvatar.tsx';
import { petSeed, type Rarity } from '../chipet/phenotype.ts';
import {
  CHIPET_HOLDER_MIN, CHIPET_SKU_LIST, CHIPET_TICKER, TAPELAUNCH_URL, TAX_SPLIT,
  chipetLive, chipetToken, getChipetTokenRev, subscribeChipetToken,
} from '../chipet/chipetToken.ts';

export function Token() {
  const t = useT();
  const rev = useSyncExternalStore(subscribeChipetToken, getChipetTokenRev, getChipetTokenRev);
  const st = useMemo(() => chipetToken.state(), [rev]);
  const [board, setBoard] = useState<ChipetLeaderboardItemDto[]>([]);
  const [boardLoading, setBoardLoading] = useState(true);
  const live = chipetLive();

  useEffect(() => {
    chipetToken.migrateBemOnce();
    void fetchChipetLeaderboard('wins', 10).then((items) => {
      if (items) setBoard(items);
      setBoardLoading(false);
    });
  }, []);

  return (
    <div className={cn(PAGE, 'py-8 sm:py-10')}>
      <PageHeader
        eyebrow={t('经济 · CHIPET', 'Economy · CHIPET')}
        icon={Coins}
        title={t('$CHIPET', '$CHIPET')}
        desc={t(
          '玩法消耗销毁游戏币，交易税回流奖池、回购和创作者。核心养成保持免费。',
          'Play spends burn the game token. Trading tax returns to the prize pool, buybacks and the creator. Core raising stays free.',
        )}
        right={<Button size="sm" onClick={() => go('/shop')}>{t('去商店', 'Shop')}</Button>}
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Panel className="p-5">
          <div className="font-mono text-[11px] text-faint">{t('我的演示余额', 'My demo balance')}</div>
          <div className="mt-1 font-display text-3xl font-bold tabular-nums">{st.demoBal}</div>
        </Panel>
        <Panel className="p-5">
          <div className="flex items-center gap-1 font-mono text-[11px] text-faint"><Flame className="size-3.5" />{t('我已销毁', 'I burned')}</div>
          <div className="mt-1 font-display text-3xl font-bold tabular-nums">{st.burned}</div>
        </Panel>
        <Panel className="p-5">
          <div className="font-mono text-[11px] text-faint">{t('发行状态', 'Launch')}</div>
          <div className="mt-2"><Tag tone={live ? 'si' : 'copper'}>{live ? t('合约已配置', 'Contract set') : t('待发行', 'Not launched')}</Tag></div>
          <p className="mt-2 text-xs text-mute">{t('发币在 TapeLaunch / IGNIX 完成，本页不代发。', 'Launch happens on TapeLaunch / IGNIX. This page does not issue the token.')}</p>
        </Panel>
      </div>

      <SectionTitle className="mt-10" icon={Coins} title={t('发币参数', 'Launch parameters')} desc={t('下列分配在发币时锁定。真正发币需要另行确认。', 'The split below is locked at launch. Issuing the token needs a separate confirmation.')} />
      <Panel className="mt-4 p-5">
        <ul className="grid gap-2 text-sm sm:grid-cols-2">
          <li>{t('名称 Chipet · 代号 CHIPET · 链 X Layer', 'Name Chipet · ticker CHIPET · chain X Layer')}</li>
          <li>{t('计价 OKB 联合曲线，毕业后进入 Uniswap 并锁定流动性', 'OKB bonding curve; graduates to Uniswap with locked liquidity')}</li>
          <li>{t(`交易税 ${TAX_SPLIT.prize}% 日榜奖池`, `Tax ${TAX_SPLIT.prize}% daily prize pool`)}</li>
          <li>{t(`交易税 ${TAX_SPLIT.buyback}% 回购销毁`, `Tax ${TAX_SPLIT.buyback}% buyback and burn`)}</li>
          <li>{t(`交易税 ${TAX_SPLIT.creator}% 创作者`, `Tax ${TAX_SPLIT.creator}% creator`)}</li>
          <li>{t(`持有 ≥ ${CHIPET_HOLDER_MIN} 显示持芯人`, `Hold ≥ ${CHIPET_HOLDER_MIN} to show the holder badge`)}</li>
        </ul>
        <div className="mt-4">
          <Button size="sm" variant="ghost" onClick={() => window.open(TAPELAUNCH_URL, '_blank', 'noopener,noreferrer')}>{t('打开 TapeLaunch', 'Open TapeLaunch')}</Button>
        </div>
      </Panel>

      <SectionTitle className="mt-10" icon={Flame} title={t('消耗价目', 'Spend prices')} />
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {CHIPET_SKU_LIST.map((sku) => (
          <div key={sku.id} className="flex items-center justify-between rounded-2xl bg-panel-2/70 px-3 py-3 text-sm">
            <span className="font-semibold text-ink">{txt(sku.title)}</span>
            <Tag tone="copper">{sku.price} {CHIPET_TICKER}</Tag>
          </div>
        ))}
      </div>

      <SectionTitle className="mt-10" icon={Trophy} title={t('日榜候选', 'Daily board')} desc={t('奖池注资后，按训练场胜场给前 10 名分奖。现在只展示候选，不发放代币。', 'Once the pool is funded, the top 10 by training wins share it. This list is candidates only; no tokens are paid yet.')} />
      <DailyBoard board={board} loading={boardLoading} />
    </div>
  );
}

function rarityOf(n: number): Rarity {
  return (Math.max(0, Math.min(2, Math.trunc(n) || 0)) as Rarity);
}

function petOf(row: ChipetLeaderboardItemDto) {
  return {
    cpu: row.cpu,
    circuitId: BigInt(row.circuitId || '0'),
    rarity: rarityOf(row.rarity),
    mood: row.mood,
  };
}

const PODIUM = [
  { place: 1, ring: 'ring-gold/50', wash: 'from-gold/25 via-panel to-panel', badge: 'bg-gold text-[#5a4208]', lift: 'sm:-translate-y-3 sm:scale-[1.04]' },
  { place: 2, ring: 'ring-copper/35', wash: 'from-copper/15 via-panel to-panel', badge: 'bg-copper text-white', lift: '' },
  { place: 3, ring: 'ring-si/30', wash: 'from-si/15 via-panel to-panel', badge: 'bg-si text-white', lift: '' },
] as const;

function DailyBoard({ board, loading }: { board: ChipetLeaderboardItemDto[]; loading: boolean }) {
  const t = useT();
  const top = Math.max(1, board[0]?.wins ?? 1);
  const podium = board.slice(0, 3);
  const rest = board.slice(3);

  if (loading) {
    return (
      <Panel className="mt-4 p-5">
        <DataLoading label={t('加载日榜…', 'Loading the board…')}>
          <RankListSkeleton rows={6} />
        </DataLoading>
      </Panel>
    );
  }

  if (board.length === 0) {
    return (
      <Panel className="mt-4 p-8 text-center">
        <Trophy className="mx-auto size-8 text-gold-dim" />
        <p className="mt-3 text-sm text-mute">{t('还没有上榜的胜场。去训练场打一场，名字就会出现在这里。', 'No wins on the board yet. Fight once in Training and a name will show up here.')}</p>
        <Button size="sm" className="mt-4" onClick={() => go('/train')}>{t('去训练场', 'Go to Train')}</Button>
      </Panel>
    );
  }

  return (
    <div className="mt-4">
      <div className="grid items-end gap-3 sm:grid-cols-3">
        {podium.map((row, i) => {
          const rank = i + 1;
          const look = PODIUM[i] ?? PODIUM[2];
          const pet = petOf(row);
          return (
            <button
              key={row.petKey || `${row.routeId}-${row.name}`}
              type="button"
              onClick={() => go(`/pet/${row.routeId}`)}
              className={cn(
                'relative overflow-hidden rounded-3xl bg-gradient-to-b p-4 text-left shadow-sm ring-1 transition hover:-translate-y-0.5',
                look.wash, look.ring, look.lift,
                rank === 1 ? 'sm:order-2' : rank === 2 ? 'sm:order-1' : 'sm:order-3',
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <span className={cn('grid size-8 place-items-center rounded-full font-display text-sm font-bold', look.badge)}>{rank}</span>
                {rank === 1 && <Crown className="size-5 text-gold-dim" />}
              </div>
              <div className="mt-2 flex justify-center">
                <PetAvatar cpu={pet.cpu} circuitId={pet.circuitId} rarity={pet.rarity} mood={pet.mood} size={rank === 1 ? 88 : 72} lively={false} seed={petSeed({ key: row.petKey, name: row.name })} />
              </div>
              <div className="mt-2 truncate text-center font-display text-lg font-bold text-ink">{row.name}</div>
              <div className="truncate text-center text-[11px] text-mute">{txt(row.owner)} · Lv.{row.level}</div>
              <div className="mt-3 text-center font-mono text-sm tabular-nums text-copper-dim">{t(`${row.wins} 胜`, `${row.wins} wins`)}</div>
            </button>
          );
        })}
      </div>

      {rest.length > 0 && (
        <Panel className="mt-3 p-2 sm:p-3">
          <ol>
            {rest.map((row, i) => {
              const rank = i + 4;
              const pet = petOf(row);
              return (
                <li key={row.petKey || `${row.routeId}-${row.name}`}>
                  <button
                    type="button"
                    onClick={() => go(`/pet/${row.routeId}`)}
                    className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-panel-2/80"
                  >
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-panel-2 font-display text-sm font-bold text-mute">{rank}</span>
                    <PetAvatar cpu={pet.cpu} circuitId={pet.circuitId} rarity={pet.rarity} mood={pet.mood} size={40} lively={false} seed={petSeed({ key: row.petKey, name: row.name })} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">{row.name}</span>
                      <span className="block truncate text-[11px] text-mute">{txt(row.owner)} · Lv.{row.level}</span>
                    </span>
                    <span className="hidden h-1.5 w-28 overflow-hidden rounded-full bg-panel-2 sm:block">
                      <span className="block h-full rounded-full bg-gradient-to-r from-copper to-gold" style={{ width: `${Math.max(8, (row.wins / top) * 100)}%` }} />
                    </span>
                    <span className="w-14 text-right font-mono text-sm tabular-nums text-ink">{row.wins}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </Panel>
      )}
    </div>
  );
}
