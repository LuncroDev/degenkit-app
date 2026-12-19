---
slug: scanner
section: solana
order: 8
emoji: "◈"
title: Scanner
desc: Check any Solana token's authorities and holder concentration with a heuristic risk score.
updated: 2026-12-19
---

Paste any Solana **token mint** to see:

- Whether mint and freeze authority are still active.
- How concentrated the holders are.
- A **heuristic risk score** based on those signals.

The Scanner is read-only and doesn't need a signature.

## ⚠️ What the score is not

The score is a quick signal, not a verdict. It does **not** verify liquidity locks, team allocations or off-chain intent. Always do your own research.

## 🧭 How to read it

- **Authorities active** means the creator can still change supply or freeze accounts.
- **Few wallets hold most of the supply** means a handful of people can move the price.

Read more in [How to spot rug pull risk](/blog/how-to-spot-rug-pull-risk/), [How to spot a honeypot token](/blog/how-to-spot-a-honeypot-token/) and [How to read a holder bubblemap](/blog/how-to-read-a-holder-bubblemap/).

## Further reading

For a full walkthrough with examples, read [Solana token scanner: what every check means](/blog/solana-token-scanner/).

## ❓ Questions

### Is the Solana token scanner free?

Yes. It is read-only, has no service fee and doesn't need a wallet signature.

### Does a low risk score mean a token is safe?

No. The score covers authorities and holder concentration only. It can't see liquidity locks, team plans or anything off-chain.

### Is this a wallet analyzer?

No. The Scanner checks a token mint, not a wallet's history. Paste the token's mint address, not a wallet address.

### Can it scan tokens on Ethereum or Base?

No. The Scanner reads Solana token mints. For EVM tokens, read [how to read a token page on Etherscan and Blockscout](/blog/read-token-page-etherscan-blockscout/).

### What should I check after the scan?

Whether liquidity is locked or burned, how the top holders got their tokens, and whether the contract address matches the project's official links.
