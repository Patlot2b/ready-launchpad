import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Public GIWA Sepolia RPC is a development fallback. Set GIWA_SEPOLIA_RPC_URL
// in Vercel to a dedicated provider for reliable production reads.
const PUBLIC_GIWA_SEPOLIA_RPC = "https://sepolia-rpc.giwa.io";

type RpcPayload = {
  result?: string;
  error?: { message?: string };
};

async function rpcRequest(rpc: string, method: string): Promise<string> {
  const response = await fetch(rpc, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: [] }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) throw new Error(`RPC returned HTTP ${response.status}`);
  const payload = await response.json() as RpcPayload;
  if (payload.error) throw new Error(payload.error.message || "RPC request failed");
  if (!payload.result) throw new Error("Invalid RPC response");
  return payload.result;
}

export async function GET() {
  const configuredRpc = process.env.GIWA_SEPOLIA_RPC_URL || process.env.NEXT_PUBLIC_GIWA_RPC_URL;
  const rpc = configuredRpc || PUBLIC_GIWA_SEPOLIA_RPC;

  try {
    const chainId = await rpcRequest(rpc, "eth_chainId");
    if (chainId.toLowerCase() !== "0x164ce") {
      throw new Error(`Wrong RPC chain: ${chainId || "unknown"}`);
    }

    const block = await rpcRequest(rpc, "eth_blockNumber");
    return NextResponse.json({
      ok: true,
      block: BigInt(block).toString(),
      provider: configuredRpc ? "configured" : "public-fallback",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "RPC request failed";
    return NextResponse.json({ ok: false, block: "—", error: message }, { status: 502 });
  }
}
