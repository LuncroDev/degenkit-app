---
slug: evm-my-tokens
section: evm
order: 3
emoji: "▤"
title: My Tokens (EVM)
desc: See and manage the tokens you created with DegenKit on an EVM network.
updated: 2026-12-19
---

**My Tokens** lists the plain and tax tokens you created with DegenKit on the network you're connected to. It reads straight from **on-chain records**, not a third-party balance scan.

## 🛠️ What you can do

- See the tokens you created and their contract addresses.
- For tax tokens: change the buy and sell rates, set the tax receiver, mark the pool address and renounce ownership.

## ⚙️ How it works

Each DegenKit creator on an EVM network is a factory contract that keeps a record of the tokens it deployed and who deployed them. My Tokens asks the factory for the tokens created by your connected wallet, so the list is exact and doesn't depend on an indexer. Viewing it is free and needs no signature.

Because the record is per network, a token you made on Base shows only while your wallet is on Base.

## 💡 Tips

- Switch networks to see tokens you created elsewhere.
- Before renouncing ownership, double-check your tax settings. Renouncing freezes them forever.

## ❓ Questions

### Why don't I see a token I hold but didn't create?

My Tokens lists tokens your wallet created with DegenKit on the current network. Tokens you bought or received are in your wallet, not in this list.

### Can I change the name, symbol or supply here?

No. Those are permanent, and the contracts have no mint function.

### What happens when I renounce ownership of a tax token?

The buy and sell rates, the tax receiver and the marked pool are frozen forever. Nobody, including you, can change them again.

### Do changes to tax settings cost gas?

Yes. Each change is a transaction on that network, so you pay its gas.
