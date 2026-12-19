---
title: 'Sol Incinerator Explained: Close Token Accounts, Reclaim SOL'
seo_title: 'Sol Incinerator: Close Accounts and Reclaim SOL'
slug: sol-incinerator-reclaim-rent
date: '2026-12-18'
excerpt: Sol Incinerator and similar tools close empty Solana token accounts and return the rent deposit. How much SOL you can reclaim, how it works and what to watch for.
cover: /blog/img/sol-incinerator-reclaim-rent-cover.webp
cover_alt: A small figure on a dark shore under a black eclipse with a fiery orange corona, beside the headline Sol Incinerator explained.
tags:
- Guide
- Solana
---

Every token you hold on Solana lives in its own token account, and each account holds a small refundable SOL deposit called rent. When you sell a token, the empty account stays open with the deposit still inside. Sol Incinerator and similar tools close those empty accounts and send the SOL back to your wallet. Accounts opened before September 2026 hold about 0.00204 SOL each.

:::note Not affiliated
DegenKit is independent and not affiliated with Sol Incinerator, Raydium, Phantom or any tool named here. Verify any tool before connecting your wallet.
:::

:::note Key facts
- **Old deposit:** **0.00203928 SOL** per token account (accounts opened before September 2026).
- **New deposit:** about **0.00075 SOL** since the third rent cut on December 9, 2026. Accounts opened between September 11 and December 9 hold about 0.00149 SOL (Solana Compass).
- **Rule:** a token account must have a **zero balance** to close; wrapped SOL is the exception (Solana docs).
- **Sol Incinerator:** launched in December 2021 by the Sol Slugs team (Solana Compass).
:::

## Why do empty token accounts hold SOL?

Solana charges rent for storage: every account keeps a minimum SOL balance so the network is paid for the space it uses. Selling a token empties its balance but does not close the account. Solana does not close accounts automatically, so active traders build up dozens or hundreds of empty ones. See [Solana fees and rent explained](/blog/solana-fees-and-rent-explained/).

![Why empty Solana token accounts hold SOL: each token account keeps a rent deposit until it is closed.](/blog/img/sol-incinerator-reclaim-rent-1.webp "Empty, but not free.")

## How much SOL can you reclaim?

| Empty accounts | SOL at 0.00204 each |
|---|---|
| 15 | about 0.03 SOL |
| 100 | about 0.20 SOL |
| 500 | about 1.02 SOL |
| 900 | about 1.84 SOL |

Accounts opened after Solana's rent cuts hold less: about 0.00149 SOL if opened between September 11 and December 9, 2026, and about 0.00075 SOL since then. See [Solana rent cut SIMD-0437](/blog/solana-rent-cut-simd-0437/).

## How does a close-account tool work?

1. **Connect your wallet** to the tool.
2. **The tool scans** your token accounts and lists empty ones.
3. **You review** the list and the SOL you will get back.
4. **You sign** batched close instructions.
5. **The SOL** returns to the destination you approved, usually your wallet.

Raydium's reclaim page, for example, scans SPL Token and Token-2022 accounts read-only and only asks for a signature when you press reclaim.

![Sol Incinerator explained in 20 seconds: why accounts hold rent, how closing works and what to check.](/blog/img/sol-incinerator-reclaim-rent-demo.mp4)

## What about burning tokens?

Some tools also burn worthless tokens or NFTs so their accounts can be closed. Burning is permanent. Only burn tokens you are sure are worthless, and never burn a token you might want later. Wallets such as Phantom let you burn individual tokens manually.

## How do you stay safe?

- **Use known tools** and type the URL yourself; fake "rent reclaim" sites are a common drainer trick.
- **Read every signature**: a close should not transfer your tokens or SOL elsewhere.
- **Check the destination** of reclaimed SOL is your own wallet.
- **Start small**: close a few accounts first.

See [wallet security for token creators](/blog/wallet-security-for-token-creators/).

![How to reclaim SOL safely: known tools, read signatures, check destination, start with a few accounts.](/blog/img/sol-incinerator-reclaim-rent-2.webp "Read before you sign.")

## Does closing accounts affect token creators?

Closing an empty account does not change a token's supply or holders. For creators, rent matters at launch: creating a mint and metadata needs rent deposits too. Burning tokens does reduce supply. See [burn Solana tokens](/blog/burn-solana-tokens/).

## Can you close accounts without a tool?

Yes. Developers can use the Solana CLI or SDK close-account instruction, and some wallets let you burn a token and close its account from the token screen.

## What are the risks?

- **Drainer sites** posing as rent tools.
- **Accidental burns** of tokens you wanted.
- **Small gains** for light users; check fees first.

You can lose money in crypto. This is not financial advice.

## FAQ

### What is Sol Incinerator?

A Solana wallet tool that closes empty token accounts and burns unwanted tokens or NFTs to return rent SOL.

### How much SOL is in an empty token account?

About 0.00204 SOL for accounts opened before September 2026. Accounts opened between September 11 and December 9, 2026 hold about 0.00149 SOL, and newer ones about 0.00075 SOL.

### Is closing token accounts safe?

Yes, if the account is empty and you use a trusted tool. The network refunds the deposit.

## Sources

- [Solana docs: Close a token account](https://solana.com/developers/docs/tokens/basics/close-account)
- [Solana Compass: Sol Incinerator](https://solanacompass.com/projects/Sol_Incinerator)
- [Solana Compass: Reclaim token account rent](https://solanacompass.com/tools/solana-token-account-rent-reclaim)
- [Solana Compass: Rent reduction step 3 live on mainnet](https://solanacompass.com/news/solana-rent-reduction-step-3-is-live-on-mainnet-nearly-halving-new-account-deposits)
- [Raydium docs: Reclaimable rent](https://docs.raydium.io/solana-fundamentals/rent-and-reclaimable-rent)

Create a Solana token with clear rent costs on the [DegenKit token generator](/launch/).
