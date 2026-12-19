---
title: 'Pump.fun Bonding Curve Explained: Price, Graduation and Fees'
seo_title: 'Pump.fun Bonding Curve Explained'
slug: pump-fun-bonding-curve-explained
date: '2026-12-18'
excerpt: The pump.fun bonding curve explained. How price rises with each buy, why graduation happens near 85 SOL rather than a fixed $69K, the 1.25% fee, and what happens after.
cover: /blog/img/pump-fun-bonding-curve-explained-cover.webp
cover_alt: A figure flying toward a glowing green ring inside a bright aurora light burst, beside the headline Pump.fun bonding curve explained.
tags:
- Explainer
- Solana
---

On pump.fun, a new token trades on a bonding curve: a formula that sets the price from how many tokens have been sold. Each buy raises the price and each sell lowers it, with no liquidity pool needed. When the curve sells out, at roughly 85 SOL raised, the token "graduates" and moves into a PumpSwap pool, where normal trading continues.

:::note Not affiliated
DegenKit is independent and not affiliated with pump.fun or PumpSwap. Figures are from pump.fun's fee page and public analysis and may change.
:::

:::note Key facts
- **Curve:** constant-product formula, like Uniswap v2 math (DEXTools).
- **Graduation:** at about **85 SOL**; the dollar value moves with SOL's price (CoinPaprika, Blockworks).
- **Curve fee:** **1.25%** per trade: 0.30% creator, 0.95% protocol (pump.fun, December 2026).
- **Graduation fee:** **0.015 SOL**; destination is **PumpSwap** since March 20, 2025.
:::

## How does the bonding curve set the price?

The curve holds the token supply on sale. Buyers send SOL in and get tokens out. The formula keeps a product of virtual reserves constant, so the more tokens have been bought, the higher the next token's price. Selling reverses the move. Early buyers pay the lowest prices, which is why snipers race for the first blocks.

![Pump.fun bonding curve: SOL in, tokens out, price rises along the curve until it sells out.](/blog/img/pump-fun-bonding-curve-explained-1.webp "Price follows supply sold.")

## What is graduation?

When all tokens on the curve are sold, the curve completes. Pump.fun then creates a PumpSwap pool and seeds it with liquidity. Bitquery's docs describe graduation as the moment all 800 million tradable tokens on the curve have been bought.

| Stage | Where it trades | Fees |
|---|---|---|
| Curve | Pump.fun bonding curve | 1.25% total |
| Graduation | Moves to PumpSwap | 0.015 SOL |
| After | PumpSwap pool | Tiered by market cap |

## Why is $69K not the real threshold?

The $69,000 figure is a snapshot from when SOL had a certain price. The threshold is set in SOL, about 85 SOL, so the dollar value rises and falls with SOL. In 2026 creators can also choose other quote assets, which complete at different dollar values. See [what is pump.fun](/blog/what-is-pump-fun/).

![Pump.fun bonding curve in 20 seconds: price per buy, graduation near 85 SOL and the move to PumpSwap.](/blog/img/pump-fun-bonding-curve-explained-demo.mp4)

## How many tokens graduate?

Very few. CoinPaprika puts the working range at 1.5% to 3% in the second half of 2026, with published estimates from 0.63% to 3.09% depending on the sample. Most curves never fill. See [is memecoin trading dead](/blog/is-memecoin-trading-dead/).

![Graduation odds: most curves never fill; 1.5 to 3 percent graduate in late 2026 estimates.](/blog/img/pump-fun-bonding-curve-explained-2.webp "Few make it.")

## What does burned liquidity not protect?

Graduated pools have their LP burned, so liquidity cannot be pulled. CoinPaprika notes that burning LP does not stop creator selling, sniping, manufactured volume, ticker collisions or serial deployers. See [pump.fun Block0 fee results](/blog/pump-fun-block0-fee-results/) and [how to read a holder bubblemap](/blog/how-to-read-a-holder-bubblemap/).

## Bonding curve or your own pool?

A bonding curve needs no starting liquidity, which makes launching cheap. Creating your own token and pool costs more up front but lets you set supply, decimals, pair and opening time. See [pump.fun vs Raydium](/blog/pump-fun-vs-raydium/) and [what is a crypto launchpad](/blog/what-is-a-crypto-launchpad/).

## What are virtual reserves?

The curve starts with "virtual" SOL and token reserves that do not exist as deposits but set the starting price. Real SOL from buyers is added on top. This lets the first buyer pay a low, defined price without the creator seeding any liquidity.

## What are the risks?

- **Sniped early supply** on the curve.
- **Low graduation odds.**
- **Fee and rule changes** by the platform.

You can lose money in crypto. This is not financial advice.

## FAQ

### How does the pump.fun bonding curve work?

A formula prices each token by how many have been sold; buys push the price up and sells push it down.

### At what market cap does pump.fun graduate?

At about 85 SOL raised on the curve; the dollar market cap depends on SOL's price.

### Where do tokens go after graduation?

Into a PumpSwap pool, pump.fun's own AMM, since March 20, 2025.

## Sources

- [pump.fun: Fees](https://pump.fun/docs/fees)
- [CoinPaprika: How crypto launchpads work](https://coinpaprika.com/education/crypto-launchpads-work/)
- [Blockworks: Pump.fun bonding curve](https://blockworks.com/analytics/pumpfun/pump-bonding-curve)
- [Bitquery: From pump.fun to PumpSwap](https://docs.bitquery.io/docs/examples/Solana/pump-fun-to-pump-swap)

Prefer your own pool? Create a Solana token on the [DegenKit token generator](/launch/).
