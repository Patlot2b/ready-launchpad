import { NextResponse } from "next/server";
import { createPublicClient, http } from "viem";
import {
  giwaSepoliaAutoRouteDeployment,
  parseAmmoraV4LaunchCreatedReceipt,
} from "@ammora-protocol/sdk";
import { giwaSepolia } from "@/lib/chain";

export const dynamic = "force-dynamic";

const PAGE_BLOCKS = BigInt(500);
const CONFIRMATIONS = BigInt(12);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const configuredStart = process.env.GIWA_LAUNCH_START_BLOCK;
  const fromText = searchParams.get("fromBlock") ?? configuredStart;

  if (!fromText || !/^\d+$/.test(fromText)) {
    return NextResponse.json({
      error: "Indexer start block belum dikonfigurasi. Set GIWA_LAUNCH_START_BLOCK ke block deployment LaunchFactory yang sudah diverifikasi.",
      setupRequired: true,
    }, { status: 400 });
  }

  const fromBlock = BigInt(fromText);
  const rpc = process.env.GIWA_SEPOLIA_RPC_URL || process.env.NEXT_PUBLIC_GIWA_RPC_URL || "https://sepolia-rpc.giwa.io";
  const deployment = giwaSepoliaAutoRouteDeployment;
  if (deployment.chain.id !== 91342 || deployment.contracts.launch.protocolVersion !== 4) {
    return NextResponse.json({ error: "SDK deployment catalog mismatch." }, { status: 500 });
  }
  const factory = deployment.contracts.launch.factory;
  const client = createPublicClient({ chain: giwaSepolia, transport: http(rpc, { timeout: 15_000 }) });

  try {
    const chainId = await client.getChainId();
    if (chainId !== 91342) {
      return NextResponse.json({ error: `RPC chain mismatch: expected 91342, received ${chainId}.` }, { status: 502 });
    }
    const code = await client.getBytecode({ address: factory });
    if (!code || code === "0x") {
      return NextResponse.json({ error: "SDK LaunchFactory has no bytecode at this RPC." }, { status: 502 });
    }
    const latest = await client.getBlockNumber();
    if (latest <= CONFIRMATIONS) {
      return NextResponse.json({ error: "Not enough confirmed blocks." }, { status: 503 });
    }
    const safeHead = latest - CONFIRMATIONS;
    if (fromBlock > safeHead) {
      return NextResponse.json({ error: "fromBlock is ahead of the confirmed snapshot." }, { status: 400 });
    }
    const toBlock = fromBlock + PAGE_BLOCKS - BigInt(1) > safeHead
      ? safeHead
      : fromBlock + PAGE_BLOCKS - BigInt(1);
    const logs = await client.getLogs({ address: factory, fromBlock, toBlock });
    const txHashes = [...new Set(logs.map((log) => log.transactionHash).filter((hash): hash is `0x${string}` => Boolean(hash)))];
    const launches: Array<{
      token: string; curve: string; configId: string; configHash: string;
      protocolVersion: number; transactionHash: string; blockNumber: string;
    }> = [];

    for (const hash of txHashes) {
      try {
        const receipt = await client.getTransactionReceipt({ hash });
        if (receipt.status !== "success" || receipt.blockNumber > safeHead) continue;
        const canonicalBlock = await client.getBlock({ blockNumber: receipt.blockNumber });
        if (canonicalBlock.hash !== receipt.blockHash) continue;
        const created = parseAmmoraV4LaunchCreatedReceipt(receipt, factory);
        launches.push({
          token: created.token,
          curve: created.curve,
          configId: created.configId.toString(),
          configHash: created.configHash,
          protocolVersion: Number(created.protocolVersion),
          transactionHash: receipt.transactionHash,
          blockNumber: receipt.blockNumber.toString(),
        });
      } catch {
        // Factory logs can include events other than LaunchCreated; only parsed receipts are listed.
      }
    }

    launches.sort((a, b) => BigInt(a.blockNumber) < BigInt(b.blockNumber) ? -1 : 1);
    return NextResponse.json({
      chainId, generation: "auto-route", factory, fromBlock: fromBlock.toString(),
      toBlock: toBlock.toString(), safeHead: safeHead.toString(),
      nextFromBlock: toBlock < safeHead ? (toBlock + BigInt(1)).toString() : null,
      scannedLogCount: logs.length, launchCount: launches.length, launches,
      notice: "Only canonical successful LaunchFactory receipts decoded by the official Ammora SDK parser are listed. The index is limited to the configured start block and 500-block pages.",
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Launch indexing failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
