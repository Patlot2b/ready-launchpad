import { NextResponse } from "next/server";
import { createPublicClient, http } from "viem";
import { getAmmoraV4ConfigAtBlock, giwaSepoliaAutoRouteDeployment, giwaSepoliaAutoRoute, resolveAmmoraFinalizedHead, verifyAmmoraV4CoreAtBlock } from "@ammora-protocol/sdk";
import { giwaSepolia } from "@/lib/chain";

export const dynamic = "force-dynamic";

const DEPLOYMENT = giwaSepoliaAutoRouteDeployment;
const LAUNCH = DEPLOYMENT.contracts.launch;
const CORE = { configRegistry: LAUNCH.configRegistry, launchFactory: LAUNCH.factory, graduationAdapter: LAUNCH.graduationAdapter, feePolicy: LAUNCH.feePolicy };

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
    if (DEPLOYMENT.chain.id !== 91342 || LAUNCH.protocolVersion !== 4) {
      return NextResponse.json({ error: "SDK catalog is not the expected GIWA Sepolia V4 auto-route deployment." }, { status: 502 });
    }
    const registryCode = await client.getBytecode({ address: LAUNCH.configRegistry });
    if (!registryCode || registryCode === "0x") {
      return NextResponse.json({ error: "The configured auto-route Registry has no contract code at this RPC." }, { status: 502 });
    }
    const snapshotBlock = await resolveAmmoraFinalizedHead([client], giwaSepoliaAutoRoute.finality);
    await verifyAmmoraV4CoreAtBlock(client, CORE, snapshotBlock);
    const entry = await getAmmoraV4ConfigAtBlock(client, LAUNCH.configRegistry, BigInt(id), snapshotBlock);
    const quarantined = BigInt(id) === BigInt(6);
    const compounding = Number(entry.config.migrationMode) === 1;
    const notice = quarantined
      ? "Config 6 is quarantined for new launches. Do not use it as a launch template."
      : compounding
        ? "This Config uses Compounding graduation (migrationMode 1), not Concentrated. It requires a separate review of complete compounding economics, derived base/quote reserves, leftover handling, LP compounding policy and its claim path. Registry enabled status is not graduation-safety approval. Read-only inspection only; launch execution remains disabled."
        : "A readable Config is not automatically qualified for launch. Review all economics and graduation reserves, including derived base inventory when migrationBaseThreshold is zero, before any use.";
    return NextResponse.json({
      chainId, generation: "auto-route", registry: LAUNCH.configRegistry, configId: id,
      snapshotBlock: snapshotBlock.toString(), enabled: entry.enabled,
      configHash: entry.configHash, config: jsonSafe(entry.config), segments: jsonSafe(entry.segments),
      safety: {
        launchExecutionEnabled: false, coreVerifiedAtSnapshot: true, quarantined,
        notice,
      },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Config read failed.";
    return NextResponse.json({ error: message, configId: id }, { status: 502 });
  }
}
