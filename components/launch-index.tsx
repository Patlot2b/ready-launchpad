"use client";

import { useState } from "react";
import { ExternalLink, RefreshCw, ShieldCheck, Activity } from "lucide-react";

type Launch = {
  token: string; curve: string; configId: string; configHash: string;
  protocolVersion: number; transactionHash: string; blockNumber: string;
};
type Page = {
  factory: string; fromBlock: string; toBlock: string; safeHead: string;
  nextFromBlock: string | null; scannedLogCount: number; launchCount: number;
  launches: Launch[]; notice: string;
};
type CurveInfo = {
  status: number;
  statusLabel: string;
  blockNumber: string;
  state: Record<string, unknown>;
  note: string;
};

export default function LaunchIndex() {
  const [fromBlock, setFromBlock] = useState("");
  const [page, setPage] = useState<Page | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [curveInfo, setCurveInfo] = useState<Record<string, CurveInfo>>({});
  const [curveError, setCurveError] = useState<Record<string, string>>({});
  const [inspecting, setInspecting] = useState("");

  async function load(start?: string) {
    const cursor = start ?? fromBlock.trim();
    if (cursor && !/^\\d+$/.test(cursor)) {
      setError("Block harus berupa angka bulat non-negatif.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const query = cursor ? `?fromBlock=${encodeURIComponent(cursor)}` : "";
      const response = await fetch(`/api/launches${query}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Indexing gagal.");
      setPage(data as Page);
      setFromBlock(data.nextFromBlock ?? "");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Indexing gagal.");
    } finally {
      setLoading(false);
    }
  }

  async function inspectCurve(curve: string) {
    setInspecting(curve);
    setCurveError((old) => ({ ...old, [curve]: "" }));
    try {
      const response = await fetch(`/api/curve?address=${encodeURIComponent(curve)}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Curve inspection failed.");
      setCurveInfo((old) => ({ ...old, [curve]: data as CurveInfo }));
    } catch (e) {
      setCurveError((old) => ({ ...old, [curve]: e instanceof Error ? e.message : "Curve inspection failed." }));
    } finally {
      setInspecting("");
    }
  }

  return (
    <section className="config-lookup token-lookup">
      <div className="config-lookup-heading">
        <div><div className="eyebrow"><span className="eyebrow-line" /> AMMORA V4 FACTORY</div><h2>Launch directory</h2><p>Discover launches from confirmed LaunchFactory receipts.</p></div>
        <span className="read-only-pill"><ShieldCheck size={13} /> VERIFIED RECEIPTS</span>
      </div>
      <form className="config-search" onSubmit={(e) => { e.preventDefault(); void load(); }}>
        <label htmlFor="launch-start-block">Start block / pagination cursor</label>
        <div className="config-search-row">
          <input id="launch-start-block" inputMode="numeric" pattern="[0-9]*" value={fromBlock} onChange={(e) => setFromBlock(e.target.value)} placeholder="Kosongkan untuk memakai konfigurasi server" />
          <button className="primary-button" disabled={loading || (Boolean(fromBlock) && !/^\\d+$/.test(fromBlock))}><RefreshCw size={15} /> {loading ? "Scanning…" : "Scan launches"}</button>
        </div>
      </form>
      {error && <div className="wallet-error" role="alert">{error}</div>}
      {page && <>
        <div className="config-facts"><div><span>SCANNED BLOCKS</span><b>{page.fromBlock}–{page.toBlock}</b></div><div><span>FACTORY LOGS</span><b>{page.scannedLogCount}</b></div><div><span>LAUNCHES FOUND</span><b>{page.launchCount}</b></div><div><span>SAFE HEAD</span><b>#{page.safeHead}</b></div></div>
        <div className="launch-list">
          {page.launches.length === 0 && <p className="config-footnote">Tidak ada LaunchCreated receipt pada rentang blok ini.</p>}
          {page.launches.map((launch) => <article className="launch-row" key={launch.transactionHash}>
            <div className="launch-main">
              <strong>Token {launch.token.slice(0, 6)}…{launch.token.slice(-4)}</strong>
              <span>Config #{launch.configId} · V{launch.protocolVersion} · Block {launch.blockNumber}</span>
              <code>{launch.token}</code>
              <button type="button" className="secondary-button curve-inspect-button" disabled={Boolean(inspecting)} onClick={() => void inspectCurve(launch.curve)}>
                <Activity size={13}/> {inspecting === launch.curve ? "Reading curve…" : "Inspect curve state"}
              </button>
              {curveError[launch.curve] && <p className="wallet-error" role="alert">{curveError[launch.curve]}</p>}
              {curveInfo[launch.curve] && <div className="curve-state-panel">
                <div className="curve-state-heading"><b>{curveInfo[launch.curve].statusLabel}</b><span>Confirmed block #{curveInfo[launch.curve].blockNumber}</span></div>
                <p className="config-footnote">{curveInfo[launch.curve].note}</p>
                <pre>{JSON.stringify(curveInfo[launch.curve].state, null, 2)}</pre>
              </div>}
            </div>
            <div className="launch-links"><a href={`https://sepolia-explorer.giwa.io/address/${launch.token}`} target="_blank" rel="noreferrer" aria-label="Token in explorer"><ExternalLink size={14}/></a><a href={`https://sepolia-explorer.giwa.io/tx/${launch.transactionHash}`} target="_blank" rel="noreferrer" aria-label="Creation transaction"><ExternalLink size={14}/></a></div>
          </article>)}
        </div>
        <p className="config-footnote">{page.notice}</p>
        {page.nextFromBlock && <button type="button" className="secondary-button" disabled={loading} onClick={() => void load(page.nextFromBlock!)}>Scan next 500 blocks <RefreshCw size={13}/></button>}
        {!page.nextFromBlock && <p className="config-footnote">Sudah mencapai safe head. Tidak ada halaman terkonfirmasi berikutnya saat ini.</p>}
      </>}
      <p className="config-footnote">Indexer membutuhkan block deployment GIWA LaunchFactory yang sudah diverifikasi. Kosongkan input untuk memakai GIWA_LAUNCH_START_BLOCK di server. Pemeriksaan curve menggunakan SDK resmi pada snapshot 12 konfirmasi; seluruh fitur hanya-baca.</p>
    </section>
  );
}
