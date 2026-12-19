---
slug: my-tokens
section: solana
order: 2
emoji: "▤"
title: My Tokens
desc: See every token in your wallet and its mint and freeze authority status at a glance.
updated: 2026-12-19
---

**My Tokens** lists the tokens held by your connected wallet and shows whether each token's **mint** and **freeze** authority is still active.

## 🔍 What you see

- Token name, symbol and balance.
- A status for mint authority and freeze authority: revoked or still active.
- A shortcut to manage that token.

## 🛠️ What you can do from here

- Revoke an active authority. See [Authorities](/docs/authorities/).
- Burn some of your balance. See [Burn Token](/docs/burn/).
- Update metadata if it isn't locked. See [Update Metadata](/docs/update-metadata/).

:::tip
Use this page after any launch to double-check that the authorities are really revoked.
:::

## ⚙️ How it works

My Tokens reads the token accounts of your connected wallet from the Solana network and looks up each token's mint. Viewing the list is free and needs no signature. A transaction is only created when you choose an action such as revoking an authority or burning.

The list follows the network selector, so a token created on Devnet shows on Devnet and a mainnet token shows on Mainnet.

## ❓ Questions

### Why is my token not showing?

Check that the right wallet is connected and that the network selector matches where the token lives. A token whose balance you sent away and whose account was closed no longer appears.

### What does an active mint authority mean?

Someone can still create more of the token. If you are the creator, you can revoke it from here. See [Authorities](/docs/authorities/).

### What does an active freeze authority mean?

Someone can freeze holders' token accounts. Buyers and scanners treat it as a risk, so most creators revoke it.

### Does My Tokens cost anything?

No. Looking is free. You only pay when you run a tool from it.
