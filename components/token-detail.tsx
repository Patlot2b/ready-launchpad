"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowUpRight, Check, ChevronDown, Clock3, Copy, ExternalLink, Globe2, MoreHorizontal, Search, Share2, ShieldCheck, Star, Wallet, Globe, Send } from "lucide-react";

const addressPattern = /^0x[0-9a-fA-F]{40}$/;

function shortAddress(value: string) {
  return value.length > 14 ? value.slice(0, 6) + "…" + value.slice(-4) : value;
}

export default function TokenDetail({ address }: { address: string }) {
  const validAddress = addressPattern.test(address);
  const [tab, setTab] = useState<"Activity" | "Holders" | "Info">("Activity");
  const [side, setSide] = useState<"Buy" | "Sell">("Buy");
  const [amount, setAmount] = useState("");
  const [copied, setCopied] = useState(false);
  const [timeframe, setTimeframe] = useState("1D");
  const [menuOpen, setMenuOpen] = useState(false);
  const short = useMemo(() => shortAddress(address), [address]);

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch { setCopied(false); }
  }

  return (
    <main className="market-shell">
      <div className="market-announcement"><span className="market-announcement-dot" /> GIWA Sepolia <span>·</span> Explore tokens on the GIWA testnet <a href="https://docs.ammora.org/" target="_blank" rel="noreferrer">Learn more <ArrowUpRight size={12}/></a></div>
      <header className="market-header">
        <a className="market-brand" href="/"><span className="market-brand-icon">R</span> READY<span className="market-brand-light">PAD</span></a>
        <nav className="market-nav"><a href="/">Explore</a><a href="/#trending">Portfolio</a><a href="/#trending">Analytics</a><a href="https://docs.ammora.org/" target="_blank" rel="noreferrer">More <ChevronDown size={13}/></a></nav>
        <div className="market-header-actions"><a className="market-search" href="/#trending"><Search size={15}/> Search tokens</a><a className="market-create" href="/">Explore tokens</a><span className="market-network"><i/> GIWA Sepolia</span></div>
      </header>

      <div className="market-content">
        <a className="market-back" href="/"><ArrowLeft size={14}/> Explore</a>
        <section className="market-token-heading">
          <div className="market-token-avatar">R</div>
          <div className="market-token-title"><div><h1>{validAddress ? "Token details" : "Token not found"}</h1><span className="market-graduated"><ShieldCheck size={11}/> GIWA TOKEN</span></div><div className="market-token-meta"><b>{short}</b><button onClick={copyAddress} aria-label="Copy token address">{copied ? <Check size={12}/> : <Copy size={12}/>}</button><span>·</span><span className="market-chain"><i/> GIWA Sepolia</span><span>·</span><span><Clock3 size={12}/> On-chain lookup</span></div></div>
          <div className="market-token-links"><a href={validAddress ? `https://sepolia-explorer.giwa.io/address/${address}` : "https://sepolia-explorer.giwa.io/"} target="_blank" rel="noreferrer" aria-label="Explorer"><Globe2 size={17}/></a><button aria-label="Share"><Share2 size={17}/></button><button aria-label="Favorite"><Star size={17}/></button><button aria-label="More" onClick={() => setMenuOpen(!menuOpen)}><MoreHorizontal size={18}/></button>{menuOpen && <div className="market-more-menu"><a href="https://sepolia-explorer.giwa.io/" target="_blank" rel="noreferrer">GIWA Explorer <ExternalLink size={12}/></a></div>}</div>
        </section>

        <section className="market-stats">
          <div><span>Market cap</span><strong>—</strong><small>Awaiting verified data</small></div>
          <div><span>Price</span><strong>—</strong><small>Awaiting verified data</small></div>
          <div><span>24h volume</span><strong>—</strong><small>Awaiting verified data</small></div>
          <div><span>Liquidity</span><strong>—</strong><small>Awaiting verified data</small></div>
          <div><span>Holders</span><strong>—</strong><small>Awaiting verified data</small></div>
        </section>

        <section className="market-social-links" aria-label="Token social links">
          <div className="market-social-heading"><strong>Community &amp; links</strong><span>Official project channels</span></div>
          <div className="market-social-items">
            <div className="market-social-item"><Globe size={16}/><span><b>Website</b><small>Belum ditambahkan</small></span></div>
            <div className="market-social-item"><span className="market-x-mark">𝕏</span><span><b>X / Twitter</b><small>Belum ditambahkan</small></span></div>
            <div className="market-social-item"><Send size={16}/><span><b>Telegram</b><small>Belum ditambahkan</small></span></div>
          </div>
        </section>

        <div className="market-main-grid">
          <div className="market-left-column">
            <section className="market-chart-card">
              <div className="market-chart-top"><div><span>Market cap</span><strong>—</strong></div><div className="market-chart-controls">{["5m","1H","4H","1D","1W"].map(x=><button key={x} className={timeframe===x?"active":""} onClick={()=>setTimeframe(x)}>{x}</button>)}</div></div>
              <div className="market-chart-placeholder">
                <div className="market-chart-grid"><span/><span/><span/><span/></div>
                <div className="market-chart-center"><div className="market-chart-icon"><Search size={20}/></div><b>Market chart will appear here</b><span>Verified price and liquidity indexing is not connected yet.</span></div>
                <div className="market-chart-axis"><span>Price data unavailable</span><span>{timeframe}</span></div>
              </div>
              <div className="market-chart-legend"><span><i/> Price</span><span><i/> Volume</span><span className="market-readonly"><ShieldCheck size={12}/> Read-only market view</span></div>
            </section>

            <section className="market-activity">
              <div className="market-tabs">{(["Activity","Holders","Info"] as const).map(x=><button key={x} onClick={()=>setTab(x)} className={tab===x?"selected":""}>{x}{x==="Holders"?" (—)":""}</button>)}</div>
              {tab==="Activity" && <><div className="market-table-head"><span>Time</span><span>Type</span><span>Value</span><span>Amount</span><span>Trader</span></div><div className="market-empty"><Clock3 size={19}/><b>No indexed activity yet</b><span>Confirmed swaps will be shown here when the GIWA indexer is connected.</span></div></>}
              {tab==="Holders" && <div className="market-empty"><Wallet size={19}/><b>Holder data unavailable</b><span>Holder balances have not been indexed.</span></div>}
              {tab==="Info" && <div className="market-info"><span>Token contract</span><code>{address}</code><span>Network</span><b>GIWA Sepolia · Chain ID 91342</b><span>Explorer</span><a href={validAddress ? `https://sepolia-explorer.giwa.io/address/${address}` : "https://sepolia-explorer.giwa.io/"} target="_blank" rel="noreferrer">View contract <ExternalLink size={12}/></a></div>}
            </section>
          </div>

          <aside className="market-right-column">
            <section className="market-trade-card">
              <div className="market-trade-heading"><b>Trade</b><span className="market-readonly-pill"><ShieldCheck size={12}/> PREVIEW</span></div>
              <div className="market-trade-tabs"><button className={side==="Buy"?"buy-active":""} onClick={()=>setSide("Buy")}>Buy</button><button className={side==="Sell"?"sell-active":""} onClick={()=>setSide("Sell")}>Sell</button></div>
              <label className="market-input-label">You pay</label>
              <div className="market-amount-box"><input value={amount} onChange={e=>setAmount(e.target.value)} inputMode="decimal" placeholder="0.0" aria-label="Amount in ETH"/><span>◈ ETH <ChevronDown size={12}/></span></div>
              <div className="market-quick-amounts">{["$10","$50","$100","$500"].map(x=><button key={x} onClick={()=>setAmount(x.slice(1))}>{x}</button>)}<span>USD　ETH</span></div>
              <div className="market-convert"><ArrowDown size={15}/></div>
              <label className="market-input-label">You receive</label>
              <div className="market-receive"><span>0</span><b>✦ TOKEN</b></div>
              <div className="market-trade-settings"><span>Max slippage</span><b>2%</b><span>Price impact</span><b>—</b></div>
              <button className="market-trade-disabled" disabled>{side==="Buy"?"Buy":"Sell"} unavailable</button>
              <p className="market-trade-note">Trading is disabled until verified pool routing and swap safety checks are complete. No transaction will be sent.</p>
            </section>
            <section className="market-graduation-card"><div><ShieldCheck size={15}/><b>Launch status</b></div><strong>Awaiting verification</strong><p>Graduation and liquidity lock status will be displayed after the token's Ammora pool is verified on-chain.</p><div className="market-pool-line"><span>Pool details</span><ChevronDown size={13}/></div></section>
            <section className="market-network-card"><span><i/> NETWORK</span><b>GIWA Sepolia</b><small>Chain ID 91342 · Testnet</small></section>
          </aside>
        </div>
        <footer className="market-footer"><a href="/">READY LAUNCHPAD</a><span>Market data is shown only when verified on-chain sources are available.</span><a href="https://docs.ammora.org/" target="_blank" rel="noreferrer">Ammora docs <ArrowUpRight size={12}/></a></footer>
      </div>
    </main>
  );
}
