---
title: 'PonsLauncherToken Review: Audit Status, Rug Risk and Checks'
seo_title: 'PonsLauncherToken Review: Audit and Rug Risk'
slug: ponslaunchertoken-review
date: '2026-12-18'
excerpt: PonsLauncherToken explained. What the Pons launcher token contract does, V1 vs V2 audit status, snipe-tax and liquidity risks, and how to review a Pons token before buying.
cover: /blog/img/ponslaunchertoken-review-cover.webp
cover_alt: A glowing amber crystal with a magnifier glyph hovering over rings of light as a lone figure walks toward it, beside the headline PonsLauncherToken review.
tags:
- Guide
- Robinhood Chain
---

"PonsLauncherToken" refers to the token contract behind coins launched on Pons, the launchpad on Robinhood Chain. In Pons V1, each launch is a fixed-supply ERC-20 with liquidity locked so the creator cannot withdraw it. Pons V2 adds a bonding curve, creator taxes and snipe-tax exemptions, and was still listed as unaudited. Reviewing one means checking which version made it and how its settings were used.

:::note Not affiliated
DegenKit is independent and not affiliated with Pons, Pons Labs, Robinhood or Uniswap. Details below come from public reporting and documentation listed in the sources.
:::

:::note Key facts
- **V1:** fixed **1 billion** supply, Uniswap V3 pool, liquidity locked, **1%** trading fee (Decrypt).
- **V2:** bonding curve, graduates to Uniswap V4, liquidity locked permanently, optional creator tax, snipe tax.
- **Audit:** Pons said **V2 is unaudited** while reviews were pending (Decrypt).
- **Allegations:** a researcher alleged **$18.43M** in extractions across 53 launches; The Block could not replicate the total.
:::

## What is the Pons launcher token contract?

Mobula's integration docs call it the "launcher token contract". It exposes `getTokenInfo()`, which returns the deployer, logo, description and social links. The factory records each launch with the deployer, the paired token, the pool, a liquidity position ID and the block when launch restrictions end. That makes a Pons token easy to trace back to its creator and pool. See [what is Pons launchpad](/blog/what-is-pons-launchpad-robinhood-chain/).

![PonsLauncherToken basics: fixed supply ERC-20, factory record, locked liquidity position and launch restrictions.](/blog/img/ponslaunchertoken-review-1.webp "What the contract records.")

## How do V1 and V2 differ?

| | Pons V1 | Pons V2 |
|---|---|---|
| Launch | Token plus Uniswap V3 pool in one transaction | Bonding curve first |
| Supply | Fixed 1 billion | Whole supply on the curve |
| Liquidity | Locked, creator cannot withdraw | Locked permanently, no unlock function |
| Fees | 1%, 70% creator / 30% protocol | Shared by Pons, creator, optional buyback |
| Anti-snipe | Max 5% wallet in the launch window | 99% snipe tax decaying over 5 seconds |
| Audit | Live since July 2026 | Listed as unaudited, reviews pending |

Source: Decrypt's Pons explainer. Both versions remain live.

## Is a PonsLauncherToken audited?

The token contract itself is simple: a fixed-supply ERC-20. The risk sits around it, in launch settings. Pons said V2 was unaudited while reviews by SB Security, Dingbats and Pashov Audit Group were pending. An audit of the platform also does not tell you anything about a single creator's intentions. See [how to spot rug pull risk](/blog/how-to-spot-rug-pull-risk/).

![PonsLauncherToken review in 20 seconds: the contract, V1 vs V2, audit status and the checks to run.](/blog/img/ponslaunchertoken-review-demo.mp4)

## What are the real rug risks on Pons?

- **Snipe-tax exemptions (V2):** creators can exempt up to 32 addresses. The Block found nine V2 launches that exempted 15 to 25 wallets each, which then held 82% to 86% of supply.
- **Creator dumping:** locked liquidity does not stop holders, including the creator's wallets, from selling.
- **Creator tax:** V2 allows an optional tax, capped and fixed at launch. Check the rate.

Liquidity cannot be pulled on Pons, so the classic "remove liquidity" rug is blocked. The risk shifts to who holds the supply. See [check Pons launchpad token rug risk](/blog/check-pons-launchpad-token-rug-risk/).

## How do you review a Pons token step by step?

1. **Find the version:** V1 or V2 factory, from the explorer or the Pons page.
2. **Read the top holders** on the explorer. Exempt wallets holding most of the supply is a red flag.
3. **Check the creator tax** and fee split.
4. **Look at the first blocks:** who bought, and how much.
5. **Check the creator's history:** past launches by the same deployer.

![How to review a Pons token: version, top holders, creator tax, first buyers and deployer history.](/blog/img/ponslaunchertoken-review-2.webp "Five checks.")

## Is there a simpler alternative for creators?

If you want full control, you can create a plain or tax token on Robinhood Chain yourself and add liquidity on Uniswap, with no launchpad settings to explain. See [Pons vs create your own token](/blog/pons-vs-create-your-own-token-robinhood-chain/) and [Robinhood Chain liquidity lock](/blog/robinhood-chain-liquidity-lock/).

## What are the risks?

- **Unaudited V2** contracts.
- **Concentrated supply** in exempt wallets.
- **Fast price swings** in new launches.

You can lose money in crypto. This is not financial advice.

## FAQ

### What is PonsLauncherToken?

The token contract used for coins launched on Pons on Robinhood Chain: a fixed-supply ERC-20 registered by the Pons factory.

### Is Pons audited?

Pons said V2 was unaudited while third-party reviews were pending. V1 has been live since July 2026.

### Can a Pons creator pull liquidity?

Not by the documented design: V1 locks the pool and V2 locks it permanently. Supply held by insiders is the bigger risk.

## Sources

- [Decrypt: What is Pons? The Robinhood Chain launchpad explained](https://decrypt.co/resources/what-is-pons-the-robinhood-chain-meme-coin-launchpad-explained)
- [Mobula: Pons launchpad integration](https://docs.mobula.io/almanac/robinhood-launchpads/pons)
- [CoinMarketCap: What is Pons (PONS)?](https://coinmarketcap.com/cmc-ai/pons/what-is/)

Create your own Robinhood Chain token with the [DegenKit token generator](/launch/).
