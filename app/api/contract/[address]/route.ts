import { NextResponse } from "next/server";
import { createPublicClient, getAddress, http, isAddress, keccak256, type Address } from "viem";
import { giwaSepolia } from "@/lib/chain";

export const dynamic = "force-dynamic";
const CONFIRMATIONS = BigInt(12);

export async function GET(_request: Request, context: { params: Promise<{ address: string }> }) {
  const { address: raw } = await context.params;
  if (!isAddress(raw)) return NextResponse.json({ error: "Masukkan alamat kontrak EVM yang valid." }, { status: 400 });

  const address = getAddress(raw) as Address;
  const rpc = process.env.GIWA_SEPOLIA_RPC_URL || process.env.NEXT_PUBLIC_GIWA_RPC_URL || "https://sepolia-rpc.giwa.io";
  const client = createPublicClient({ chain: giwaSepolia, transport: http(rpc, { timeout: 15_000 }) });

  try {
    const chainId = await client.getChainId();
    if (chainId !== 91342) return NextResponse.json({ error: `RPC chain mismatch: expected 91342, received ${chainId}.` }, { status: 502 });
    const latest = await client.getBlockNumber();
    if (latest <= CONFIRMATIONS) return NextResponse.json({ error: "Belum cukup blok terkonfirmasi." }, { status: 503 });
    const snapshotBlock = latest - CONFIRMATIONS;
    const block = await client.getBlock({ blockNumber: snapshotBlock });
    const code = await client.getBytecode({ address, blockNumber: snapshotBlock });
    if (!code || code === "0x") return NextResponse.json({ error: "Tidak ditemukan bytecode kontrak pada alamat ini di GIWA Sepolia." }, { status: 404 });

    return NextResponse.json({
      chainId, address, contract: true, bytecodeBytes: (code.length - 2) / 2,
      bytecodeHash: keccak256(code), snapshotBlock: snapshotBlock.toString(),
      snapshotHash: block.hash, confirmations: Number(CONFIRMATIONS),
      verification: "Bytecode ditemukan pada snapshot terkonfirmasi. Ini belum memverifikasi source code, standar ABI, kepemilikan, audit, atau hubungan dengan Ammora LaunchFactory.",
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Contract inspection failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
