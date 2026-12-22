import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react';
import {
  BookOpen, Cable, Cat, Coins, Cpu, Egg, ExternalLink, Fish, FlaskConical, Footprints, Hand, HeartPulse, Sparkles, Swords, Trophy, Users, Volume2, Zap,
  type LucideProps,
} from 'lucide-react';
import { Button, PAGE, PageHeader, Panel, SectionTitle, Tag, cn } from '../components/ui.tsx';
import { Link, go, useRoute } from '../router.tsx';
import { both, txt, useLang, useT, type Txt } from '../i18n.ts';
import { BATTLE_ENERGY } from '../chipet/store.ts';
import { AUX_HEART_POWER, MOOD_HP, MOVES } from '../chipet/battle.ts';
import { BOND_SLOTS_DEFAULT, BOND_SLOTS_MAX } from '../chipet/bem.ts';
import { CHIPET_FAUCET, CHIPET_SKU_LIST, CHIPET_TICKER, TAX_SPLIT } from '../chipet/chipetToken.ts';

type SecId = 'overview' | 'hatch' | 'raise' | 'battle' | 'plaza' | 'walk' | 'dex' | 'lab' | 'crest' | 'shop' | 'token' | 'network';

const TOC: { id: SecId; label: Txt; icon: ComponentType<LucideProps> }[] = [
  { id: 'overview', label: both('总览', 'Overview'), icon: BookOpen },
  { id: 'hatch', label: both('孵化', 'Hatch'), icon: Egg },
  { id: 'raise', label: both('养成', 'Raise'), icon: Zap },
  { id: 'battle', label: both('对战', 'Battle'), icon: Swords },
  { id: 'plaza', label: both('广场', 'Plaza'), icon: Users },
  { id: 'walk', label: both('遛猫大道', 'Cat Boulevard'), icon: Footprints },
  { id: 'dex', label: both('图鉴', 'Dex'), icon: Cat },
  { id: 'lab', label: both('实验室', 'Lab'), icon: FlaskConical },
  { id: 'crest', label: both('副心脏', 'Aux heart'), icon: Trophy },
  { id: 'shop', label: both('免费与 CHIPET', 'Free & CHIPET'), icon: Coins },
  { id: 'token', label: both('代币经济', 'Token economy'), icon: Coins },
  { id: 'network', label: both('网络', 'Network'), icon: Cpu },
];

function Sec({ id, icon: I, title, lead, children, action }: {
  id: SecId;
  icon: ComponentType<LucideProps>;
  title: string;
  lead: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-[7.5rem] lg:scroll-mt-28">
      <Panel className="p-5 sm:p-7">
        <SectionTitle icon={I} title={title} desc={lead} right={action} />
        <div className="mt-5 space-y-4 text-sm leading-relaxed text-ink/90">{children}</div>
      </Panel>
    </section>
  );
}

function Bullet({ children }: { children: ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-si" />
      <span className="min-w-0 text-pretty">{children}</span>
    </li>
  );
}

function Callout({ tone = 'si', children }: { tone?: 'si' | 'copper' | 'gold'; children: ReactNode }) {
  const ring = tone === 'copper' ? 'border-copper/25 bg-copper/5' : tone === 'gold' ? 'border-gold/30 bg-gold/10' : 'border-si/25 bg-si/5';
  return <div className={cn('rounded-2xl border px-4 py-3 text-pretty text-mute', ring)}>{children}</div>;
}

export function Guide() {
  const t = useT();
  const lang = useLang();
  const r = useRoute();
  const active = (TOC.find((s) => s.id === r.parts[1])?.id ?? 'overview') as SecId;
  const [here, setHere] = useState<SecId>(active);
  const tocListRef = useRef<HTMLUListElement>(null);
  const scrollingRef = useRef(false);
  const scrollAnimRef = useRef(0);
  const [ind, setInd] = useState<{ x: number; y: number; w: number; h: number; ready: boolean; animate: boolean }>({
    x: 0, y: 0, w: 0, h: 0, ready: false, animate: false,
  });

  const cancelScrollAnim = useCallback(() => {
    if (scrollAnimRef.current) {
      cancelAnimationFrame(scrollAnimRef.current);
      scrollAnimRef.current = 0;
    }
    scrollingRef.current = false;
  }, []);

  const animateScrollTo = useCallback((id: SecId) => {
    const el = document.getElementById(id);
    if (!el) return;
    cancelScrollAnim();

    const offset = window.matchMedia('(min-width: 1024px)').matches ? 112 : 120;
    const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const targetY = Math.min(maxY, Math.max(0, el.getBoundingClientRect().top + window.scrollY - offset));
    const startY = window.scrollY;
    const delta = targetY - startY;

    if (Math.abs(delta) < 1 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.scrollTo(0, targetY);
      return;
    }

    // 线性平滑滚动：时长随距离线性缩放，减速柔和无回弹
    const duration = Math.min(480, Math.max(220, Math.abs(delta) * 0.22));
    const t0 = performance.now();
    scrollingRef.current = true;

    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      // 轻柔线性减速（比原生 ease-in-out 更跟手、更线性）
      const eased = 1 - (1 - p) * (1 - p);
      window.scrollTo(0, startY + delta * eased);
      if (p < 1) {
        scrollAnimRef.current = requestAnimationFrame(step);
      } else {
        scrollAnimRef.current = 0;
        scrollingRef.current = false;
      }
    };
    scrollAnimRef.current = requestAnimationFrame(step);
  }, [cancelScrollAnim]);

  const scrollTo = (id: SecId) => {
    setHere(id);
    if (r.parts[1] !== id) {
      go(`/guide/${id}`);
    } else {
      animateScrollTo(id);
    }
  };

  useEffect(() => {
    const id = (TOC.find((s) => s.id === r.parts[1])?.id ?? 'overview') as SecId;
    setHere(id);
    if (r.parts[1]) {
      const t0 = window.setTimeout(() => animateScrollTo(id), 40);
      return () => {
        window.clearTimeout(t0);
        cancelScrollAnim();
      };
    }
    return cancelScrollAnim;
  }, [r.parts[1], animateScrollTo, cancelScrollAnim]);

  useEffect(() => {
    let raf = 0;
    const sync = () => {
      raf = 0;
      if (scrollingRef.current) return;
      const els = TOC.map((s) => ({ id: s.id, el: document.getElementById(s.id) }))
        .filter((x): x is { id: SecId; el: HTMLElement } => Boolean(x.el));
      if (!els.length) return;

      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) {
        setHere(els[els.length - 1]!.id);
        return;
      }

      // 与 Sec 的 scroll-mt-[7.5rem] (120px) / lg:scroll-mt-28 (112px) 对齐，略留余量
      const anchor = 140;
      let current: SecId = els[0]!.id;
      for (const { id, el } of els) {
        if (el.getBoundingClientRect().top <= anchor) {
          current = id;
        } else {
          break;
        }
      }
      setHere(current);
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(sync);
    };
    const onUserInterrupt = () => {
      if (scrollingRef.current) cancelScrollAnim();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    window.addEventListener('wheel', onUserInterrupt, { passive: true });
    window.addEventListener('touchstart', onUserInterrupt, { passive: true });
    sync();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('wheel', onUserInterrupt);
      window.removeEventListener('touchstart', onUserInterrupt);
    };
  }, [cancelScrollAnim]);

  // 测量当前高亮项的位置，驱动平滑滑块；切换语言或缩放窗口时自动重算
  const measureInd = useCallback((animate: boolean) => {
    const ul = tocListRef.current;
    if (!ul) return;
    const btn = ul.querySelector<HTMLButtonElement>(`button[data-sec="${here}"]`);
    if (!btn) return;
    const ulRect = ul.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    setInd((prev) => ({
      x: btnRect.left - ulRect.left - ul.clientLeft + ul.scrollLeft,
      y: btnRect.top - ulRect.top - ul.clientTop + ul.scrollTop,
      w: btnRect.width,
      h: btnRect.height,
      ready: true,
      animate: prev.ready && animate,
    }));
  }, [here]);

  useLayoutEffect(() => {
    measureInd(true);
  }, [measureInd, lang]);

  useEffect(() => {
    const ul = tocListRef.current;
    if (!ul) return;
    const ro = new ResizeObserver(() => measureInd(false));
    ro.observe(ul);
    return () => ro.disconnect();
  }, [measureInd]);

  // 移动端横滑目录：仅滚动目录容器自身，避免影响整页滚动
  useEffect(() => {
    const ul = tocListRef.current;
    if (!ul || ul.scrollWidth <= ul.clientWidth + 2) return;
    const btn = ul.querySelector<HTMLButtonElement>(`button[data-sec="${here}"]`);
    if (!btn) return;
    const ulRect = ul.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    const btnLeft = btnRect.left - ulRect.left + ul.scrollLeft;
    const targetLeft = btnLeft - (ul.clientWidth - btnRect.width) / 2;
    ul.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
  }, [here]);

  const triangle = useMemo(() => ([
    { from: MOVES[0]!.name, to: MOVES[2]!.name },
    { from: MOVES[2]!.name, to: MOVES[1]!.name },
    { from: MOVES[1]!.name, to: MOVES[0]!.name },
  ]), [t]);

  return (
    <div className={cn(PAGE, 'py-8 sm:py-10')}>
      <PageHeader
        eyebrow={t('文档 · Playbook', 'Docs · Playbook')}
        icon={BookOpen}
        title={t('玩法手册', 'Playbook')}
        desc={t(
          'Chipet 把 TapeOut 电路当成芯喵的心脏：外形、通电、对战和合体，都由同一张网表确定性算出。',
          'In Chipet, a TapeOut circuit is each kitty\'s heart: looks, power-ups, battles and fusions are all computed deterministically from the same netlist.',
        )}
        right={<Button size="sm" variant="ghost" icon={Egg} onClick={() => go('/')}>{t('去敲蛋', 'Crack an egg')}</Button>}
      />

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        {/* 手机：贴在顶栏下的单行横滑；桌面：左侧竖栏。内边距放在 ul 上，避免胶囊被裁半截 */}
        <nav
          aria-label={t('目录', 'Contents')}
          className={cn(
            'sticky z-10 w-full min-w-0 max-w-full',
            'top-14 -mx-4 border-b border-line/70 bg-panel/95 py-2.5 backdrop-blur-xl',
            'sm:top-16 sm:-mx-7',
            'lg:top-20 lg:mx-0 lg:border-0 lg:bg-transparent lg:py-0 lg:backdrop-blur-none',
          )}
        >
          <ul
            ref={tocListRef}
            className={cn(
              // py 给描边留空：overflow 横滑会裁掉 ring 外圈，改用 border 并垫一点上下
              'relative flex w-full min-w-0 gap-1.5 overflow-x-auto overscroll-x-contain touch-pan-x scroll-px-4 py-0.5',
              'px-4 sm:scroll-px-7 sm:px-7',
              '[-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
              // 右侧淡出提示还能往右滑，避免硬裁切观感
              '[mask-image:linear-gradient(to_right,black_0%,black_calc(100%-1.5rem),transparent)]',
              'lg:flex-col lg:overflow-visible lg:rounded-3xl lg:border lg:border-line/80 lg:bg-panel lg:p-2 lg:py-2 lg:shadow-sm lg:shadow-si/5',
              'lg:px-2 lg:scroll-px-0 lg:[mask-image:none] lg:touch-auto',
            )}
          >
            {/* 线性平滑滑块：跟随当前章节无缝滑动，无弹跳抖动 */}
            <li
              aria-hidden
              style={{
                transform: `translate3d(${ind.x}px, ${ind.y}px, 0)`,
                width: ind.w,
                height: ind.h,
                opacity: ind.ready ? 1 : 0,
              }}
              className={cn(
                'pointer-events-none absolute top-0 left-0 z-0 rounded-full border border-si/40 bg-si/15 will-change-transform lg:rounded-2xl',
                ind.animate
                  ? 'transition-[transform,width,height,opacity] duration-200 ease-linear motion-reduce:transition-none'
                  : 'transition-opacity duration-150',
              )}
            />
            {TOC.map(({ id, label, icon: I }) => (
              <li key={id} className="relative z-10 shrink-0 lg:w-full">
                <button
                  type="button"
                  data-sec={id}
                  onClick={() => scrollTo(id)}
                  aria-current={here === id ? 'true' : undefined}
                  className={cn(
                    'flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-[12px] whitespace-nowrap transition-colors duration-200 ease-linear sm:text-[13px]',
                    'lg:w-full lg:justify-start lg:rounded-2xl',
                    here === id
                      ? 'border-transparent bg-transparent font-semibold text-si-dim'
                      : 'border-line bg-panel text-mute lg:border-transparent lg:bg-transparent hover:border-line hover:text-ink',
                  )}
                >
                  <I className="size-3.5 shrink-0" />
                  <span className="shrink-0">{txt(label)}</span>
                </button>
              </li>
            ))}
            {/* 末端垫块：滑到头时最后一颗胶囊完整露出（盖过右侧淡出区） */}
            <li className="w-8 shrink-0 lg:hidden" aria-hidden />
          </ul>
        </nav>

        <div className="space-y-5">
          <Sec
            id="overview"
            icon={BookOpen}
            title={t('Chipet 是什么', 'What Chipet is')}
            lead={t('一只芯喵 = 一枚可求值的 TapeOut 电路 + 由它派生出的外形。', 'One Chipet = one evaluable TapeOut circuit + looks derived from it.')}
            action={<Tag tone="si" icon={Cpu}>{t('确定性', 'Deterministic')}</Tag>}
          >
            <p>
              {t(
                '敲开彩蛋时，系统会给这只芯喵一枚心脏电路。电路身份哈希出毛色、瞳色、花纹和物种；稀有度决定心脏有多大、对战里身板有多厚。',
                'When you crack an egg, the kitty gets a heart circuit. That circuit identity hashes into coat, eyes, pattern and species; rarity decides how big the heart is and how much HP it brings into battle.',
              )}
            </p>
            <ul className="space-y-2">
              <Bullet>{t('家园：孵化、喂食、通电玩耍', 'Home: hatch, feed, Power Play')}</Bullet>
              <Bullet>{t('广场：拜访邻居、送鱼干、牵线合体', 'Plaza: visit neighbors, gift fish treats, link up')}</Bullet>
              <Bullet>{t('训练场：用心脏电路算出的功率打 Bug / 邻居', 'Training: fight bugs or neighbors with circuit-computed power')}</Bullet>
              <Bullet>{t('遛猫大道：中心广场，咖啡馆/书店/花店/花鸟市，邂逅遛猫遛狗', 'Cat Boulevard: plaza with cafés, bookshops, florists & pet market — meet walkers')}</Bullet>
              <Bullet>{t('图鉴：收集物种与心脏电路', 'Dex: collect species and heart circuits')}</Bullet>
              <Bullet>{t('实验室：写 TapeHDL、打擂台悬赏（偏黑客松赛道）', 'Lab: write TapeHDL and compete on bounties (the hackathon track)')}</Bullet>
              <Bullet>{t('副心脏：擂台冠军电路焊进芯喵，对战功率 +1', 'Aux heart: weld a bounty-winning circuit onto your Chipet for +1 battle power')}</Bullet>
              <Bullet>
                <button type="button" className="font-semibold text-si-dim hover:text-si" onClick={() => scrollTo('token')}>{t('代币经济', 'Token economy')}</button>
                {t('：$CHIPET 是玩法游戏币。进阶消费花掉即销毁，核心养成保持免费。', ' — $CHIPET is the play token. Premium spends burn it; core raising stays free.')}
              </Bullet>
            </ul>
            <Callout>
              {t(
                '本地演示里，浏览器按与链上 eval 同一套规则逐门仿真。换到 X Layer 并连接钱包后，实验室的悬赏会走合约。',
                'In the local demo the browser simulates gate by gate with the same rules as on-chain eval. On X Layer with a wallet connected, Lab bounties go through the contract.',
              )}
            </Callout>
          </Sec>

          <Sec
            id="hatch"
            icon={Egg}
            title={t('孵化：敲开一枚彩蛋', 'Hatch: crack an egg')}
            lead={t('起名 → 连敲几下 → 破壳。外形由电路身份决定，不会随机换脸。', 'Name it → tap a few times → hatch. Looks come from the circuit identity, not a random redraw.')}
            action={<Button size="sm" onClick={() => go('/')}>{t('去家园', 'Go Home')}</Button>}
          >
            <ol className="list-decimal space-y-2 pl-5">
              <li>{t('在家园输入名字（可留空用默认名）。', 'Enter a name on Home (leave blank for a default).')}</li>
              <li>{t('点蛋或点「敲一下」：裂纹会越积越多，到点后剧烈摇晃再破壳。', 'Tap the egg or "Crack once": cracks build up, then it quakes and opens.')}</li>
              <li>{t('破壳后能看到物种、稀有度（普通 / 珍奇 / 限定）和心脏电路摘要。', 'After hatching you see species, rarity (Normal / Fancy / Exclusive) and a heart-circuit summary.')}</li>
            </ol>
            <Callout tone="copper">
              {t(
                '同一枚电路永远是同一张脸；稀有度越高，心脏门数通常更大，对战体力也更厚。普通孵化永远免费；想保底珍奇见',
                'The same circuit always maps to the same face. Higher rarity usually means a larger heart and more battle HP. Normal hatch stays free; for a guaranteed Fancy see ',
              )}
              <button type="button" className="font-semibold text-copper-dim hover:text-copper" onClick={() => scrollTo('shop')}>{t('免费与 CHIPET', 'Free & CHIPET')}</button>
              {t('。', '.')}
            </Callout>
          </Sec>

          <Sec
            id="raise"
            icon={Zap}
            title={t('养成：喂食与通电', 'Raise: feed and power up')}
            lead={t('能量用来对战；心情影响体力；经验升级涨等级。', 'Energy fuels battles; mood boosts HP; XP levels the kitty up.')}
            action={<Button size="sm" variant="ghost" onClick={() => go('/')}>{t('打开我的芯喵', 'Open my kitties')}</Button>}
          >
            <ul className="space-y-2">
              <Bullet>
                <b className="font-semibold text-ink">{t('喂食', 'Feed')}</b>
                {' · '}
                {t('回能量。能量不够时不能进训练场。冷却中可用 CHIPET 快充，见', 'Restores energy. You cannot enter Training without enough energy. During cooldown you can CHIPET-refill — see ')}
                <button type="button" className="font-semibold text-si-dim hover:text-si" onClick={() => scrollTo('shop')}>{t('免费与 CHIPET', 'Free & CHIPET')}</button>
                {t('。', '.')}
              </Bullet>
              <Bullet>
                <b className="font-semibold text-ink">{t('通电玩耍', 'Power Play')}</b>
                {' · '}
                {t('拨动输入引脚开关，让心脏电路的输出对上目标灯。对上了涨心情和经验；全对还能额外领鱼干。', 'Flip the input pin switches until the heart circuit matches the target lamps. Hits raise mood and XP; a perfect match also awards a fish treat.')}
              </Bullet>
              <Bullet>
                <b className="font-semibold text-ink">{t('摸头 / 说话', 'Pat / Talk')}</b>
                {' · '}
                {t('轻互动，涨一点亲密和心情。', 'Light interactions that bump intimacy and mood.')}
              </Bullet>
              <Bullet>
                <b className="font-semibold text-ink">{t('心情加成', 'Mood bonus')}</b>
                {' · '}
                {t(`心情 ≥ 80 时，对战体力额外 +${MOOD_HP}。`, `At mood ≥ 80, battle HP gets +${MOOD_HP}.`)}
              </Bullet>
            </ul>
          </Sec>

          <Sec
            id="battle"
            icon={Swords}
            title={t('对战：电路算功率', 'Battle: circuits make the power')}
            lead={t(`每场消耗 ${BATTLE_ENERGY} 点能量。胜负由心脏电路的输出与克制关系算出。`, `Each battle costs ${BATTLE_ENERGY} energy. Outcomes come from heart-circuit outputs and the move triangle.`)}
            action={<Button size="sm" icon={Swords} onClick={() => go('/train')}>{t('去训练场', 'Training Ground')}</Button>}
          >
            <p>
              {t(
                '每回合，随机位流进心脏电路，进攻 / 防御 / 技巧各算出一个功率——输出亮几盏灯就是几点。你看得见自己的功率，看不见对手要出什么。',
                'Each round, random bits flow into the heart circuit and Attack / Defend / Trick each get a power value from how many output lamps light up. You see your own power, not what the opponent will play.',
              )}
            </p>
            <div className="grid gap-2 sm:grid-cols-3">
              {MOVES.map((m) => (
                <div key={m.name} className="rounded-2xl bg-panel-2/70 px-3 py-3">
                  <div className="font-display font-bold text-ink">{m.name}</div>
                  <div className="mt-1 text-xs text-mute">{m.tip}</div>
                </div>
              ))}
            </div>
            <ul className="space-y-2">
              {triangle.map((x) => (
                <Bullet key={x.from}>
                  {t(`${x.from} 克 ${x.to}：伤害翻倍，自己只挨一半`, `${x.from} beats ${x.to}: double damage dealt, half damage taken`)}
                </Bullet>
              ))}
              <Bullet>
                {t('同招硬碰硬时，比功率高低。', 'Same move: raw power decides.')}
              </Bullet>
              <Bullet>
                {t('野怪（芯片里的 Bug）偏脆，适合练手；也可以去广场切磋邻居的芯喵。', 'Wild bugs inside the chip are a bit fragile and good for practice; you can also spar with neighbors\' kitties from the Plaza.')}
              </Bullet>
              <Bullet>
                {t('牵过线的线友可放一次合体技：两颗心脏串成合体电路，功率 +2 且无视克制，每场限一次。', 'A linked wire pal unlocks one fusion move: two hearts wired into one circuit, +2 power and ignores the triangle, once per battle.')}
              </Bullet>
              <Bullet>
                {t(`装备副心脏擂台纹时，普通出招功率额外 +${AUX_HEART_POWER}（合体技不加）。`, `With an aux-heart Arena crest equipped, normal moves get +${AUX_HEART_POWER} power (fusion moves do not). `)}
                <button type="button" className="font-semibold text-si-dim underline-offset-2 hover:underline" onClick={() => scrollTo('crest')}>
                  {t('详见「副心脏」', 'See Aux heart')}
                </button>
              </Bullet>
            </ul>
            <Callout tone="copper">
              {t(
                '本地演示用浏览器随机种子出题；上链后会改用区块随机数，求值规则不变。',
                'The local demo draws inputs from a browser seed; on-chain it will use block randomness. The evaluation rules stay the same.',
              )}
            </Callout>
          </Sec>

          <Sec
            id="plaza"
            icon={Users}
            title={t('广场：拜访、鱼干、牵线', 'Plaza: visits, fish treats, linking up')}
            lead={t('社交玩法都绕着「邻居的芯喵」转，牵线后对战才能放合体技。', 'Social play orbits neighbors\' kitties; linking up unlocks the fusion move in battle.')}
            action={<Button size="sm" icon={Users} onClick={() => go('/plaza')}>{t('去广场', 'Open Plaza')}</Button>}
          >
            <ul className="space-y-2">
              <Bullet>
                <b className="font-semibold text-ink">{t('每日签到', 'Daily check-in')}</b>
                {' · '}
                {t('领小鱼干；连续签到会多给。鱼干可送给邻居的芯喵。', 'Claim fish treats; streaks pay more. Treats can be gifted to neighbors\' kitties.')}
              </Bullet>
              <Bullet>
                <b className="font-semibold text-ink">{t('拜访', 'Visit')}</b>
                {' · '}
                {t('摸头、说话、留言、送鱼干；今日任务也会统计拜访。', 'Pat, talk, leave a note, gift a treat; daily quests also track visits.')}
              </Bullet>
              <Bullet>
                <Fish className="mr-1 inline size-3.5 text-copper" />
                <b className="font-semibold text-ink">{t('牵线', 'Link up')}</b>
                {' · '}
                {t(`花 1 条鱼干和邻居牵线（基础 ${BOND_SLOTS_DEFAULT} 位免费，可用 CHIPET 扩到 ${BOND_SLOTS_MAX}）。两颗心脏互相引用，串成合体电路。`, `Spend 1 fish treat to link with a neighbor (base ${BOND_SLOTS_DEFAULT} slots free; CHIPET expands up to ${BOND_SLOTS_MAX}). The two hearts reference each other as one fusion circuit.`)}
              </Bullet>
              <Bullet>
                <Hand className="mr-1 inline size-3.5 text-si" />
                {t('广场还有动态流、热门芯喵和排行榜，方便找对手或线友。', 'The Plaza also has a feed, hot kitties and a leaderboard for finding sparring partners or wire pals.')}
              </Bullet>
            </ul>
            <Callout tone="gold">
              <span className="inline-flex items-center gap-1.5">
                <Cable className="size-3.5 text-gold-dim" />
                {t('线友名额有限，挑一只合得来的心脏再牵。', 'Wire-pal slots are limited—pick a heart that vibes with yours.')}
              </span>
            </Callout>
          </Sec>

          <Sec
            id="walk"
            icon={Footprints}
            title={t('遛猫大道：牵着芯喵逛街', 'Cat Boulevard: take your kitty for a stroll')}
            lead={t(
              '所有人共用的林荫大道。牵上芯喵往前走，跳长椅、躲花箱、捡鱼干，还会遇到遛猫遛狗的路人。',
              'A shared tree-lined street. Walk your kitty, hop onto benches, dodge planters, pick up treats and meet people walking their cats and dogs.',
            )}
            action={<Button size="sm" icon={Footprints} onClick={() => go('/walk')}>{t('去遛猫', 'Go for a walk')}</Button>}
          >
            <ol className="list-decimal space-y-2 pl-5">
              <li>{t('打开「遛猫」，在画面下方选一只芯喵；还没有芯喵也能先牵演示橘猫上街。', 'Open Walk and pick a kitty under the scene; no kitty yet? Take the demo ginger cat.')}</li>
              <li>{t('点按画面或按空格出门，主人和猫会沿街一直往前走，越走越快。', 'Tap the scene or press Space to set off; you and your cat keep walking and slowly speed up.')}</li>
              <li>{t('看前方的长椅和花箱，算好时机起跳；路边的小鱼干碰到就收。', 'Watch for benches and planters ahead and time your jumps; treats along the way are picked up on contact.')}</li>
              <li>{t('三颗心用完这一圈就结束，点按画面再遛一圈。', 'When your three hearts run out the walk ends; tap to go again.')}</li>
            </ol>
            <div className="grid gap-2 sm:grid-cols-2">
              {[
                { k: t('点按 / 空格 / ↑ / W', 'Tap / Space / ↑ / W'), v: t('出发、跳跃；走到长椅、花箱前再按可以跳上去', 'Start and jump; press again in front of a bench or planter to hop onto it') },
                { k: t('E / H 或「打招呼」', 'E / H or "Say hi"'), v: t('和身边的路人打招呼，遛狗遛猫的人会回礼一条鱼干', 'Greet the walker next to you; people walking a dog or cat give back a treat') },
              ].map((x) => (
                <div key={x.k} className="rounded-2xl bg-panel-2/70 px-3 py-3">
                  <div className="font-mono text-xs font-semibold text-ink">{x.k}</div>
                  <div className="mt-1 text-xs text-mute">{x.v}</div>
                </div>
              ))}
            </div>
            <ul className="space-y-2">
              <Bullet>
                <b className="font-semibold text-ink">{t('心情', 'Hearts')}</b>
                {' · '}
                {t('每圈 3 颗心。撞上花箱扣 1 颗（同一个花箱只扣一次），扣完就收工。', 'Three hearts per walk. Bumping a planter costs one (once per planter); lose them all and the walk ends.')}
              </Bullet>
              <Bullet>
                <b className="font-semibold text-ink">{t('计分', 'Score')}</b>
                {' · '}
                {t('走过的米数 + 每条鱼干 10 分 + 每次招呼 15 分，本机最佳会记在页首。', 'Metres walked + 10 per treat + 15 per greeting; your best on this device shows at the top.')}
              </Bullet>
              <Bullet>
                <Fish className="mr-1 inline size-3.5 text-copper" />
                <b className="font-semibold text-ink">{t('鱼干入账', 'Treats')}</b>
                {' · '}
                {t('每圈结束时，捡到和收到的鱼干最多 5 条存进口袋；当天开过夜场则翻倍，最多 8 条。', 'At the end of each walk up to 5 treats go into your pocket; a night pass that day doubles them, up to 8.')}
              </Bullet>
              <Bullet>
                <HeartPulse className="mr-1 inline size-3.5 text-copper" />
                <b className="font-semibold text-ink">{t('心脏透视', 'Heart x-ray')}</b>
                {' · '}
                {t('猫头顶挂着它的名字，胸口有一扇心形透视窗，背上方的放大镜里是它真实的心脏电路：每次心跳喂一组输入，信号沿逻辑门逐层点亮。换一只芯喵，电路就跟着换。', 'A name tag floats over your cat, its chest has a heart-shaped x-ray window, and the lens above shows its real heart circuit: every beat feeds new inputs and the signal lights up gate by gate. Switch kitties and the circuit changes with it.')}
              </Bullet>
              <Bullet>
                <Volume2 className="mr-1 inline size-3.5 text-si" />
                <b className="font-semibold text-ink">{t('声音', 'Sound')}</b>
                {' · '}
                {t('有街头背景乐和跳跃、捡鱼干、打招呼的音效；画面右上角可一键静音。', 'Street music plus sounds for jumps, treats and greetings; mute from the top-right of the scene.')}
              </Bullet>
            </ul>
            <Callout>
              {t(
                '出门的猫按芯喵毛色上色，换猫会在下一圈生效。街上走的路人和猫狗是大家共享的街景，打招呼不消耗能量，适合养成间隙放松一下。',
                'Your cat is tinted to your kitty\'s coat; switching takes effect from the next walk. The passersby are part of the shared street, and greeting costs no energy — a nice break between raising sessions.',
              )}
            </Callout>
          </Sec>

          <Sec
            id="dex"
            icon={Cat}
            title={t('图鉴：物种与心脏', 'Dex: species and hearts')}
            lead={t('收集进度一眼看清：见过的物种亮起来，心脏电路标注是否已拥有。', 'Collection progress at a glance: seen species light up, and heart circuits show owned or not.')}
            action={<Button size="sm" variant="ghost" onClick={() => go('/dex')}>{t('打开图鉴', 'Open Dex')}</Button>}
          >
            <ul className="space-y-2">
              <Bullet>{t('共 8 个物种；未见过的显示剪影和性格提示。', 'There are 8 species; unseen ones show a silhouette and a personality hint.')}</Bullet>
              <Bullet>{t('心脏电路列表按稀有度与门数展示，方便对照养成目标。', 'Heart circuits are listed by rarity and gate count so you can aim your raising goals.')}</Bullet>
            </ul>
          </Sec>

          <Sec
            id="lab"
            icon={FlaskConical}
            title={t('实验室：设计与擂台', 'Lab: design and arena')}
            lead={t('黑客松主赛道：写电路、发悬赏、链上评测门数。', 'The hackathon track: write circuits, post bounties, judge gate count on-chain.')}
            action={<Button size="sm" variant="ghost" onClick={() => go('/lab')}>{t('进入实验室', 'Enter the Lab')}</Button>}
          >
            <ul className="space-y-2">
              <Bullet>
                <b className="font-semibold text-ink">{t('设计器', 'Studio')}</b>
                {' · '}
                {t('写 TapeHDL，浏览器里实时编译成 NAND 网表并仿真。', 'Write TapeHDL; the browser compiles it to a NAND netlist and simulates live.')}
              </Bullet>
              <Bullet>
                <b className="font-semibold text-ink">{t('擂台', 'Arena')}</b>
                {' · '}
                {t('发布者锁定奖金与测试向量；提交者把电路流片成 NFT；合约调用 TapeOut 处理器 eval，门数最少者拿走奖金。', 'Posters lock a prize and test vectors; submitters tape out circuits as NFTs; the contract calls the TapeOut processor\'s eval and the fewest gates wins.')}
              </Bullet>
              <Bullet>
                <b className="font-semibold text-ink">{t('组件库', 'Library')}</b>
                {' · '}
                {t('赢下的或登记的电路可被后续设计引用；被引用时原作者参与分成。', 'Won or registered circuits can be reused in later designs; originals share royalties when cited.')}
              </Bullet>
              <Bullet>
                {t('擂台与养成如何合流，见下一章', 'How the Arena feeds back into raising is in the next chapter: ')}
                <button type="button" className="font-semibold text-si-dim underline-offset-2 hover:underline" onClick={() => scrollTo('crest')}>
                  {t('「副心脏」', 'Aux heart')}
                </button>
              </Bullet>
            </ul>
            <p className="text-mute">
              {t('芯喵养成不依赖合约也能玩；实验室功能在对应链部署 TapeArena 后完整可用。', 'Raising Chipets works without the contract; full Lab features need TapeArena deployed on the selected chain.')}
            </p>
          </Sec>

          <Sec
            id="crest"
            icon={Trophy}
            title={t('副心脏：擂台纹焊进芯喵', 'Aux heart: weld an Arena crest')}
            lead={t('实验室夺冠不再停在奖金——获胜电路可以装进日常养成与对战。', 'Winning a bounty is no longer just a prize—the winning circuit plugs into raising and battle.')}
            action={<Button size="sm" icon={Trophy} onClick={() => go('/')}>{t('去家园试试', 'Try on Home')}</Button>}
          >
            <p>
              {t(
                '主心脏仍决定外形与物种，叙事不变。副心脏是「第二块可换装的纹」：展示擂台编号，并给对战一点实打实的加成。',
                'The main heart still decides looks and species—the story stays deterministic. The aux heart is a swappable crest: it shows the bounty number and gives a real battle bonus.',
              )}
            </p>
            <Callout tone="gold">
              <span className="inline-flex items-start gap-1.5">
                <Trophy className="mt-0.5 size-3.5 shrink-0 text-gold-dim" />
                <span>
                  {t(
                    `效果：装备期间，训练场普通出招（进攻 / 防御 / 技巧）功率 +${AUX_HEART_POWER}；合体技与牵线网表不受影响。`,
                    `Effect: while equipped, Training Ground normal moves (Attack / Defend / Trick) get +${AUX_HEART_POWER} power; fusion moves and link netlists are unchanged.`,
                  )}
                </span>
              </span>
            </Callout>
            <ul className="space-y-2">
              <Bullet>
                <b className="font-semibold text-ink">{t('谁能焊', 'Who can weld')}</b>
                {' · '}
                {t('擂台结算后的最终冠军，可在悬赏详情或组件库的冠军条目里，选一只自家芯喵焊入。', 'After a bounty is finalized, the champion can weld from the bounty page or their champion card in the Library onto one of their Chipets.')}
              </Bullet>
              <Bullet>
                <b className="font-semibold text-ink">{t('演示体验', 'Demo try')}</b>
                {' · '}
                {t('还没打过擂台也能玩：打开自家芯喵详情 →「心脏电路」卡片里的「副心脏 · 擂台纹」→「演示焊入」。', 'You can try before winning: open your kitty → Heart circuit panel → Aux heart · Arena crest → Weld demo.')}
              </Bullet>
              <Bullet>
                <b className="font-semibold text-ink">{t('槽位与冷却', 'Slots & cooldown')}</b>
                {' · '}
                {t('每只芯喵同时只能装备 1 枚副心脏；再焊会覆盖旧纹。卸下免费，之后 24 小时内不能再换装。', 'Each kitty has one aux slot; welding again replaces the old crest. Unequip is free, then a 24-hour reslot cooldown applies.')}
              </Bullet>
              <Bullet>
                <b className="font-semibold text-ink">{t('和牵线的区别', 'Vs linking up')}</b>
                {' · '}
                {t('牵线是两只宠的主心脏互相引用、放合体技；副心脏只加被动功率，不进合体网表。', 'Linking wires two main hearts for a fusion move; the aux heart only adds passive power and never enters the fusion netlist.')}
              </Bullet>
              <Bullet>
                <b className="font-semibold text-ink">{t('今日任务', 'Daily quest')}</b>
                {' · '}
                {t('家园多了一项「逛一场擂台或在设计器仿真一次」，完成可领 1 条小鱼干——鼓励你顺路进实验室。', 'Home adds a quest to browse a bounty or simulate once in Studio for 1 fish treat—a light nudge into the Lab.')}
              </Bullet>
            </ul>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button size="sm" variant="ghost" icon={FlaskConical} onClick={() => go('/lab')}>{t('去擂台', 'Arena')}</Button>
              <Button size="sm" variant="ghost" icon={Cpu} onClick={() => go('/lab/studio')}>{t('打开设计器', 'Open Studio')}</Button>
              <Button size="sm" variant="ghost" onClick={() => scrollTo('lab')}>{t('实验室章节', 'Lab chapter')}</Button>
            </div>
          </Sec>

          <Sec
            id="shop"
            icon={Coins}
            title={t('免费与 CHIPET：上头后再花', 'Free & CHIPET: spend only when hooked')}
            lead={t('核心闭环永远免费。进阶消费花 CHIPET，花掉即销毁。', 'The core loop stays free forever. Premium spends burn CHIPET.')}
            action={<Button size="sm" icon={Coins} onClick={() => go('/shop')}>{t('打开 CHIPET 商店', 'Open CHIPET Shop')}</Button>}
          >
            <Callout>
              {t(
                '原则：先免费玩完整闭环（孵化、养成、对战、广场、遛猫、图鉴、设计器）。玩上头了，再花 CHIPET 加速、冲稀有或进夜场——不锁进度墙。',
                'Principle: finish the free loop first (hatch, raise, battle, Plaza, walks, Dex, Studio). When you are hooked, spend CHIPET to go faster, rarer, or into night mode — never behind a progress wall.',
              )}
            </Callout>
            <div>
              <h4 className="font-display text-base font-bold text-ink">{t('永远免费', 'Always free')}</h4>
              <ul className="mt-2 space-y-2">
                <Bullet>{t('普通孵化、喂食（有冷却）、通电玩耍', 'Normal hatch, feed (with cooldown), Power Play')}</Bullet>
                <Bullet>{t('训练场常规对战（耗能量，不耗 CHIPET）', 'Regular Training battles (energy, not CHIPET)')}</Bullet>
                <Bullet>{t('遛猫大道免费闲逛', 'Free strolls on Cat Boulevard')}</Bullet>
                <Bullet>{t(`广场签到 / 拜访 / 牵线（基础 ${BOND_SLOTS_DEFAULT} 个线友位）`, `Plaza check-in / visits / linking (base ${BOND_SLOTS_DEFAULT} bond slots)`)}</Bullet>
                <Bullet>{t('图鉴收集、实验室设计器', 'Dex collecting and the Lab Studio')}</Bullet>
              </ul>
            </div>
            <div>
              <h4 className="font-display text-base font-bold text-ink">{t('进阶消费（价目与商店一致，支付即销毁）', 'Premium spends (same prices as the Shop; payment burns)')}</h4>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {CHIPET_SKU_LIST.map((sku) => (
                  <div key={sku.id} className="rounded-2xl bg-panel-2/70 px-3 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-ink">{txt(sku.title)}</span>
                      <Tag tone="copper">{sku.price} {CHIPET_TICKER}</Tag>
                    </div>
                    <p className="mt-1 text-xs text-mute">{txt(sku.desc)}</p>
                  </div>
                ))}
              </div>
            </div>
            <ul className="space-y-2">
              <Bullet>
                {t(`代币发行前，每天可领 ${CHIPET_FAUCET} 演示 CHIPET。发行并配置合约后，主网购买把 CHIPET 转到销毁地址。`, `Before launch, claim ${CHIPET_FAUCET} demo CHIPET once a day. After the contract is set, mainnet purchases send CHIPET to the burn address.`)}
              </Bullet>
              <Bullet>
                {t('BEM 留作跨链入口，不再直接购买商品。', 'BEM stays the bridge on-ramp and no longer buys items directly.')}
              </Bullet>
              <Bullet>
                {t('常规对战不收门票。进阶场是可选项，不挡免费对战。', 'Regular battles have no ticket. Ranked bouts are optional and do not block free fights.')}
              </Bullet>
            </ul>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button size="sm" icon={Coins} onClick={() => go('/shop')}>{t('去商店', 'Go to Shop')}</Button>
              <Button size="sm" variant="ghost" onClick={() => go('/')}>{t('先免费敲蛋', 'Hatch for free first')}</Button>
            </div>
          </Sec>

          <Sec
            id="token"
            icon={Coins}
            title={t('代币经济：$CHIPET', 'Token economy: $CHIPET')}
            lead={t('游戏币绑定 Chipet 玩法。花掉即销毁，交易税回流奖池、回购和创作者。', 'The game token is tied to Chipet play. Spends burn it, and trading tax returns to the prize pool, buybacks and the creator.')}
            action={<Button size="sm" icon={Coins} onClick={() => go('/token')}>{t('打开经济页', 'Open economy')}</Button>}
          >
            <Callout>
              {t(
                '核心闭环永远免费。$CHIPET 只用于进阶消费，不锁孵化、养成、常规对战、遛猫、广场、图鉴和设计器。',
                'The core loop stays free. $CHIPET is only for premium spends and never gates hatch, raising, regular battles, walks, Plaza, Dex or Studio.',
              )}
            </Callout>
            <div>
              <h4 className="font-display text-base font-bold text-ink">{t('三种资产，各管一件事', 'Three assets, three jobs')}</h4>
              <ul className="mt-2 space-y-2">
                <Bullet>{t('$CHIPET 是 Chipet 的游戏币，用来支付进阶消费。支付成功后这笔币销毁，不再回到流通。', '$CHIPET is Chipet\'s game token for premium spends. A successful payment burns that amount and takes it out of circulation.')}</Bullet>
                <Bullet>{t('链上芯宠是收藏 NFT，和游戏币不是同一种资产。游戏币目前尚未发行，商店和经济页先用演示余额跑通消耗与销毁。', 'On-chain Chipets are collectible NFTs, a different asset from the game token. The token is not launched yet; Shop and the economy page use a demo balance to run spend-and-burn.')}</Bullet>
                <Bullet>{t('BEM 是 TapeOut 代币，留作跨链入口。跨到 X Layer 后，发币完成即可换成 CHIPET；它不再直接购买商品。', 'BEM is the TapeOut token and stays the bridge on-ramp. After it reaches X Layer, it can swap into CHIPET once the token is live. BEM no longer buys items directly.')}</Bullet>
              </ul>
            </div>
            <div>
              <h4 className="font-display text-base font-bold text-ink">{t('闭环：免费玩，进阶再花，花掉就销毁', 'Loop: play free, spend when hooked, burn on spend')}</h4>
              <ol className="mt-2 list-decimal space-y-2 pl-5">
                <li>{t('先免费走完闭环：孵化、喂食、通电、常规对战、遛猫、广场、图鉴、设计器。', 'Finish the free loop first: hatch, feed, Power Play, regular battles, walks, Plaza, Dex and Studio.')}</li>
                <li>{t('玩上头后再花 CHIPET：限定彩蛋、能量快充、鱼干礼包、扩线友位、遛猫夜场、训练场进阶场。价目见上一章，和商店一致。', 'When hooked, spend CHIPET on a premium egg, energy refill, fish pack, extra bond slot, night walk or ranked bout. Prices match the Shop chapter.')}</li>
                <li>{t('每一笔进阶消费都销毁对应数量的 CHIPET。常规对战、免费闲逛和基础线友位不收这笔币。', 'Each premium spend burns that amount of CHIPET. Regular battles, free strolls and the base bond slots do not charge it.')}</li>
                <li>{t('代币发行并产生交易后，交易税按下面的比例回流，用来养奖池、回购销毁和维持创作。', 'After launch and trading begins, the trading tax returns on the split below to fund the prize pool, buy back and burn, and support the creator.')}</li>
              </ol>
            </div>
            <div>
              <h4 className="font-display text-base font-bold text-ink">{t('交易税怎么分', 'How the trading tax splits')}</h4>
              <p className="mt-2 text-mute">{t('比例在发币时锁定。现在代币还没发行，所以还没有真实交易税入账。', 'The split locks at launch. The token is not live yet, so no real trading tax is collected.')}</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <div className="rounded-2xl bg-panel-2/70 px-3 py-3">
                  <div className="font-display text-2xl font-bold tabular-nums text-ink">{TAX_SPLIT.prize}%</div>
                  <div className="mt-1 font-semibold text-ink">{t('日榜奖池', 'Daily prize pool')}</div>
                  <p className="mt-1 text-xs text-mute">{t('奖池注资后，按训练场胜场分给前 10 名。', 'Once funded, the pool pays the top 10 by training wins.')}</p>
                </div>
                <div className="rounded-2xl bg-panel-2/70 px-3 py-3">
                  <div className="font-display text-2xl font-bold tabular-nums text-ink">{TAX_SPLIT.buyback}%</div>
                  <div className="mt-1 font-semibold text-ink">{t('回购销毁', 'Buyback and burn')}</div>
                  <p className="mt-1 text-xs text-mute">{t('买回 CHIPET 并销毁，和玩法消耗一起减少流通。', 'Buy CHIPET back and burn it, shrinking supply alongside play spends.')}</p>
                </div>
                <div className="rounded-2xl bg-panel-2/70 px-3 py-3">
                  <div className="font-display text-2xl font-bold tabular-nums text-ink">{TAX_SPLIT.creator}%</div>
                  <div className="mt-1 font-semibold text-ink">{t('创作者', 'Creator')}</div>
                  <p className="mt-1 text-xs text-mute">{t('留给持续做玩法、内容和维护。', 'Reserved for ongoing play, content and upkeep.')}</p>
                </div>
              </div>
            </div>
            <div>
              <h4 className="font-display text-base font-bold text-ink">{t('日榜和现在能做什么', 'Daily board and what works today')}</h4>
              <ul className="mt-2 space-y-2">
                <Bullet>{t('经济页按训练场胜场展示前 10 名候选。进阶场胜利会计入候选；常规对战仍免费。', 'The economy page lists the top 10 candidates by training wins. Ranked wins count toward the board; regular battles stay free.')}</Bullet>
                <Bullet>{t('奖池还没注资，现在只展示候选，不会打出代币。', 'The prize pool is not funded yet. The board shows candidates only and pays no tokens.')}</Bullet>
                <Bullet>{t(`发行前每天可领 ${CHIPET_FAUCET} 演示 CHIPET，用来试消耗和销毁。演示余额不是链上资产。`, `Before launch, claim ${CHIPET_FAUCET} demo CHIPET each day to try spends and burns. The demo balance is not an on-chain asset.`)}</Bullet>
              </ul>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button size="sm" icon={Coins} onClick={() => go('/token')}>{t('看余额和日榜', 'See balance and board')}</Button>
              <Button size="sm" variant="ghost" onClick={() => go('/shop')}>{t('去商店', 'Go to Shop')}</Button>
              <Button size="sm" variant="ghost" onClick={() => scrollTo('shop')}>{t('看免费与价目', 'Free loop and prices')}</Button>
            </div>
          </Sec>

          <Sec
            id="network"
            icon={Cpu}
            title={t('网络、语言与钱包', 'Network, language and wallet')}
            lead={t('右上角可切换 X Layer / 本地演示链，以及中英文。', 'Top-right switches X Layer / the local demo chain, plus Chinese and English.')}
          >
            <ul className="space-y-2">
              <Bullet>{t('本地 fork：不连钱包也能孵化、养成、对战、逛广场。', 'Local fork: hatch, raise, battle and roam the Plaza without a wallet.')}</Bullet>
              <Bullet>{t('主网（X Layer）：连接钱包后可参与实验室悬赏与链上流程。', 'Mainnet (X Layer): connect a wallet to join Lab bounties and on-chain flows.')}</Bullet>
              <Bullet>{t('语言切换立即生效；电路与对战结果不随语言改变。', 'Language switches instantly; circuits and battle outcomes do not change with language.')}</Bullet>
            </ul>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button size="sm" icon={Sparkles} onClick={() => go('/')}>{t('从敲蛋开始', 'Start by cracking an egg')}</Button>
              <Button size="sm" variant="ghost" icon={ExternalLink} onClick={() => window.open(t('https://web3.okx.com/zh-hans/xlayer/build-x-series', 'https://web3.okx.com/xlayer/build-x-series'), '_blank', 'noreferrer')}>
                X Layer TapeOut
              </Button>
              <Link to="/lab/studio" className="inline-flex items-center gap-1.5 rounded-2xl px-3 py-2 text-sm text-mute no-underline ring-1 ring-line transition-colors hover:text-ink">
                {t('打开设计器', 'Open Studio')}
              </Link>
            </div>
          </Sec>
        </div>
      </div>
    </div>
  );
}
