import { NextResponse } from "next/server";
import {
  createPublicClient, getAddress, http, isAddress, keccak256,
  type Address, formatUnits,
} from "viem";
import {
  ammoraLaunchFactoryV4Abi,
  giwaSepoliaAutoRouteDeployment,
  verifyAmmoraV4CoreAtBlock,
} from "@ammora-protocol/sdk";
import { giwaSepolia } from "@/lib/chain";
import { classifyContract, getBytecodeBytes } from "@/lib/contract-classification.mjs";

export const dynamic = "force-dynamic";
const CONFIRMATIONS = BigInt(12);
const erc20ReadAbi = [
  { type: "function", name: "name", stateMutability: "view", inputs: [], outputs: [{ type: "string" }] },
  { type: "function", name: "symbol", stateMutability: "view", inputs: [], outputs: [{ type: "string" }] },
  { type: "function", name: "decimals", stateMutability: "view", inputs: [], outputs: [{ type: "uint8" }] },
  { type: "function", name: "totalSupply", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

export async function GET(_request: Request, context: { params: Promise<{ address: string }> }) {
  const { address: raw } = await context.params;
  if (!isAddress(raw)) return NextResponse.json({ error: "Masukkan alamat EVM yang valid." }, { status: 400 });

  const address = getAddress(raw) as Address;
  const deployment = giwaSepoliaAutoRouteDeployment;
  const launch = deployment.contracts.launch;
  const core = {
    configRegistry: launch.configRegistry,
    launchFactory: launch.factory,
    graduationAdapter: launch.graduationAdapter,
    feePolicy: launch.feePolicy,
  };
  const rpc = process.env.GIWA_SEPOLIA_RPC_URL || process.env.NEXT_PUBLIC_GIWA_RPC_URL || "https://sepolia-rpc.giwa.io";
  const client = createPublicClient({ chain: giwaSepolia, transport: http(rpc, { timeout: 15_000 }) });

  try {
    const chainId = await client.getChainId();
    if (chainId !== 91342 || deployment.chain.id !== 91342 || launch.protocolVersion !== 4) {
      return NextResponse.json({ error: "GIWA Sepolia / Ammora V4 deployment catalog mismatch." }, { status: 502 });
    }
    const latest = await client.getBlockNumber();
    if (latest <= CONFIRMATIONS) return NextResponse.json({ error: "Belum cukup blok terkonfirmasi." }, { status: 503 });
    const snapshotBlock = latest - CONFIRMATIONS;
    const block = await client.getBlock({ blockNumber: snapshotBlock });
    const code = await client.getBytecode({ address, blockNumber: snapshotBlock });
    if (!code || code === "0x") {
      return NextResponse.json({
        chainId, address, contract: false, classification: classifyContract({ hasBytecode: false, hasAmmoraCurve: false, erc20Compatible: false }),
        erc20: null, ammoraCurve: null, bytecodeBytes: getBytecodeBytes(code), bytecodeHash: null,
        snapshotBlock: snapshotBlock.toString(), snapshotHash: block.hash,
        confirmations: Number(CONFIRMATIONS),
        verification: "Tidak ada bytecode pada snapshot ini. Alamat diklasifikasikan sebagai EOA/non-contract pada blok tersebut; ini tidak membuktikan hubungan kepemilikan.",
      }, { headers: { "Cache-Control": "no-store" } });
    }

    let erc20: { name: string; symbol: string; decimals: number; totalSupply: string; totalSupplyFormatted: string } | null = null;
    try {
      const [name, symbol, decimals, totalSupply] = await Promise.all([
        client.readContract({ address, abi: erc20ReadAbi, functionName: "name", blockNumber: snapshotBlock }),
        client.readContract({ address, abi: erc20ReadAbi, functionName: "symbol", blockNumber: snapshotBlock }),
        client.readContract({ address, abi: erc20ReadAbi, functionName: "decimals", blockNumber: snapshotBlock }),
        client.readContract({ address, abi: erc20ReadAbi, functionName: "totalSupply", blockNumber: snapshotBlock }),
      ]);
      erc20 = { name, symbol, decimals, totalSupply: totalSupply.toString(), totalSupplyFormatted: formatUnits(totalSupply, decimals) };
    } catch { erc20 = null; }

    let ammoraCurve: { token: Address; factory: Address; verifiedCore: boolean } | null = null;
    try {
      await verifyAmmoraV4CoreAtBlock(client, core, snapshotBlock);
      const token = await client.readContract({
        address: launch.factory, abi: ammoraLaunchFactoryV4Abi,
        functionName: "tokenForCurve", args: [address], blockNumber: snapshotBlock,
      });
      if (token !== "0x0000000000000000000000000000000000000000") {
        ammoraCurve = { token, factory: launch.factory, verifiedCore: true };
      }
    } catch { ammoraCurve = null; }

    const classification = classifyContract({
      hasBytecode: true,
      hasAmmoraCurve: ammoraCurve !== null,
      erc20Compatible: erc20 !== null,
    });
    return NextResponse.json({
      chainId, address, contract: true, classification, erc20, ammoraCurve,
      bytecodeBytes: getBytecodeBytes(code), bytecodeHash: keccak256(code),
      snapshotBlock: snapshotBlock.toString(), snapshotHash: block.hash,
      confirmations: Number(CONFIRMATIONS),
      verification: "Klasifikasi berdasarkan pembacaan onchain pada snapshot terkonfirmasi. ERC-20-compatible tidak membuktikan keamanan atau audit; curve hanya ditandai Ammora V4 jika core lolos verifikasi SDK dan LaunchFactory mengembalikan token non-zero.",
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Contract inspection failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
