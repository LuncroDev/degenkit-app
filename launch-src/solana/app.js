  // Plain (non-module) script: wallet discovery + connect/disconnect via the
  // "Wallet Standard" protocol, which Phantom, Solflare, Backpack and MetaMask's
  // Solana snap all implement. Deliberately has ZERO dependency on the Solana
  // libraries loaded below, so wallet connection always works even if those fail.
  window.__state = {
    network: "mainnet-beta",
    walletAddress: null,     // base58 string
    standardWallet: null,    // the Wallet Standard wallet object
    standardAccount: null,   // the connected WalletAccount
  };
  window.__discoveredWallets = new Map();

  const KNOWN_WALLETS = [
    { name: "Phantom", icon: "../../assets/wallets/phantom.png", color: "#AB9FF2", initial: "P", install: "https://phantom.app/" },
    { name: "Solflare", icon: "../../assets/wallets/solflare.png", color: "#FC9231", initial: "S", install: "https://solflare.com/" },
    { name: "Backpack", icon: "../../assets/wallets/backpack.png", color: "#E33E3E", initial: "B", install: "https://backpack.app/" },
    { name: "Bitget Wallet", icon: "../../assets/wallets/bitget.png", color: "#00F0C0", initial: "B", install: "https://web3.bitget.com/wallet-download" },
    { name: "Coinbase Wallet", icon: "../../assets/wallets/coinbase.png", color: "#0052FF", initial: "C", install: "https://www.coinbase.com/wallet" },
    { name: "Trust Wallet", icon: "../../assets/wallets/trust.png", color: "#3375BB", initial: "T", install: "https://trustwallet.com/" },
    { name: "MetaMask", icon: "../../assets/wallets/metamask.png", color: "#F6851B", initial: "🦊", install: "https://metamask.io/" },
    { name: "Magic Eden", icon: "../../assets/wallets/magiceden.png", color: "#E42575", initial: "M", install: "https://wallet.magiceden.io/" },
  ];

  const ADMIN_WALLET = "A4zUeyAsG1R9JGgqAThryftTZdYDxtEe3fkXhGvkzCPB";
  // The admin passcode is NOT stored in this page. It's asked for when an admin action needs it,
  // kept in memory only, and verified server-side by the database.
  window.getAdminPass = function(){
    if(window.__adminPassVal) return window.__adminPassVal;
    const v = window.prompt("Admin passcode");
    if(!v) throw new Error("Admin passcode required");
    window.__adminPassVal = v; return v;
  };
  window.clearAdminPass = function(){ window.__adminPassVal = null; };
  const SUPABASE_URL = "https://dmryjxwglpdubjqpyapi.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRtcnlqeHdnbHBkdWJqcXB5YXBpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ2MzcyMTIsImV4cCI6MjEwMDIxMzIxMn0.iz-bCPNjiRkHYjzNyKaaid-WZkfTv0r7GLe0g3x_chc";

  // ---------------- i18n ----------------
  const I18N = {
    en: {
      tagline: "Solana SPL token creator",
      admin: "Admin",
      connect_wallet: "Connect wallet",
      wallet_not_found: 'No wallet found.<br>Check that Phantom is installed, or that Solana is enabled in MetaMask.<br><a href="https://phantom.app/" target="_blank">Install Phantom →</a>',
      admin_title: "Admin — Mint Logs",
      refresh: "Refresh",
      col_time: "Time", col_wallet: "Wallet", col_network: "Network", col_token: "Token",
      col_supply: "Supply", col_status: "Status", col_detail: "Mint / Error",
      eyebrow: "Solana · SPL Token",
      headline_line1: "Solana token creator.",
      headline_line2: "Stamp it, ship it.",
      hero_sub: "Enter a name, symbol and supply; sign with your wallet. The mint account, metadata and token distribution are all created on-chain in a single transaction.",
      token_info_title: "Token details",
      token_info_hint: "This information is written on-chain to the metadata (name, symbol, description URI) and the mint account.",
      net_devnet: "Devnet (test)", net_mainnet: "Mainnet (real)",
      mainnet_warn: 'This transaction spends real SOL on Solana mainnet and <strong>cannot be undone</strong>.',
      label_name: "Token name", ph_name: "e.g. Anka Coin",
      label_symbol: "Symbol", ph_symbol: "e.g. ANKA",
      label_decimals: "Decimals",
      label_supply: "Total supply",
      label_desc: "Description", ph_desc: "Briefly describe what the token is for.",
      label_image: "Token image",
      image_note: "Automatically uploaded to IPFS (Pinata) when you mint, and linked in the metadata. Leave empty to skip the image.",
      lock_note: 'This token is automatically created with <strong>mint &amp; freeze authority revoked</strong> and <strong>locked (immutable) metadata</strong> — after minting, supply can\'t be increased, accounts can\'t be frozen, and the name/symbol/image can\'t be changed.',
      advanced: "Advanced",
      label_uri: "Manual metadata URI (optional)", ph_uri: "Leave empty to auto-build from image/description",
      uri_note: "If filled, the image upload step is skipped and this URI is used directly.",
      label_rpc: "Custom RPC (optional)", ph_rpc: "Default: our Helius RPC is used",
      coin_name_default: "Token name", coin_symbol_default: "SYMBOL",
      sum_network: "Network", sum_decimals: "Decimals", sum_supply: "Supply", sum_wallet: "Wallet", sum_fee: "Service fee",
      wallet_not_connected: "Not connected",
      press_connect_first: "Connect wallet first",
      press_need_name_symbol: "Name and symbol required",
      press_ready: "Ready to mint — PRESS TO MINT",
      press_working: "Working…",
      press_libs_missing: "Libraries failed to load",
      explorer_link: "View on Explorer →",
      footer_line1: "DegenKit — this tool sends transactions directly from your browser, signed with your wallet, to the Solana network.",
      footer_line2: "No private key or transaction data is ever sent to a server.",
      footer_line3: "Devnet is a free test network. Mainnet transactions spend real SOL and cannot be undone.",
      wallet_connect_fail: "Could not connect wallet: ",
      wallet_disconnect_missing_feature: " doesn't support Solana connection.",
      wallet_no_accounts: "Wallet returned no accounts.",
      status_libs_not_ready: "Chain libraries haven't loaded yet, wait a few seconds and try again.",
      status_name_symbol_required: "Name and symbol are required.",
      status_decimals_range: "Decimals must be between 0-9.",
      status_supply_invalid: "Enter a valid supply amount.",
      status_uploading_image: "Uploading image to Pinata (IPFS)…",
      status_uploading_metadata: "Uploading metadata JSON…",
      status_preparing_mint: "Preparing mint account…",
      status_wallet_wait: "Waiting for wallet approval…",
      status_sign_unsupported: "Connected wallet doesn't support transaction signing.",
      status_sending: "Sending transaction…",
      status_confirming: "Waiting for confirmation (this can take a moment)…",
      status_chain_failed: "Transaction failed on-chain: ",
      status_blockhash_expired: "Blockhash expired before confirmation. Network may be busy, try again.",
      status_confirm_timeout: "Confirmation timed out, but it may have gone through — check the mint address on Explorer.",
      status_minted: "Token minted successfully.",
      status_error_prefix: "Error: ",
      admin_loading: "Loading…",
      admin_records_suffix: " records",
      admin_error_prefix: "Error: ",
      status_libs_load_failed: "Chain libraries failed to load. Refresh the page or try a different browser/network.",
      err_pinata_image: "Pinata image upload failed (",
      err_pinata_metadata: "Pinata metadata upload failed (",
    }
  };

  window.__lang = "en";

  window.T = function(key){
    return (I18N[window.__lang] && I18N[window.__lang][key]) || I18N.en[key] || key;
  };

  function applyI18n(){
    document.documentElement.lang = window.__lang;
    document.querySelectorAll("[data-i18n]").forEach(el => {
      el.textContent = window.T(el.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-html]").forEach(el => {
      el.innerHTML = window.T(el.getAttribute("data-i18n-html"));
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
      el.setAttribute("placeholder", window.T(el.getAttribute("data-i18n-placeholder")));
    });
    if(window.__refreshCoinPlaceholders) window.__refreshCoinPlaceholders();
    if(window.__updatePressButtonState) window.__updatePressButtonState();
  }

  applyI18n();

  // ---------- chain selector dropdown ----------
  document.getElementById("chainSelectBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    document.getElementById("chainSelectMenu").classList.toggle("open");
  });
  document.addEventListener("click", () => {
    document.getElementById("chainSelectMenu").classList.remove("open");
  });
  document.getElementById("chainSelectMenu").addEventListener("click", (e) => e.stopPropagation());

  // ---------- image drop zone ----------
  const imageDropZone = document.getElementById("imageDropZone");
  const imageInput = document.getElementById("f_image");
  const imageRemoveBtn = document.getElementById("imageRemoveBtn");
  imageDropZone.addEventListener("click", (e) => {
    if(e.target === imageRemoveBtn) return;
    imageInput.click();
  });
  imageRemoveBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    imageInput.value = "";
    imageInput.dispatchEvent(new Event("change"));
  });
  imageInput.addEventListener("change", () => {
    const file = imageInput.files[0];
    const inner = document.getElementById("imageDropInner");
    const coinCircle = document.getElementById("coinCircle");
    const coinLetter = document.getElementById("coinLetter");
    if(!file){
      imageDropZone.classList.remove("has-image");
      imageRemoveBtn.style.display = "none";
      inner.innerHTML = '<span class="plus-ic">+</span><span>Add a logo</span>';
      coinCircle.classList.remove("has-photo");
      coinCircle.style.backgroundImage = "";
      coinLetter.style.display = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      imageDropZone.classList.add("has-image");
      imageRemoveBtn.style.display = "flex";
      inner.innerHTML = `<img class="image-drop-thumb" src="${e.target.result}" alt="Token image preview"><span>${file.name}</span>`;
      coinCircle.classList.add("has-photo");
      coinCircle.style.backgroundImage = `url(${e.target.result})`;
      coinLetter.style.display = "none";
    };
    reader.readAsDataURL(file);
  });

  function updateAdminButtonVisibility(){
    const state = window.__state;
    const isAdmin = state.walletAddress === ADMIN_WALLET;
    document.getElementById("adminBtn").style.display = isAdmin ? "inline-block" : "none";
    document.getElementById("adminNetSelect").style.display = isAdmin ? "inline-block" : "none";
  }

  document.getElementById("adminNetSelect").addEventListener("change", (e) => {
    window.__state.network = e.target.value;
    const label = e.target.value === "devnet" ? "Devnet" : "Mainnet";
    const sumNetEl = document.getElementById("sumNet");
    if(sumNetEl) sumNetEl.textContent = label;
  });

  async function loadAdminLogs(){
    const statusEl = document.getElementById("adminStatus");
    const tbody = document.getElementById("adminTbody");
    statusEl.textContent = window.T("admin_loading");
    try{
      const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_mint_logs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": SUPABASE_ANON_KEY,
          "Authorization": `Bearer ${SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({ passcode: getAdminPass() })
      });
      if(!res.ok){ clearAdminPass(); throw new Error("HTTP " + res.status); }
      const rows = await res.json();
      statusEl.textContent = rows.length + window.T("admin_records_suffix");
      tbody.innerHTML = rows.map(r => {
        const w = r.wallet_address ? r.wallet_address.slice(0,4)+"…"+r.wallet_address.slice(-4) : "—";
        const supply = r.supply != null ? Number(r.supply).toLocaleString("en-US") : "—";
        const time = new Date(r.created_at).toLocaleString(window.__lang === "tr" ? "tr-TR" : "en-US");
        const tokenLabel = [r.token_name, r.token_symbol].filter(Boolean).join(" / ") || "—";
        const detail = r.status === "success"
          ? (r.mint_address || "—")
          : (r.error_message || "—");
        return `<tr class="status-${r.status}">
          <td>${time}</td><td>${w}</td><td>${r.network || "—"}</td>
          <td>${tokenLabel}</td><td>${supply}</td>
          <td>${r.status}</td><td style="max-width:320px; word-break:break-all;">${(detail+"").replace(/</g,"&lt;")}</td>
        </tr>`;
      }).join("");
    }catch(e){
      statusEl.textContent = window.T("admin_error_prefix") + e.message;
    }
  }

  document.getElementById("adminBtn").addEventListener("click", () => {
    document.getElementById("adminOverlay").classList.add("open");
    loadAdminLogs();
  });
  document.getElementById("adminClose").addEventListener("click", () => {
    document.getElementById("adminOverlay").classList.remove("open");
  });
  document.getElementById("adminRefresh").addEventListener("click", loadAdminLogs);

  function isSolanaWallet(w){
    return w && Array.isArray(w.chains) && w.chains.some(c => c.startsWith("solana:"));
  }

  function appRegister(...wallets){
    for(const w of wallets){
      if(isSolanaWallet(w)) window.__discoveredWallets.set(w.name, w);
    }
    renderWalletMenu();
  }

  window.addEventListener("wallet-standard:register-wallet", (event) => {
    try{ event.detail.register(appRegister); }catch(e){ console.error(e); }
  });
  window.dispatchEvent(new CustomEvent("wallet-standard:app-ready", { detail: { register: appRegister } }));

  // ---- Legacy Solflare fallback ----
  // Some Solflare builds/browsers don't announce themselves via Wallet Standard in time
  // (or at all), but still inject window.solflare. Wrap it in a minimal Wallet Standard shape.
  function legacySolflare(){
    const sf = window.solflare;
    if(!sf || !(sf.isSolflare || sf.isSolflareWallet || typeof sf.connect === "function")) return null;
    const toAcct = () => {
      const pk = sf.publicKey;
      return { address: pk.toString(), publicKey: pk.toBytes ? pk.toBytes() : new Uint8Array(), chains: ["solana:mainnet","solana:devnet"], features: [] };
    };
    return {
      name: "Solflare", icon: "", chains: ["solana:mainnet", "solana:devnet"], __legacy: true,
      features: {
        "standard:connect": { connect: async () => { if(!sf.isConnected) await sf.connect(); return { accounts: [toAcct()] }; } },
        "standard:disconnect": { disconnect: async () => { try{ await sf.disconnect(); }catch(e){} } },
        "solana:signTransaction": { signTransaction: async (...inputs) => {
          const W = window.__web3;
          if(!W) throw new Error("Chain libraries haven't loaded yet, wait a few seconds and try again.");
          const out = [];
          for(const { transaction } of inputs){
            let tx, versioned = false;
            try{ tx = W.Transaction.from(transaction); }catch(e){ tx = W.VersionedTransaction.deserialize(transaction); versioned = true; }
            const signed = await sf.signTransaction(tx);
            const bytes = versioned ? signed.serialize() : signed.serialize({ requireAllSignatures: false, verifySignatures: false });
            out.push({ signedTransaction: bytes });
          }
          return out;
        } },
      },
    };
  }
  function ensureLegacySolflare(){
    if(window.__discoveredWallets.has("Solflare")) return;
    const w = legacySolflare();
    if(w){ window.__discoveredWallets.set("Solflare", w); renderWalletMenu(); }
  }
  [600, 1500, 3500].forEach(ms => setTimeout(ensureLegacySolflare, ms));
  window.addEventListener("load", ensureLegacySolflare);

  function findDiscoveredKey(knownName){
    const target = knownName.toLowerCase();
    for(const key of window.__discoveredWallets.keys()){
      const k = key.toLowerCase();
      if(k === target || k.includes(target) || target.includes(k)) return key;
    }
    return null;
  }

  function renderWalletMenu(){
    const menu = document.getElementById("walletMenu");
    const matchedKeys = new Set();

    const knownRows = KNOWN_WALLETS.map(w => {
      const discoveredKey = findDiscoveredKey(w.name);
      if(discoveredKey){
        matchedKeys.add(discoveredKey);
        const wallet = window.__discoveredWallets.get(discoveredKey);
        const icon = wallet.icon
          ? `<img src="${wallet.icon}" alt="">`
          : `<img src="${w.icon}" alt="">`;
        return `<button class="wallet-item" data-wallet="${discoveredKey.replace(/"/g,'&quot;')}">${icon}<span>${w.name}</span><span class="wallet-status detected">Detected</span></button>`;
      }
      return `<a class="wallet-item" href="${w.install}" target="_blank" rel="noopener">
        <img src="${w.icon}" alt=""><span>${w.name}</span><span class="wallet-status install">Install →</span>
      </a>`;
    });

    const extraRows = [...window.__discoveredWallets.entries()]
      .filter(([key]) => !matchedKeys.has(key))
      .map(([key, wallet]) => {
        const icon = wallet.icon ? `<img src="${wallet.icon}" alt="">` : `<span class="wallet-badge" style="background:#888">${key.slice(0,1)}</span>`;
        return `<button class="wallet-item" data-wallet="${key.replace(/"/g,'&quot;')}">${icon}<span>${key}</span><span class="wallet-status detected">Detected</span></button>`;
      });

    menu.innerHTML = knownRows.concat(extraRows).join("");
    menu.querySelectorAll("button.wallet-item").forEach(btn => {
      btn.addEventListener("click", () => connectTo(btn.dataset.wallet));
    });
  }

  async function connectTo(name){
    const state = window.__state;
    const statusEl = document.getElementById("statusLine");
    const wallet = window.__discoveredWallets.get(name);
    if(!wallet) return;
    try{
      const connectFeature = wallet.features["standard:connect"];
      if(!connectFeature) throw new Error(name + window.T("wallet_disconnect_missing_feature"));
      const { accounts } = await connectFeature.connect();
      if(!accounts || !accounts.length) throw new Error(window.T("wallet_no_accounts"));

      state.walletAddress = accounts[0].address;
      state.standardWallet = wallet;
      state.standardAccount = accounts[0];

      document.getElementById("walletBtn").classList.add("connected");
      const short = state.walletAddress.slice(0,4) + "…" + state.walletAddress.slice(-4);
      document.getElementById("walletLabel").textContent = short;
      document.getElementById("sumWallet").textContent = short;
      document.getElementById("walletMenu").classList.remove("open");
      statusEl.textContent = "";
      statusEl.classList.remove("error");
      updateAdminButtonVisibility();
      if(window.__updatePressButtonState) window.__updatePressButtonState();
      if(window.__liqRefresh) window.__liqRefresh();
    }catch(e){
      statusEl.textContent = window.T("wallet_connect_fail") + e.message;
      statusEl.classList.add("error");
    }
  }

  function disconnectWallet(){
    const state = window.__state;
    try{
      const df = state.standardWallet && state.standardWallet.features["standard:disconnect"];
      if(df) df.disconnect();
    }catch(e){}
    state.walletAddress = null;
    state.standardWallet = null;
    state.standardAccount = null;
    document.getElementById("walletBtn").classList.remove("connected");
    document.getElementById("walletLabel").textContent = window.T("connect_wallet");
    document.getElementById("sumWallet").textContent = window.T("wallet_not_connected");
    updateAdminButtonVisibility();
    if(window.__updatePressButtonState) window.__updatePressButtonState();
    if(window.__liqRefresh) window.__liqRefresh();
  }

  document.getElementById("walletBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    const state = window.__state;
    if(state.walletAddress){ disconnectWallet(); return; }
    renderWalletMenu();
    document.getElementById("walletMenu").classList.toggle("open");
  });
  document.addEventListener("click", () => {
    document.getElementById("walletMenu").classList.remove("open");
  });
  document.getElementById("walletMenu").addEventListener("click", (e) => e.stopPropagation());

  // ---------- mint success animation ----------
  window.playLaunchAnimation = function(msg){
    const capEl = document.querySelector("#launchOverlay .launch-caption");
    if(capEl){ if(!capEl.dataset.def) capEl.dataset.def = capEl.textContent; capEl.textContent = msg || capEl.dataset.def; }
    const overlay = document.getElementById("launchOverlay");
    const rocket = document.getElementById("launchRocket");
    overlay.classList.remove("show");
    rocket.classList.remove("go");
    void overlay.offsetWidth; // restart animation if triggered again
    overlay.classList.add("show");
    rocket.classList.add("go");
    setTimeout(() => { overlay.classList.remove("show"); rocket.classList.remove("go"); }, 1900);
  };

  // ---------- CSV import (Airdrop / Multisender) ----------
  function wireCsvImport(inputId, textareaId, mode){
    const input = document.getElementById(inputId);
    if(!input) return;
    input.addEventListener("change", () => {
      const file = input.files[0];
      if(!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        const lines = String(e.target.result).split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        const out = lines.map(line => {
          const cols = line.split(",").map(c => c.trim());
          if(mode === "address-only") return cols[0];
          return cols.slice(0,2).join(",");
        }).filter(Boolean);
        document.getElementById(textareaId).value = out.join("\n");
      };
      reader.readAsText(file);
      input.value = "";
    });
  }
  wireCsvImport("air_csv", "air_recipients", "address-only");
  wireCsvImport("multi_csv", "multi_recipients", "address-amount");

  document.addEventListener("click", async (e) => {
    const btn = e.target.closest(".copy-btn");
    if(!btn) return;
    let text = btn.dataset.copyValue;
    if(text == null && btn.dataset.copyTarget){
      const el = document.getElementById(btn.dataset.copyTarget);
      text = el ? el.textContent : "";
    }
    if(!text) return;
    try{
      await navigator.clipboard.writeText(text);
    }catch(err){
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try{ document.execCommand("copy"); }catch(e2){}
      document.body.removeChild(ta);
    }
    const original = btn.textContent;
    btn.textContent = "✓";
    btn.classList.add("copied");
    setTimeout(() => { btn.textContent = original; btn.classList.remove("copied"); }, 1200);
  });

  // ---------- sidebar view switching ----------
  function switchView(viewKey){
    document.querySelectorAll(".tool-view").forEach(v => v.classList.remove("active"));
    const target = document.getElementById("view-" + viewKey);
    if(target) target.classList.add("active");
    let activeLabel = "";
    document.querySelectorAll(".sidebar-item[data-view]").forEach(el => {
      const isActive = el.dataset.view === viewKey;
      el.classList.toggle("active", isActive);
      if(isActive) activeLabel = el.textContent.trim();
    });
    const mobileLabel = document.getElementById("mobileToolsLabel");
    if(mobileLabel && activeLabel) mobileLabel.textContent = activeLabel;
    document.getElementById("sidebarEl") && document.getElementById("sidebarEl").classList.remove("mobile-open");
    window.scrollTo(0,0);
    if(viewKey === "manage" && window.__loadMyTokens) window.__loadMyTokens();
    if((viewKey === "liqcreate" || viewKey === "liqremove") && window.__loadLiq) window.__loadLiq();
  }
  window.switchView = switchView;
  document.querySelectorAll(".sidebar-item[data-view]").forEach(item => {
    item.addEventListener("click", () => switchView(item.dataset.view));
  });

  document.getElementById("mobileToolsToggle").addEventListener("click", () => {
    document.getElementById("sidebarEl").classList.toggle("mobile-open");
  });

  // ---------- admin tabs ----------
  document.querySelectorAll(".admin-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".admin-tab").forEach(t => t.classList.remove("active"));
      document.querySelectorAll(".admin-pane").forEach(p => p.classList.remove("active"));
      tab.classList.add("active");
      const key = tab.dataset.adminTab;
      document.getElementById("adminPane" + key.charAt(0).toUpperCase() + key.slice(1)).classList.add("active");
      if(key === "actions") loadAdminActions();
      if(key === "fees") loadAdminFees();
      if(key === "free") loadAdminFree();
    });
  });

  async function loadAdminActions(){
    const statusEl = document.getElementById("adminActionsStatus");
    const tbody = document.getElementById("adminActionsTbody");
    statusEl.textContent = "Loading…";
    try{
      const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_action_logs`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "apikey": SUPABASE_ANON_KEY, "Authorization": `Bearer ${SUPABASE_ANON_KEY}` },
        body: JSON.stringify({ passcode: getAdminPass() })
      });
      if(!res.ok){ clearAdminPass(); throw new Error("HTTP " + res.status); }
      const rows = await res.json();
      statusEl.textContent = rows.length + " records";
      tbody.innerHTML = rows.map(r => {
        const w = r.wallet_address ? r.wallet_address.slice(0,4)+"…"+r.wallet_address.slice(-4) : "—";
        const m = r.mint_address ? r.mint_address.slice(0,4)+"…"+r.mint_address.slice(-4) : "—";
        const time = new Date(r.created_at).toLocaleString("en-US");
        const detail = r.status === "success" ? (r.tx_signature || "—") : (r.error_message || "—");
        return `<tr class="status-${r.status}"><td>${time}</td><td>${w}</td><td>${r.tool}</td><td>${r.network||"—"}</td><td>${m}</td><td>${r.status}</td><td style="max-width:280px; word-break:break-all;">${(detail+"").replace(/</g,"&lt;")}</td></tr>`;
      }).join("");
    }catch(e){
      statusEl.textContent = "Error: " + friendlyError(e);
    }
  }
  document.getElementById("adminActionsRefresh").addEventListener("click", loadAdminActions);

  async function loadAdminFees(){
    const statusEl = document.getElementById("adminFeesStatus");
    const list = document.getElementById("adminFeesList");
    statusEl.textContent = "Loading…";
    try{
      const res = await fetch(`${SUPABASE_URL}/rest/v1/tool_fees?select=*&order=tool_key.asc`, {
        headers: { "apikey": SUPABASE_ANON_KEY, "Authorization": `Bearer ${SUPABASE_ANON_KEY}` }
      });
      if(!res.ok) throw new Error("HTTP " + res.status);
      const rows = await res.json();
      statusEl.textContent = "";
      list.innerHTML = rows.map(r => `
        <div class="fee-row">
          <span>${r.label} <span style="color:var(--muted); font-family:'JetBrains Mono',monospace; font-size:11px;">(${r.tool_key})</span></span>
          <span style="display:flex; align-items:center; gap:8px;">
            <input type="number" step="0.001" min="0" value="${r.fee_sol}" data-tool-key="${r.tool_key}" class="fee-input">
            <button data-save-key="${r.tool_key}">Save</button>
          </span>
        </div>
      `).join("");
      list.querySelectorAll("[data-save-key]").forEach(btn => {
        btn.addEventListener("click", async () => {
          const key = btn.dataset.saveKey;
          const input = list.querySelector(`.fee-input[data-tool-key="${key}"]`);
          const newFee = parseFloat(input.value);
          btn.textContent = "Saving…";
          try{
            const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/set_tool_fee`, {
              method: "POST",
              headers: { "Content-Type": "application/json", "apikey": SUPABASE_ANON_KEY, "Authorization": `Bearer ${SUPABASE_ANON_KEY}` },
              body: JSON.stringify({ passcode: getAdminPass(), p_tool_key: key, p_fee_sol: newFee })
            });
            if(!res.ok){ clearAdminPass(); throw new Error("HTTP " + res.status); }
            btn.textContent = "Saved ✓";
            setTimeout(() => btn.textContent = "Save", 1500);
          }catch(e){
            btn.textContent = "Failed";
            statusEl.textContent = "Error: " + friendlyError(e);
          }
        });
      });
    }catch(e){
      statusEl.textContent = "Error: " + friendlyError(e);
    }
  }
  document.getElementById("adminFeesRefresh").addEventListener("click", loadAdminFees);

  // ---- Free wallets (service fee waived for token creation) ----
  async function freeRpc(fn, body){
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "apikey": SUPABASE_ANON_KEY, "Authorization": `Bearer ${SUPABASE_ANON_KEY}` },
      body: JSON.stringify({ passcode: getAdminPass(), ...body })
    });
    if(!res.ok){
      clearAdminPass();
      let msg = "HTTP " + res.status;
      try{ const j = await res.json(); if(j && j.message) msg = j.message; }catch(e){}
      throw new Error(msg);
    }
    const txt = await res.text();
    return txt ? JSON.parse(txt) : null;
  }
  const escHtml = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  async function loadAdminFree(){
    const statusEl = document.getElementById("adminFreeStatus");
    const list = document.getElementById("adminFreeList");
    statusEl.textContent = "Loading…";
    try{
      const rows = await freeRpc("list_free_wallets", {});
      statusEl.textContent = rows.length ? rows.length + " wallet(s)" : "";
      list.innerHTML = rows.length ? rows.map(r => `
        <div class="fee-row">
          <span style="min-width:0;"><span style="font-family:'JetBrains Mono',monospace; font-size:12px; word-break:break-all;">${escHtml(r.wallet_address)}</span>
            ${r.note ? `<span style="color:var(--muted); font-size:12px;"> — ${escHtml(r.note)}</span>` : ""}</span>
          <button data-remove-wallet="${escHtml(r.wallet_address)}">Remove</button>
        </div>`).join("") : '<div style="color:var(--muted); padding:14px 0;">No free wallets yet.</div>';
      list.querySelectorAll("[data-remove-wallet]").forEach(btn => {
        btn.addEventListener("click", async () => {
          if(!confirm("Remove this wallet from the free list?")) return;
          btn.textContent = "Removing…";
          try{ await freeRpc("remove_free_wallet", { p_wallet: btn.dataset.removeWallet }); loadAdminFree(); }
          catch(e){ btn.textContent = "Failed"; statusEl.textContent = "Error: " + e.message; }
        });
      });
    }catch(e){
      statusEl.textContent = "Error: " + e.message + " (run free_wallets_setup.sql in Supabase first)";
    }
  }
  document.getElementById("adminFreeRefresh").addEventListener("click", loadAdminFree);
  document.getElementById("freeAddBtn").addEventListener("click", async () => {
    const statusEl = document.getElementById("adminFreeStatus");
    const w = document.getElementById("freeWalletInput").value.trim();
    const note = document.getElementById("freeNoteInput").value.trim();
    if(!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(w)){ statusEl.textContent = "That doesn't look like a Solana wallet address."; return; }
    statusEl.textContent = "Adding…";
    try{
      await freeRpc("add_free_wallet", { p_wallet: w, p_note: note || null });
      document.getElementById("freeWalletInput").value = ""; document.getElementById("freeNoteInput").value = "";
      loadAdminFree();
    }catch(e){ statusEl.textContent = "Error: " + e.message; }
  });
