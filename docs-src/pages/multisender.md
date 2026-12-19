---
slug: multisender
section: solana
order: 7
emoji: "⇉"
title: Multisender
desc: Send different, custom amounts of a Solana token to many wallets in one go: upload a CSV, review the totals and send in batches.
updated: 2026-12-19
---

**Multisender** lets you set a different amount for each recipient.

## 📝 Steps

1. Open **Multisender** and select your token.
2. Paste recipients, one per line, in the format `address,amount`.
3. Review totals and confirm. Large lists are sent in a few separate transactions.

```
9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin,1000
7vZdQwFhR3sT6nYk2hBp8mE5uLrJ1cXaVq4oGtDsNw9K,250
```

## 💸 Fee

**0.02 SOL per batch**, not per recipient.

## 🧾 How the list works

A **token multisender** sends one token to many wallets in as few transactions as possible. DegenKit's Multisender reads one recipient per line:

- **Format:** a Solana wallet address, a comma, then the amount in whole tokens.
- **Batches:** up to **8 recipients** go into each transaction. 40 recipients is 5 transactions and 5 signatures.
- **New holders:** if a recipient has no token account for your token, the transaction creates it and your wallet pays the rent deposit, about 0.00075 SOL for accounts opened since December 2026.

## 🧮 Example cost

Sending to 40 wallets takes 5 batches: 5 × 0.02 SOL = **0.10 SOL** in service fees, plus network fees and rent for any new token accounts.

## 🛡️ If something goes wrong

Each batch is a separate transaction. If one fails, the earlier batches have already been sent. Remove the paid lines from your list before you retry, so nobody is paid twice. Check each signature on the explorer if you are unsure.

## ✅ Tips

- Check your CSV for typos before sending. Transfers can't be undone.
- Make sure your wallet holds at least the total of all amounts.

Same amount for everyone? [Airdrop](/docs/airdrop/) is simpler. To prepare a clean list, read [how to prepare your recipient list](/blog/airdrop-multisender-csv-guide/) and [Airdrop vs Multisender](/blog/airdrop-vs-multisender/).

## ❓ Questions

### What is a token multisender?

A tool that sends a token to many wallets in batches instead of one transfer at a time. You paste a list of addresses and amounts, review the total and sign each batch.

### How many recipients can one transaction hold?

Eight. The limit keeps each transaction inside Solana's size limit. Longer lists are split automatically.

### Is the fee per recipient or per batch?

Per batch. Each batch of up to 8 recipients costs 0.02 SOL in service fees, plus the network fee.

### Can I send different amounts to each wallet?

Yes. That is what Multisender is for: every line carries its own amount.

### Can a multisend be undone?

No. Transfers on Solana are final, so check addresses and amounts before you sign.
