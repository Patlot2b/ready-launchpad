"use client";

import { useState } from "react";
import { Search, ShieldCheck, ExternalLink, Copy, Check } from "lucide-react";

type TokenRead = {
  chainId: number; address: string; name: string; symbol: string; decimals: number;
  totalSupply: string; totalSupplyFormatted: string; snapshotBlock: string;
  standard: string; safety: string;
};

export default function TokenLookup() {
  const [address, setAddress] = useState("");
  const [result, setResult] = useState<TokenRead | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function inspect(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true); setError(""); setResult(null); setCopied(false);
    try {
      const response = await fetch(`/api/token/${encodeURIComponent(address.trim())}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Token lookup gagal.");
      setResult(data as TokenRead);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Token lookup gagal.");
    } finally { setLoading(false); }
  }

  async function copy() {
    if (!result) return;
    try { await navigator.clipboard.writeText(result.address); setCopied(true); }
    catch { setError("Clipboard tidak tersedia di browser ini."); }
  }

  return (
    <section className="config-lookup token-lookup">
      <div className="config-lookup-heading">
        <div><div className="eyebrow"><span className="eyebrow-line" /> LIVE ONCHAIN READ</div><h2>Inspect a token</h2><p>Read ERC-20 metadata and supply directly from GIWA Sepolia.</p></div>
        <span className="read-only-pill"><ShieldCheck size={13} /> READ ONLY</span>
      </div>
      <form className="config-search" onSubmit={inspect}>
        <label htmlFor="token-address">Token contract address</label>
        <div className="config-search-row"><input id="token-address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="0x…" spellCheck={false} autoComplete="off" required /><button className="primary-button" disabled={loading || !address.trim()}><Search size={15} /> {loading ? "Reading…" : "Inspect token"}</button></div>
      </form>
      {error && <div className="wallet-error" role="alert">{error}</div>}
      {result && <div className="config-result">
        <div className="config-result-top"><div><span className="stat-label">ERC-20 TOKEN</span><strong>{result.name} ({result.symbol})</strong></div><span className="status-tag graduated">Onchain read</span></div>
        <div className="config-facts"><div><span>DECIMALS</span><b>{result.decimals}</b></div><div><span>TOTAL SUPPLY</span><b>{Number(result.totalSupplyFormatted).toLocaleString("en-US", { maximumFractionDigits: 4 })}</b></div><div><span>CHAIN</span><b>GIWA Sepolia · {result.chainId}</b></div><div><span>SNAPSHOT BLOCK</span><b>#{result.snapshotBlock}</b></div></div>
        <div className="config-hash"><span>CONTRACT</span><code>{result.address}</code><button type="button" className="copy-button" onClick={copy} aria-label="Copy contract address">{copied ? <Check size={14}/> : <Copy size={14}/>}</button></div>
        <p className="config-footnote">{result.safety}</p>
        <a className="secondary-button" href={`https://sepolia-explorer.giwa.io/address/${result.address}`} target="_blank" rel="noreferrer">Open in GIWA Explorer <ExternalLink size={13}/></a>
      </div>}
      <p className="config-footnote">Read-only · Snapshot is 12 blocks behind the RPC head. Token metadata and supply are not price, liquidity, audit, or Ammora-origin verification.</p>
    </section>
  );
}
