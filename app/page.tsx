"use client";

import { useEffect, useMemo, useState } from "react";
import ConfigLookup from "@/components/config-lookup";
import TokenLookup from "@/components/token-lookup";
import LaunchIndex from "@/components/launch-index";
import {
  ArrowDownRight, ArrowUpRight, Bell, ChevronDown, CircleHelp, Compass,
  Copy, ExternalLink, Flame, Globe2, LayoutGrid, Menu, Plus, Search,
  ShieldCheck, Sparkles, TrendingUp, Wallet, X
} from "lucide-react";

declare global { interface Window { ethereum?: { request: (args: { method: string; params?: unknown[] }) => Promise<unknown>; on?: (event: string, listener: (...args: unknown[]) => void) => void; removeListener?: (event: string, listener: (...args: unknown[]) => void) => void } } }

type Token = {
  name: string; symbol: string; address: string; description: string;
  price: string; change: string; marketCap: string; progress: number;
  raised: string; status: "Trending" | "New" | "Near Graduation" | "Graduated";
  color: string; initials: string;
};

const tokens: Token[] = [
  { name: "Nebula Protocol", symbol: "NEB", address: "0x8a21...4f92", description: "Building the next layer of onchain coordination.", price: "$0.00482", change: "+24.8%", marketCap: "$482K", progress: 82, raised: "$82.4K", status: "Trending", color: "violet", initials: "N" },
  { name: "Pixel Pets", symbol: "PETS", address: "0x3c10...a821", description: "A playful home for your onchain companions.", price: "$0.00126", change: "+18.2%", marketCap: "$126K", progress: 64, raised: "$64.1K", status: "New", color: "cyan", initials: "P" },
  { name: "Orbit Finance", symbol: "ORBT", address: "0x71d2...9bc0", description: "Making decentralized finance feel effortless.", price: "$0.00891", change: "+12.6%", marketCap: "$891K", progress: 94, raised: "$94.0K", status: "Near Graduation", color: "blue", initials: "O" },
  { name: "Synthwave", symbol: "SYN", address: "0x92fa...1c34", description: "Culture, creativity and community in one token.", price: "$0.00214", change: "+8.4%", marketCap: "$214K", progress: 100, raised: "$100K", status: "Graduated", color: "pink", initials: "S" },
  { name: "Aether Labs", symbol: "AETH", address: "0x4b82...7de1", description: "Researching an open future for digital assets.", price: "$0.00371", change: "+6.9%", marketCap: "$371K", progress: 47, raised: "$47.2K", status: "New", color: "indigo", initials: "A" },
  { name: "Blue Nova", symbol: "NOVA", address: "0x6e09...bc71", description: "A community-powered experiment on GIWA.", price: "$0.00094", change: "+4.1%", marketCap: "$94K", progress: 28, raised: "$28.6K", status: "Trending", color: "sky", initials: "B" },
];

const filters = ["Explore", "Trending", "New", "Near Graduation", "Graduated"];

export default function Home() {
  const [active, setActive] = useState("Explore");
  const [query, setQuery] = useState("");
  const [showLaunch, setShowLaunch] = useState(false);
  const [tokenImage, setTokenImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [imageError, setImageError] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [copied, setCopied] = useState("");
  const [account, setAccount] = useState("");
  const [walletBusy, setWalletBusy] = useState(false);
  const [walletError, setWalletError] = useState("");
  const [walletChain, setWalletChain] = useState<number | null>(null);
  const [network, setNetwork] = useState<{ ok: boolean; block: string; error?: string } | null>(null);

  useEffect(() => {
    if (!tokenImage) { setImagePreview(""); return; }
    const previewUrl = URL.createObjectURL(tokenImage);
    setImagePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [tokenImage]);

  useEffect(() => {
    let alive = true;
    fetch("/api/network").then((r) => r.json()).then((data) => { if (alive) setNetwork(data); }).catch(() => { if (alive) setNetwork({ ok: false, block: "—", error: "RPC unavailable" }); });
    const provider = window.ethereum;
    if (!provider) return () => { alive = false; };
    const onAccounts = (value: unknown) => setAccount(Array.isArray(value) && typeof value[0] === "string" ? value[0] : "");
    const onChain = (value: unknown) => setWalletChain(typeof value === "string" ? Number.parseInt(value, 16) : null);
    provider.request({ method: "eth_accounts" }).then(onAccounts).catch(() => {});
    provider.request({ method: "eth_chainId" }).then(onChain).catch(() => {});
    provider.on?.("accountsChanged", onAccounts);
    provider.on?.("chainChanged", onChain);
    return () => { alive = false; provider.removeListener?.("accountsChanged", onAccounts); provider.removeListener?.("chainChanged", onChain); };
  }, []);

  async function connectWallet() {
    const provider = window.ethereum;
    if (!provider) { setWalletError("Wallet EVM tidak ditemukan. Buka READY melalui browser wallet seperti MetaMask."); return; }
    setWalletBusy(true); setWalletError("");
    try {
      const accounts = await provider.request({ method: "eth_requestAccounts" }) as string[];
      const chainHex = await provider.request({ method: "eth_chainId" }) as string;
      let chain = Number.parseInt(chainHex, 16);
      if (chain !== 91342) {
        try { await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: "0x164ce" }] }); }
        catch (switchError) {
          const code = (switchError as { code?: number }).code;
          if (code !== 4902) throw switchError;
          await provider.request({ method: "wallet_addEthereumChain", params: [{ chainId: "0x164ce", chainName: "GIWA Sepolia", nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 }, rpcUrls: ["https://sepolia-rpc.giwa.io"], blockExplorerUrls: ["https://sepolia-explorer.giwa.io"] }] });
        }
        chain = 91342;
      }
      setAccount(accounts[0] || ""); setWalletChain(chain);
    } catch (error) { setWalletError(error instanceof Error ? error.message : "Koneksi wallet gagal."); }
    finally { setWalletBusy(false); }
  }
  const shortAccount = account ? `${account.slice(0, 6)}…${account.slice(-4)}` : "";

  const visibleTokens = useMemo(() => tokens.filter((token) => {
    const matchesFilter = active === "Explore" || token.status === active;
    const q = query.toLowerCase();
    return matchesFilter && (token.name.toLowerCase().includes(q) || token.symbol.toLowerCase().includes(q));
  }), [active, query]);

  async function copyAddress(address: string) {
    try { await navigator.clipboard.writeText(address); setCopied(address); window.setTimeout(() => setCopied(""), 1500); } catch { setCopied(""); }
  }

  return (
    <main className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <a className="brand" href="#"><span className="brand-mark"><Sparkles size={20} /></span><span>READY<span className="brand-light">.</span></span></a>
        <div className="network-pill"><span className="live-dot" /> GIWA SEPOLIA <ChevronDown size={13} /></div>
        <div className="side-label">WORKSPACE</div>
        <nav className="side-nav">
          <a className="nav-item selected" href="#"><LayoutGrid size={18} /> Explore <span className="nav-indicator" /></a>
          <a className="nav-item" href="#trending"><Flame size={18} /> Trending</a>
          <a className="nav-item" href="#new"><Sparkles size={18} /> New tokens</a>
        </nav>
        <div className="side-label side-label-spaced">ECOSYSTEM</div>
        <nav className="side-nav">
          <a className="nav-item" href="https://ammora.org/" target="_blank" rel="noreferrer"><Globe2 size={18} /> Ammora <ExternalLink size={13} className="nav-external" /></a>
          <a className="nav-item" href="https://docs.ammora.org/" target="_blank" rel="noreferrer"><CircleHelp size={18} /> Documentation <ExternalLink size={13} className="nav-external" /></a>
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><ShieldCheck size={17} /></div><strong>Built for discovery.</strong><p>Explore tokens launching across the GIWA ecosystem.</p><a href="https://docs.ammora.org/" target="_blank" rel="noreferrer">Explore docs <ArrowUpRight size={13} /></a></div>
          <div className="sidebar-foot"><span>READY LAUNCHPAD</span><span>v0.1.0</span></div>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <button className="mobile-toggle icon-button" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Toggle menu"><Menu size={20} /></button>
          <div className="breadcrumb">Workspace <span>/</span> <strong>Explore</strong></div>
          <div className="top-actions"><span className="network-status"><span className={network?.ok ? "live-dot" : "warning-dot"} /> {network?.ok ? "GIWA online" : "Checking RPC"}</span><button className="icon-button" aria-label="Notifications"><Bell size={18} /></button><button className="wallet-button" onClick={connectWallet} disabled={walletBusy}><Wallet size={16} /> {walletBusy ? "Connecting…" : account ? shortAccount : "Connect wallet"}</button></div>
        </header>

        <div className="content-wrap">
          <section className="hero">
            <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line" /> THE GIWA TOKEN ECOSYSTEM</div><h1>Discover what&apos;s<br /><span>next.</span></h1><p>Find emerging projects, explore communities, and follow the next wave of tokens building on GIWA.</p><div className="hero-actions"><button className="primary-button" onClick={() => setShowLaunch(true)}><Plus size={17} /> Launch a token <ArrowUpRight size={15} /></button><a className="secondary-button" href="https://docs.ammora.org/#launchpad-builder" target="_blank" rel="noreferrer">How it works <ExternalLink size={14} /></a></div></div>
            <div className="hero-art" aria-hidden="true"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit orbit-three" /><div className="hero-core"><Sparkles size={42} /></div><div className="float-chip chip-one"><TrendingUp size={15} /> <span>+24.8%</span></div><div className="float-chip chip-two"><span className="mini-dot" /> GIWA <b>91342</b></div><div className="float-chip chip-three">✦ <span>New ideas, onchain</span></div></div>
            <div className="hero-glow" />
          </section>

          {walletError && <div className="wallet-error" role="status">{walletError}</div>}
          {account && <div className={`wallet-banner ${walletChain === 91342 ? "wallet-good" : "wallet-bad"}`}><ShieldCheck size={15} /> Wallet {shortAccount} · {walletChain === 91342 ? "GIWA Sepolia connected" : `Wrong network (chain ${walletChain ?? "unknown"})`}</div>}
          <section className="stats-row">
            <div className="stat-card"><span className="stat-label">TOTAL PROJECTS</span><strong>1,284</strong><span className="stat-note"><ArrowUpRight size={13} /> Ecosystem activity</span></div>
            <div className="stat-card"><span className="stat-label">TOTAL LIQUIDITY</span><strong>$2.48M</strong><span className="stat-note"><ArrowUpRight size={13} /> Across the launchpad</span></div>
            <div className="stat-card"><span className="stat-label">24H VOLUME</span><strong>$384.2K</strong><span className="stat-note"><ArrowUpRight size={13} /> Testnet overview</span></div>
            <div className="stat-card stat-network"><span className="stat-label">NETWORK STATUS</span><strong><span className={network?.ok ? "live-dot" : "warning-dot"} /> {network?.ok ? "Operational" : "Checking"}</strong><span className="stat-note">{network?.ok ? `Block #${network.block}` : network?.error || "GIWA Sepolia · Chain ID 91342"}</span></div>
          </section>

          <ConfigLookup />
          <TokenLookup />
          <LaunchIndex />

          <section className="tokens-section" id="trending">
            <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> FIND YOUR NEXT PROJECT</div><h2>Explore tokens</h2><p>Discover projects and track what&apos;s moving across the ecosystem.</p></div><div className="search-box"><Search size={17} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search tokens..." aria-label="Search tokens" /><kbd>⌘ K</kbd></div></div>
            <div className="filter-row"><div className="filter-tabs">{filters.map((filter) => <button key={filter} onClick={() => setActive(filter)} className={active === filter ? "filter active-filter" : "filter"}>{filter === "Trending" && <Flame size={14} />}{filter}</button>)}</div><button className="sort-button">Recently added <ChevronDown size={14} /></button></div>
            <div className="token-grid">{visibleTokens.map((token) => <article className="token-card" key={token.symbol}><div className="token-card-top"><div className={`token-avatar ${token.color}`}>{token.initials}<span className="avatar-spark">✦</span></div><div className="token-heading"><h3>{token.name}</h3><span>{token.symbol} <span className="token-separator">·</span> {token.address}</span></div><button className="copy-button" onClick={() => copyAddress(token.address)} aria-label="Copy token address"><Copy size={14} />{copied === token.address ? "Copied" : ""}</button></div><p className="token-description">{token.description}</p><div className="token-metrics"><div><span>PRICE</span><strong>{token.price}</strong></div><div><span>24H CHANGE</span><strong className="positive">{token.change} <ArrowUpRight size={12} /></strong></div><div><span>MARKET CAP</span><strong>{token.marketCap}</strong></div></div><div className="progress-head"><span>Bonding progress</span><strong>{token.progress}%</strong></div><div className="progress-track"><div className="progress-fill" style={{ width: `${token.progress}%` }} /></div><div className="token-card-bottom"><span className={`status-tag ${token.status.toLowerCase().replaceAll(" ", "-")}`}>{token.status}</span><span>{token.raised} raised</span></div></article>)}</div>
            {visibleTokens.length === 0 && <div className="empty-state"><Search size={25} /><strong>No tokens found</strong><span>Try another search or choose a different category.</span></div>}
            <div className="disclaimer"><ShieldCheck size={15} /><span>Preview interface · Token cards and market figures are sample data, not live blockchain listings. Wallet connection is active; token launch and trading remain disabled.</span></div>
          </section>

          <footer className="page-footer"><a className="footer-brand" href="#">READY<span>.</span></a><span>Built for the GIWA ecosystem</span><a href="https://docs.ammora.org/" target="_blank" rel="noreferrer">Ammora docs <ArrowUpRight size={13} /></a></footer>
        </div>
      </section>

      {showLaunch && <div className="modal-backdrop" onClick={() => setShowLaunch(false)}><section className="launch-modal" onClick={(e) => e.stopPropagation()}><button className="modal-close icon-button" onClick={() => setShowLaunch(false)} aria-label="Close"><X size={19} /></button><div className="modal-icon"><Sparkles size={22} /></div><div className="eyebrow"><span className="eyebrow-line" /> CREATE SOMETHING NEW</div><h2>Launch your token</h2><p>Get ready to introduce your project to the GIWA community.</p><div className="form-field"><label htmlFor="token-name">Token name</label><input id="token-name" placeholder="e.g. My Awesome Project" /></div><div className="form-field"><label htmlFor="token-symbol">Token symbol</label><input id="token-symbol" placeholder="e.g. MAP" /></div><div className="form-field"><label htmlFor="token-description">Project description</label><textarea id="token-description" placeholder="What are you building?" rows={3} /></div><div className="form-field"><label htmlFor="token-image">Token image / logo</label><div className="image-upload-field"><input id="token-image" type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => { const file = e.target.files?.[0] || null; if (file && file.size > 5 * 1024 * 1024) { setImageError("Ukuran gambar maksimal 5 MB."); setTokenImage(null); e.currentTarget.value = ""; return; } setImageError(""); setTokenImage(file); }} /><span className="image-upload-hint">PNG, JPG, atau WEBP · Maks. 5 MB</span></div>{imageError && <span className="form-error" role="alert">{imageError}</span>}{imagePreview && <div className="token-image-preview"><img src={imagePreview} alt="Preview logo token" /><span>Image preview</span></div>}</div><div className="notice-box"><ShieldCheck size={17} /><span>Token deployment is not enabled yet. This form is a preview only. No launch transaction is submitted until deployment and Config checks pass.</span></div><button className="primary-button full-button" disabled>Coming soon <ArrowUpRight size={15} /></button></section></div>}
    </main>
  );
}
