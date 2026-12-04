import { defineChain } from 'viem';
// Chain ID and SDK generation are taken from the official Ammora GIWA Sepolia guide.
export const giwaSepolia = defineChain({
  id: 91342,
  name: 'GIWA Sepolia',
  nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 },
  rpcUrls: { default: { http: [process.env.NEXT_PUBLIC_GIWA_RPC_URL || 'https://sepolia-rpc.giwa.io'] } },\n  blockExplorers: { default: { name: 'GIWA Sepolia Explorer', url: 'https://sepolia-explorer.giwa.io' } },
  testnet: true,
});
export const AMMORA_GENERATION = 'auto-route' as const;
