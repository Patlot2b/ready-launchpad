"use client";

import { useState } from "react";
import { ExternalLink, Search, ShieldCheck } from "lucide-react";

const owner = "0x1924bbe55dca0715d25f8e5c07528ecade8e725b";
const contracts = [
  "0x4df840e837363ae6cc6f23dd9916ba25673af5c7",
  "0x609e0ecff44f8e3b0449f8d8bafb2f0abdcb7fcd",
  "0x11014d77a831b2186619963cac269fae02c5a0f2",
];
const allAddresses = [owner, ...contracts];
// Roles below are labels supplied by the user, not independently verified contract identities.
const contractRoles = ["ROLE NOT SPECIFIED", "ROLE NOT SPECIFIED", "MIGRATION POOL · USER-PROVIDED LABEL"] as const;

type ReadResult = {
  address: string; chainId: number; contract: boolean; bytecodeBytes: number; bytecodeHash: string | null;
  snapshotBlock: string; verification: string;
  classification: "externally-owned-account" | "ammora-v4-registered-curve" | "erc20-compatible" | "unclassified-contract";
  erc20: { name: string; symbol: string; decimals: number; totalSupply: string; totalSupplyFormatted: string } | null;
  ammoraCurve: { token: string; factory: string; verifiedCore: boolean } | null;
};

const labels: Record<ReadResult["classification"], string> = {
  "externally-owned-account": "EOA · no contract bytecode",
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
    try {
      for (const address of allAddresses) {
        try { nextResults[address] = await fetchInspection(address); }
        catch (error) { nextErrors[address] = error instanceof Error ? error.message : "Contract inspection gagal."; }
      }
      setResults((old) => ({ ...old, ...nextResults }));
      setErrors(nextErrors);
    } finally { setLoading(""); }
  }

  const inspected = Object.values(results);
  const curveCount = inspected.filter((item) => item.classification === "ammora-v4-registered-curve").length;
  const erc20Count = inspected.filter((item) => item.classification === "erc20-compatible").length;
  const eoaCount = inspected.filter((item) => item.classification === "externally-owned-account").length;

  function renderResult(result: ReadResult) {
    return <div className="contract-watch-result">
      <div><span>CLASSIFICATION</span><b>{labels[result.classification]}</b></div>
      <div><span>BYTECODE</span><b>{result.bytecodeBytes.toLocaleString()} bytes</b></div>
      <div><span>CHAIN</span><b>GIWA Sepolia · {result.chainId}</b></div>
      <div><span>SNAPSHOT</span><b>#{result.snapshotBlock}</b></div>
      {result.bytecodeHash && <div className="contract-watch-wide"><span>BYTECODE HASH</span><code>{result.bytecodeHash}</code></div>}
      {result.erc20 && <div className="contract-watch-wide"><span>ERC-20 METADATA</span><b>{result.erc20.name} ({result.erc20.symbol}) · {result.erc20.decimals} decimals</b><b>Supply: {result.erc20.totalSupplyFormatted}</b></div>}
      {result.ammoraCurve && <div className="contract-watch-wide"><span>FACTORY TOKEN BINDING</span><b>{result.ammoraCurve.token}</b><a href={`https://sepolia-explorer.giwa.io/address/${result.ammoraCurve.token}`} target="_blank" rel="noreferrer">Open token <ExternalLink size={12} /></a></div>}
      <p>{result.verification}</p>
      <a href={`https://sepolia-explorer.giwa.io/address/${result.address}`} target="_blank" rel="noreferrer">View on explorer <ExternalLink size={12} /></a>
    </div>;
  }

  return (
    <section className="config-lookup contract-watchlist">
      <div className="config-lookup-heading">
        <div><div className="eyebrow"><span className="eyebrow-line" /> OWNER & CONTRACTS</div><h2>Contract watchlist</h2><p>Identifikasi alamat, standar, dan relasi factory melalui pembacaan onchain read-only di GIWA Sepolia.</p></div>
        <div className="contract-watch-actions"><span className="read-only-pill"><ShieldCheck size={13} /> READ ONLY</span><button className="secondary-button" onClick={inspectAll} disabled={Boolean(loading)}><Search size={13} /> {loading === "ALL" ? "Checking all…" : "Inspect all"}</button></div>
      </div>
      {inspected.length > 0 && <div className="contract-watch-summary" aria-live="polite">
        <div><span>INSPECTED</span><b>{inspected.length} / 4</b></div>
        <div><span>REGISTERED CURVES</span><b>{curveCount}</b></div>
        <div><span>ERC-20 COMPATIBLE</span><b>{erc20Count}</b></div>
        <div><span>EOA / NO BYTECODE</span><b>{eoaCount}</b></div>
        {Object.keys(errors).length > 0 && <div className="summary-errors"><span>FAILED CHECKS</span><b>{Object.keys(errors).length}</b></div>}
      </div>}
      <div className="owner-card"><span>OWNER ADDRESS · USER-PROVIDED LABEL</span><code>{owner}</code><div className="contract-watch-owner-actions"><button className="secondary-button" onClick={() => inspect(owner)} disabled={Boolean(loading)}><Search size={13} /> {loading === owner || loading === "ALL" ? "Checking…" : "Inspect address"}</button><a href={`https://sepolia-explorer.giwa.io/address/${owner}`} target="_blank" rel="noreferrer">Open explorer <ExternalLink size={12} /></a></div>{errors[owner] && <p className="wallet-error" role="alert">{errors[owner]}</p>}{results[owner] && renderResult(results[owner])}</div>
      <div className="contract-watch-list">
        {contracts.map((address, index) => {
          const result = results[address];
          return <article className="contract-watch-item" key={address}>
            <div className="contract-watch-top"><div><span>CONTRACT {String(index + 1).padStart(2, "0")} · {contractRoles[index]}</span><code>{address}</code></div><button className="secondary-button" onClick={() => inspect(address)} disabled={Boolean(loading)}><Search size={13} /> {loading === address || loading === "ALL" ? "Checking…" : result ? "Refresh" : "Inspect"}</button></div>
            {errors[address] && <p className="wallet-error" role="alert">{errors[address]}</p>}
            {result && renderResult(result)}
          </article>;
        })}
      </div>
      <p className="config-footnote">Ringkasan menghitung hasil inspeksi yang berhasil dimuat. Label owner berasal dari informasi yang diberikan, bukan hasil verifikasi kepemilikan. EOA hanya menunjukkan tidak ada bytecode pada snapshot; hal itu tidak membuktikan bahwa alamat memiliki kontrak lain. Pemeriksaan ini tidak membuktikan source verification, audit, atau keamanan.</p>
    </section>
  );
}
