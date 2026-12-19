---
title: 'How to Add Liquidity to PancakeSwap v4 (Infinity) Stablecoin Pools'
seo_title: 'Add Liquidity to PancakeSwap v4 Stable Pools'
slug: pancakeswap-infinity-stablecoin-pools
date: '2026-12-18'
excerpt: How to add liquidity to PancakeSwap v4, now called Infinity, stablecoin pools. LBAMM vs CLAMM vs StableSwap, step-by-step setup, fees, CAKE rewards and the risks to know.
cover: /blog/img/pancakeswap-infinity-stablecoin-pools-cover.webp
cover_alt: Two giant planets over glowing golden pools under a warm sky with a small walking figure, beside the headline PancakeSwap v4 stablecoin pools.
tags:
- Guide
- BNB Chain
---

PancakeSwap v4 is now called PancakeSwap Infinity. To add liquidity to an Infinity stablecoin pool, open the Liquidity page, switch to the Infinity view, pick a pool such as USDT/USDC, choose the pool type and price range, enter amounts, approve both tokens and confirm. Liquidity Book (LBAMM) and StableSwap pools suit stable pairs best.

:::note Not affiliated
DegenKit is independent and not affiliated with PancakeSwap or BNB Chain. Steps follow PancakeSwap's published guides; the interface may change.
:::

:::note Key facts
- **Renamed:** PancakeSwap v4 became **Infinity**, live since **April 2025**.
- **Pool types:** CLAMM, LBAMM and **Infinity StableSwap** (permissionless).
- **Chains:** BNB Chain, Base, Robinhood Chain (July 2026) and Arc (September 2026) (Crypto Briefing).
- **Volume:** Infinity daily volume ran about **$270–290M** in 2026, much of it stablecoin pairs.
:::

## Which pool type fits stablecoins?

| Type | How it works | Best for |
|---|---|---|
| LBAMM (Liquidity Book) | Liquidity in price bins | Passive LPs on stable pairs |
| CLAMM (concentrated) | Liquidity in a chosen range | Active LPs who adjust ranges |
| Infinity StableSwap | Curve-style math via a hook | Tightly pegged pairs like USDT/USDC |

PancakeSwap describes LBAMM as ideal for passive liquidity providers on low-volatility pairs.

![PancakeSwap Infinity pool types: LBAMM bins, CLAMM ranges and StableSwap for pegged pairs.](/blog/img/pancakeswap-infinity-stablecoin-pools-1.webp "Pick the pool type.")

## How do you add liquidity step by step?

1. **Open PancakeSwap** and go to **Liquidity**.
2. **Toggle Infinity** to see hook-enabled pools.
3. **Choose the pair**, for example USDT/USDC, and the pool type.
4. **Set the range**: narrow for stable pairs, around 1.00.
5. **Enter amounts** for both tokens.
6. **Approve** each token, then **confirm** the deposit.
7. **Check your position** under My Positions.

## What fees and rewards do LPs earn?

LPs earn a share of trading fees when their liquidity is used. Infinity lets pools use static or dynamic fees set by hooks. Under the CAKE Emission Program, liquidity added to selected Infinity pools can earn CAKE automatically. Check each pool's fee and reward status before depositing.

![How to add liquidity to PancakeSwap Infinity stablecoin pools in 20 seconds: pool type, range, deposit and rewards.](/blog/img/pancakeswap-infinity-stablecoin-pools-demo.mp4)

## Can you create your own stablecoin pool?

Yes. Infinity StableSwap pools are permissionless: anyone can create one from the Farm/Liquidity page with Create Pool. For a new token, though, pairing with BNB or a stablecoin in a standard pool is more common. See [add liquidity on PancakeSwap](/blog/add-liquidity-pancakeswap/) and [SOL or USDC liquidity pair](/blog/sol-or-usdc-liquidity-pair/).

![Adding a new token on PancakeSwap: create the token, choose a pair, add liquidity, lock the position.](/blog/img/pancakeswap-infinity-stablecoin-pools-2.webp "From token to pool.")

## What are the specific risks for stablecoin LPs?

- **Depeg risk:** if one stablecoin loses its peg, the pool fills with the weaker coin.
- **Out-of-range:** concentrated positions stop earning when price leaves the range.
- **Hook risk:** custom hooks add contract complexity.
- **Smart-contract risk** in any DeFi pool.

## How does this help token creators on BNB Chain?

Stablecoin pools give a token a steady quote price, which buyers may find easier to read than a BNB pair. Infinity also cut pool creation gas sharply, per PancakeSwap's launch materials. See [create a BEP-20 token](/blog/bep20-token-generator/) and [what is a liquidity pool](/blog/what-is-a-liquidity-pool/).

## How do you manage the position after depositing?

Check your position weekly. In a concentrated or bin-based pool, earnings stop when the price leaves your range, so rebalance if one stablecoin drifts. Claim CAKE rewards if the pool earns them and decide whether to compound. Watch news on the stablecoins themselves: a depeg warning is the main reason to exit a stable pool early. Removing liquidity returns both tokens in their current ratio, plus earned fees.

## What are the risks?

- **Depegs** in stablecoin pairs.
- **Impermanent loss** in volatile pairs.
- **Interface changes**; follow the latest PancakeSwap guide.

You can lose money in crypto. This is not financial advice.

## FAQ

### Is PancakeSwap v4 the same as Infinity?

Yes. PancakeSwap renamed v4 to Infinity when it launched in April 2025.

### Which pool is best for USDT/USDC?

LBAMM or StableSwap pools suit tightly pegged pairs; CLAMM works for active range management.

### Do Infinity pools earn CAKE?

Selected Infinity pools earn CAKE emissions automatically under PancakeSwap's program.

## Sources

- [PancakeSwap blog: How to add liquidity on Infinity](https://blog.pancakeswap.finance/articles/otkrytie-dostupnogo-servisa-dlya-1-5-millionov-)
- [PancakeSwap docs: Infinity StableSwap](https://docs.pancakeswap.finance/trade/stableswap/infinity-stableswap)
- [Crypto Briefing: PancakeSwap Infinity passes $150B](https://cryptobriefing.com/pancakeswap-infinity-150-billion-trading-volume/)

Create a BEP-20 token for your pool on the [DegenKit token generator](/launch/).
