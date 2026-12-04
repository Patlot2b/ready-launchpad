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

The app includes read-only Ammora Config inspection, ERC-20 token inspection, a generic contract bytecode watchlist for operator-supplied addresses, a paginated LaunchFactory receipt indexer, and a per-launch V4 curve-state inspector. The owner label in the watchlist is user-supplied and is not represented as an onchain ownership verification. The indexer uses the SDK 0.3.9 `giwaSepoliaAutoRouteDeployment` catalog and `parseAmmoraV4LaunchCreatedReceipt`; it only lists successful canonical receipts at a 12-block confirmation depth. It scans 500-block pages and requires the verified LaunchFactory deployment start block as input. Each listed curve can also be inspected through the SDK's `AmmoraV4LaunchCurveClient.getStateAtBlock` at a 12-confirmation snapshot. The API verifies the reviewed V4 core, factory token-to-curve binding, fee policy address/version and snapshot consistency before returning state. Do not guess this block or use the affected Config 6 identified in the official guide. Keep signer secrets out of the frontend and repository; wallet users must approve transactions themselves.

The SDK's `auto-route` label does not imply native-asset or aggregation-router support. Follow the official guide's ERC-20 quote-asset path and explicit deployment generation.

## Contract watchlist

The operator-provided owner label and three supplied contract addresses are shown in a read-only watchlist. **Inspect all** checks the owner address and three contracts sequentially to reduce RPC rate-limit pressure. The summary counts successful results by classification and separately shows failed checks. The endpoint checks bytecode at a 12-confirmation GIWA Sepolia snapshot; an address without bytecode is classified as EOA/non-contract at that snapshot. For contracts, it attempts standard ERC-20 metadata/supply reads and checks the SDK-verified V4 core plus LaunchFactory `tokenForCurve` mapping. These are interface/registry checks only; they do not prove source verification, ownership, audit status, or security. EOA classification does not prove that the address owns any of the listed contracts.

## Launch indexer setup

For a persistent default cursor, set `GIWA_LAUNCH_START_BLOCK` on the server to the independently verified deployment block of the SDK-catalogued auto-route LaunchFactory. Leave the Launch directory cursor empty to use this server setting, or enter a block manually for a bounded scan. It scans at most 500 blocks per request and returns the next cursor; configure a dedicated RPC because public endpoints may rate-limit historical log queries.

## Network and wallet

The app can connect to an injected EVM wallet, request GIWA Sepolia (chain ID 91342), and show a read-only RPC health check. The official public RPC is rate-limited and intended for development only. Configure a dedicated RPC for production.

## Safety

Wallet connection never asks for a private key or recovery phrase. Token creation, swaps, approvals, and other write transactions remain disabled. Dashboard sample cards and aggregate statistics remain demo data, not live market data. The Launch directory is a separate receipt-backed list; it will only cover blocks from the start block supplied by the operator. Token inspection reads ERC-20 metadata and supply but does not establish price, liquidity, audit status, or Ammora provenance.

## Validation

Run `npm run typecheck` and `npm run build` before deployment. GitHub Actions runs both checks on pushes and pull requests.
