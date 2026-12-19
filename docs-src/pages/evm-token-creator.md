---
slug: evm-token-creator
section: evm
order: 1
emoji: "◆"
title: Token Creator (EVM)
desc: Create a fixed-supply ERC-20 or BEP-20 token on Ethereum, BNB Chain, Base, Robinhood Chain or Elysium.
updated: 2026-12-19
---

The EVM Token Creator makes a **fixed-supply** token and sends the whole supply to your wallet.

## 📝 Steps

1. Open your network: [Ethereum](/launch/ethereum/), [BNB Chain](/launch/bnb/), [Base](/launch/base/) [Robinhood Chain](/launch/robinhood/) or [Elysium](/launch/elysium/).
2. Connect your wallet. If it's on another network, accept the switch request.
3. Fill in **name**, **symbol** and **total supply**.
4. Review the summary, including the service fee.
5. Sign the transaction and wait for confirmation.

## 🔒 What you get

- **No mint function, ever.** The supply is created once, in this one transaction.
- **18 decimals**, the standard for ERC-20 tokens.
- Name and symbol are permanent.

## 💸 Fees

You pay network gas plus the service fee shown on the form. The service fee is read from the factory contract, so the amount you see is the amount charged. See [Fees](/docs/fees/).

## 🩵 Using Elysium

Elysium uses **HYPE** for gas and for the service fee, so keep some HYPE on Elysium before you start. The page asks your wallet to add or switch to the Elysium network; compare the chain ID it shows with Elysium's official channels. Both the fixed-supply Token Creator and the Tax Token are available. See [Supported networks](/docs/networks/).

## ➡️ Next steps

- 💧 Add liquidity on a DEX. See [Add liquidity on Uniswap](/blog/add-liquidity-uniswap-erc20/).
- 🔎 Learn to read the token page: [Etherscan and Blockscout](/blog/read-token-page-etherscan-blockscout/).

## ❓ Questions

### How do I create an ERC-20 token without coding?

Open the launcher for your network, connect your wallet, enter the name, symbol and total supply, and sign one transaction. The full supply is sent to your wallet.

### Can more tokens be minted later?

No. The contract has no mint function, so the supply you set is final for everyone, including DegenKit.

### How many decimals does the token have?

18, the ERC-20 standard that wallets and DEXs expect.

### What does ERC-20 token creation cost?

Network gas plus the service fee shown on the form. Gas is highest on Ethereum and much lower on Base, BNB Chain, Robinhood Chain and Elysium.

### Which networks can I use?

Ethereum, BNB Chain, Base, Robinhood Chain and Elysium. On BNB Chain the same token standard is called BEP-20.
