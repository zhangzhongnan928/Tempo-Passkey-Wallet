# Tempo Passkey Wallet

A simple passkey-based wallet for the [Tempo](https://tempo.xyz) blockchain, built with Next.js, viem/tempo, and Tailwind CSS.

## Features

- **Passkey Authentication** — Sign up and sign in with WebAuthn (Face ID, Touch ID, fingerprint). No passwords or seed phrases.
- **TIP-20 Token Management** — Add tokens by address or quick-add testnet defaults (pathUSD, AlphaUSD, BetaUSD, ThetaUSD). View balances with auto-refresh.
- **Send Transfers** — Transfer TIP-20 tokens to any address, signed with your passkey.
- **Transfer Memos** — Attach optional 32-byte memos (invoice IDs, customer refs) for payment reconciliation via `transferWithMemo`.
- **Parallel Transactions** — Send multiple transfers concurrently using Tempo's expiring nonce system (TIP-1009). Supports two modes:
  - **Batch** — Bundle all transfers into a single atomic Tempo transaction (one passkey prompt).
  - **Parallel** — Sign each transfer sequentially, but they execute concurrently on-chain.
- **Configurable Gas Fee Token** — Choose which TIP-20 stablecoin to pay transaction fees with. Tempo has no native gas token — fees are paid in any USD-denominated TIP-20.

## Tech Stack

- [Next.js 15](https://nextjs.org/) (App Router)
- [viem](https://viem.sh/) + [viem/tempo](https://docs.tempo.xyz/sdk/typescript/) — Tempo blockchain client & WebAuthn account
- [Tailwind CSS v4](https://tailwindcss.com/)
- TypeScript

## Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Network

Connects to **Tempo Testnet (Moderato)**:

| Property | Value |
|---|---|
| Chain ID | `42431` |
| RPC | `https://rpc.moderato.tempo.xyz` |
| Explorer | `https://explore.tempo.xyz` |

Get testnet tokens from the [Tempo Faucet](https://docs.tempo.xyz/quickstart/faucet).

## Project Structure

```
src/
├── app/
│   ├── layout.tsx          # Root layout
│   ├── page.tsx            # Main page (auth gate)
│   └── globals.css         # Tailwind imports
├── components/
│   ├── PasskeyAuth.tsx     # WebAuthn sign up / sign in
│   ├── Wallet.tsx          # Main wallet shell with tabs
│   ├── TokenBalances.tsx   # Display TIP-20 balances
│   ├── AddToken.tsx        # Add tokens (quick-add or by address)
│   ├── TransferForm.tsx    # Single transfer with optional memo
│   ├── ParallelTransferForm.tsx  # Batch & parallel transfers
│   └── FeeTokenSelector.tsx      # Gas fee token picker
└── lib/
    ├── tempo.ts            # Viem clients, chain config, ABIs
    ├── credential-store.ts # Passkey credential persistence
    ├── token-store.ts      # Token list persistence
    └── fee-token-store.ts  # Fee token preference persistence
```

## License

MIT
