import { NextResponse } from "next/server";
import { createPublicClient, http } from "viem";
import { getAmmoraV4ConfigAtBlock } from "@ammora-protocol/sdk";
import { giwaSepolia } from "@/lib/chain";

export const dynamic = "force-dynamic";

const AUTO_ROUTE_REGISTRY = "0x6d043014972b87406C4757a5f2d655A24e0b0aF9" as const;

function jsonSafe(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value, (_key, item) =>
    typeof item === "bigint" ? item.toString() : item
  ));
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^\d+$/.test(id) || BigInt(id) <= BigInt(0)) {
    return NextResponse.json({ error: "Config ID must be a positive integer." }, { status: 400 });
  }

  const rpc = process.env.GIWA_SEPOLIA_RPC_URL || process.env.NEXT_PUBLIC_GIWA_RPC_URL || "https://sepolia-rpc.giwa.io";
  const client = createPublicClient({ chain: giwaSepolia, transport: http(rpc, { timeout: 12_000 }) });

  try {
    const chainId = await client.getChainId();
    if (chainId !== 91342) {
      return NextResponse.json({ error: `RPC chain mismatch: expected 91342, received ${chainId}.` }, { status: 502 });
    }
    const registryCode = await client.getBytecode({ address: AUTO_ROUTE_REGISTRY });
    if (!registryCode || registryCode === "0x") {
      return NextResponse.json({ error: "The configured auto-route Registry has no contract code at this RPC." }, { status: 502 });
    }
    const latest = await client.getBlockNumber();
    if (latest < BigInt(12)) {
      return NextResponse.json({ error: "Not enough confirmed blocks for a stable read." }, { status: 503 });
    }
    const snapshotBlock = latest - BigInt(12);
    const entry = await getAmmoraV4ConfigAtBlock(client, AUTO_ROUTE_REGISTRY, BigInt(id), snapshotBlock);
    const quarantined = BigInt(id) === BigInt(6);
    return NextResponse.json({
      chainId, generation: "auto-route", registry: AUTO_ROUTE_REGISTRY, configId: id,
      snapshotBlock: snapshotBlock.toString(), enabled: entry.enabled,
      configHash: entry.configHash, config: jsonSafe(entry.config), segments: jsonSafe(entry.segments),
      safety: {
        launchExecutionEnabled: false, quarantined,
        notice: quarantined
          ? "Config 6 is quarantined for new launches. Do not use it as a launch template."
          : "A readable Config is not automatically qualified for launch. Review all economics and graduation reserves before any use.",
      },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Config read failed.";
    return NextResponse.json({ error: message, configId: id }, { status: 502 });
  }
}
