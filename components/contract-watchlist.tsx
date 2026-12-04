"use client";

import { useState } from "react";
import { ExternalLink, Search, ShieldCheck } from "lucide-react";

const owner = "0x1924bbe55dca0715d25f8e5c07528ecade8e725b";
const contracts = [
  "0x4df840e837363ae6cc6f23dd9916ba25673af5c7",
  "0x609e0ecff44f8e3b0449f8d8bafb2f0abdcb7fcd",
  "0x11014d77a831b2186619963cac269fae02c5a0f2",
];

type ReadResult = {
  address: string; chainId: number; bytecodeBytes: number; bytecodeHash: string;
  snapshotBlock: string; verification: string;
  classification: "ammora-v4-registered-curve" | "erc20-compatible" | "unclassified-contract";
  erc20: { name: string; symbol: string; decimals: number; totalSupply: string; totalSupplyFormatted: string } | null;
  ammoraCurve: { token: string; factory: string; verifiedCore: boolean } | null;
};

const labels: Record<ReadResult["classification"], string> = {
  "ammora-v4-registered-curve": "Ammora V4 registered curve",
  "erc20-compatible": "ERC-20 compatible",
  "unclassified-contract": "Unclassified contract",
};

export default function ContractWatchlist() {
  const [results, setResults] = useState<Record<string, ReadResult>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState("");

  async function fetchInspection(address: string): Promise<ReadResult> {
    const response = await fetch(`/api/contract/${encodeURIComponent(address)}`, { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Contract inspection gagal.");
    return data as ReadResult;
  }

  async function inspect(address: string) {
    setLoading(address);
    setErrors((old) => ({ ...old, [address]: "" }));
    try {
      const data = await fetchInspection(address);
      setResults((old) => ({ ...old, [address]: data }));
    } catch (error) {
      setErrors((old) => ({ ...old, [address]: error instanceof Error ? error.message : "Contract inspection gagal." }));
    } finally { setLoading(""); }
  }

  async function inspectAll() {
    setLoading("ALL");
    setErrors({});
    const nextResults: Record<string, ReadResult> = {};
    const nextErrors: Record<string, string> = {};
    // Sequential RPC reads reduce the chance of rate limiting on the public testnet endpoint.
    for (const address of contracts) {
      let check: { address: string; data: ReadResult | null; error: string };
      try { check = { address, data: await fetchInspection(address), error: "" }; }
      catch (error) { check = { address, data: null, error: error instanceof Error ? error.message : "Contract inspection gagal." }; }
      if (check.data) nextResults[check.address] = check.data;
      else nextErrors[check.address] = check.error;
    }
    setResults((old) => ({ ...old, ...nextResults }));
    setErrors(nextErrors);
    setLoading("");
  }

  return (
    <section className="config-lookup contract-watchlist">
      <div className="config-lookup-heading">
        <div><div className="eyebrow"><span className="eyebrow-line" /> OWNER & CONTRACTS</div><h2>Contract watchlist</h2><p>Identifikasi standar dan relasi factory melalui pembacaan onchain read-only di GIWA Sepolia.</p></div>
        <div className="contract-watch-actions"><span className="read-only-pill"><ShieldCheck size={13} /> READ ONLY</span><button className="secondary-button" onClick={inspectAll} disabled={Boolean(loading)}><Search size={13} /> {loading === "ALL" ? "Checking all…" : "Inspect all"}</button></div>
      </div>
      <div className="owner-card"><span>OWNER ADDRESS · USER-PROVIDED LABEL</span><code>{owner}</code><a href={`https://sepolia-explorer.giwa.io/address/${owner}`} target="_blank" rel="noreferrer">Open explorer <ExternalLink size={12} /></a></div>
      <div className="contract-watch-list">
        {contracts.map((address, index) => {
          const result = results[address];
          return <article className="contract-watch-item" key={address}>
            <div className="contract-watch-top"><div><span>CONTRACT {String(index + 1).padStart(2, "0")}</span><code>{address}</code></div><button className="secondary-button" onClick={() => inspect(address)} disabled={Boolean(loading)}><Search size={13} /> {loading === address || loading === "ALL" ? "Checking…" : result ? "Refresh" : "Inspect"}</button></div>
            {errors[address] && <p className="wallet-error" role="alert">{errors[address]}</p>}
            {result && <div className="contract-watch-result">
              <div><span>CLASSIFICATION</span><b>{labels[result.classification]}</b></div>
              <div><span>BYTECODE</span><b>{result.bytecodeBytes.toLocaleString()} bytes</b></div>
              <div><span>CHAIN</span><b>GIWA Sepolia · {result.chainId}</b></div>
              <div><span>SNAPSHOT</span><b>#{result.snapshotBlock}</b></div>
              <div><span>BYTECODE HASH</span><code>{result.bytecodeHash}</code></div>
              {result.erc20 && <div className="contract-watch-wide"><span>ERC-20 METADATA</span><b>{result.erc20.name} ({result.erc20.symbol}) · {result.erc20.decimals} decimals</b><b>Supply: {result.erc20.totalSupplyFormatted}</b></div>}
              {result.ammoraCurve && <div className="contract-watch-wide"><span>FACTORY TOKEN BINDING</span><b>{result.ammoraCurve.token}</b><a href={`https://sepolia-explorer.giwa.io/address/${result.ammoraCurve.token}`} target="_blank" rel="noreferrer">Open token <ExternalLink size={12} /></a></div>}
              <p>{result.verification}</p>
              <a href={`https://sepolia-explorer.giwa.io/address/${address}`} target="_blank" rel="noreferrer">View contract <ExternalLink size={12} /></a>
            </div>}
          </article>;
        })}
      </div>
      <p className="config-footnote">Label owner berasal dari informasi yang diberikan, bukan hasil verifikasi onchain. ERC-20-compatible hanya berarti fungsi standar berhasil dibaca. Status curve memerlukan core V4 terverifikasi SDK dan pemetaan token non-zero dari LaunchFactory.</p>
    </section>
  );
}
