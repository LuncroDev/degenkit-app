---
slug: token-creator
section: solana
order: 1
emoji: "◆"
title: Token Creator (Solana)
desc: Create an SPL token with mint and freeze authority revoked and locked metadata, in one signature.
updated: 2026-12-19
---

The Token Creator mints a new **SPL token** on Solana and sends the whole supply to your wallet.

## 📝 The form

| Field | What it does |
|---|---|
| **Token name** | The long name, for example "Anka Coin" |
| **Symbol** | The short ticker, for example ANKA |
| **Decimals** | Between 0 and 9. Most tokens use 6 or 9 |
| **Total supply** | How many tokens exist. Fixed after creation |
| **Description** | A short line about the token |
| **Token image** | Optional. Uploaded and linked in the metadata. Leave empty to skip |

### ⚙️ Advanced

- **Manual metadata URI:** If you already host your metadata JSON, paste its link. The image upload is skipped.
- **Custom RPC:** Use your own Solana RPC endpoint instead of the default.

## 🔒 What's locked by default

- **Mint authority revoked:** nobody can create more tokens.
- **Freeze authority revoked:** nobody can freeze holders' accounts.
- **Metadata locked (immutable):** name, symbol and image can't be changed later.

:::note
Buyers look for exactly these three things. Keep the toggles on unless you have a specific reason.
:::

## ⛓️ What happens when you press Mint

One transaction creates the mint account, your token account, the supply and the metadata, then revokes the authorities. See [what you sign](/docs/security/) for details.

## 💸 Fee

**0.28 SOL** plus Solana's network fee and the account rent. Wallets on the free list pay no DegenKit service fee. See [Fees](/docs/fees/).

## 🧾 After minting

You get a **receipt** with the mint address, the transaction signature and a link to the explorer. Save the mint address: it's your token's identity.

## ❓ Questions

### What is a Solana token creator?

A tool that creates an SPL token for you without code. You fill in the name, symbol, decimals and supply, sign one transaction, and the whole supply lands in your wallet.

### How much does it cost to create a Solana token?

On DegenKit the service fee is 0.28 SOL, plus Solana's small network fee and the rent for the new accounts, all in the one transaction you sign.

### Is there an official Solana token creator?

No. Solana provides the SPL Token program, and creator tools such as DegenKit call that program for you. Use the links on [Official links](/docs/official-links/) to make sure you are on the real DegenKit.

### Can I create more tokens later?

Not with the default settings. Mint authority is revoked at creation, so the supply is fixed.

### Can I try it for free first?

Yes. Switch the network to Devnet and use free test SOL to rehearse the whole flow.

### Which wallets work?

Phantom, Solflare, Backpack and MetaMask's Solana wallet.
