---
slug: burn
section: solana
order: 5
emoji: "🔥"
title: Burn Token
desc: Permanently remove tokens from circulation by burning them from your own balance.
updated: 2026-12-19
---

Burning destroys tokens so they can't be used again. It reduces circulating supply.

## 📝 Steps

1. Open **Burn Token**.
2. Select the token and enter an amount (or use the max).
3. Review and confirm in your wallet.

## 🔥 What burning does on Solana

Token burning removes tokens from existence. On Solana the burn instruction lowers both your balance and the token's **total supply**, so explorers show the smaller supply straight away. It is different from sending tokens to a dead address, where the tokens still count in the supply.

People burn Solana tokens to:

- **Reduce supply** after a launch or as part of a published plan.
- **Remove an unsold or leftover allocation** so it can't be sold later.
- **Clean up** tokens they no longer want to hold.

Burning does not change the price by itself. Price depends on what buyers and sellers do in the pool.

## 🧮 Example

You hold 100,000,000 tokens of a 1,000,000,000 supply and burn 50,000,000. Your balance becomes 50,000,000 and the total supply becomes 950,000,000.

## 💸 Fee

**0.02 SOL** plus the network fee.

## 💡 Good to know

- You can only burn tokens in **your own** wallet.
- Burning is **permanent**.
- Burning tokens is different from burning LP tokens. To lock liquidity, read [How to lock liquidity on Solana](/blog/lock-liquidity-on-solana-burn-and-earn/).
- For the full picture, see [What burning tokens means](/blog/what-burning-tokens-means/).

## ❓ Questions

### What is token burning?

Permanently destroying tokens so they can never be used or traded again. The total supply goes down by the amount burned.

### How do I burn Solana tokens?

Open Burn Token, pick the token in your wallet, enter the amount and confirm the transaction. The service fee is 0.02 SOL plus the network fee.

### Can I burn tokens in someone else's wallet?

No. You can only burn tokens your connected wallet holds.

### Can a burn be reversed?

No. Burned tokens are gone for good, and with mint authority revoked nobody can create replacements.

### Does burning tokens raise the price?

Not automatically. It lowers supply, but the price only moves when people trade.
