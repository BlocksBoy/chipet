import { MAINNET_IDS, transferErc20 } from '@tapearena/chain';
import { tr } from '../i18n.ts';
import {
  CHIPET_BURN, CHIPET_SKUS, chipetAmount, chipetLive, chipetToken, chipetTokenAddress, type ChipetSku,
} from './chipetToken.ts';

type PayCtx = {
  chainId: number;
  account: string | null;
  signer: () => Promise<Parameters<typeof transferErc20>[0]>;
  run: <T>(label: string, f: (step: (s: string, hash?: `0x${string}`) => void) => Promise<T>) => Promise<T | undefined>;
};

/** 主网且代币已配置、已连钱包时走链上销毁；否则扣演示余额。 */
export function useChainChipet(chainId: number, account: string | null): boolean {
  return chipetLive() && !!account && MAINNET_IDS.includes(chainId);
}

export async function payChipet(sku: ChipetSku, ctx: PayCtx): Promise<boolean> {
  if (!useChainChipet(ctx.chainId, ctx.account)) {
    chipetToken.spendDemo(sku);
    return true;
  }
  const token = chipetTokenAddress();
  if (!token) throw new Error(tr('CHIPET 合约还没配置', 'CHIPET contract is not configured'));
  const info = CHIPET_SKUS[sku];
  const ok = await ctx.run(tr(`销毁 ${info.price} CHIPET`, `Burn ${info.price} CHIPET`), async (step) => {
    const s = await ctx.signer();
    await transferErc20(s, token, CHIPET_BURN, chipetAmount(info.price), step);
    chipetToken.recordChainBurn(sku);
    return true;
  });
  return Boolean(ok);
}
