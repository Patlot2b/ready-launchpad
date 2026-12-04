import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const rpc = process.env.GIWA_SEPOLIA_RPC_URL || process.env.NEXT_PUBLIC_GIWA_RPC_URL;
  if (!rpc) {
    return NextResponse.json({ ok: false, block: "—", error: "RPC URL not configured" }, { status: 503 });
  }

  try {
    const chainResponse = await fetch(rpc, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!chainResponse.ok) throw new Error(`RPC returned HTTP ${chainResponse.status}`);
    const chainPayload = await chainResponse.json() as { result?: string };
    if (chainPayload.result?.toLowerCase() !== "0x164ce") throw new Error(`Wrong RPC chain: ${chainPayload.result || "unknown"}`);

    const response = await fetch(rpc, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_blockNumber", params: [] }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`RPC returned HTTP ${response.status}`);
    const payload = await response.json() as { result?: string; error?: { message?: string } };
    if (!payload.result) throw new Error(payload.error?.message || "Invalid RPC response");
    return NextResponse.json({ ok: true, block: BigInt(payload.result).toString() });
  } catch (error) {
    const message = error instanceof Error ? error.message : "RPC request failed";
    return NextResponse.json({ ok: false, block: "—", error: message }, { status: 502 });
  }
}
