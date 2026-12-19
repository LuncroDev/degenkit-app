---
title: 'Pons Launch Locker Explained: How Pons Locks Liquidity'
seo_title: 'Pons Launch Locker Explained'
slug: pons-launch-locker
date: '2026-12-18'
excerpt: The Pons launch locker explained. How Pons locks liquidity on Robinhood Chain, the active and legacy locker contracts, V1 vs V2 locks, and what a lock does not protect.
cover: /blog/img/pons-launch-locker-cover.webp
cover_alt: A tiny figure on violet dunes facing a giant glowing arch gate with a lock glyph, beside the headline Pons launch locker explained.
tags:
- Explainer
- Robinhood Chain
---

The Pons launch locker is the contract that holds liquidity positions for tokens launched on Pons, the launchpad on Robinhood Chain. When a Pons token launches, its pool's liquidity is locked so the creator cannot withdraw it. V2 launches lock graduated liquidity permanently, with no unlock function. A lock blocks the classic liquidity pull, but not dumping by large holders.

:::note Not affiliated
DegenKit is independent and not affiliated with Pons, Pons Labs, Robinhood or Uniswap. Addresses below are as published by Mobula; always verify on the explorer.
:::

:::note Key facts
- **V1 locker:** `0x736D76699C26D0d966744cAe304C000d471f7F35` (listed as the active locker in Mobula's V1 guide).
- **Legacy V1 locker:** `0x31ca5E101941A93A7DD6d0497928700625CF54B5`.
- **V2 locker (PonsV2LaunchLocker):** `0x267444d099b10fb5ed7c3cc7b7c767adca574952` (Bitquery docs).
- **V1:** liquidity locked so the creator can't withdraw it; **V2:** locked permanently.
- **Pools:** Uniswap V3 (V1) and Uniswap V4 after graduation (V2).
:::

## What does a liquidity locker do?

A liquidity position is the receipt for tokens in a pool. On Uniswap V3 and V4, it is an NFT position. Whoever holds it can withdraw the liquidity. A locker contract holds that position instead of the creator, so nobody can pull the pool. It may still let fees be collected. See [Robinhood Chain liquidity lock](/blog/robinhood-chain-liquidity-lock/).

![How a liquidity locker works: the pool position goes to a locker contract, so the creator cannot withdraw it.](/blog/img/pons-launch-locker-1.webp "The position goes in, not out.")

## Which Pons lockers exist?

| Contract | Address | Role |
|---|---|---|
| Active factory | 0xA5aA…51feB | Launches new tokens |
| V1 locker (Mobula: active) | 0x736D…1f7F35 | Holds V1 launch positions (Uniswap V3) |
| Legacy factory | 0x0c37…F77a4 | Older launches |
| Legacy locker | 0x31ca…CF54B5 | Holds older launch positions |
| V2 locker | 0x2674…574952 | Holds graduated V2 pools (Uniswap V4) |

Full V1 addresses are in Mobula's Pons integration guide, and the V2 addresses are in Bitquery's Robinhood Chain docs. A V2 token's position sits in the V2 locker, so match the locker to the version. Copy addresses from documentation, never from social media replies.

## How do V1 and V2 locks differ?

- **V1:** each launch deploys the token and a Uniswap V3 pool paired with WETH, then locks the pool so the creator cannot withdraw it (Decrypt).
- **V2:** the token starts on a bonding curve. When it sells out, it graduates into a Uniswap V4 pool, and that liquidity is locked permanently, with no unlock function.

![Pons launch locker in 20 seconds: what a locker does, the active and legacy contracts, and what a lock cannot stop.](/blog/img/pons-launch-locker-demo.mp4)

## How do you verify a Pons lock?

1. **Open the token** on the Robinhood Chain explorer.
2. **Find the pool** and its liquidity position.
3. **Check the position owner:** it should be the Pons locker for that version (V1 or V2), not a personal wallet.
4. **Compare the locker address** with the published one.

The factory's `getLaunchedToken` record includes the position ID, which links the token to its locked position.

## What does a lock not protect against?

- **Holder dumping:** creators and early wallets can still sell tokens.
- **Exempt wallets:** in V2, snipe-tax exemptions let some wallets accumulate large shares. See [PonsLauncherToken review](/blog/ponslaunchertoken-review/).
- **Fake tokens:** copycats with the same name. Check the contract address.

![What a Pons liquidity lock does not stop: holder dumping, exempt wallets and fake copycat tokens.](/blog/img/pons-launch-locker-2.webp "Locked is not safe.")

## How does this compare with locking your own token?

When you create a token yourself, you add liquidity and then lock or burn the LP position with a locker of your choice. That gives you the same protection with full control over timing and pairs. See [lock liquidity on Ethereum, Base and BNB Chain](/blog/lock-liquidity-ethereum-base-bnb/) and [Pons vs create your own token](/blog/pons-vs-create-your-own-token-robinhood-chain/).

## Why do people search for the locker address?

When a new token launches, traders paste the deployer, pool and locker addresses into search to see what they are. Seeing an unfamiliar contract hold the liquidity can look suspicious. Matching it to the published Pons locker confirms the position sits in the launchpad's lock rather than in a personal wallet. That is a useful check, but only one of several. See [check Pons launchpad token rug risk](/blog/check-pons-launchpad-token-rug-risk/).

## What are the risks?

- **Contract risk** in locker code.
- **Supply concentration** despite locked liquidity.
- **Address spoofing** in social posts.

You can lose money in crypto. This is not financial advice.

## FAQ

### What is the Pons launch locker?

The contract that holds liquidity positions for Pons launches so creators cannot withdraw them.

### Can Pons liquidity be unlocked?

V2 graduated liquidity is locked permanently with no unlock function, per Decrypt. V1 locks the pool so the creator cannot withdraw it.

### Does a locked pool mean a token is safe?

No. It blocks liquidity pulls but not selling by large holders.

## Sources

- [Mobula: Pons launchpad integration](https://docs.mobula.io/almanac/robinhood-launchpads/pons)
- [Bitquery: Robinhood Chain and Pons contract addresses](https://docs.bitquery.io/docs/blockchain/robinhood/)
- [Decrypt: What is Pons?](https://decrypt.co/resources/what-is-pons-the-robinhood-chain-meme-coin-launchpad-explained)
- [Uniswap docs: Concentrated liquidity](https://docs.uniswap.org/concepts/protocol/concentrated-liquidity)

Create your own Robinhood Chain token with the [DegenKit token generator](/launch/).
