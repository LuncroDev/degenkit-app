---
title: 'Pump.fun Creator Rewards Explained: Fees, Tiers and Payouts'
seo_title: 'Pump.fun Creator Rewards Explained'
slug: pump-fun-creator-rewards
date: '2026-12-18'
excerpt: Pump.fun creator rewards explained. What creators earn on the bonding curve and on PumpSwap, how the fee tiers change with market cap, and what it means for a launch.
cover: /blog/img/pump-fun-creator-rewards-cover.webp
cover_alt: A glowing green crystal with a coin glyph hovering over rings of light as a figure walks toward it, beside the headline Pump.fun creator rewards.
tags:
- Explainer
- Solana
---

Pump.fun creator rewards are the share of trading fees paid to the wallet that launched a coin. On the bonding curve, creators get 0.30% of each trade. After graduation to a PumpSwap canonical pool, the creator share depends on market cap: it rises to 0.95% in the 420–1,470 SOL tier, then steps down to 0.05% for very large coins. Creator fees started on May 13, 2025.

:::note Not affiliated
DegenKit is independent and not affiliated with pump.fun or PumpSwap. Fees are from pump.fun's fee page, last updated December 7, 2026, and may change.
:::

:::note Key facts
- **Curve:** creator **0.30%**, protocol **0.95%**, total **1.25%**.
- **PumpSwap 0–420 SOL:** creator 0.30%, protocol 0.93%, LP 0.02%.
- **PumpSwap 420–1,470 SOL:** creator **0.95%**, protocol 0.05%, LP 0.20%.
- **Top tier (98,240 SOL+):** creator **0.05%**, total 0.30%.
:::

## How much do creators earn on the curve?

Every buy and sell on the bonding curve pays 1.25%. The creator wallet gets 0.30% of the trade value, the protocol keeps 0.95%. Pump.fun adds its Block0 fee to the protocol share for same-block trades since December 4, 2026. See [pump.fun bonding curve explained](/blog/pump-fun-bonding-curve-explained/).

![Pump.fun creator rewards on the curve: 0.30 percent creator, 0.95 percent protocol, 1.25 percent total.](/blog/img/pump-fun-creator-rewards-1.webp "The curve split.")

## How do PumpSwap tiers work?

| Market cap (SOL) | Creator | Protocol | LP | Total |
|---|---|---|---|---|
| 0–420 | 0.300% | 0.930% | 0.020% | 1.250% |
| 420–1,470 | 0.950% | 0.050% | 0.200% | 1.200% |
| Higher tiers | Steps down | — | — | Falls |
| 98,240+ | 0.050% | — | — | 0.300% |

Only canonical pools pay creators. Non-canonical PumpSwap pools pay the creator nothing: 0.05% protocol and 0.25% LP. USDC-quoted coins use matching tiers in USDC.

## What do the numbers mean in practice?

A coin doing 1,000 SOL of curve volume pays its creator about 3 SOL. A coin in the 420–1,470 SOL tier doing 1,000 SOL of daily volume pays about 9.5 SOL a day to its creator. Most coins never graduate or keep volume, so most creator rewards are small. See [is memecoin trading dead](/blog/is-memecoin-trading-dead/).

![Pump.fun creator rewards in 20 seconds: curve share, PumpSwap tiers and what creators really earn.](/blog/img/pump-fun-creator-rewards-demo.mp4)

## Do creator rewards change incentives?

Ongoing fees reward creators who keep a coin active after launch, rather than selling and leaving. They also make wash trading tempting, because volume pays the creator. Buyers should look at unique traders, not just volume. See [meme coin virality signals](/blog/meme-coin-virality-signals/).

![Creator rewards incentives: rewards for staying active, but volume can be faked; check unique traders.](/blog/img/pump-fun-creator-rewards-2.webp "Volume is not trust.")

## How does this compare with other models?

- **Pons V1** on Robinhood Chain: 1% fee, 70% to the creator for current launches (Decrypt). See [what is Pons launchpad](/blog/what-is-pons-launchpad-robinhood-chain/).
- **Clanker** on Base: trading fees split between Clanker, the interface and the creator.
- **Your own token**: no platform fee share; on EVM chains you can set a buy and sell tax instead. See [how token buy and sell tax works](/blog/how-token-buy-sell-tax-works/).

## How do creators claim rewards?

Pump.fun's fee page says creators receive a portion of fees on every trade but does not describe the claim steps; check the pump.fun app for the current process. Never use third-party "claim" sites shared in DMs.

## Do rewards change after a program upgrade?

They can. Pump.fun's fee page lists a program upgrade on November 27, 2026 and new platform fees in October and November 2026. Check the page before relying on a number.

## What are the risks?

- **Fee changes** by the platform.
- **Wash-trading incentives** that distort volume.
- **Phishing** using fake reward claims.

You can lose money in crypto. This is not financial advice.

## FAQ

### How much do pump.fun creators earn?

0.30% of curve trades, then 0.05% to 0.95% on PumpSwap canonical pools depending on market cap.

### When did pump.fun creator fees start?

For coins on the curve or PumpSwap from May 13, 2025, per pump.fun's fee page.

### Do creators earn on all PumpSwap pools?

No. Only canonical pools; non-canonical pools pay the creator 0%.

## Sources

- [pump.fun: Fees](https://pump.fun/docs/fees)
- [The Block: PumpSwap launch](https://www.theblock.co/post/347360/pump-fun-launches-dex-called-pumpswap-to-instantly-migrate-graduated-tokens)
- [Decrypt: What is Pons?](https://decrypt.co/resources/what-is-pons-the-robinhood-chain-meme-coin-launchpad-explained)

Set your own token rules with the [DegenKit token generator](/launch/).
