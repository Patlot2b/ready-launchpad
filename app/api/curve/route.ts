import { NextResponse } from "next/server";
import { createPublicClient, http, isAddress, type Address } from "viem";
import {
  AMMORA_FEE_POLICY_VERSION,
  AmmoraV4LaunchCurveClient,
  ammoraLaunchFactoryV4Abi,
  giwaSepoliaAutoRouteDeployment,
  parseAmmoraV4LaunchCreatedReceipt,
  verifyAmmoraV4CoreAtBlock,
} from "@ammora-protocol/sdk";
import { giwaSepolia } from "@/lib/chain";

export const dynamic = "force-dynamic";

const CONFIRMATIONS = 12n;
const jsonSafe = (_key: string, value: unknown) =>
  typeof value === "bigint" ? value.toString() : value;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawCurve = searchParams.get("address");
  if (!rawCurve || !isAddress(rawCurve)) {
    return NextResponse.json({ error: "Masukkan alamat curve EVM yang valid." }, { status: 400 });
  }

  const curve = rawCurve as Address;
  const deployment = giwaSepoliaAutoRouteDeployment;
  if (deployment.chain.id !== 91342 || deployment.contracts.launch.protocolVersion !== 4) {
    return NextResponse.json({ error: "SDK deployment catalog mismatch." }, { status: 500 });
  }

  const launch = deployment.contracts.launch;
  const core = {
    configRegistry: launch.configRegistry,
    launchFactory: launch.factory,
    graduationAdapter: launch.graduationAdapter,
    feePolicy: launch.feePolicy,
  };
  const rpc = process.env.GIWA_SEPOLIA_RPC_URL
    || process.env.NEXT_PUBLIC_GIWA_RPC_URL
    || "https://sepolia-rpc.giwa.io";
  const client = createPublicClient({
    chain: giwaSepolia,
    transport: http(rpc, { timeout: 15_000 }),
  });

  try {
    const chainId = await client.getChainId();
    if (chainId !== 91342) {
      return NextResponse.json({ error: `RPC chain mismatch: expected 91342, received ${chainId}.` }, { status: 502 });
    }

    const latest = await client.getBlockNumber();
    if (latest <= CONFIRMATIONS) {
      return NextResponse.json({ error: "Not enough confirmed blocks." }, { status: 503 });
    }
    const blockNumber = latest - CONFIRMATIONS;
    const block = await client.getBlock({ blockNumber });

    await verifyAmmoraV4CoreAtBlock(client, core, blockNumber);

    const code = await client.getBytecode({ address: curve, blockNumber });
    if (!code || code === "0x") {
      return NextResponse.json({ error: "Tidak ada bytecode curve pada snapshot terkonfirmasi." }, { status: 404 });
    }

    const sdk = new AmmoraV4LaunchCurveClient(client, curve, core);
    const state = await sdk.getStateAtBlock(blockNumber);
    if (state.asOfBlock !== blockNumber) {
      return NextResponse.json({ error: "Curve state tidak berasal dari snapshot block yang diminta." }, { status: 502 });
    }

    const factoryToken = await client.readContract({
      address: launch.factory,
      abi: ammoraLaunchFactoryV4Abi,
      functionName: "tokenForCurve",
      args: [curve],
      blockNumber,
    });

    if (factoryToken === "0x0000000000000000000000000000000000000000"
      || factoryToken.toLowerCase() !== state.baseToken.toLowerCase()
      || state.feePolicy.toLowerCase() !== launch.feePolicy.toLowerCase()
      || state.feePolicyVersion !== AMMORA_FEE_POLICY_VERSION) {
      return NextResponse.json({
        error: "Curve tidak terikat pada LaunchFactory dan fee policy V4 yang ditinjau.",
      }, { status: 409 });
    }

    return new Response(JSON.stringify({
      chainId,
      generation: "auto-route",
      factory: launch.factory,
      curve,
      token: state.baseToken,
      blockNumber: blockNumber.toString(),
      blockHash: block.hash,
      confirmations: Number(CONFIRMATIONS),
      status: state.status,
      statusLabel: ({
        0: "Uninitialized",
        1: "Active",
        2: "ReadyToMigrate",
        3: "Migrated",
      } as Record<number, string>)[state.status] ?? "Unknown",
      state,
      note: state.status === 1
        ? "Read-only confirmed snapshot. Re-quote and simulate before any wallet signature."
        : state.status === 2
          ? "Final fill is complete; migration is a separate transaction. Do not repeat the buy."
          : state.status === 3
            ? "Curve has migrated. Verify canonicalPool and migration receipt before switching trading."
            : "Curve is not active; trading is unavailable.",
    }, jsonSafe), { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Curve state inspection failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
