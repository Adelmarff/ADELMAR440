# Arc Swap Test

Next.js dapp for Arc Testnet.

Features:

- Swap USDC and EURC through Circle App Kit.
- Connect browser wallets on Arc Testnet.
- Show balances for USDC and EURC.
- Send a zero-value GM transaction to spend USDC gas.

## Environment

Copy `.env.example` to `.env.local` for local development.

Required on the hosting provider:

```env
CIRCLE_KIT_KEY=KIT_KEY:<keyId>:<keySecret>
NEXT_PUBLIC_KIT_KEY=KIT_KEY:proxy:proxy
```

`CIRCLE_KIT_KEY` must stay server-side. Do not expose it in frontend code.

## Development

```bash
corepack pnpm install
corepack pnpm dev
```

Open `http://localhost:3000`.

## Build

```bash
corepack pnpm build
```

## Arc Testnet

- Chain ID: `5042002`
- RPC: `https://rpc.testnet.arc.network`
- Explorer: `https://testnet.arcscan.app`
- Gas token: `USDC`
