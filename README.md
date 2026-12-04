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

## Wallet and launch form

The interface supports injected-wallet connection for GIWA Sepolia. The launch preview uploads PNG, JPG, or WEBP images (up to 5 MB) to Pinata's public IPFS network through a server-side API route. The browser never receives the Pinata JWT. The endpoint checks the same-origin request, MIME type and file signature, and applies a persistent limit of 10 uploads per IP per hour using Upstash Redis. Token deployment remains disabled until the deployment and Config checks are complete. The uploaded CID is shown in the preview; token metadata persistence will be connected as part of the later launch workflow.

## Pinata image upload setup\n\nConfigure these server-side environment variables in Vercel (or the hosting provider): `PINATA_JWT`, `UPSTASH_REDIS_REST_URL`, and `UPSTASH_REDIS_REST_TOKEN`. Optionally set `PINATA_GATEWAY_URL` to an HTTPS Pinata gateway domain; the default is `https://gateway.pinata.cloud`. Never prefix these secrets with `NEXT_PUBLIC_` or commit real values. The upload endpoint fails closed with HTTP 503 until both Pinata and Upstash credentials are configured. Upstash Redis enforces a persistent limit of 10 uploads per IP per hour; do not remove this guard from a public deployment. The Pinata upload uses the V3 Files API and stores images on the public IPFS network.\n\n## Launch indexer setup

For a persistent default cursor, set `GIWA_LAUNCH_START_BLOCK` on the server to the independently verified deployment block of the SDK-catalogued auto-route LaunchFactory. Leave the Launch directory cursor empty to use this server setting, or enter a block manually for a bounded scan. It scans at most 500 blocks per request and returns the next cursor; configure a dedicated RPC because public endpoints may rate-limit historical log queries.

## Network and wallet

The app can connect to an injected EVM wallet, request GIWA Sepolia (chain ID 91342), and show a read-only RPC health check. The official public RPC is rate-limited and intended for development only. Configure a dedicated RPC for production.

## Safety

Wallet connection never asks for a private key or recovery phrase. Token creation, swaps, approvals, and other write transactions remain disabled. Dashboard listings and aggregate statistics are not populated with demo values; they remain empty or unavailable until a verified live index is configured. The Launch directory is a separate receipt-backed list; it will only cover blocks from the start block supplied by the operator. Token inspection reads ERC-20 metadata and supply but does not establish price, liquidity, audit status, or Ammora provenance.

## Validation

Run `npm run typecheck` and `npm run build` before deployment. GitHub Actions runs both checks on pushes and pull requests.

## Ammora deployment verification (read-only)

Install dependencies, then run `npm run verify:ammora` to authenticate the selected GIWA Sepolia auto-route SDK deployment against the reviewed runtime-code hash pins and Explorer source-verification checks. Run `npm run configs:ammora` to list the first 10 immutable Configs at the same SDK-reviewed finalized snapshot after verifying the V4 core. These commands make no wallet requests and send no transactions. Config 6 is quarantined by the readiness guidance; Config 10 is only a test observation and is not an automatic replacement. A Config must be reviewed for its full economics and derived Graduation reserves before any launch use. The public RPC may rate-limit reads; set `AMMORA_RPC_URL` to a dedicated GIWA Sepolia endpoint if needed.

The runtime-pin snapshot is copied from Ammora's published SDK 0.3.9 example source and carries its provenance metadata. Re-check the source pin and SDK deployment identity whenever the SDK or deployment generation changes.
