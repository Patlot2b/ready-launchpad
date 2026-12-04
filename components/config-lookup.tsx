"use client";

import { useState } from "react";
import { Search, ShieldCheck, AlertTriangle, ChevronDown, ChevronUp } from "lucide-react";

type ConfigResult = {
  chainId: number; generation: string; registry: string; configId: string;
  snapshotBlock: string; enabled: boolean; configHash: string;
  config: Record<string, unknown>; segments: unknown[];
  safety: { launchExecutionEnabled: boolean; quarantined: boolean; notice: string };
};

export default function ConfigLookup() {
  const [id, setId] = useState("1");
  const [result, setResult] = useState<ConfigResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);

  async function lookup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError(""); setResult(null);
    try {
      const response = await fetch(`/api/config/${encodeURIComponent(id)}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Config lookup failed.");
      setResult(data as ConfigResult);
    } catch (e) { setError(e instanceof Error ? e.message : "Config lookup failed."); }
    finally { setLoading(false); }
  }

  const compounding = result?.config.migrationMode === 1;

  return (
    <section className="config-lookup">
      <div className="config-lookup-heading">
        <div><div className="eyebrow"><span className="eyebrow-line" /> ONCHAIN REGISTRY</div><h2>Inspect a launch Config</h2><p>Read immutable Ammora configuration directly from GIWA Sepolia.</p></div>
        <span className="read-only-pill"><ShieldCheck size={13} /> READ ONLY</span>
      </div>
      <form className="config-search" onSubmit={lookup}>
        <label htmlFor="config-id">Config ID</label>
        <div className="config-search-row"><input id="config-id" inputMode="numeric" pattern="[0-9]+" value={id} onChange={(e) => setId(e.target.value)} placeholder="Enter Config ID" required /><button className="primary-button" disabled={loading || !/^\d+$/.test(id)}><Search size={15} /> {loading ? "Reading…" : "Inspect Config"}</button></div>
      </form>
      {error && <div className="wallet-error" role="alert">{error}</div>}
      {result && <div className="config-result">
        <div className="config-result-top"><div><span className="stat-label">CONFIG #{result.configId}</span><strong>{result.enabled ? "Enabled" : "Disabled"}</strong></div><span className={`status-tag ${result.enabled ? "graduated" : "near-graduation"}`}>{compounding ? "Compounding · Review" : result.enabled ? "Registry enabled" : "Registry disabled"}</span></div>
        <div className="config-facts"><div><span>CHAIN</span><b>GIWA Sepolia · {result.chainId}</b></div><div><span>GENERATION</span><b>{result.generation}</b></div><div><span>SNAPSHOT BLOCK</span><b>#{result.snapshotBlock}</b></div><div><span>SEGMENTS</span><b>{result.segments.length}</b></div></div>
        <div className={`config-notice ${result.safety.quarantined || compounding ? "config-warning" : ""}`}><AlertTriangle size={15} /><span>{result.safety.notice}</span></div>
        <div className="config-hash"><span>CONFIG HASH</span><code>{result.configHash}</code></div>
        <button type="button" className="config-expand" onClick={() => setExpanded(!expanded)}>{expanded ? "Hide" : "View"} raw onchain config {expanded ? <ChevronUp size={15}/> : <ChevronDown size={15}/>}</button>
        {expanded && <pre className="config-json">{JSON.stringify({ config: result.config, segments: result.segments }, null, 2)}</pre>}
      </div>}
      <p className="config-footnote">Read-only inspection. Enabled status does not certify graduation safety. No wallet signature or transaction is requested.</p>
    </section>
  );
}
