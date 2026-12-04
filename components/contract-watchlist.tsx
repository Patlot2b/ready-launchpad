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
};

export default function ContractWatchlist() {
  const [results, setResults] = useState<Record<string, ReadResult>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState("");

  async function inspect(address: string) {
    setLoading(address);
    setErrors((old) => ({ ...old, [address]: "" }));
    try {
      const response = await fetch(`/api/contract/${encodeURIComponent(address)}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Contract inspection gagal.");
      setResults((old) => ({ ...old, [address]: data as ReadResult }));
    } catch (error) {
      setErrors((old) => ({ ...old, [address]: error instanceof Error ? error.message : "Contract inspection gagal." }));
    } finally { setLoading(""); }
  }

  return (
    <section className="config-lookup contract-watchlist">
      <div className="config-lookup-heading">
        <div><div className="eyebrow"><span className="eyebrow-line" /> OWNER & CONTRACTS</div><h2>Contract watchlist</h2><p>Alamat yang diberikan operator · verifikasi bytecode read-only di GIWA Sepolia.</p></div>
        <span className="read-only-pill"><ShieldCheck size={13} /> READ ONLY</span>
      </div>
      <div className="owner-card"><span>OWNER ADDRESS · USER-PROVIDED LABEL</span><code>{owner}</code><a href={`https://sepolia-explorer.giwa.io/address/${owner}`} target="_blank" rel="noreferrer">Open explorer <ExternalLink size={12} /></a></div>
      <div className="contract-watch-list">
        {contracts.map((address, index) => {
          const result = results[address];
          return <article className="contract-watch-item" key={address}>
            <div className="contract-watch-top"><div><span>CONTRACT {String(index + 1).padStart(2, "0")}</span><code>{address}</code></div><button className="secondary-button" onClick={() => inspect(address)} disabled={loading === address}><Search size={13} /> {loading === address ? "Checking…" : "Inspect"}</button></div>
            {errors[address] && <p className="wallet-error" role="alert">{errors[address]}</p>}
            {result && <div className="contract-watch-result"><div><span>BYTECODE</span><b>{result.bytecodeBytes.toLocaleString()} bytes</b></div><div><span>CHAIN</span><b>GIWA Sepolia · {result.chainId}</b></div><div><span>SNAPSHOT</span><b>#{result.snapshotBlock}</b></div><div><span>BYTECODE HASH</span><code>{result.bytecodeHash}</code></div><p>{result.verification}</p><a href={`https://sepolia-explorer.giwa.io/address/${address}`} target="_blank" rel="noreferrer">View contract <ExternalLink size={12} /></a></div>}
          </article>;
        })}
      </div>
      <p className="config-footnote">Label owner berasal dari informasi yang diberikan, bukan hasil verifikasi onchain. Pemeriksaan bytecode tidak mengidentifikasi ABI atau fungsi kontrak; alamat yang belum diperiksa tidak dianggap valid.</p>
    </section>
  );
}
