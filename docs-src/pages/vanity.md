---
slug: vanity
section: solana
order: 9
emoji: "✦"
title: Vanity Address
desc: Generate a Solana address that starts with text you choose, entirely in your browser.
updated: 2026-12-19
---

A **vanity address** is a Solana keypair whose public address starts with letters you pick.

## 📝 Steps

1. Open **Vanity Address**.
2. Type the text the address should start with. Shorter is much faster.
3. Choose whether the match is **case-sensitive**. Ignoring case finds a match sooner.
4. Press start. The search runs in your browser tab, and you can stop it at any time.
5. When a match appears, copy the **address** and the **private key** and store the key somewhere safe.
6. Import the private key into a wallet that supports private key import to use the address.

## 🔐 Privacy

The keypair is generated **locally in your browser** and never sent anywhere. DegenKit cannot recover it.

:::warning Save the private key immediately
If you lose it, it's gone. Copy and store the private key safely as soon as you're happy with the result.
:::

## ⏱️ How long it takes

Only base58 characters are valid (no `0`, `O`, `I` or `l`). Each extra character multiplies the search time by roughly 58. Four or more characters can take a long time on a phone or laptop.

## Further reading

For a full walkthrough with examples, read [Solana vanity address: how to make a custom address](/blog/solana-vanity-address/).

## ❓ Questions

### Is a vanity address as secure as a normal address?

It is a normal Solana keypair. The risk is in how the key is generated and stored: only use a generator that runs locally, and never share the private key.

### Why can't I use 0, O, I or l?

Solana addresses use base58, which leaves those four characters out because they are easy to confuse.

### How long does a 4-character address take?

Each extra character makes the search about 58 times longer. Three characters is usually quick, four can take a long time on a laptop or phone, and longer text may not finish in a browser.

### Does DegenKit keep a copy of my private key?

No. The keypair is created in your browser and is never sent anywhere, so DegenKit cannot recover it if you lose it.

### Is the vanity generator free?

Yes. There is no service fee and no transaction to sign.
