# READY LAUNCHPAD

A dark, responsive token-launchpad frontend for GIWA Sepolia. Palette: navy, violet, electric blue and cyan. No orange.

## Stack
- Next.js + TypeScript + Tailwind CSS
- viem wallet/chain primitives
- `@ammora-protocol/sdk@0.3.9`
- GIWA Sepolia chain ID `91342`, SDK generation `auto-route`

## Run locally

```bash
npm install
cp .env.example .env.local
# Set NEXT_PUBLIC_GIWA_RPC_URL to a verified GIWA Sepolia RPC endpoint.
npm run dev
```

## Important integration gate

This repository currently contains the frontend prototype and a deliberately fail-closed Ammora integration boundary. It does **not** submit token launches, trades, or graduation transactions yet. Before enabling writes, implement and verify the SDK 0.3.9 read/preview flow against the current `auto-route` deployment, inspect Config recipients/fees/vesting/LP distribution, and validate derived graduation reserves including `migrationBaseThreshold = 0`. Do not use the affected Config 6 identified in the official guide. Keep signer secrets out of the frontend and repository; wallet users must approve transactions themselves.

The SDK's `auto-route` label does not imply native-asset or aggregation-router support. Follow the official guide's ERC-20 quote-asset path and explicit deployment generation.

## Network and wallet

The app can connect to an injected EVM wallet, request GIWA Sepolia (chain ID 91342), and show a read-only RPC health check. The official public RPC is rate-limited and intended for development only. Configure a dedicated RPC for production.

## Safety

Wallet connection never asks for a private key or recovery phrase. Token creation, swaps, approvals, and other write transactions remain disabled. Dashboard token cards and statistics are sample data, not live indexed token data.

## Validation

Run `npm run typecheck` and `npm run build` before deployment. GitHub Actions runs both checks on pushes and pull requests.
