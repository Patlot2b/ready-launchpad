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

const tokens: Token[] = [];

const filters = ["Explore", "Trending", "New", "Near Graduation", "Graduated"];

export default function Home() {
  const [active, setActive] = useState("Explore");
  const [query, setQuery] = useState("");
  const [showLaunch, setShowLaunch] = useState(false);
  const [imageCid, setImageCid] = useState("");
  const [imageUploading, setImageUploading] = useState(false);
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
    if (!provider) { setWalletError("No EVM wallet detected. Open READY in a wallet-enabled browser such as MetaMask."); return; }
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
  useEffect(() => {
    if (!mobileMenu) return;
    const closeOnBack = () => setMobileMenu(false);
    window.history.pushState({ ...window.history.state, readyMenu: true }, "", window.location.href);
    window.addEventListener("popstate", closeOnBack);
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenu(false);
        if (window.history.state?.readyMenu) window.history.back();
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("popstate", closeOnBack);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileMenu]);

  function closeMobileMenu() {
    setMobileMenu(false);
    if (window.history.state?.readyMenu) window.history.back();
  }

  const shortAccount = account ? `${account.slice(0, 6)}…${account.slice(-4)}` : "";

  const visibleTokens = useMemo(() => tokens.filter((token) => {
    const matchesFilter = active === "Explore" || token.status === active;
    const q = query.toLowerCase();
    return matchesFilter && (token.name.toLowerCase().includes(q) || token.symbol.toLowerCase().includes(q));
  }), [active, query]);

  async function handleImageSelection(file: File | null) {
    setImageError("");
    setImageCid("");
    if (!file) { setImagePreview(""); return; }
    if (file.size > 4 * 1024 * 1024) {
      setImageError("Ukuran gambar maksimal 4 MB.");
      return;
    }
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setImageError("Format gambar harus PNG, JPG, atau WEBP.");
      return;
    }

    const localPreview = URL.createObjectURL(file);
    setImagePreview(localPreview);
    setImageUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/upload/image", { method: "POST", body });
      const result = await response.json() as { cid?: string; url?: string; error?: string };
      if (!response.ok || !result.cid || !result.url) {
        throw new Error(result.error || "Upload gambar gagal.");
      }
      URL.revokeObjectURL(localPreview);
      setImageCid(result.cid);
      setImagePreview(result.url);
    } catch (error) {
      setImageError(error instanceof Error ? error.message : "Upload gambar gagal.");
    } finally {
      setImageUploading(false);
    }
  }

  async function copyAddress(address: string) {
    try { await navigator.clipboard.writeText(address); setCopied(address); window.setTimeout(() => setCopied(""), 1500); } catch { setCopied(""); }
  }

  return (
    <main className="app-shell">
      {mobileMenu && <button className="sidebar-backdrop" aria-label="Close navigation menu" onClick={closeMobileMenu} />}
      <aside id="mobile-navigation" aria-label="Main navigation" aria-modal={mobileMenu || undefined} className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <button className="sidebar-close icon-button" onClick={closeMobileMenu} aria-label="Close menu"><X size={20} /></button>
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
          <button className="mobile-toggle icon-button" onClick={() => setMobileMenu((open) => !open)} aria-label={mobileMenu ? "Close menu" : "Open menu"} aria-expanded={mobileMenu} aria-controls="mobile-navigation">{mobileMenu ? <X size={20} /> : <Menu size={20} />}</button>
          <div className="breadcrumb">Workspace <span>/</span> <strong>Explore</strong></div>
          <div className="top-actions"><span className="network-status"><span className={network?.ok ? "live-dot" : "warning-dot"} /> {network?.ok ? "GIWA online" : "Checking RPC"}</span><button className="icon-button" aria-label="Notifications"><Bell size={18} /></button><button className="wallet-button" onClick={connectWallet} disabled={walletBusy}><Wallet size={16} /> {walletBusy ? "Connecting…" : account ? shortAccount : "Connect wallet"}</button></div>
        </header>

        <div className="content-wrap">
          <section className="hero">
            <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line" /> THE GIWA TOKEN ECOSYSTEM</div><h1>Discover what&apos;s<br /><span>next.</span></h1><p>Find emerging projects, explore communities, and follow the next wave of tokens building on GIWA.</p><div className="hero-actions"><button className="primary-button" onClick={() => setShowLaunch(true)}><Plus size={17} /> Launch a token <ArrowUpRight size={15} /></button><a className="secondary-button" href="https://docs.ammora.org/#launchpad-builder" target="_blank" rel="noreferrer">How it works <ExternalLink size={14} /></a></div></div>
            <div className="hero-art" aria-hidden="true"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit orbit-three" /><div className="hero-core"><Sparkles size={42} /></div><div className="float-chip chip-one"><TrendingUp size={15} /> <span>Read-only preview</span></div><div className="float-chip chip-two"><span className="mini-dot" /> GIWA <b>91342</b></div><div className="float-chip chip-three">✦ <span>New ideas, onchain</span></div></div>
            <div className="hero-glow" />
          </section>

          {walletError && <div className="wallet-error" role="status">{walletError}</div>}
          {account && <div className={`wallet-banner ${walletChain === 91342 ? "wallet-good" : "wallet-bad"}`}><ShieldCheck size={15} /> Wallet {shortAccount} · {walletChain === 91342 ? "GIWA Sepolia connected" : `Wrong network (chain ${walletChain ?? "unknown"})`}</div>}
          <section className="stats-row">
            <div className="stat-card"><span className="stat-label">TOTAL PROJECTS</span><strong>—</strong><span className="stat-note">Live index not configured</span></div>
            <div className="stat-card"><span className="stat-label">TOTAL LIQUIDITY</span><strong>—</strong><span className="stat-note">On-chain data unavailable</span></div>
            <div className="stat-card"><span className="stat-label">24H VOLUME</span><strong>—</strong><span className="stat-note">On-chain data unavailable</span></div>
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
            <div className="disclaimer"><ShieldCheck size={15} /><span>Token listing and market metrics are not yet indexed from verified LaunchFactory events. Wallet connection is active; token launch and trading remain disabled.</span></div>
          </section>

          <footer className="page-footer"><a className="footer-brand" href="#">READY<span>.</span></a><span>Built for the GIWA ecosystem</span><a href="https://docs.ammora.org/" target="_blank" rel="noreferrer">Ammora docs <ArrowUpRight size={13} /></a></footer>
        </div>
      </section>

      {showLaunch && <div className="modal-backdrop" onClick={() => setShowLaunch(false)}><section className="launch-modal" onClick={(e) => e.stopPropagation()}><button className="modal-close icon-button" onClick={() => setShowLaunch(false)} aria-label="Close"><X size={19} /></button><div className="modal-icon"><Sparkles size={22} /></div><div className="eyebrow"><span className="eyebrow-line" /> CREATE SOMETHING NEW</div><h2>Launch your token</h2><p>Get ready to introduce your project to the GIWA community.</p><div className="form-field"><label htmlFor="token-name">Token name</label><input id="token-name" placeholder="e.g. My Awesome Project" /></div><div className="form-field"><label htmlFor="token-symbol">Token symbol</label><input id="token-symbol" placeholder="e.g. MAP" /></div><div className="form-field"><label htmlFor="token-description">Project description</label><textarea id="token-description" placeholder="What are you building?" rows={3} /></div><div className="form-field"><label htmlFor="token-image">Token image / logo</label><div className="image-upload-field"><input id="token-image" type="file" accept="image/png,image/jpeg,image/webp" disabled={imageUploading} onChange={(e) => { void handleImageSelection(e.currentTarget.files?.[0] || null); }} /><span className="image-upload-hint">{imageUploading ? "Uploading to IPFS…" : imageCid ? "Tersimpan di IPFS" : "PNG, JPG, atau WEBP · Maks. 4 MB"}</span></div>{imageError && <span className="form-error" role="alert">{imageError}</span>}{imagePreview && <div className="token-image-preview"><img src={imagePreview} alt="Preview logo token" /><span>{imageUploading ? "Uploading…" : imageCid ? `IPFS · ${imageCid.slice(0, 12)}…` : "Preview lokal — belum tersimpan"}</span></div>}</div><div className="notice-box"><ShieldCheck size={17} /><span>Token deployment is not enabled yet. This form is a preview only. No launch transaction is submitted until deployment and Config checks pass.</span></div><button className="primary-button full-button" disabled>Coming soon <ArrowUpRight size={15} /></button></section></div>}
    </main>
  );
}
