import { NextResponse } from "next/server";
import { createPublicClient, formatUnits, http, isAddress, getAddress } from "viem";
import { giwaSepolia } from "@/lib/chain";

export const dynamic = "force-dynamic";

const erc20ReadAbi = [
  { type: "function", name: "name", stateMutability: "view", inputs: [], outputs: [{ type: "string" }] },
  { type: "function", name: "symbol", stateMutability: "view", inputs: [], outputs: [{ type: "string" }] },
  { type: "function", name: "decimals", stateMutability: "view", inputs: [], outputs: [{ type: "uint8" }] },
  { type: "function", name: "totalSupply", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

export async function GET(_request: Request, context: { params: Promise<{ address: string }> }) {
  const { address: input } = await context.params;
  if (!isAddress(input)) {
    return NextResponse.json({ error: "Masukkan alamat kontrak EVM yang valid." }, { status: 400 });
  }

  const address = getAddress(input);
  const rpc = process.env.GIWA_SEPOLIA_RPC_URL || process.env.NEXT_PUBLIC_GIWA_RPC_URL || "https://sepolia-rpc.giwa.io";
  const client = createPublicClient({ chain: giwaSepolia, transport: http(rpc, { timeout: 12_000 }) });

  try {
    const chainId = await client.getChainId();
    if (chainId !== 91342) {
      return NextResponse.json({ error: `RPC chain mismatch: expected 91342, received ${chainId}.` }, { status: 502 });
    }
    const latest = await client.getBlockNumber();
    if (latest < BigInt(12)) {
      return NextResponse.json({ error: "Belum cukup blok terkonfirmasi untuk pembacaan stabil." }, { status: 503 });
    }
    const snapshotBlock = latest - BigInt(12);
    const code = await client.getBytecode({ address, blockNumber: snapshotBlock });
    if (!code || code === "0x") {
      return NextResponse.json({ error: "Tidak ditemukan bytecode kontrak pada alamat tersebut di GIWA Sepolia." }, { status: 404 });
    }

    const [name, symbol, decimals, totalSupply] = await Promise.all([
      client.readContract({ address, abi: erc20ReadAbi, functionName: "name", blockNumber: snapshotBlock }),
      client.readContract({ address, abi: erc20ReadAbi, functionName: "symbol", blockNumber: snapshotBlock }),
      client.readContract({ address, abi: erc20ReadAbi, functionName: "decimals", blockNumber: snapshotBlock }),
      client.readContract({ address, abi: erc20ReadAbi, functionName: "totalSupply", blockNumber: snapshotBlock }),
    ]);

    return NextResponse.json({
      chainId, address, name, symbol, decimals, totalSupply: totalSupply.toString(),
      totalSupplyFormatted: formatUnits(totalSupply, decimals),
      snapshotBlock: snapshotBlock.toString(), standard: "ERC-20 read methods",
      safety: "Data dibaca langsung dari kontrak pada snapshot terkonfirmasi. Ini tidak membuktikan token diterbitkan oleh Ammora LaunchFactory atau bahwa token aman.",
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Token lookup failed.";
    return NextResponse.json({ error: `Kontrak tidak merespons pembacaan ERC-20 standar: ${message}` }, { status: 422 });
  }
}
