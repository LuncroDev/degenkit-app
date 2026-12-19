---
slug: tax-token
section: evm
order: 2
emoji: "%"
title: Tax Token
desc: Create an ERC-20 tax token with your own buy and sell rates on Ethereum, BNB Chain, Base, Robinhood Chain or Elysium, and manage it later.
updated: 2026-12-19
---

A **Tax Token** takes a percentage of each trade and sends it, in the token itself, to a wallet you choose.

## ⚙️ Settings

| Setting | What it does |
|---|---|
| **Buy tax** | Percentage taken when someone buys |
| **Sell tax** | Percentage taken when someone sells |
| **Tax receiver** | The wallet that receives the tax |

Rates can be anything from 0 to 100%. Rates above **10%** make buyers wary.

## 🔄 How the tax applies

- Tax applies **only** to trades against a liquidity pool you mark.
- Normal wallet-to-wallet transfers are **never** taxed.
- Tax starts working **after** you add liquidity and mark the pool address.

## 🛠️ Managing it later

Open **My Tokens** to:

- Change the buy and sell rates.
- Change the tax receiver.
- Mark the pool address.
- **Renounce ownership** to freeze the settings forever.

## 🔒 What it doesn't have

No mint function, no blacklist, no pause and no trading switch.

:::note
Read the full explanation in [How buy and sell tax works](/blog/how-token-buy-sell-tax-works/) and [Managing a tax token](/blog/manage-tax-token-renounce-ownership/).
:::

## ❓ Questions

### What is a tax token?

An ERC-20 token that takes a percentage of each buy or sell against its liquidity pool and sends it to a wallet the creator chose.

### Are normal transfers taxed?

No. Only trades against a pool you marked are taxed. Sending tokens between wallets is never taxed.

### Is the tax paid in ETH or in the token?

In the token itself. The tax receiver gets tokens, not ETH or BNB.

### Can I change the tax after launch?

Yes, from My Tokens, until you renounce ownership. After that the rates are fixed forever.

### What tax rate should I use?

The contract accepts 0 to 100%, but buyers are wary of anything above 10%. Check the real cost with the [token tax calculator](/tools/token-tax-calculator/).
