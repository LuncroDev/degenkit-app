---
title: 'Clanker Token Rug Pull or Scam? How to Check a Clanker Coin'
seo_title: 'Clanker Token Rug Pull or Scam? How to Check'
slug: clanker-token-rug-check
date: '2026-12-18'
excerpt: Is a Clanker token a rug pull or scam? How Clanker launches work on Base, why liquidity can't be pulled, where the real risks are, and a five-step check for any Clanker coin.
cover: /blog/img/clanker-token-rug-check-cover.webp
cover_alt: A dark red crystal with a warning glyph hovering over rings of light as a lone figure approaches, beside the headline Clanker token rug check.
tags:
- Guide
- Base
---

A Clanker token is a coin launched through Clanker, an automated token launcher on Base and other EVM chains. Each launch deploys an ERC-20, creates a Uniswap pool and locks the liquidity in a locker contract, so the creator cannot pull the pool. That blocks the classic rug pull. The remaining risks are dumping by large holders, copycat names and abandoned projects.

:::note Not affiliated
DegenKit is independent and not affiliated with Clanker, Farcaster, Base or Uniswap. Details come from public documentation and reporting.
:::

:::note Key facts
- **Launch:** ERC-20 plus a Uniswap pool paired with WETH, liquidity locked at deployment.
- **Chains:** Clanker v5 runs on Base, BNB Chain, Monad, Robinhood Chain and others (Clanker docs).
- **Fees:** trading fees split between Clanker, the interface used and the creator (The Block).
- **Scale:** nearly **13,000** launches a day at the February 2026 peak (BingX).
:::

## How does a Clanker launch work?

A creator gives a name, ticker and image through clanker.world, the API or a bot on Farcaster or X. Clanker deploys the token, opens a pool and sends the liquidity position to a locker. Trading fees from the pool flow back partly to the creator as rewards. No code is needed, which is why so many coins launch this way. See [what is a crypto launchpad](/blog/what-is-a-crypto-launchpad/).

![How a Clanker launch works: name and image in, ERC-20 deployed, Uniswap pool created, liquidity locked, fees shared.](/blog/img/clanker-token-rug-check-1.webp "One request, one locked pool.")

## Can Clanker liquidity be pulled?

Not by the code, according to public descriptions of the locker. Phemex describes Clanker's locker as holding the launch position with only a function to collect fees, no owner and no withdraw function. So the "remove liquidity and run" rug is not available to creators.

## What are the real risks?

| Risk | What happens |
|---|---|
| Holder dumping | Early buyers or the creator's wallets sell into the pool |
| Copycats | Several coins share a name or ticker |
| Abandonment | The creator stops posting; volume fades |
| Social hype | Bots and fake engagement inflate interest |
| Fee settings | Some launches use dynamic or high fees |

Clanker's own risk notes point out that most launched tokens lack long-term liquidity. See [how to spot rug pull risk](/blog/how-to-spot-rug-pull-risk/).

![Clanker token rug check in 20 seconds: how launches work, why liquidity is locked and what to check.](/blog/img/clanker-token-rug-check-demo.mp4)

## How do you check a Clanker coin?

1. **Confirm the contract address** from the creator's official post, not a reply.
2. **Check holders** on BaseScan: top wallets and how much they hold.
3. **Read the pool**: liquidity size and the swap fee.
4. **Check the creator** on Farcaster or X: history, followers, past launches.
5. **Watch first trades**: clustered buys in the first minutes can mean bundling.

![Five checks for a Clanker coin: official address, holders, pool and fee, creator history, first trades.](/blog/img/clanker-token-rug-check-2.webp "Check before you swap.")

## Why do so many Clanker coins fail?

Launching costs almost nothing, so many coins are experiments, jokes or AI-agent tests. Most never build a community. Fees on Clanker have swung widely: DefiLlama shows monthly fees of $22.39 million in February 2026 and about $413,500 in November 2026. Fewer buyers means thinner pools and faster drops. See [is memecoin trading dead](/blog/is-memecoin-trading-dead/).

## Clanker or your own token?

Clanker is quick and social. A token generator gives you control over supply, decimals, pool choice and when trading opens, and you lock or burn liquidity yourself with proof. See [Base token generator](/blog/base-token-generator/) and [doppler token contracts explained](/blog/doppler-token-contracts-explained/).

## What are the risks?

- **Large holders** selling into thin pools.
- **Copycat tokens** with the same name.
- **Fast fades** after launch hype.

You can lose money in crypto. This is not financial advice.

## FAQ

### Is Clanker a scam?

Clanker is a widely used launch tool. Individual coins launched with it can still fail or be dumped.

### Can a Clanker creator rug pull?

They cannot withdraw locked launch liquidity, but they or early buyers can sell tokens.

### Where do Clanker fees go?

Trading fees are split between Clanker, the interface used and the creator.

## Sources

- [Clanker docs (GitHub)](https://raw.githubusercontent.com/clanker-devco/DOCS/main/README.md)
- [The Block: Clanker team revenue](https://www.theblock.co/post/349549/clanker-team-earns-13-million-in-revenue-from-over-200000-tokens-on-base-in-just-five-months)
- [Phemex Academy: What is Clanker](https://phemex.com/academy/What-Is-Clanker)
- [DefiLlama: Clanker](https://defillama.com/protocol/clanker)

Launch your own Base token with full control on the [DegenKit token generator](/launch/).
