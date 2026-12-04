/**
 * Ammora integration boundary.
 * Never send a transaction from this module until the app has read and reviewed
 * the active SDK deployment, Registry, Config, recipients and graduation reserves.
 * In particular, do not hardcode the affected Config 6 from historical examples.
 */
export const ammoraSettings = {
  chainId: 91342,
  generation: 'auto-route' as const,
  sdkVersion: '0.3.9',
  mathVersion: '0.3.0',
};

export type LaunchDraft = {
  name: string;
  symbol: string;
  description: string;
  imageUrl: string;
  website?: string;
  saleSupply: string;
  quoteThreshold: string;
};

export type LaunchPreflight = {
  ready: boolean;
  blockers: string[];
  configId?: string;
  reviewHash?: string;
};

// TODO: Implement with the documented SDK 0.3.9 read/preview APIs after the
// live auto-route Registry and a qualified Config have been verified at one block.
export async function previewLaunch(_draft: LaunchDraft): Promise<LaunchPreflight> {
  return {
    ready: false,
    blockers: [
      'RPC endpoint has not been configured.',
      'A live auto-route Registry and qualified Config must be verified.',
      'Graduation reserves must be checked, including migrationBaseThreshold = 0.',
    ],
  };
}
