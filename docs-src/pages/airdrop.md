---
slug: airdrop
section: solana
order: 6
emoji: "✈"
title: Airdrop
desc: Airdrop a Solana token to many wallets at once: paste a list, send the same amount to every address in batches, and track each transfer.
updated: 2026-12-19
---

**Airdrop** sends one fixed amount to every address on your list.

## 📝 Steps

1. Open **Airdrop** and select your token.
2. Enter the **amount per wallet**.
3. Paste recipient addresses, **one per line**. Extra columns are ignored.
4. Review the summary and confirm. Large lists are split into a few transactions, and you sign each one.

## 💸 Fee

**0.02 SOL per batch**, not per recipient, plus network fees.

## ✅ Tips

- Test with 2 or 3 addresses first.
- Remove duplicates so nobody receives twice.
- Keep enough SOL for the network fees, including new token accounts for recipients.

## 🧮 What a Solana airdrop costs

An airdrop has three cost parts:

- **Service fee:** 0.02 SOL per batch. One batch holds up to **8 recipients**, so 100 wallets is 13 batches, or 0.26 SOL.
- **Network fee:** a tiny Solana fee for each transaction.
- **Token account rent:** if a recipient has never held your token, the transaction creates their token account and your wallet pays its rent deposit. For accounts opened since December 2026 that is about 0.00075 SOL each.

The form shows the service fee before you sign.

## 🛡️ Before you send

- **The amount is per wallet,** in whole tokens. 500 wallets at 1,000 tokens each needs 500,000 tokens in your wallet.
- **Keep the tab open** until the last batch confirms. Each batch is its own transaction and its own signature.
- **If a batch fails,** the batches before it have already landed. Remove the wallets that were paid, fix the problem and send the rest.
- **Airdrops are final.** Tokens sent to a wrong address can't be pulled back.

Need different amounts per person? Use [Multisender](/docs/multisender/). Not sure which? Read [Airdrop vs Multisender](/blog/airdrop-vs-multisender/).

## ❓ Questions

### How many wallets fit in one airdrop transaction?

Eight. Longer lists are split into batches of 8 recipients, and you sign one transaction per batch.

### Does the recipient need to do anything?

No. If they don't have a token account for your token yet, the airdrop transaction creates it and your wallet pays the small rent deposit.

### Can I use this to claim a free Solana airdrop?

No. This tool sends a token you already hold to wallets you choose. It doesn't find or claim airdrops from other projects.

### What is the difference between Airdrop and Multisender?

Airdrop sends the same amount to every address. Multisender takes an `address,amount` list, so each wallet can get a different amount. Both cost 0.02 SOL per batch.

### Is the fee charged per recipient?

No. The 0.02 SOL service fee is per batch of up to 8 recipients, plus Solana's network fee.
