  import { BrowserProvider, JsonRpcProvider, Contract, formatEther, AbiCoder, isAddress, getAddress } from "https://esm.sh/ethers@6.13.4";

  // ---------- per-chain configuration (edit factory addresses here after deploying) ----------
  const CHAIN = {
  "key": "robinhood",
  "name": "Robinhood Chain",
  "short": "Robinhood Chain",
  "native": "ETH",
  "chainIdHex": "0x1237",
  "readRpc": "https://rpc.mainnet.chain.robinhood.com",
  "addParams": {
    "chainId": "0x1237",
    "chainName": "Robinhood Chain",
    "nativeCurrency": {
      "name": "Ether",
      "symbol": "ETH",
      "decimals": 18
    },
    "rpcUrls": [
      "https://rpc.mainnet.chain.robinhood.com"
    ],
    "blockExplorerUrls": [
      "https://robinhoodchain.blockscout.com"
    ]
  },
  "explorer": {
    "name": "Blockscout",
    "base": "https://robinhoodchain.blockscout.com"
  },
  "factories": {
    "normal": {
      "address": "0x9dF9EF48C2973B8136fF9d537a8bca58544A1906",
      "type": "legacy"
    },
    "tax": {
      "address": "0xf18008d478b4F43f5B35F3738f8c50D7a8069135"
    }
  },
  "legacyLogs": {
    "apiBase": "https://robinhoodchain.blockscout.com/api"
  }
};

  const NORMAL_ABI = [
    "function createToken(string name_, string symbol_, uint256 initialSupply_) external payable returns (address)",
    "function feeAmount() view returns (uint256)",
    "function tokensOf(address creator) view returns (address[])",
    "event TokenCreated(address indexed token, address indexed creator, string name, string symbol, uint256 supply)"
  ];
  const TAX_FACTORY_ABI = [
    "function createToken(string name_, string symbol_, uint256 initialSupply_, uint16 buyTaxBps_, uint16 sellTaxBps_, address taxWallet_) external payable returns (address)",
    "function feeAmount() view returns (uint256)",
    "function tokensOf(address creator) view returns (address[])",
    "event TokenCreated(address indexed token, address indexed creator, string name, string symbol, uint256 supply, uint16 buyTaxBps, uint16 sellTaxBps, address taxWallet)"
  ];
  const TOKEN_ABI = [
    "function name() view returns (string)",
    "function symbol() view returns (string)",
    "function totalSupply() view returns (uint256)"
  ];
  const TAX_TOKEN_ABI = TOKEN_ABI.concat([
    "function owner() view returns (address)",
    "function buyTaxBps() view returns (uint16)",
    "function sellTaxBps() view returns (uint16)",
    "function taxWallet() view returns (address)",
    "function setTaxes(uint16 buyTaxBps_, uint16 sellTaxBps_)",
    "function setTaxWallet(address taxWallet_)",
    "function setPair(address pair, bool enabled)",
    "function transferOwnership(address newOwner)",
    "function renounceOwnership()"
  ]);

  const $ = (id) => document.getElementById(id);
  let provider = null, signer = null, userAddress = null, currentChainId = null;
  let activeEip1193Provider = null;
  let normalFeeWei = null, taxFeeWei = null;

  const normalAddr = () => (CHAIN.factories.normal && CHAIN.factories.normal.address) || "";
  const taxAddr = () => (CHAIN.factories.tax && CHAIN.factories.tax.address) || "";

  function esc(s){
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  }

  function friendlyEthError(e){
    const raw = String(e?.shortMessage || e?.reason || e?.message || e || "");
    if(/insufficient funds/i.test(raw)) return "Not enough " + CHAIN.native + " in your wallet to cover the fee and gas.";
    if(/user rejected|user denied|ACTION_REJECTED/i.test(raw)) return "Transaction rejected in wallet.";
    if(/could not detect network/i.test(raw)) return "Couldn't reach the network. Check your connection and try again.";
    if(/tax above cap/i.test(raw)) return "Tax must be between 0% and 100%.";
    if(/missing revert data/i.test(raw)){
      const code = e?.code || e?.info?.error?.code || "?";
      return `The wallet/RPC couldn't simulate this call (code ${code}) and didn't say why. ` +
        `Try refreshing the page and reconnecting. Raw: ${JSON.stringify(e?.info || e?.error || {}).slice(0, 200)}`;
    }
    if(/could not coalesce error/i.test(raw)){
      return `The RPC returned an error in a format the wallet couldn't parse (often a "block range too large" ` +
        `or rate-limit response). Try again in a moment. Raw: ${JSON.stringify(e?.info || e?.error || e?.payload || {}).slice(0, 200)}`;
    }
    return raw.slice(0, 300);
  }

  function shortAddr(a){ return a ? a.slice(0,6) + "…" + a.slice(-4) : "—"; }
  function setText(id, t){ const el = $(id); if(el) el.textContent = t; }
  function setStatus(id, msg, isError){
    const el = $(id); if(!el) return;
    el.textContent = msg || "";
    el.classList.toggle("error", !!isError);
  }

  // ---------- EIP-6963 multi-wallet discovery (the EVM equivalent of Solana's Wallet Standard) ----------
  const discoveredProviders = new Map(); // uuid -> { info, provider }
  const KNOWN_EVM_WALLETS = [
    { name: "MetaMask", match: "metamask", logo: "metamask", color: "#F6851B", initial: "🦊", install: "https://metamask.io/" },
    { name: "Coinbase Wallet", match: "coinbase", logo: "coinbase", color: "#0052FF", initial: "C", install: "https://www.coinbase.com/wallet" },
    { name: "Rabby Wallet", match: "rabby", logo: "rabby", color: "#7084FF", initial: "R", install: "https://rabby.io/" },
    { name: "Trust Wallet", match: "trust", logo: "trust", color: "#3375BB", initial: "T", install: "https://trustwallet.com/" },
    { name: "Phantom", match: "phantom", logo: "phantom", color: "#AB9FF2", initial: "P", install: "https://phantom.app/" },
    { name: "Rainbow", match: "rainbow", logo: "rainbow", color: "#001E59", initial: "R", install: "https://rainbow.me/" },
    { name: "Bitget Wallet", match: "bitget", logo: "bitget", color: "#00F0C0", initial: "B", install: "https://web3.bitget.com/wallet-download" },
    { name: "Binance Wallet", match: "binance", logo: "binance", color: "#F0B90B", initial: "B", install: "https://www.binance.com/en/web3wallet" },
    { name: "OKX Wallet", match: "okx", color: "#000000", initial: "O", install: "https://www.okx.com/web3" },
  ];

  window.addEventListener("eip6963:announceProvider", (event) => {
    const { info, provider: p } = event.detail;
    discoveredProviders.set(info.uuid, { info, provider: p });
    renderWalletMenu();
  });
  window.dispatchEvent(new Event("eip6963:requestProvider"));

  function findDiscovered(matchStr){
    for(const [uuid, entry] of discoveredProviders){
      if(entry.info.name && entry.info.name.toLowerCase().includes(matchStr)) return uuid;
    }
    return null;
  }

  function renderWalletMenu(){
    const menu = $("ethWalletMenu");
    const matchedUuids = new Set();

    const knownRows = KNOWN_EVM_WALLETS.map(w => {
      const uuid = findDiscovered(w.match);
      if(uuid){
        matchedUuids.add(uuid);
        const entry = discoveredProviders.get(uuid);
        const icon = entry.info.icon
          ? `<img src="${esc(entry.info.icon)}" alt="">`
          : (w.logo ? `<img src="/assets/wallets/${w.logo}.png" alt="">` : `<span class="wallet-badge" style="background:${w.color}">${w.initial}</span>`);
        return `<button class="wallet-item" data-uuid="${esc(uuid)}">${icon}<span>${w.name}</span><span class="wallet-status detected">Detected</span></button>`;
      }
      return `<a class="wallet-item" href="${w.install}" target="_blank" rel="noopener">
        ${w.logo ? `<img src="/assets/wallets/${w.logo}.png" alt="">` : `<span class="wallet-badge" style="background:${w.color}">${w.initial}</span>`}<span>${w.name}</span><span class="wallet-status install">Install →</span>
      </a>`;
    });

    const extraRows = [...discoveredProviders.entries()]
      .filter(([uuid]) => !matchedUuids.has(uuid))
      .map(([uuid, entry]) => {
        const icon = entry.info.icon ? `<img src="${esc(entry.info.icon)}" alt="">` : `<span class="wallet-badge" style="background:#888">${esc(entry.info.name.slice(0,1))}</span>`;
        return `<button class="wallet-item" data-uuid="${esc(uuid)}">${icon}<span>${esc(entry.info.name)}</span><span class="wallet-status detected">Detected</span></button>`;
      });

    menu.innerHTML = knownRows.concat(extraRows).join("") || '<div class="wallet-empty">No wallet detected.</div>';
    menu.querySelectorAll("button.wallet-item").forEach(btn => {
      btn.addEventListener("click", () => connectWithUuid(btn.dataset.uuid));
    });
  }
  renderWalletMenu();

  function renderConnectedMenu(){
    const menu = $("ethWalletMenu");
    menu.innerHTML = `
      <div style="padding:10px 12px; font-size:11px; color:var(--muted); font-family:'JetBrains Mono',monospace; word-break:break-all;">${esc(userAddress)}</div>
      <button class="wallet-item" id="disconnectBtn"><span class="wallet-badge" style="background:#8a4b4b;">×</span><span>Disconnect</span></button>
    `;
    $("disconnectBtn").addEventListener("click", disconnectWallet);
  }

  async function disconnectWallet(){
    const p = activeEip1193Provider;
    userAddress = null;
    signer = null;
    provider = null;
    activeEip1193Provider = null;
    currentChainId = null;
    $("connectLabel").textContent = "Connect wallet";
    $("connectDot").classList.remove("connected");
    $("ethWalletMenu").classList.remove("open");
    refreshAll();
    renderWalletMenu();
    if(p && p.request){
      try{ await p.request({ method: "wallet_revokePermissions", params: [{ eth_accounts: {} }] }); }catch(e){ /* not supported, fine */ }
    }
  }

  $("connectBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    if(userAddress){
      renderConnectedMenu();
      $("ethWalletMenu").classList.toggle("open");
      return;
    }
    $("ethWalletMenu").classList.toggle("open");
  });
  document.addEventListener("click", () => $("ethWalletMenu").classList.remove("open"));
  $("ethWalletMenu").addEventListener("click", (e) => e.stopPropagation());

  // ---------- chain handling ----------
  const onRightChain = () => currentChainId === CHAIN.chainIdHex;

  async function rebuildProvider(){
    // ethers caches the network per BrowserProvider, so rebuild after any chain switch.
    if(!activeEip1193Provider) return;
    provider = new BrowserProvider(activeEip1193Provider);
    try{ signer = await provider.getSigner(); }catch(e){ signer = null; }
  }

  async function switchChain(){
    if(!activeEip1193Provider) return false;
    try{
      await activeEip1193Provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: CHAIN.chainIdHex }] });
    }catch(e){
      const raw = String(e?.message || "");
      const unknown = e?.code === 4902 || e?.data?.originalError?.code === 4902 || /unrecognized chain|not been added|unknown chain/i.test(raw);
      if(unknown && CHAIN.addParams){
        try{
          await activeEip1193Provider.request({ method: "wallet_addEthereumChain", params: [CHAIN.addParams] });
        }catch(e2){
          console.error("Could not add network:", e2);
          return false;
        }
      }else{
        console.error("Could not switch network:", e);
        return false;
      }
    }
    try{ currentChainId = String(await activeEip1193Provider.request({ method: "eth_chainId" })).toLowerCase(); }catch(e){}
    await rebuildProvider();
    refreshAll();
    return onRightChain();
  }

  function wireProviderEvents(p){
    if(!p || !p.on) return;
    p.on("accountsChanged", async (accounts) => {
      userAddress = accounts[0] || null;
      $("connectLabel").textContent = userAddress ? shortAddr(userAddress) : "Connect wallet";
      await rebuildProvider();
      refreshAll();
    });
    p.on("chainChanged", async (chainId) => {
      currentChainId = String(chainId).toLowerCase();
      await rebuildProvider();
      refreshAll();
    });
  }

  // ---------- summary + button state ----------
  function taxWalletValue(){ return $("tax_wallet").value.trim(); }

  function pctToBps(str){
    const s = String(str).trim();
    if(!/^\d{1,3}(\.\d{1,2})?$/.test(s)) return null;
    const v = Math.round(parseFloat(s) * 100);
    return (v >= 0 && v <= 10000) ? v : null;
  }

  function updateSummary(){
    const net = !userAddress ? CHAIN.name
      : (!onRightChain() ? "⚠ Wrong network — switch to " + CHAIN.name : CHAIN.name);
    const wallet = userAddress ? shortAddr(userAddress) : "Not connected";
    setText("sumNet", net); setText("sumWallet", wallet);
    setText("sumTaxNet", net); setText("sumTaxConnected", wallet);
    const tw = taxWalletValue();
    setText("sumTaxWallet", tw ? (isAddress(tw) ? shortAddr(tw) : "Invalid address") : "Your wallet");
    const b = $("tax_buy").value, s = $("tax_sell").value;
    setText("sumTaxBuy", (b === "" ? "—" : b + "%")); setText("sumTaxSell", (s === "" ? "—" : s + "%"));
    (function(){
      const w = $("taxWarn"); if(!w) return;
      const hi = Math.max(parseFloat(b) || 0, parseFloat(s) || 0);
      if(hi > 10){
        w.hidden = false;
        w.classList.toggle("severe", hi >= 25);
        w.textContent = hi >= 50
          ? "Warning: a tax of " + hi + "% makes the token practically untradable. Buyers and scanners will treat it as a scam."
          : hi >= 25
          ? "Warning: a tax of " + hi + "% is very high — most buyers will avoid it and scanners may flag it as unsafe."
          : "Heads up: taxes above 10% reduce trust — buyers tend to avoid high-tax tokens.";
      } else { w.hidden = true; }
    })();
    setText("sumTaxSupply", Number($("tax_supply").value || 0).toLocaleString("en-US"));
    const name = $("tax_name").value.trim(), symbol = $("tax_symbol").value.trim();
    setText("taxCoinLetter", (symbol || name || "?").slice(0,1).toUpperCase());
    setText("taxCoinName", name || "Token name");
    setText("taxCoinSymbol", symbol ? symbol.toUpperCase() : "SYMBOL");
  }

  function setBtn(btn, text, enabled){ btn.textContent = text; btn.disabled = !enabled; }

  function updateButtons(){
    // normal creator
    const nb = $("createBtn");
    if(!normalAddr()) setBtn(nb, "Coming soon on " + CHAIN.short, false);
    else if(!userAddress) setBtn(nb, "Connect wallet first", false);
    else if(!onRightChain()) setBtn(nb, "Switch to " + CHAIN.name, true);
    else{
      const supply = Number($("eth_supply").value);
      const ok = $("eth_name").value.trim() && $("eth_symbol").value.trim() && supply > 0;
      setBtn(nb, ok ? "Create token" : "Fill in the details above", !!ok);
    }
    // tax creator
    const tb = $("createTaxBtn");
    if(!taxAddr()) setBtn(tb, "Coming soon on " + CHAIN.short, false);
    else if(!userAddress) setBtn(tb, "Connect wallet first", false);
    else if(!onRightChain()) setBtn(tb, "Switch to " + CHAIN.name, true);
    else{
      const supply = Number($("tax_supply").value);
      const okBase = $("tax_name").value.trim() && $("tax_symbol").value.trim() && supply > 0;
      const bpsOk = pctToBps($("tax_buy").value) !== null && pctToBps($("tax_sell").value) !== null;
      const tw = taxWalletValue();
      const walletOk = !tw || isAddress(tw);
      if(!okBase) setBtn(tb, "Fill in the details above", false);
      else if(!bpsOk) setBtn(tb, "Taxes must be between 0 and 100%", false);
      else if(!walletOk) setBtn(tb, "Enter a valid tax wallet", false);
      else setBtn(tb, "Create tax token", true);
    }
  }

  function refreshAll(){ updateSummary(); updateButtons(); }
  ["eth_name","eth_symbol","eth_supply","tax_name","tax_symbol","tax_supply","tax_buy","tax_sell","tax_wallet"].forEach(id => {
    $(id).addEventListener("input", refreshAll);
  });

  // ---------- fees (read from the public RPC so they show before connecting) ----------
  let readProvider = null;
  function getReadProvider(){
    if(!readProvider){
      readProvider = new JsonRpcProvider(CHAIN.readRpc, Number(BigInt(CHAIN.chainIdHex)), { staticNetwork: true });
    }
    return readProvider;
  }

  async function readFee(address){
    const abi = ["function feeAmount() view returns (uint256)"];
    try{
      return await new Contract(address, abi, getReadProvider()).feeAmount();
    }catch(e){
      if(provider && onRightChain()){
        return await new Contract(address, abi, provider).feeAmount();
      }
      throw e;
    }
  }

  function feeTexts(fee){
    if(Number(fee) === 0) return ["Service fee: none — just network gas", "Gas only"];
    const amt = formatEther(fee) + " " + CHAIN.native;
    return [`Service fee: ${amt}`, amt];
  }

  async function loadFees(){
    if(normalAddr()){
      try{
        normalFeeWei = await readFee(normalAddr());
        const [badge, sum] = feeTexts(normalFeeWei);
        setText("feeBadgeText", badge); setText("sumFee", sum);
      }catch(e){
        console.error("Could not load fee:", e);
        setText("feeBadgeText", "Service fee shown before you sign.");
      }
    }else{
      setText("feeBadgeText", "Launching on " + CHAIN.short + " soon.");
      setText("sumFee", "—");
    }
    if(taxAddr()){
      try{
        taxFeeWei = await readFee(taxAddr());
        const [badge, sum] = feeTexts(taxFeeWei);
        setText("taxFeeBadgeText", badge); setText("sumTaxFee", sum);
      }catch(e){
        console.error("Could not load tax fee:", e);
        setText("taxFeeBadgeText", "Service fee shown before you sign.");
      }
    }else{
      setText("taxFeeBadgeText", "Tax tokens launch on " + CHAIN.short + " soon.");
      setText("sumTaxFee", "—");
    }
  }

  async function connectWithUuid(uuid){
    $("ethWalletMenu").classList.remove("open");
    const entry = discoveredProviders.get(uuid);
    if(!entry) return;
    activeEip1193Provider = entry.provider;
    try{
      provider = new BrowserProvider(activeEip1193Provider);
      const accounts = await provider.send("eth_requestAccounts", []);
      userAddress = accounts[0];
      currentChainId = String(await activeEip1193Provider.request({ method: "eth_chainId" })).toLowerCase();
      await rebuildProvider();
      $("connectLabel").textContent = shortAddr(userAddress);
      $("connectDot").classList.add("connected");
      refreshAll();
      wireProviderEvents(activeEip1193Provider);
    }catch(e){
      console.error(e);
      setStatus("ethStatus", "Error: " + friendlyEthError(e), true);
    }
  }

  // ---------- shared create helpers ----------
  async function sendCreate(factoryAddress, abi, args, feeWei, fallbackGas){
    const contract = new Contract(factoryAddress, abi, signer);
    let gas;
    try{
      const est = await contract.createToken.estimateGas(...args, { value: feeWei });
      gas = (est * 130n) / 100n;
    }catch(e){
      // A real revert (bad input, fee too low…) should surface; an RPC hiccup shouldn't block the user.
      if(e && e.code === "CALL_EXCEPTION") throw e;
      gas = fallbackGas;
    }
    const tx = await contract.createToken(...args, { value: feeWei, gasLimit: gas });
    return { tx, contract };
  }

  function findTokenCreated(receipt, contract, factoryAddress){
    for(const log of receipt.logs){
      if(String(log.address).toLowerCase() !== factoryAddress.toLowerCase()) continue;
      try{
        const parsed = contract.interface.parseLog(log);
        if(parsed && parsed.name === "TokenCreated") return parsed.args.token;
      }catch(e){ /* not our event, skip */ }
    }
    return null;
  }

  function trackConversion(){
    if(typeof window.gtag === "function"){
      window.gtag("event", "conversion", { send_to: "AW-18369032243/wZKTCMDuhtwcELPghLdE" });
    }
    if(typeof window.twq === "function"){
      window.twq('event', 'tw-rfyik-rfyim', {});
    }
  }

  // ---------- create: plain fixed-supply token ----------
  $("createBtn").addEventListener("click", async () => {
    const statusEl = $("ethStatus");
    const btn = $("createBtn");
    $("ethReceipt").classList.remove("show");
    statusEl.classList.remove("error");

    if(!normalAddr()){ setStatus("ethStatus", "This network isn't live yet.", true); return; }
    if(!signer){ setStatus("ethStatus", "Connect your wallet first.", true); return; }
    if(!onRightChain()){ await switchChain(); return; }

    const name = $("eth_name").value.trim();
    const symbol = $("eth_symbol").value.trim();
    const supply = $("eth_supply").value.trim();
    if(!name || !symbol || !supply){ setStatus("ethStatus", "Fill in name, symbol, and supply.", true); return; }
    if(!/^\d+$/.test(supply) || BigInt(supply) <= 0n){ setStatus("ethStatus", "Total supply must be a whole number greater than zero.", true); return; }

    btn.disabled = true; btn.textContent = "Working…";
    try{
      const fee = normalFeeWei !== null ? normalFeeWei : await readFee(normalAddr());
      const rawSupply = BigInt(supply) * (10n ** 18n);

      setStatus("ethStatus", "Waiting for wallet approval…");
      const { tx, contract } = await sendCreate(normalAddr(), NORMAL_ABI, [name, symbol, rawSupply], fee, 500000n);

      setStatus("ethStatus", "Confirming — this can take a moment…");
      const receipt = await tx.wait();
      const tokenAddress = findTokenCreated(receipt, contract, normalAddr());

      $("eth_rAddress").textContent = tokenAddress || "(check tx logs)";
      $("eth_rTx").textContent = receipt.hash;
      $("eth_rLink").href = `${CHAIN.explorer.base}/tx/${receipt.hash}`;
      $("ethReceipt").classList.add("show");
      if(window.playLaunchAnimation) window.playLaunchAnimation();
      setStatus("ethStatus", "Token created.");
      trackConversion();
    }catch(e){
      console.error(e);
      setStatus("ethStatus", "Error: " + friendlyEthError(e), true);
    }finally{
      updateButtons();
    }
  });

  // ---------- create: tax token ----------
  $("createTaxBtn").addEventListener("click", async () => {
    const btn = $("createTaxBtn");
    $("taxReceipt").classList.remove("show");
    setStatus("taxStatus", "");

    if(!taxAddr()){ setStatus("taxStatus", "Tax tokens aren't live on this network yet.", true); return; }
    if(!signer){ setStatus("taxStatus", "Connect your wallet first.", true); return; }
    if(!onRightChain()){ await switchChain(); return; }

    const name = $("tax_name").value.trim();
    const symbol = $("tax_symbol").value.trim();
    const supply = $("tax_supply").value.trim();
    const buyBps = pctToBps($("tax_buy").value);
    const sellBps = pctToBps($("tax_sell").value);
    let taxWallet = taxWalletValue() || userAddress;

    if(!name || !symbol || !supply){ setStatus("taxStatus", "Fill in name, symbol, and supply.", true); return; }
    if(!/^\d+$/.test(supply) || BigInt(supply) <= 0n){ setStatus("taxStatus", "Total supply must be a whole number greater than zero.", true); return; }
    if(buyBps === null || sellBps === null){ setStatus("taxStatus", "Taxes must be between 0% and 100% (up to 2 decimals).", true); return; }
    if(!isAddress(taxWallet)){ setStatus("taxStatus", "Enter a valid tax wallet address.", true); return; }
    taxWallet = getAddress(taxWallet);

    btn.disabled = true; btn.textContent = "Working…";
    try{
      const fee = taxFeeWei !== null ? taxFeeWei : await readFee(taxAddr());
      const rawSupply = BigInt(supply) * (10n ** 18n);

      setStatus("taxStatus", "Waiting for wallet approval…");
      const { tx, contract } = await sendCreate(taxAddr(), TAX_FACTORY_ABI, [name, symbol, rawSupply, buyBps, sellBps, taxWallet], fee, 800000n);

      setStatus("taxStatus", "Confirming — this can take a moment…");
      const receipt = await tx.wait();
      const tokenAddress = findTokenCreated(receipt, contract, taxAddr());

      $("tax_rAddress").textContent = tokenAddress || "(check tx logs)";
      $("tax_rTx").textContent = receipt.hash;
      $("tax_rLink").href = `${CHAIN.explorer.base}/tx/${receipt.hash}`;
      $("taxReceipt").classList.add("show");
      if(window.playLaunchAnimation) window.playLaunchAnimation();
      setStatus("taxStatus", "Tax token created.");
      trackConversion();
    }catch(e){
      console.error(e);
      setStatus("taxStatus", "Error: " + friendlyEthError(e), true);
    }finally{
      updateButtons();
    }
  });

  // ================= MY TOKENS =================
  // Plain tokens: from the factory's on-chain list (tokensOf) — or, for the first Ethereum
  // factory (which predates that list), from its TokenCreated event log via Etherscan.
  // Tax tokens: always from the tax factory's on-chain list. No third-party balance scan.
  async function legacyLogTokens(){
    const L = CHAIN.legacyLogs;
    const topic0 = "0x6e6ae68e7d7d45fbd855c40d1eaafa8de46c5fbec3ee26f1af88730e400bc92c";
    const paddedCreator = "0x" + "0".repeat(24) + userAddress.slice(2).toLowerCase();
    const apiUrl = `${L.apiBase}?` + (L.chainId ? `chainid=${L.chainId}&` : "") + `module=logs&action=getLogs` +
      `&fromBlock=0&toBlock=latest&address=${normalAddr()}` +
      `&topic0=${topic0}&topic0_2_opr=and&topic2=${paddedCreator}` + (L.apiKey ? `&apikey=${L.apiKey}` : "");
    const res = await fetch(apiUrl);
    if(!res.ok) throw new Error("Explorer API request failed (HTTP " + res.status + ")");
    const data = await res.json();
    const rawLogs = (data && data.status === "1" && Array.isArray(data.result)) ? data.result : [];
    const abiCoder = AbiCoder.defaultAbiCoder();
    return rawLogs.map(log => {
      const [name, symbol, supply] = abiCoder.decode(["string","string","uint256"], log.data);
      return { kind: "normal", address: getAddress("0x" + log.topics[1].slice(-40)), name, symbol, supply };
    });
  }

  async function registryTokens(factoryAddress, rp){
    const f = new Contract(factoryAddress, ["function tokensOf(address) view returns (address[])"], rp);
    return await retry(() => f.tokensOf(userAddress));
  }

  // one quiet retry: public RPC nodes occasionally answer a read with an empty result
  async function retry(fn){ try{ return await fn(); }catch(e){ await new Promise(r => setTimeout(r, 400)); return await fn(); } }

  async function describeNormal(address, rp){
    const t = new Contract(address, TOKEN_ABI, rp);
    const [name, symbol, supply] = await Promise.all([t.name(), t.symbol(), t.totalSupply()]);
    return { kind: "normal", address, name, symbol, supply };
  }

  async function describeTax(address, rp){
    const t = new Contract(address, TAX_TOKEN_ABI, rp);
    const [name, symbol, supply, owner, buyBps, sellBps, taxWallet] = await Promise.all([
      t.name(), t.symbol(), t.totalSupply(), t.owner(), t.buyTaxBps(), t.sellTaxBps(), t.taxWallet()
    ]);
    return { kind: "tax", address, name, symbol, supply, owner, buyBps: Number(buyBps), sellBps: Number(sellBps), taxWallet };
  }

  const ZERO = "0x0000000000000000000000000000000000000000";
  const pctText = (bps) => (bps / 100).toString() + "%";

  function renderToken(tok){
    const letter = esc((tok.symbol || tok.name || "?").slice(0,1).toUpperCase());
    const supplyDisplay = (Number(tok.supply) / 1e18).toLocaleString("en-US", { maximumFractionDigits: 0 });
    const explorerLink = `${CHAIN.explorer.base}/address/${tok.address}`;
    let badges = `<span class="soon-tag" style="border-color:var(--line); color:var(--muted);">Supply: ${esc(supplyDisplay)}</span>`;
    let actions = `<a href="${esc(explorerLink)}" target="_blank" rel="noopener">Explorer</a>`;
    let manage = "";
    if(tok.kind === "tax"){
      const mine = tok.owner && userAddress && tok.owner.toLowerCase() === userAddress.toLowerCase();
      badges += ` <span class="tax-chip">Buy ${esc(pctText(tok.buyBps))} · Sell ${esc(pctText(tok.sellBps))}</span>`;
      if(tok.owner === ZERO) badges += ` <span class="tax-chip muted">Ownership renounced · taxes frozen</span>`;
      else if(!mine) badges += ` <span class="tax-chip muted">Owner ${esc(shortAddr(tok.owner))}</span>`;
      if(mine){
        actions = `<button class="btn-mini" data-act="toggle-manage" data-token="${esc(tok.address)}">Manage tax</button>` + actions;
        manage = `
        <div class="manage-panel" id="mp-${esc(tok.address)}">
          <div class="manage-block">
            <h4>Tax rates</h4>
            <div class="mb-row">
              <div class="field"><label>Buy tax %</label><div class="pct-wrap"><input type="number" class="mp-buy" min="0" max="100" step="0.1" value="${esc(tok.buyBps / 100)}"><span class="pct-sfx">%</span></div></div>
              <div class="field"><label>Sell tax %</label><div class="pct-wrap"><input type="number" class="mp-sell" min="0" max="100" step="0.1" value="${esc(tok.sellBps / 100)}"><span class="pct-sfx">%</span></div></div>
              <button class="btn-mini" data-act="save-taxes" data-token="${esc(tok.address)}">Save taxes</button>
            </div>
            <div class="help">Set any rate from 0% to 100% — 0% turns that tax off. Rates above 10% make buyers wary.</div>
          </div>
          <div class="manage-block">
            <h4>Liquidity pool</h4>
            <div class="mb-row">
              <div class="field wide"><label>Pool (pair) address</label><input type="text" class="mp-pair" placeholder="0x… the pair contract created when you added liquidity" spellcheck="false" autocomplete="off"></div>
              <button class="btn-mini" data-act="set-pair" data-token="${esc(tok.address)}">Mark as pool</button>
              <button class="btn-mini" data-act="unset-pair" data-token="${esc(tok.address)}">Remove</button>
            </div>
            <div class="help">Taxes only apply to trades against pools you mark here. Add liquidity on a DEX first, then paste the pair address (shown on the explorer page of your liquidity transaction).</div>
          </div>
          <div class="manage-block">
            <h4>Tax wallet</h4>
            <div class="mb-row">
              <div class="field wide"><label>Receives the tax</label><input type="text" class="mp-wallet" value="${esc(tok.taxWallet)}" spellcheck="false" autocomplete="off"></div>
              <button class="btn-mini" data-act="set-wallet" data-token="${esc(tok.address)}">Update wallet</button>
            </div>
          </div>
          <div class="manage-block">
            <h4>Transfer ownership</h4>
            <div class="mb-row">
              <div class="field wide"><label>New owner address</label><input type="text" class="mp-newowner" placeholder="0x… wallet that will control this token" spellcheck="false" autocomplete="off"></div>
              <button class="btn-mini danger" data-act="transfer" data-token="${esc(tok.address)}">Transfer</button>
            </div>
            <div class="help">The new owner gets full control of the tax rates, tax wallet and pools — you lose it. Double-check the address; a wrong address can't be recovered. The new owner can open it under My Tokens → "Add a token you own".</div>
          </div>
          <div class="manage-block">
            <h4>Renounce ownership</h4>
            <div class="mb-row">
              <button class="btn-mini danger" data-act="renounce" data-token="${esc(tok.address)}">Renounce ownership</button>
            </div>
            <div class="help">Freezes the tax rates, tax wallet and pools forever — nobody can change them afterward, including you. This can't be undone.</div>
          </div>
          <div class="mp-status" id="mps-${esc(tok.address)}"></div>
        </div>`;
      }
    }
    return `<div class="token-card">
      <div class="token-row">
        <div class="t-icon">${letter}</div>
        <div class="t-main">
          <div class="t-name">${esc(tok.name)} <span style="color:var(--muted); font-weight:400;">(${esc(tok.symbol)})</span></div>
          <div class="t-mint-row"><span class="t-mint">${esc(tok.address)}</span><button class="copy-btn" data-copy-value="${esc(tok.address)}" aria-label="Copy">⧉</button></div>
          <div class="t-badges">${badges}</div>
        </div>
        <div class="t-actions">${actions}</div>
      </div>
      ${manage}
    </div>`;
  }

  async function loadMyTokens(){
    const statusEl = $("manageStatus");
    const listEl = $("tokenList");
    statusEl.classList.remove("error");
    if(!userAddress){ statusEl.textContent = "Connect your wallet first."; statusEl.classList.add("error"); return; }
    if(!onRightChain()){ statusEl.textContent = "Switch to " + CHAIN.name + " first."; statusEl.classList.add("error"); return; }

    const btn = $("manageRefreshBtn");
    btn.disabled = true; btn.textContent = "Loading…";
    statusEl.textContent = "Reading your token creations…";
    listEl.innerHTML = "";
    try{
      const rp = provider; // wallet's own provider (already on the right chain)
      const jobs = [];
      if(normalAddr()){
        if(CHAIN.factories.normal.type === "legacy"){
          jobs.push(legacyLogTokens());
        }else{
          jobs.push(registryTokens(normalAddr(), rp).then(list => Promise.all(list.map(a => retry(() => describeNormal(a, rp))))));
        }
      }
      if(taxAddr()){
        jobs.push(registryTokens(taxAddr(), rp).then(list => Promise.all(list.map(a => retry(() => describeTax(a, rp))))));
        // tax tokens other wallets transferred to this one (added by address, remembered in this browser)
        const extra = loadExtraTokens();
        if(extra.length) jobs.push(Promise.all(extra.map(a => describeTax(a, rp).catch(() => null))));
      }
      const results = await Promise.all(jobs);
      const seen = new Set();
      const tokens = results.flat().filter(t => {
        if(!t) return false;
        const k = t.address.toLowerCase(); if(seen.has(k)) return false; seen.add(k); return true;
      });

      if(tokens.length === 0){
        listEl.innerHTML = '<div class="empty-note">No tokens created from this wallet yet.</div>';
        statusEl.textContent = "";
        return;
      }
      listEl.innerHTML = tokens.slice().reverse().map(renderToken).join("");
      statusEl.textContent = "";
    }catch(e){
      console.error(e);
      statusEl.textContent = "Error: " + friendlyEthError(e);
      statusEl.classList.add("error");
    }finally{
      btn.disabled = false; btn.textContent = "Load my tokens";
    }
  }
  $("manageRefreshBtn").addEventListener("click", loadMyTokens);

  // ---------- add a tax token you were given (ownership transferred to you) ----------
  const EXTRA_KEY = "degenkit-extra-tax-" + CHAIN.key;
  function loadExtraTokens(){ try{ const v = JSON.parse(localStorage.getItem(EXTRA_KEY) || "[]"); return Array.isArray(v) ? v.filter(isAddress) : []; }catch(e){ return []; } }
  function saveExtraTokens(list){ try{ localStorage.setItem(EXTRA_KEY, JSON.stringify(list)); }catch(e){} }
  $("addTokenBtn").addEventListener("click", async () => {
    const statusEl = $("manageStatus");
    statusEl.classList.remove("error");
    const v = $("addTokenInput").value.trim();
    const fail = (m) => { statusEl.textContent = m; statusEl.classList.add("error"); };
    if(!userAddress) return fail("Connect your wallet first.");
    if(!onRightChain()) return fail("Switch to " + CHAIN.name + " first.");
    if(!isAddress(v)) return fail("Enter a valid token address.");
    const addr = getAddress(v);
    try{
      const tok = await describeTax(addr, provider);
      if(!tok.owner || tok.owner.toLowerCase() !== userAddress.toLowerCase()) return fail("This wallet is not the owner of that token.");
    }catch(e){ return fail("That address is not a DegenKit tax token on " + CHAIN.short + "."); }
    const list = loadExtraTokens();
    if(!list.some(a => a.toLowerCase() === addr.toLowerCase())) list.push(addr);
    saveExtraTokens(list);
    $("addTokenInput").value = "";
    await loadMyTokens();
  });
  window.__loadMyTokens = loadMyTokens;

  // ---------- tax management actions (delegated) ----------
  $("tokenList").addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-act]");
    if(!btn) return;
    const act = btn.dataset.act;
    const tokenAddr = btn.dataset.token;
    const panel = document.getElementById("mp-" + tokenAddr);
    if(act === "toggle-manage"){ if(panel) panel.classList.toggle("open"); return; }
    if(!panel) return;

    const statusEl = document.getElementById("mps-" + tokenAddr);
    const say = (msg, isErr) => { statusEl.textContent = msg || ""; statusEl.classList.toggle("error", !!isErr); };
    if(!signer){ say("Connect your wallet first.", true); return; }
    if(!onRightChain()){ say("Switching network…"); const ok = await switchChain(); if(!ok){ say("Switch to " + CHAIN.name + " and try again.", true); } else { say(""); } return; }

    const token = new Contract(tokenAddr, TAX_TOKEN_ABI, signer);
    let run;
    if(act === "save-taxes"){
      const b = pctToBps(panel.querySelector(".mp-buy").value), s = pctToBps(panel.querySelector(".mp-sell").value);
      if(b === null || s === null){ say("Taxes must be between 0% and 100% (up to 2 decimals).", true); return; }
      run = () => token.setTaxes(b, s);
    }else if(act === "set-pair" || act === "unset-pair"){
      const v = panel.querySelector(".mp-pair").value.trim();
      if(!isAddress(v)){ say("Enter a valid pool (pair) address.", true); return; }
      run = () => token.setPair(getAddress(v), act === "set-pair");
    }else if(act === "set-wallet"){
      const v = panel.querySelector(".mp-wallet").value.trim();
      if(!isAddress(v) || getAddress(v) === ZERO){ say("Enter a valid wallet address.", true); return; }
      run = () => token.setTaxWallet(getAddress(v));
    }else if(act === "transfer"){
      const v = panel.querySelector(".mp-newowner").value.trim();
      if(!isAddress(v) || getAddress(v) === ZERO){ say("Enter a valid wallet address for the new owner.", true); return; }
      if(userAddress && getAddress(v) === getAddress(userAddress)){ say("That's already your wallet.", true); return; }
      if(!window.confirm("Transfer ownership to " + getAddress(v) + "?\n\nThey will control the tax rates, tax wallet and pools, and you will lose access. This cannot be undone by you.")) return;
      run = () => token.transferOwnership(getAddress(v));
    }else if(act === "renounce"){
      if(!window.confirm("Renounce ownership? Tax rates, tax wallet and pools will be frozen forever — nobody (including you) can change them afterward. This cannot be undone.")) return;
      run = () => token.renounceOwnership();
    }else{
      return;
    }

    panel.querySelectorAll("button").forEach(x => x.disabled = true);
    try{
      say("Waiting for wallet approval…");
      const tx = await run();
      say("Confirming — this can take a moment…");
      await tx.wait();
      say("Done.");
      await loadMyTokens();
      const again = document.getElementById("mp-" + tokenAddr);
      if(again){ again.classList.add("open"); const st = document.getElementById("mps-" + tokenAddr); if(st) st.textContent = "Done."; }
    }catch(err){
      console.error(err);
      say("Error: " + friendlyEthError(err), true);
      panel.querySelectorAll("button").forEach(x => x.disabled = false);
    }
  });

  loadFees();
  refreshAll();
