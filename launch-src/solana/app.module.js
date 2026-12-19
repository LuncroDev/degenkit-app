  // Heavy on-chain libraries load here, isolated from the wallet-connect script
  // above. If this whole block fails to import, the wallet button above still
  // works — only the actual minting is disabled, with a clear status message.
  let web3, splToken, Buffer, TOKEN_METADATA_PROGRAM_ID, libsReady = false;

  async function loadLibs(){
    const sources = [
      { w: "https://esm.sh/@solana/web3.js@1.95.4", s: "https://esm.sh/@solana/spl-token@0.4.9", b: "https://esm.sh/buffer@6.0.3" },
      { w: "https://cdn.jsdelivr.net/npm/@solana/web3.js@1.95.4/+esm", s: "https://cdn.jsdelivr.net/npm/@solana/spl-token@0.4.9/+esm", b: "https://cdn.jsdelivr.net/npm/buffer@6.0.3/+esm" },
    ];
    for(const src of sources){
      try{
        const [w3, spl, buf] = await Promise.all([import(src.w), import(src.s), import(src.b)]);
        web3 = w3; window.__web3 = w3; splToken = spl; Buffer = buf.Buffer; window.Buffer = Buffer;
        TOKEN_METADATA_PROGRAM_ID = new web3.PublicKey("metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s");
        libsReady = true;
        updatePressButtonState();
        return;
      }catch(e){
        console.error("Kütüphane kaynağı başarısız:", src.w, e);
      }
    }
    setStatus(window.T("status_libs_load_failed"), true);
    const btn = document.getElementById("pressBtn");
    btn.disabled = true;
    btn.textContent = window.T("press_libs_missing");
  }
  loadLibs();

  const state = window.__state;

  const RPC = {
    "devnet": "https://devnet.helius-rpc.com/?api-key=74c953b1-4f9b-4f58-91b8-d59aa59a7a89",
    "mainnet-beta": "https://mainnet.helius-rpc.com/?api-key=74c953b1-4f9b-4f58-91b8-d59aa59a7a89"
  };

  // Uploads go through our server-side function (/api/upload), which holds the storage credentials.
  // Nothing secret lives in this page.
  async function serverUpload(kind, body, contentType){
    const res = await fetch("/api/upload", { method: "POST", headers: { "x-kind": kind, "Content-Type": contentType || "application/octet-stream" }, body });
    let data = {};
    try{ data = await res.json(); }catch(e){}
    if(!res.ok || !data.url) throw new Error(data.error || ("Upload failed (" + res.status + ")"));
    return data.url;
  }

  async function uploadImageToPinata(file){
    if(file.size > 2 * 1024 * 1024) throw new Error("Image must be under 2 MB.");
    return serverUpload("image", await file.arrayBuffer(), file.type);
  }

  async function uploadMetadataJsonToPinata(json){
    return serverUpload("json", JSON.stringify(json), "application/json");
  }

  // ---- Fee + admin config ----
  const FEE_WALLET = "A4zUeyAsG1R9JGgqAThryftTZdYDxtEe3fkXhGvkzCPB";
  const ADMIN_WALLET = "A4zUeyAsG1R9JGgqAThryftTZdYDxtEe3fkXhGvkzCPB";

  const SUPABASE_URL = "https://dmryjxwglpdubjqpyapi.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRtcnlqeHdnbHBkdWJqcXB5YXBpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ2MzcyMTIsImV4cCI6MjEwMDIxMzIxMn0.iz-bCPNjiRkHYjzNyKaaid-WZkfTv0r7GLe0g3x_chc";

  async function logMintAttempt(entry){
    try{
      await fetch(`${SUPABASE_URL}/rest/v1/mint_logs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": SUPABASE_ANON_KEY,
          "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
          "Prefer": "return=minimal"
        },
        body: JSON.stringify(entry)
      });
    }catch(e){
      console.error("Log kaydı başarısız (kritik değil):", e);
    }
  }

  async function logAction(entry){
    try{
      await fetch(`${SUPABASE_URL}/rest/v1/actions_log`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": SUPABASE_ANON_KEY,
          "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
          "Prefer": "return=minimal"
        },
        body: JSON.stringify(entry)
      });
    }catch(e){
      console.error("Action log failed (non-critical):", e);
    }
  }

  // ---- Configurable per-tool fees, loaded from Supabase (fallback defaults if it fails) ----
  const TOOL_FEES = {
    token_create: 0.28,
    manage_revoke_mint: 0.05,
    manage_revoke_freeze: 0.05,
    update_metadata: 0.05,
    burn_token: 0.02,
    airdrop: 0.02,
    multisender: 0.02,
    swap: 0.01,
    create_liquidity: 0.05,
    remove_liquidity: 0.02,
  };
  async function loadToolFees(){
    try{
      const res = await fetch(`${SUPABASE_URL}/rest/v1/tool_fees?select=tool_key,fee_sol`, {
        headers: { "apikey": SUPABASE_ANON_KEY, "Authorization": `Bearer ${SUPABASE_ANON_KEY}` }
      });
      if(!res.ok) return;
      const rows = await res.json();
      rows.forEach(r => { TOOL_FEES[r.tool_key] = Number(r.fee_sol); });
      const feeEl = document.querySelector('#view-create .s-row:last-child .v');
      renderCreateFee();
      const swapFeeEl = document.getElementById('swap_feeDisplay');
      if(swapFeeEl) swapFeeEl.textContent = TOOL_FEES.swap + ' SOL';
    }catch(e){ console.error("Could not load live fees, using defaults:", e); }
  }
  loadToolFees();

  // ---- Free wallets: service fee waived for allow-listed wallets (fails closed: any error => normal fee) ----
  const FREE = { wallet: null, free: false };
  function renderCreateFee(){
    const badgeEl = document.querySelector('#view-create .fee-badge');
    const feeEl = document.querySelector('#view-create .s-row:last-child .v');
    if(FREE.free){
      if(badgeEl) badgeEl.innerHTML = '<span class="dot"></span> Service fee: <b>FREE</b> — your wallet is on the free list';
      if(feeEl) feeEl.textContent = "Free";
    }else{
      if(badgeEl) badgeEl.innerHTML = '<span class="dot"></span> Service fee: <b>' + TOOL_FEES.token_create + ' SOL</b>';
      if(feeEl) feeEl.textContent = TOOL_FEES.token_create + " SOL";
    }
  }
  async function checkFreeWallet(){
    const w = state.walletAddress;
    if(!w){ FREE.wallet = null; FREE.free = false; renderCreateFee(); return false; }
    try{
      const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/is_free_wallet`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "apikey": SUPABASE_ANON_KEY, "Authorization": `Bearer ${SUPABASE_ANON_KEY}` },
        body: JSON.stringify({ p_wallet: w, p_tool: "token_create" })
      });
      FREE.free = res.ok && (await res.json()) === true;
    }catch(e){ FREE.free = false; }
    FREE.wallet = w; renderCreateFee();
    return FREE.free;
  }

  function feeTransferIx(payer, amountSol){
    return web3.SystemProgram.transfer({
      fromPubkey: payer,
      toPubkey: new web3.PublicKey(FEE_WALLET),
      lamports: Math.round(amountSol * web3.LAMPORTS_PER_SOL),
    });
  }

  // ---- Metaplex metadata account decoder (name/symbol/uri/isMutable only) ----
  function decodeMetadataBuffer(buffer){
    let offset = 1 + 32 + 32; // key + updateAuthority + mint
    function readStr(){
      const len = buffer.readUInt32LE(offset); offset += 4;
      const str = buffer.slice(offset, offset + len).toString("utf8").replace(/\0/g, "").trim();
      offset += len;
      return str;
    }
    const name = readStr();
    const symbol = readStr();
    const uri = readStr();
    offset += 2; // sellerFeeBasisPoints
    const hasCreators = buffer[offset]; offset += 1;
    if(hasCreators === 1){
      const count = buffer.readUInt32LE(offset); offset += 4;
      offset += count * 34;
    }
    offset += 1; // primarySaleHappened
    const isMutable = buffer[offset] === 1;
    return { name, symbol, uri, isMutable };
  }

  function deriveMetadataPDA(mintPubkey){
    return web3.PublicKey.findProgramAddressSync(
      [Buffer.from("metadata"), TOKEN_METADATA_PROGRAM_ID.toBuffer(), mintPubkey.toBuffer()],
      TOKEN_METADATA_PROGRAM_ID
    )[0];
  }

  // Shared loader used by Authorities / Update Metadata / Burn: fetches mint
  // authorities, decoded metadata (if any), and the connected wallet's balance.
  // Turns raw simulation/RPC errors into a message a non-developer can act on.
  function friendlyError(e){
    const raw = String(e?.message || e || "");
    if(/insufficient lamports/i.test(raw)){
      const match = raw.match(/insufficient lamports (\d+), need (\d+)/i);
      if(match){
        const have = (Number(match[1]) / web3.LAMPORTS_PER_SOL).toFixed(4);
        const need = (Number(match[2]) / web3.LAMPORTS_PER_SOL).toFixed(4);
        return `Not enough SOL in your wallet — you have ~${have} SOL but this needs ~${need} SOL (fee + network cost). Add more SOL and try again.`;
      }
      return "Not enough SOL in your wallet to cover this transaction's fee and network cost. Add more SOL and try again.";
    }
    if(/insufficient funds/i.test(raw)){
      return "Not enough SOL in your wallet to cover this transaction. Add more SOL and try again.";
    }
    if(/blockhash not found|block height exceeded/i.test(raw)){
      return "The network was too slow to confirm in time. Please try again.";
    }
    return raw;
  }

  async function loadMintFullInfo(mintAddressStr){
    const connection = new web3.Connection(RPC[state.network], "confirmed");
    const mintPubkey = new web3.PublicKey(mintAddressStr);
    const mintInfo = await splToken.getMint(connection, mintPubkey);
    let metadata = null;
    try{
      const metadataPDA = deriveMetadataPDA(mintPubkey);
      const acc = await connection.getAccountInfo(metadataPDA);
      if(acc && acc.data) metadata = { pda: metadataPDA, ...decodeMetadataBuffer(acc.data) };
    }catch(e){ console.error("Metadata decode failed:", e); }
    let balance = 0;
    let ata = null;
    if(state.walletAddress){
      try{
        ata = await splToken.getAssociatedTokenAddress(mintPubkey, new web3.PublicKey(state.walletAddress));
        const bal = await connection.getTokenAccountBalance(ata).catch(() => null);
        if(bal) balance = Number(bal.value.uiAmount || 0);
      }catch(e){}
    }
    return { connection, mintPubkey, mintInfo, metadata, ata, balance };
  }

  // ---------- UI wiring ----------
  const $ = (id) => document.getElementById(id);

  // ---------- theme toggle ----------
  const themeToggleBtn = document.getElementById("themeToggle");
  if(themeToggleBtn){
    themeToggleBtn.addEventListener("click", () => {
      const isLight = document.documentElement.getAttribute("data-theme") === "light";
      if(isLight){
        document.documentElement.removeAttribute("data-theme");
        localStorage.setItem("degenkit-theme", "dark");
      }else{
        document.documentElement.setAttribute("data-theme", "light");
        localStorage.setItem("degenkit-theme", "light");
      }
    });
  }

  function refreshPreview(){
    const name = $("f_name").value.trim();
    const symbol = $("f_symbol").value.trim();
    const decimals = $("f_decimals").value;
    const supply = Number($("f_supply").value || 0);

    $("coinLetter").textContent = (symbol || name || "?").slice(0,1).toUpperCase();
    $("coinName").textContent = name || window.T("coin_name_default");
    $("coinSymbol").textContent = symbol ? symbol.toUpperCase() : window.T("coin_symbol_default");
    $("sumDec").textContent = decimals;
    $("sumSupply").textContent = supply.toLocaleString("en-US");
  }
  ["f_name","f_symbol","f_decimals","f_supply"].forEach(id => $(id).addEventListener("input", refreshPreview));
  refreshPreview();
  window.__refreshCoinPlaceholders = refreshPreview;

  function setStatus(msg, isError){
    const el = $("statusLine");
    el.textContent = msg || "";
    el.classList.toggle("error", !!isError);
  }

  function updatePressButtonState(){
    const btn = $("pressBtn");
    if(!state.walletAddress){
      btn.disabled = true;
      btn.textContent = window.T("press_connect_first");
    }else if(!libsReady){
      btn.disabled = true;
      btn.textContent = window.T("press_libs_missing");
    }else{
      const name = $("f_name").value.trim();
      const symbol = $("f_symbol").value.trim();
      if(!name || !symbol){
        btn.disabled = true;
        btn.textContent = window.T("press_need_name_symbol");
      }else{
        btn.disabled = false;
        btn.textContent = window.T("press_ready");
      }
    }
  }
  ["f_name","f_symbol"].forEach(id => $(id).addEventListener("input", updatePressButtonState));
  window.__updatePressButtonState = updatePressButtonState;

  // ---------- Borsh-lite helpers for metadata instruction ----------
  function encodeStr(str){
    const bytes = new TextEncoder().encode(str);
    const len = Buffer.alloc(4);
    len.writeUInt32LE(bytes.length, 0);
    return Buffer.concat([len, Buffer.from(bytes)]);
  }
  function u16le(n){
    const b = Buffer.alloc(2);
    b.writeUInt16LE(n, 0);
    return b;
  }

  function buildCreateMetadataIx({ metadataPDA, mint, mintAuthority, payer, updateAuthority, name, symbol, uri, isMutable }){
    const data = Buffer.concat([
      Buffer.from([33]),               // CreateMetadataAccountV3 discriminator
      encodeStr(name.slice(0,32)),
      encodeStr(symbol.slice(0,10)),
      encodeStr(uri.slice(0,200)),
      u16le(0),                        // sellerFeeBasisPoints
      Buffer.from([0]),                // creators: None
      Buffer.from([0]),                // collection: None
      Buffer.from([0]),                // uses: None
      Buffer.from([isMutable ? 1 : 0]),// isMutable
      Buffer.from([0]),                // collectionDetails: None
    ]);

    const keys = [
      { pubkey: metadataPDA, isSigner:false, isWritable:true },
      { pubkey: mint, isSigner:false, isWritable:false },
      { pubkey: mintAuthority, isSigner:true, isWritable:false },
      { pubkey: payer, isSigner:true, isWritable:true },
      { pubkey: updateAuthority, isSigner:true, isWritable:false },
      { pubkey: web3.SystemProgram.programId, isSigner:false, isWritable:false },
      { pubkey: web3.SYSVAR_RENT_PUBKEY, isSigner:false, isWritable:false },
    ];

    return new web3.TransactionInstruction({ keys, programId: TOKEN_METADATA_PROGRAM_ID, data });
  }

  // ---------- Mint flow ----------
  $("pressBtn").addEventListener("click", async () => {
    const btn = $("pressBtn");
    setStatus("");
    $("receipt").classList.remove("show");

    const name = $("f_name").value.trim();
    const symbol = $("f_symbol").value.trim().toUpperCase();
    const decimals = parseInt($("f_decimals").value, 10);
    const supply = Number($("f_supply").value);
    const desc = $("f_desc").value.trim();
    const manualUri = $("f_uri").value.trim();
    const imageFile = $("f_image").files[0] || null;
    const doRevokeMint = $("f_revokeMint").checked;
    const doRevokeFreeze = $("f_revokeFreeze").checked;
    const customRpc = $("f_rpc").value.trim();

    if(!libsReady){ setStatus(window.T("status_libs_not_ready"), true); return; }
    if(!name || !symbol){ setStatus(window.T("status_name_symbol_required"), true); return; }
    if(decimals < 0 || decimals > 9){ setStatus(window.T("status_decimals_range"), true); return; }
    if(!supply || supply <= 0){ setStatus(window.T("status_supply_invalid"), true); return; }

    try{
      btn.disabled = true;
      btn.classList.add("working");
      btn.textContent = window.T("press_working");

      const endpoint = customRpc || RPC[state.network];
      const connection = new web3.Connection(endpoint, "confirmed");
      const payer = new web3.PublicKey(state.walletAddress);

      // ---- Resolve metadata URI: manual override > uploaded image+json > name/symbol only ----
      let finalUri = manualUri;
      if(!finalUri && imageFile){
        setStatus(window.T("status_uploading_image"));
        const imageUri = await uploadImageToPinata(imageFile);
        setStatus(window.T("status_uploading_metadata"));
        finalUri = await uploadMetadataJsonToPinata({ name, symbol, description: desc, image: imageUri });
      } else if(!finalUri && desc){
        setStatus(window.T("status_uploading_metadata"));
        finalUri = await uploadMetadataJsonToPinata({ name, symbol, description: desc });
      }

      setStatus(window.T("status_preparing_mint"));
      const mintKeypair = web3.Keypair.generate();
      const lamports = await splToken.getMinimumBalanceForRentExemptMint(connection);

      const tx = new web3.Transaction();

      tx.add(
        web3.SystemProgram.createAccount({
          fromPubkey: payer,
          newAccountPubkey: mintKeypair.publicKey,
          space: splToken.MINT_SIZE,
          lamports,
          programId: splToken.TOKEN_PROGRAM_ID,
        })
      );

      tx.add(
        splToken.createInitializeMint2Instruction(
          mintKeypair.publicKey,
          decimals,
          payer,
          payer, // freeze authority always starts as payer; revoked below only if requested
          splToken.TOKEN_PROGRAM_ID
        )
      );

      const ata = await splToken.getAssociatedTokenAddress(mintKeypair.publicKey, payer);
      tx.add(
        splToken.createAssociatedTokenAccountInstruction(payer, ata, payer, mintKeypair.publicKey)
      );

      const rawAmount = BigInt(supply) * (10n ** BigInt(decimals));
      tx.add(
        splToken.createMintToInstruction(mintKeypair.publicKey, ata, payer, rawAmount)
      );

      // Metadata is always created locked (isMutable: false) per default policy.
      const [metadataPDA] = web3.PublicKey.findProgramAddressSync(
        [Buffer.from("metadata"), TOKEN_METADATA_PROGRAM_ID.toBuffer(), mintKeypair.publicKey.toBuffer()],
        TOKEN_METADATA_PROGRAM_ID
      );
      tx.add(buildCreateMetadataIx({
        metadataPDA, mint: mintKeypair.publicKey,
        mintAuthority: payer, payer, updateAuthority: payer,
        name, symbol, uri: finalUri || "", isMutable: false
      }));

      // Mint / freeze authority are revoked here only if the user left the toggle on (default on).
      if(doRevokeMint){
        tx.add(splToken.createSetAuthorityInstruction(
          mintKeypair.publicKey, payer, splToken.AuthorityType.MintTokens, null
        ));
      }
      if(doRevokeFreeze){
        tx.add(splToken.createSetAuthorityInstruction(
          mintKeypair.publicKey, payer, splToken.AuthorityType.FreezeAccount, null
        ));
      }

      // Service fee — sent atomically in the same transaction: if the mint
      // fails, the fee transfer never happens either (and vice versa).
      const freeMint = await checkFreeWallet();   // fresh check at signing time
      // ?txmode=split  → wallet-guard diagnostics: mint transaction WITHOUT the fee transfer,
      // the fee is then collected in a separate small transaction after the mint succeeds.
      // Automatically on for Solflare only (its wallet guard is stricter); Phantom & others keep the single transaction.
      // Override with ?txmode=split (force) or ?txmode=full (never split).
      const _txm = new URLSearchParams(location.search).get("txmode");
      const _isSolflare = /solflare/i.test((state.standardWallet && state.standardWallet.name) || "");
      const splitFee = _txm === "split" || (_isSolflare && _txm !== "full");
      if(!freeMint && !splitFee) tx.add(feeTransferIx(payer, TOOL_FEES.token_create));

      tx.feePayer = payer;
      const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
      tx.recentBlockhash = blockhash;

      setStatus(window.T("status_wallet_wait"));
      const signFeature = state.standardWallet && state.standardWallet.features["solana:signTransaction"];
      if(!signFeature) throw new Error(window.T("status_sign_unsupported"));
      // Wallet signs first, additional signers (the new mint keypair) partial-sign
      // afterward — this order avoids Phantom's Lighthouse multi-signer warning.
      const unsignedBytes = tx.serialize({ requireAllSignatures: false, verifySignatures: false });
      const [signResult] = await signFeature.signTransaction({
        transaction: unsignedBytes,
        account: state.standardAccount,
      });
      const walletSignedTx = web3.Transaction.from(signResult.signedTransaction);
      walletSignedTx.partialSign(mintKeypair);
      const signedBytes = walletSignedTx.serialize();

      setStatus(window.T("status_sending"));
      const sig = await connection.sendRawTransaction(signedBytes, { maxRetries: 5 });

      // Poll plain HTTP status instead of connection.confirmTransaction(), which relies
      // on a websocket `signatureSubscribe` call that some RPC endpoints don't reliably
      // support here — that was causing false "expired" errors on transactions that had
      // actually already landed.
      setStatus(window.T("status_confirming"));
      let confirmed = false;
      for(let i=0; i<40 && !confirmed; i++){
        await new Promise(r => setTimeout(r, 1500));
        const { value } = await connection.getSignatureStatuses([sig], { searchTransactionHistory: true });
        const st = value && value[0];
        if(st && st.err){
          throw new Error(window.T("status_chain_failed") + JSON.stringify(st.err));
        }
        if(st && (st.confirmationStatus === "confirmed" || st.confirmationStatus === "finalized")){
          confirmed = true;
          break;
        }
      }

      // Don't trust getSignatureStatuses alone — some RPC responses have reported
      // "confirmed" for transactions that never actually landed. Verify the mint
      // account genuinely exists on-chain before declaring success.
      let mintExists = false;
      for(let i=0; i<6 && !mintExists; i++){
        const acctInfo = await connection.getAccountInfo(mintKeypair.publicKey).catch(() => null);
        if(acctInfo && acctInfo.owner && acctInfo.owner.equals(splToken.TOKEN_PROGRAM_ID)){
          mintExists = true;
          break;
        }
        await new Promise(r => setTimeout(r, 1500));
      }
      if(!mintExists){
        const cluster0 = state.network === "mainnet-beta" ? "" : `?cluster=${state.network}`;
        throw new Error(
          `The RPC reported this as confirmed, but the token doesn't appear on-chain yet. ` +
          `Check the transaction on Explorer before retrying: https://explorer.solana.com/tx/${sig}${cluster0}`
        );
      }

      const cluster = state.network === "mainnet-beta" ? "" : `?cluster=${state.network}`;
      $("rMint").textContent = mintKeypair.publicKey.toBase58();
      $("rTx").textContent = sig;
      $("rLink").href = `https://explorer.solana.com/tx/${sig}${cluster}`;
      $("receipt").classList.add("show");
      if(window.playLaunchAnimation) window.playLaunchAnimation();
      if(typeof window.gtag === "function"){
        window.gtag("event", "conversion", { send_to: "AW-18369032243/wZKTCMDuhtwcELPghLdE" });
      }
      if(typeof window.twq === "function"){
        window.twq('event', 'tw-rfyik-rfyim', {});
      }
      setStatus(window.T("status_minted"));

      if(splitFee && !freeMint){
        try{
          setStatus("Token created — collecting service fee…");
          const feeTx = new web3.Transaction();
          feeTx.add(feeTransferIx(payer, TOOL_FEES.token_create));
          feeTx.feePayer = payer;
          feeTx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
          const [fr] = await signFeature.signTransaction({
            transaction: feeTx.serialize({ requireAllSignatures: false, verifySignatures: false }),
            account: state.standardAccount,
          });
          await connection.sendRawTransaction(fr.signedTransaction, { maxRetries: 5 });
          setStatus(window.T("status_minted"));
        }catch(e){ console.error("Fee collection failed (mint itself succeeded):", e); setStatus(window.T("status_minted")); }
      }

      logMintAttempt({
        wallet_address: state.walletAddress, network: state.network,
        token_name: name, token_symbol: symbol, decimals, supply,
        mint_address: mintKeypair.publicKey.toBase58(), tx_signature: sig,
        status: "success"
      });
    }catch(err){
      console.error(err);
      setStatus(window.T("status_error_prefix") + friendlyError(err), true);
      logMintAttempt({
        wallet_address: state.walletAddress, network: state.network,
        token_name: name, token_symbol: symbol, decimals: isNaN(decimals) ? null : decimals,
        supply: isNaN(supply) ? null : supply,
        status: "failed", error_message: String(err.message || err).slice(0, 500)
      });
    }finally{
      btn.classList.remove("working");
      btn.disabled = false;
      btn.textContent = window.T("press_ready");
    }
  });

  // ================= MY TOKENS (Manage) =================
  async function loadMyTokens(){
    const listEl = $("tokenList");
    const statusEl = $("manageStatus");
    if(!state.walletAddress){
      statusEl.textContent = "Connect your wallet first.";
      statusEl.classList.add("error");
      return;
    }
    if(!libsReady){ statusEl.textContent = window.T("status_libs_not_ready"); statusEl.classList.add("error"); return; }
    statusEl.classList.remove("error");
    statusEl.textContent = "Loading your tokens…";
    listEl.innerHTML = "";
    try{
      const connection = new web3.Connection(RPC[state.network], "confirmed");
      const owner = new web3.PublicKey(state.walletAddress);
      const resp = await connection.getParsedTokenAccountsByOwner(owner, { programId: splToken.TOKEN_PROGRAM_ID });
      const accounts = resp.value;
      if(accounts.length === 0){
        statusEl.textContent = "";
        listEl.innerHTML = '<div class="empty-note">No SPL tokens found in this wallet on ' + (state.network === "mainnet-beta" ? "Mainnet" : state.network) + '.</div>';
        return;
      }
      statusEl.textContent = accounts.length + " token account(s) found — loading details…";
      const rows = [];
      for(const acc of accounts){
        const info = acc.account.data.parsed.info;
        const mintStr = info.mint;
        const uiAmount = info.tokenAmount.uiAmount;
        let name = "", symbol = "", mintAuthorityRevoked = null, freezeAuthorityRevoked = null;
        try{
          const mintPubkey = new web3.PublicKey(mintStr);
          const mintInfo = await splToken.getMint(connection, mintPubkey);
          mintAuthorityRevoked = mintInfo.mintAuthority === null;
          freezeAuthorityRevoked = mintInfo.freezeAuthority === null;
          const metadataPDA = deriveMetadataPDA(mintPubkey);
          const mAcc = await connection.getAccountInfo(metadataPDA);
          if(mAcc && mAcc.data){
            const decoded = decodeMetadataBuffer(mAcc.data);
            name = decoded.name; symbol = decoded.symbol;
          }
        }catch(e){ console.error("Token detail load failed for", mintStr, e); }
        rows.push({ mintStr, uiAmount, name, symbol, mintAuthorityRevoked, freezeAuthorityRevoked });
      }
      statusEl.textContent = "";
      listEl.innerHTML = rows.map(r => `
        <div class="token-row">
          <div class="t-icon">${(r.symbol || r.name || "?").slice(0,1).toUpperCase()}</div>
          <div class="t-main">
            <div class="t-name">${r.name || "Unknown token"} ${r.symbol ? "("+r.symbol+")" : ""} — ${r.uiAmount.toLocaleString("en-US")}</div>
            <div class="t-mint-row"><span class="t-mint">${r.mintStr}</span><button class="copy-btn" data-copy-value="${r.mintStr}" aria-label="Copy">⧉</button></div>
            <div class="t-badges">
              <span class="status-pill ${r.mintAuthorityRevoked ? "revoked" : "active"}">${r.mintAuthorityRevoked ? "Mint revoked" : "Mint active"}</span>
              <span class="status-pill ${r.freezeAuthorityRevoked ? "revoked" : "active"}">${r.freezeAuthorityRevoked ? "Freeze revoked" : "Freeze active"}</span>
            </div>
          </div>
          <div class="t-actions">
            <a data-goto="authorities" data-mint="${r.mintStr}">Authorities</a>
            <a data-goto="metadata" data-mint="${r.mintStr}">Metadata</a>
            <a data-goto="burn" data-mint="${r.mintStr}">Burn</a>
          </div>
        </div>
      `).join("");
      listEl.querySelectorAll("[data-goto]").forEach(a => {
        a.addEventListener("click", () => {
          const view = a.dataset.goto;
          const mint = a.dataset.mint;
          window.switchView(view);
          const inputId = { authorities: "auth_mint", metadata: "meta_mint", burn: "burn_mint" }[view];
          $(inputId).value = mint;
        });
      });
    }catch(e){
      console.error(e);
      statusEl.textContent = "Error: " + friendlyError(e);
      statusEl.classList.add("error");
    }
  }
  $("manageRefreshBtn").addEventListener("click", loadMyTokens);
  window.__loadMyTokens = loadMyTokens;

  // ================= AUTHORITIES =================
  $("auth_load").addEventListener("click", async () => {
    const statusEl = $("authStatus");
    const card = $("authInfoCard");
    card.classList.remove("show");
    statusEl.classList.remove("error");
    const mintStr = $("auth_mint").value.trim();
    if(!mintStr){ statusEl.textContent = "Paste a mint address first."; statusEl.classList.add("error"); return; }
    if(!libsReady){ statusEl.textContent = window.T("status_libs_not_ready"); statusEl.classList.add("error"); return; }
    statusEl.textContent = "Loading…";
    try{
      const info = await loadMintFullInfo(mintStr);
      $("auth_name").textContent = info.metadata ? `${info.metadata.name} (${info.metadata.symbol})` : "Unknown";
      const mintRevoked = info.mintInfo.mintAuthority === null;
      const freezeRevoked = info.mintInfo.freezeAuthority === null;
      $("auth_mintStatus").innerHTML = `<span class="status-pill ${mintRevoked?"revoked":"active"}">${mintRevoked?"Revoked":"Active"}</span>`;
      $("auth_freezeStatus").innerHTML = `<span class="status-pill ${freezeRevoked?"revoked":"active"}">${freezeRevoked?"Revoked":"Active"}</span>`;
      $("auth_revokeMintBtn").disabled = mintRevoked;
      $("auth_revokeFreezeBtn").disabled = freezeRevoked;
      $("auth_revokeMintBtn").style.opacity = mintRevoked ? 0.4 : 1;
      $("auth_revokeFreezeBtn").style.opacity = freezeRevoked ? 0.4 : 1;
      card.classList.add("show");
      statusEl.textContent = "";
      window.__authInfo = info;
    }catch(e){
      console.error(e);
      statusEl.textContent = "Error: " + friendlyError(e);
      statusEl.classList.add("error");
    }
  });

  async function revokeAuthority(kind){
    const statusEl = $("authStatus");
    const info = window.__authInfo;
    if(!info){ return; }
    if(!state.walletAddress){ statusEl.textContent = "Connect your wallet first."; statusEl.classList.add("error"); return; }
    const btn = kind === "mint" ? $("auth_revokeMintBtn") : $("auth_revokeFreezeBtn");
    const authorityType = kind === "mint" ? splToken.AuthorityType.MintTokens : splToken.AuthorityType.FreezeAccount;
    const feeKey = kind === "mint" ? "manage_revoke_mint" : "manage_revoke_freeze";
    btn.disabled = true; btn.textContent = "Working…";
    statusEl.classList.remove("error");
    try{
      const payer = new web3.PublicKey(state.walletAddress);
      const tx = new web3.Transaction();
      tx.add(splToken.createSetAuthorityInstruction(info.mintPubkey, payer, authorityType, null));
      tx.add(feeTransferIx(payer, TOOL_FEES[feeKey]));
      tx.feePayer = payer;
      const { blockhash } = await info.connection.getLatestBlockhash();
      tx.recentBlockhash = blockhash;
      statusEl.textContent = window.T("status_wallet_wait");
      const signFeature = state.standardWallet.features["solana:signTransaction"];
      const txBytes = tx.serialize({ requireAllSignatures: false, verifySignatures: false });
      const [signResult] = await signFeature.signTransaction({ transaction: txBytes, account: state.standardAccount });
      statusEl.textContent = window.T("status_sending");
      const sig = await info.connection.sendRawTransaction(signResult.signedTransaction, { maxRetries: 5 });
      statusEl.textContent = window.T("status_confirming");
      let confirmed = false;
      for(let i=0;i<40 && !confirmed;i++){
        await new Promise(r => setTimeout(r, 1500));
        const { value } = await info.connection.getSignatureStatuses([sig], { searchTransactionHistory: true });
        const st = value && value[0];
        if(st && st.err) throw new Error(JSON.stringify(st.err));
        if(st && (st.confirmationStatus === "confirmed" || st.confirmationStatus === "finalized")) confirmed = true;
      }
      statusEl.textContent = confirmed ? "Authority revoked." : "Submitted — check Explorer for confirmation.";
      logAction({ wallet_address: state.walletAddress, tool: feeKey, network: state.network, mint_address: info.mintPubkey.toBase58(), tx_signature: sig, status: "success" });
      $("auth_load").click();
    }catch(e){
      console.error(e);
      statusEl.textContent = "Error: " + friendlyError(e);
      statusEl.classList.add("error");
      logAction({ wallet_address: state.walletAddress, tool: feeKey, network: state.network, mint_address: info.mintPubkey.toBase58(), status: "failed", error_message: String(e.message||e).slice(0,500) });
    }finally{
      btn.disabled = false;
      btn.textContent = kind === "mint" ? "Revoke mint" : "Revoke freeze";
    }
  }
  $("auth_revokeMintBtn").addEventListener("click", () => revokeAuthority("mint"));
  $("auth_revokeFreezeBtn").addEventListener("click", () => revokeAuthority("freeze"));

  // ================= UPDATE METADATA =================
  $("meta_load").addEventListener("click", async () => {
    const statusEl = $("metaStatus");
    const card = $("metaInfoCard");
    card.classList.remove("show");
    $("metaLockedNotice").style.display = "none";
    $("metaEditForm").style.display = "none";
    statusEl.classList.remove("error");
    const mintStr = $("meta_mint").value.trim();
    if(!mintStr){ statusEl.textContent = "Paste a mint address first."; statusEl.classList.add("error"); return; }
    if(!libsReady){ statusEl.textContent = window.T("status_libs_not_ready"); statusEl.classList.add("error"); return; }
    statusEl.textContent = "Loading…";
    try{
      const info = await loadMintFullInfo(mintStr);
      if(!info.metadata){ statusEl.textContent = "No metadata account found for this mint."; statusEl.classList.add("error"); return; }
      window.__metaInfo = info;
      if(!info.metadata.isMutable){
        $("metaLockedNotice").style.display = "block";
      }else{
        $("meta_name").value = info.metadata.name;
        $("meta_symbol").value = info.metadata.symbol;
        $("metaEditForm").style.display = "block";
      }
      card.classList.add("show");
      statusEl.textContent = "";
    }catch(e){
      console.error(e);
      statusEl.textContent = "Error: " + friendlyError(e);
      statusEl.classList.add("error");
    }
  });

  $("meta_saveBtn").addEventListener("click", async () => {
    const statusEl = $("metaStatus");
    const info = window.__metaInfo;
    if(!info) return;
    if(!state.walletAddress){ statusEl.textContent = "Connect your wallet first."; statusEl.classList.add("error"); return; }
    const btn = $("meta_saveBtn");
    const name = $("meta_name").value.trim();
    const symbol = $("meta_symbol").value.trim().toUpperCase();
    const imageFile = $("meta_image").files[0] || null;
    if(!name || !symbol){ statusEl.textContent = window.T("status_name_symbol_required"); statusEl.classList.add("error"); return; }
    btn.disabled = true; btn.textContent = "Working…";
    statusEl.classList.remove("error");
    try{
      let uri = info.metadata.uri;
      if(imageFile){
        statusEl.textContent = window.T("status_uploading_image");
        const imageUri = await uploadImageToPinata(imageFile);
        statusEl.textContent = window.T("status_uploading_metadata");
        uri = await uploadMetadataJsonToPinata({ name, symbol, image: imageUri });
      }
      const payer = new web3.PublicKey(state.walletAddress);
      const data = Buffer.concat([
        Buffer.from([15]), // UpdateMetadataAccountV2 discriminator
        Buffer.from([1]),  // Option<DataV2>: Some
        (function(){
          const encodeStr = (s) => { const b = Buffer.from(new TextEncoder().encode(s)); const len = Buffer.alloc(4); len.writeUInt32LE(b.length,0); return Buffer.concat([len,b]); };
          const sfb = Buffer.alloc(2); sfb.writeUInt16LE(0,0);
          return Buffer.concat([
            encodeStr(name.slice(0,32)), encodeStr(symbol.slice(0,10)), encodeStr(uri.slice(0,200)),
            sfb, Buffer.from([0]), Buffer.from([0]), Buffer.from([0]),
          ]);
        })(),
        Buffer.from([0]), // Option<Pubkey> newUpdateAuthority: None
        Buffer.from([0]), // Option<bool> primarySaleHappened: None
        Buffer.from([1, 1]), // Option<bool> isMutable: Some(true)
      ]);
      const keys = [
        { pubkey: info.metadata.pda, isSigner:false, isWritable:true },
        { pubkey: payer, isSigner:true, isWritable:false }, // update authority
      ];
      const ix = new web3.TransactionInstruction({ keys, programId: TOKEN_METADATA_PROGRAM_ID, data });
      const tx = new web3.Transaction();
      tx.add(ix);
      tx.add(feeTransferIx(payer, TOOL_FEES.update_metadata));
      tx.feePayer = payer;
      const { blockhash } = await info.connection.getLatestBlockhash();
      tx.recentBlockhash = blockhash;
      statusEl.textContent = window.T("status_wallet_wait");
      const signFeature = state.standardWallet.features["solana:signTransaction"];
      const txBytes = tx.serialize({ requireAllSignatures: false, verifySignatures: false });
      const [signResult] = await signFeature.signTransaction({ transaction: txBytes, account: state.standardAccount });
      statusEl.textContent = window.T("status_sending");
      const sig = await info.connection.sendRawTransaction(signResult.signedTransaction, { maxRetries: 5 });
      statusEl.textContent = window.T("status_confirming");
      let confirmed = false;
      for(let i=0;i<40 && !confirmed;i++){
        await new Promise(r => setTimeout(r, 1500));
        const { value } = await info.connection.getSignatureStatuses([sig], { searchTransactionHistory: true });
        const st = value && value[0];
        if(st && st.err) throw new Error(JSON.stringify(st.err));
        if(st && (st.confirmationStatus === "confirmed" || st.confirmationStatus === "finalized")) confirmed = true;
      }
      statusEl.textContent = confirmed ? "Metadata updated." : "Submitted — check Explorer for confirmation.";
      logAction({ wallet_address: state.walletAddress, tool: "update_metadata", network: state.network, mint_address: info.mintPubkey.toBase58(), tx_signature: sig, status: "success" });
    }catch(e){
      console.error(e);
      statusEl.textContent = "Error: " + friendlyError(e);
      statusEl.classList.add("error");
      logAction({ wallet_address: state.walletAddress, tool: "update_metadata", network: state.network, mint_address: info.mintPubkey.toBase58(), status: "failed", error_message: String(e.message||e).slice(0,500) });
    }finally{
      btn.disabled = false;
      btn.textContent = "Save changes";
    }
  });

  // ================= BURN TOKEN =================
  $("burn_load").addEventListener("click", async () => {
    const statusEl = $("burnStatus");
    const card = $("burnInfoCard");
    card.classList.remove("show");
    statusEl.classList.remove("error");
    const mintStr = $("burn_mint").value.trim();
    if(!mintStr){ statusEl.textContent = "Paste a mint address first."; statusEl.classList.add("error"); return; }
    if(!libsReady){ statusEl.textContent = window.T("status_libs_not_ready"); statusEl.classList.add("error"); return; }
    if(!state.walletAddress){ statusEl.textContent = "Connect your wallet first."; statusEl.classList.add("error"); return; }
    statusEl.textContent = "Loading…";
    try{
      const info = await loadMintFullInfo(mintStr);
      window.__burnInfo = info;
      $("burn_balance").textContent = info.balance.toLocaleString("en-US");
      $("burn_amount").max = info.balance;
      card.classList.add("show");
      statusEl.textContent = "";
    }catch(e){
      console.error(e);
      statusEl.textContent = "Error: " + friendlyError(e);
      statusEl.classList.add("error");
    }
  });

  document.querySelectorAll(".pct-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const info = window.__burnInfo;
      if(!info){ $("burnStatus").textContent = "Load a mint first."; $("burnStatus").classList.add("error"); return; }
      const pct = Number(btn.dataset.pct);
      const amount = info.balance * (pct / 100);
      $("burn_amount").value = pct === 100 ? amount : Number(amount.toFixed(6));
    });
  });

  $("burn_btn").addEventListener("click", async () => {
    const statusEl = $("burnStatus");
    const info = window.__burnInfo;
    if(!info) return;
    const btn = $("burn_btn");
    const amount = Number($("burn_amount").value);
    if(!amount || amount <= 0 || amount > info.balance){ statusEl.textContent = "Enter a valid amount (max " + info.balance + ")."; statusEl.classList.add("error"); return; }
    btn.disabled = true; btn.textContent = "Working…";
    statusEl.classList.remove("error");
    try{
      const payer = new web3.PublicKey(state.walletAddress);
      const rawAmount = BigInt(Math.round(amount * (10 ** info.mintInfo.decimals)));
      const tx = new web3.Transaction();
      tx.add(splToken.createBurnInstruction(info.ata, info.mintPubkey, payer, rawAmount));
      tx.add(feeTransferIx(payer, TOOL_FEES.burn_token));
      tx.feePayer = payer;
      const { blockhash } = await info.connection.getLatestBlockhash();
      tx.recentBlockhash = blockhash;
      statusEl.textContent = window.T("status_wallet_wait");
      const signFeature = state.standardWallet.features["solana:signTransaction"];
      const txBytes = tx.serialize({ requireAllSignatures: false, verifySignatures: false });
      const [signResult] = await signFeature.signTransaction({ transaction: txBytes, account: state.standardAccount });
      statusEl.textContent = window.T("status_sending");
      const sig = await info.connection.sendRawTransaction(signResult.signedTransaction, { maxRetries: 5 });
      statusEl.textContent = window.T("status_confirming");
      let confirmed = false;
      for(let i=0;i<40 && !confirmed;i++){
        await new Promise(r => setTimeout(r, 1500));
        const { value } = await info.connection.getSignatureStatuses([sig], { searchTransactionHistory: true });
        const st = value && value[0];
        if(st && st.err) throw new Error(JSON.stringify(st.err));
        if(st && (st.confirmationStatus === "confirmed" || st.confirmationStatus === "finalized")) confirmed = true;
      }
      statusEl.textContent = confirmed ? "Tokens burned." : "Submitted — check Explorer for confirmation.";
      logAction({ wallet_address: state.walletAddress, tool: "burn_token", network: state.network, mint_address: info.mintPubkey.toBase58(), tx_signature: sig, status: "success", details: { amount } });
      $("burn_load").click();
    }catch(e){
      console.error(e);
      statusEl.textContent = "Error: " + friendlyError(e);
      statusEl.classList.add("error");
      logAction({ wallet_address: state.walletAddress, tool: "burn_token", network: state.network, mint_address: info.mintPubkey.toBase58(), status: "failed", error_message: String(e.message||e).slice(0,500) });
    }finally{
      btn.disabled = false;
      btn.textContent = "Burn tokens";
    }
  });

  // ================= AIRDROP + MULTISENDER (shared batch-send engine) =================
  const BATCH_SIZE = 8; // recipients per transaction, kept conservative for tx size limits

  function parseAddressList(text){
    return text.split("\n").map(l => l.trim()).filter(Boolean);
  }
  function parseAddressAmountList(text){
    return text.split("\n").map(l => l.trim()).filter(Boolean).map(line => {
      const [addr, amt] = line.split(",").map(s => s.trim());
      return { address: addr, amount: Number(amt) };
    });
  }

  async function ensureAtaIx(connection, mint, ownerPubkey, payer){
    const ata = await splToken.getAssociatedTokenAddress(mint, ownerPubkey);
    const acc = await connection.getAccountInfo(ata);
    if(acc) return { ata, ix: null };
    return { ata, ix: splToken.createAssociatedTokenAccountInstruction(payer, ata, ownerPubkey, mint) };
  }

  async function runBatchSend({ mintStr, entries, statusEl, toolKey, buttonEl, defaultLabel }){
    if(!libsReady){ statusEl.textContent = window.T("status_libs_not_ready"); statusEl.classList.add("error"); return; }
    if(!state.walletAddress){ statusEl.textContent = "Connect your wallet first."; statusEl.classList.add("error"); return; }
    if(!mintStr){ statusEl.textContent = "Load a mint first."; statusEl.classList.add("error"); return; }
    if(entries.length === 0){ statusEl.textContent = "Add at least one recipient."; statusEl.classList.add("error"); return; }
    for(const e of entries){
      if(!e.amount || e.amount <= 0){ statusEl.textContent = "Every recipient needs a positive amount."; statusEl.classList.add("error"); return; }
    }

    buttonEl.disabled = true;
    statusEl.classList.remove("error");
    try{
      const connection = new web3.Connection(RPC[state.network], "confirmed");
      const payer = new web3.PublicKey(state.walletAddress);
      const mintPubkey = new web3.PublicKey(mintStr);
      const mintInfo = await splToken.getMint(connection, mintPubkey);
      const senderAta = await splToken.getAssociatedTokenAddress(mintPubkey, payer);

      const batches = [];
      for(let i = 0; i < entries.length; i += BATCH_SIZE) batches.push(entries.slice(i, i + BATCH_SIZE));

      let lastSig = null;
      for(let b = 0; b < batches.length; b++){
        statusEl.textContent = `Batch ${b+1}/${batches.length}: preparing…`;
        const tx = new web3.Transaction();
        for(const entry of batches[b]){
          const destOwner = new web3.PublicKey(entry.address);
          const { ata, ix } = await ensureAtaIx(connection, mintPubkey, destOwner, payer);
          if(ix) tx.add(ix);
          const rawAmount = BigInt(Math.round(entry.amount * (10 ** mintInfo.decimals)));
          tx.add(splToken.createTransferInstruction(senderAta, ata, payer, rawAmount));
        }
        // Fee applies once per batch (not per recipient) to keep costs predictable.
        tx.add(feeTransferIx(payer, TOOL_FEES[toolKey]));
        tx.feePayer = payer;
        const { blockhash } = await connection.getLatestBlockhash();
        tx.recentBlockhash = blockhash;

        statusEl.textContent = `Batch ${b+1}/${batches.length}: ${window.T("status_wallet_wait")}`;
        const signFeature = state.standardWallet.features["solana:signTransaction"];
        const txBytes = tx.serialize({ requireAllSignatures: false, verifySignatures: false });
        const [signResult] = await signFeature.signTransaction({ transaction: txBytes, account: state.standardAccount });
        statusEl.textContent = `Batch ${b+1}/${batches.length}: sending…`;
        const sig = await connection.sendRawTransaction(signResult.signedTransaction, { maxRetries: 5 });
        statusEl.textContent = `Batch ${b+1}/${batches.length}: confirming…`;
        let confirmed = false;
        for(let i=0;i<40 && !confirmed;i++){
          await new Promise(r => setTimeout(r, 1500));
          const { value } = await connection.getSignatureStatuses([sig], { searchTransactionHistory: true });
          const st = value && value[0];
          if(st && st.err) throw new Error(`Batch ${b+1} failed: ` + JSON.stringify(st.err));
          if(st && (st.confirmationStatus === "confirmed" || st.confirmationStatus === "finalized")) confirmed = true;
        }
        lastSig = sig;
        logAction({ wallet_address: state.walletAddress, tool: toolKey, network: state.network, mint_address: mintStr, tx_signature: sig, status: "success", details: { batch: b+1, of: batches.length, recipients: batches[b].length } });
      }
      statusEl.textContent = `Done — sent to ${entries.length} recipient(s) across ${batches.length} batch(es). Last tx: ${lastSig}`;
    }catch(e){
      console.error(e);
      statusEl.textContent = "Error: " + friendlyError(e);
      statusEl.classList.add("error");
      logAction({ wallet_address: state.walletAddress, tool: toolKey, network: state.network, mint_address: mintStr, status: "failed", error_message: String(e.message||e).slice(0,500) });
    }finally{
      buttonEl.disabled = false;
      buttonEl.textContent = defaultLabel;
    }
  }

  // ---- Airdrop ----
  $("air_load").addEventListener("click", async () => {
    const statusEl = $("airStatus");
    const card = $("airInfoCard");
    card.classList.remove("show");
    statusEl.classList.remove("error");
    const mintStr = $("air_mint").value.trim();
    if(!mintStr){ statusEl.textContent = "Paste a mint address first."; statusEl.classList.add("error"); return; }
    if(!libsReady){ statusEl.textContent = window.T("status_libs_not_ready"); statusEl.classList.add("error"); return; }
    if(!state.walletAddress){ statusEl.textContent = "Connect your wallet first."; statusEl.classList.add("error"); return; }
    statusEl.textContent = "Loading…";
    try{
      const info = await loadMintFullInfo(mintStr);
      $("air_balance").textContent = info.balance.toLocaleString("en-US");
      card.classList.add("show");
      statusEl.textContent = "";
    }catch(e){
      console.error(e);
      statusEl.textContent = "Error: " + friendlyError(e);
      statusEl.classList.add("error");
    }
  });
  $("air_send").addEventListener("click", () => {
    const mintStr = $("air_mint").value.trim();
    const amount = Number($("air_amount").value);
    const addresses = parseAddressList($("air_recipients").value);
    const entries = addresses.map(a => ({ address: a, amount }));
    runBatchSend({ mintStr, entries, statusEl: $("airStatus"), toolKey: "airdrop", buttonEl: $("air_send"), defaultLabel: "Send airdrop" });
  });

  // ---- Multisender ----
  $("multi_load").addEventListener("click", async () => {
    const statusEl = $("multiStatus");
    const card = $("multiInfoCard");
    card.classList.remove("show");
    statusEl.classList.remove("error");
    const mintStr = $("multi_mint").value.trim();
    if(!mintStr){ statusEl.textContent = "Paste a mint address first."; statusEl.classList.add("error"); return; }
    if(!libsReady){ statusEl.textContent = window.T("status_libs_not_ready"); statusEl.classList.add("error"); return; }
    if(!state.walletAddress){ statusEl.textContent = "Connect your wallet first."; statusEl.classList.add("error"); return; }
    statusEl.textContent = "Loading…";
    try{
      const info = await loadMintFullInfo(mintStr);
      $("multi_balance").textContent = info.balance.toLocaleString("en-US");
      card.classList.add("show");
      statusEl.textContent = "";
    }catch(e){
      console.error(e);
      statusEl.textContent = "Error: " + friendlyError(e);
      statusEl.classList.add("error");
    }
  });
  $("multi_send").addEventListener("click", () => {
    const mintStr = $("multi_mint").value.trim();
    const entries = parseAddressAmountList($("multi_recipients").value);
    runBatchSend({ mintStr, entries, statusEl: $("multiStatus"), toolKey: "multisender", buttonEl: $("multi_send"), defaultLabel: "Send tokens" });
  });

  // ================= SCANNER =================
  $("scan_load").addEventListener("click", async () => {
    const btn = $("scan_load");
    const statusEl = $("scanStatus");
    const resultEl = $("scanResult");
    resultEl.classList.remove("show");
    statusEl.classList.remove("error");
    const mintStr = $("scan_mint").value.trim();
    if(!mintStr){ statusEl.textContent = "Paste a mint address first."; statusEl.classList.add("error"); return; }
    if(!libsReady){ statusEl.textContent = window.T("status_libs_not_ready"); statusEl.classList.add("error"); return; }

    btn.disabled = true; btn.textContent = "Scanning…";
    statusEl.textContent = "Fetching on-chain data…";
    try{
      const connection = new web3.Connection(RPC[state.network], "confirmed");
      const mintPubkey = new web3.PublicKey(mintStr);
      const mintInfo = await splToken.getMint(connection, mintPubkey);

      let metadata = null;
      try{
        const metadataPDA = deriveMetadataPDA(mintPubkey);
        const acc = await connection.getAccountInfo(metadataPDA);
        if(acc && acc.data) metadata = decodeMetadataBuffer(acc.data);
      }catch(e){ console.error("Metadata decode failed:", e); }

      let holders = [];
      try{
        const largest = await connection.getTokenLargestAccounts(mintPubkey);
        holders = largest.value || [];
      }catch(e){ console.error("getTokenLargestAccounts failed:", e); }

      const totalSupplyRaw = Number(mintInfo.supply);
      const holderPcts = holders.map(h => ({
        address: h.address.toBase58(),
        amount: Number(h.amount),
        pct: totalSupplyRaw > 0 ? (Number(h.amount) / totalSupplyRaw) * 100 : 0,
      })).sort((a,b) => b.pct - a.pct);

      const topHolderPct = holderPcts[0]?.pct || 0;
      const top10Pct = holderPcts.slice(0,10).reduce((s,h) => s + h.pct, 0);

      // Best-effort, informational-only liquidity check via DexScreener's public API.
      // This does NOT verify LP burn/lock status — only whether a tradable pair exists.
      let liquidityText = "Unknown (couldn't reach DexScreener)";
      try{
        const dsRes = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${mintStr}`);
        if(dsRes.ok){
          const dsData = await dsRes.json();
          const pairs = dsData.pairs || [];
          if(pairs.length === 0){
            liquidityText = "No tradable pair found";
          }else{
            const best = pairs.reduce((a,b) => (Number(b.liquidity?.usd||0) > Number(a.liquidity?.usd||0) ? b : a));
            const usd = Number(best.liquidity?.usd || 0);
            liquidityText = `~$${usd.toLocaleString("en-US", {maximumFractionDigits:0})} on ${best.dexId || "a DEX"} (burn/lock not verified)`;
          }
        }
      }catch(e){ console.error("DexScreener check failed:", e); }

      // ---- Heuristic risk score (0-100, higher = safer). Not financial advice. ----
      let score = 100;
      const mintRevoked = mintInfo.mintAuthority === null;
      const freezeRevoked = mintInfo.freezeAuthority === null;
      const metaLocked = metadata ? !metadata.isMutable : null;

      if(!mintRevoked) score -= 35;
      if(!freezeRevoked) score -= 25;
      if(metaLocked === false) score -= 15;
      if(topHolderPct > 50) score -= 15;
      else if(topHolderPct > 20) score -= 8;
      if(top10Pct > 80) score -= 10;
      else if(top10Pct > 50) score -= 5;
      if(liquidityText === "No tradable pair found") score -= 10;
      score = Math.max(0, Math.min(100, Math.round(score)));

      let scoreLabel, scoreColor;
      if(score >= 80){ scoreLabel = "Low risk"; scoreColor = "var(--mint)"; }
      else if(score >= 50){ scoreLabel = "Medium risk"; scoreColor = "var(--brass-bright)"; }
      else{ scoreLabel = "High risk — may be a rug pull"; scoreColor = "var(--danger)"; }

      $("scoreRing").style.setProperty("--score", score);
      $("scoreRing").style.setProperty("--score-color", scoreColor);
      $("scoreNum").textContent = score;
      $("scoreLabel").textContent = scoreLabel;
      $("scoreLabel").style.color = scoreColor;

      $("scan_mintAuth").textContent = mintRevoked ? "Revoked" : "Active (can mint more)";
      $("scan_mintAuth").className = "sf-v " + (mintRevoked ? "ok" : "bad");
      $("scan_freezeAuth").textContent = freezeRevoked ? "Revoked" : "Active (can freeze accounts)";
      $("scan_freezeAuth").className = "sf-v " + (freezeRevoked ? "ok" : "bad");
      $("scan_metaLock").textContent = metadata ? (metaLocked ? "Locked" : "Mutable") : "No metadata found";
      $("scan_metaLock").className = "sf-v " + (metaLocked === false ? "bad" : "ok");
      $("scan_topHolder").textContent = topHolderPct.toFixed(1) + "%";
      $("scan_topHolder").className = "sf-v " + (topHolderPct > 50 ? "bad" : "");
      $("scan_top10").textContent = top10Pct.toFixed(1) + "%";
      $("scan_top10").className = "sf-v " + (top10Pct > 80 ? "bad" : "");
      $("scan_liquidity").textContent = liquidityText;

      const bubbleEl = $("bubbleMap");
      const maxPct = Math.max(...holderPcts.slice(0,10).map(h => h.pct), 1);
      bubbleEl.innerHTML = holderPcts.slice(0,10).map(h => {
        const size = Math.max(36, Math.round(Math.sqrt(h.pct / maxPct) * 110));
        const short = h.address.slice(0,4) + "…" + h.address.slice(-4);
        return `<div class="bubble" style="width:${size}px; height:${size}px;" title="${h.address}">
          <div class="bb-pct">${h.pct.toFixed(1)}%</div>
          <div class="bb-addr">${short}</div>
        </div>`;
      }).join("") || '<div class="empty-note">No holder data available.</div>';

      resultEl.classList.add("show");
      statusEl.textContent = "";
    }catch(e){
      console.error(e);
      statusEl.textContent = "Error: " + friendlyError(e);
      statusEl.classList.add("error");
    }finally{
      btn.disabled = false;
      btn.textContent = "Scan";
    }
  });

  // ================= VANITY ADDRESS GENERATOR =================
  const BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  function encodeBase58(bytes){
    let digits = [0];
    for(let i = 0; i < bytes.length; i++){
      let carry = bytes[i];
      for(let j = 0; j < digits.length; j++){
        carry += digits[j] << 8;
        digits[j] = carry % 58;
        carry = Math.floor(carry / 58);
      }
      while(carry > 0){
        digits.push(carry % 58);
        carry = Math.floor(carry / 58);
      }
    }
    let out = "";
    for(let k = 0; k < bytes.length && bytes[k] === 0; k++) out += "1";
    for(let k = digits.length - 1; k >= 0; k--) out += BASE58_ALPHABET[digits[k]];
    return out;
  }
  let vanityRunning = false;
  $("van_start").addEventListener("click", async () => {
    const btn = $("van_start");
    const statusEl = $("vanStatus");
    const resultCard = $("vanResultCard");
    resultCard.classList.remove("show");
    statusEl.classList.remove("error");

    if(!libsReady){ statusEl.textContent = window.T("status_libs_not_ready"); statusEl.classList.add("error"); return; }

    if(vanityRunning){ vanityRunning = false; return; } // acts as a Stop button while running

    const rawPrefix = $("van_prefix").value.trim();
    const caseSensitive = $("van_case").value === "yes";
    const BASE58_RE = /^[1-9A-HJ-NP-Za-km-z]*$/;
    if(!rawPrefix){ statusEl.textContent = "Enter a prefix first."; statusEl.classList.add("error"); return; }
    if(!BASE58_RE.test(rawPrefix)){ statusEl.textContent = "Only base58 characters are valid (no 0, O, I, l)."; statusEl.classList.add("error"); return; }

    const target = caseSensitive ? rawPrefix : rawPrefix.toLowerCase();
    vanityRunning = true;
    btn.textContent = "Stop";
    let attempts = 0;
    const started = Date.now();

    function tryBatch(){
      if(!vanityRunning) return;
      const BATCH = 1500;
      for(let i = 0; i < BATCH; i++){
        const kp = web3.Keypair.generate();
        attempts++;
        const pub = kp.publicKey.toBase58();
        const candidate = caseSensitive ? pub : pub.toLowerCase();
        if(candidate.startsWith(target)){
          vanityRunning = false;
          const secretBase58 = encodeBase58(kp.secretKey);
          $("van_pubkey").textContent = pub;
          $("van_privkey").textContent = secretBase58;
          resultCard.classList.add("show");
          statusEl.textContent = `Found after ${attempts.toLocaleString("en-US")} attempts in ${((Date.now()-started)/1000).toFixed(1)}s.`;
          btn.textContent = "Start generating";
          window.__vanityKeypairBytes = Array.from(kp.secretKey);
          return;
        }
      }
      statusEl.textContent = `Searching… ${attempts.toLocaleString("en-US")} keys tried.`;
      setTimeout(tryBatch, 0);
    }
    tryBatch();
  });

  $("van_download").addEventListener("click", () => {
    const bytes = window.__vanityKeypairBytes;
    if(!bytes) return;
    const blob = new Blob([JSON.stringify(bytes)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = ($("van_pubkey").textContent || "keypair").slice(0,8) + "-vanity-keypair.json";
    a.click();
    URL.revokeObjectURL(url);
  });

  // ================= SWAP (Jupiter aggregator) =================
  const KNOWN_MINT_DECIMALS = {
    "So11111111111111111111111111111111111111112": 9, // SOL (wrapped)
    "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v": 6, // USDC
  };
  async function getMintDecimals(connection, mintStr){
    if(KNOWN_MINT_DECIMALS[mintStr] !== undefined) return KNOWN_MINT_DECIMALS[mintStr];
    const info = await splToken.getMint(connection, new web3.PublicKey(mintStr));
    return info.decimals;
  }
  function getSelectedMint(selectId, customId){
    const sel = $(selectId);
    if(sel.value === "custom") return $(customId).value.trim();
    return sel.value;
  }

  $("swap_inputMint").addEventListener("change", (e) => {
    $("swap_inputCustom").style.display = e.target.value === "custom" ? "block" : "none";
  });
  $("swap_outputMint").addEventListener("change", (e) => {
    $("swap_outputCustom").style.display = e.target.value === "custom" ? "block" : "none";
  });

  let currentSlippageBps = 50;
  document.querySelectorAll(".slippage-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".slippage-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      currentSlippageBps = Number(btn.dataset.bps);
    });
  });

  $("swap_flip").addEventListener("click", () => {
    const inSel = $("swap_inputMint"), outSel = $("swap_outputMint");
    const inCustom = $("swap_inputCustom"), outCustom = $("swap_outputCustom");
    const tmpSel = inSel.value; inSel.value = outSel.value; outSel.value = tmpSel;
    const tmpCustom = inCustom.value; inCustom.value = outCustom.value; outCustom.value = tmpCustom;
    inCustom.style.display = inSel.value === "custom" ? "block" : "none";
    outCustom.style.display = outSel.value === "custom" ? "block" : "none";
    $("swap_outAmount").value = "";
    $("swap_execute").disabled = true;
    $("swap_execute").textContent = "Get a quote first";
    lastQuote = null;
  });

  let lastQuote = null;

  $("swap_getQuote").addEventListener("click", async () => {
    const statusEl = $("swapStatus");
    statusEl.classList.remove("error");
    $("swapReceipt").classList.remove("show");
    if(!libsReady){ statusEl.textContent = window.T("status_libs_not_ready"); statusEl.classList.add("error"); return; }
    const inputMint = getSelectedMint("swap_inputMint","swap_inputCustom");
    const outputMint = getSelectedMint("swap_outputMint","swap_outputCustom");
    const amount = Number($("swap_amount").value);
    if(!inputMint || !outputMint){ statusEl.textContent = "Choose both tokens."; statusEl.classList.add("error"); return; }
    if(!amount || amount <= 0){ statusEl.textContent = "Enter an amount."; statusEl.classList.add("error"); return; }
    const btn = $("swap_getQuote");
    btn.disabled = true; btn.textContent = "Fetching quote…";
    try{
      const connection = new web3.Connection(RPC[state.network], "confirmed");
      const inDecimals = await getMintDecimals(connection, inputMint);
      const outDecimals = await getMintDecimals(connection, outputMint);
      const rawAmount = Math.round(amount * (10 ** inDecimals));
      const url = `https://quote-api.jup.ag/v6/quote?inputMint=${inputMint}&outputMint=${outputMint}&amount=${rawAmount}&slippageBps=${currentSlippageBps}`;
      const res = await fetch(url);
      if(!res.ok) throw new Error("Jupiter quote request failed (HTTP " + res.status + "). Jupiter's public API may require an API key now — see portal.jup.ag.");
      const quote = await res.json();
      if(quote.error) throw new Error(quote.error);
      lastQuote = { quote, inputMint, outputMint, inDecimals, outDecimals, rawAmount };
      const outAmount = Number(quote.outAmount) / (10 ** outDecimals);
      $("swap_outAmount").value = outAmount.toLocaleString("en-US", { maximumFractionDigits: 6 });
      const impact = Number(quote.priceImpactPct) * 100;
      $("swap_priceImpactRow").style.display = "flex";
      $("swap_priceImpact").textContent = impact.toFixed(2) + "%";
      $("swap_priceImpact").className = "v" + (impact > 3 ? " bad" : "");
      $("swap_execute").disabled = false;
      $("swap_execute").textContent = "Swap";
      statusEl.textContent = "";
    }catch(e){
      console.error(e);
      statusEl.textContent = "Error: " + friendlyError(e);
      statusEl.classList.add("error");
      lastQuote = null;
      $("swap_execute").disabled = true;
      $("swap_execute").textContent = "Get a quote first";
    }finally{
      btn.disabled = false;
      btn.textContent = "Get quote";
    }
  });

  $("swap_execute").addEventListener("click", async () => {
    const statusEl = $("swapStatus");
    $("swapReceipt").classList.remove("show");
    statusEl.classList.remove("error");
    if(!state.walletAddress){ statusEl.textContent = "Connect your wallet first."; statusEl.classList.add("error"); return; }
    if(!lastQuote){ statusEl.textContent = "Get a quote first."; statusEl.classList.add("error"); return; }
    const btn = $("swap_execute");
    btn.disabled = true; btn.textContent = "Working…";
    try{
      const connection = new web3.Connection(RPC[state.network], "confirmed");
      const payer = state.walletAddress;

      statusEl.textContent = "Refreshing quote…";
      const freshRes = await fetch(`https://quote-api.jup.ag/v6/quote?inputMint=${lastQuote.inputMint}&outputMint=${lastQuote.outputMint}&amount=${lastQuote.rawAmount}&slippageBps=${currentSlippageBps}`);
      if(!freshRes.ok) throw new Error("Jupiter quote request failed (HTTP " + freshRes.status + ")");
      const freshQuote = await freshRes.json();
      if(freshQuote.error) throw new Error(freshQuote.error);

      statusEl.textContent = "Building swap transaction…";
      const swapRes = await fetch("https://quote-api.jup.ag/v6/swap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quoteResponse: freshQuote,
          userPublicKey: payer,
          wrapAndUnwrapSol: true,
        })
      });
      if(!swapRes.ok) throw new Error("Jupiter swap build failed (HTTP " + swapRes.status + ")");
      const swapData = await swapRes.json();
      if(swapData.error) throw new Error(swapData.error);
      const { swapTransaction } = swapData;

      const txBytes = Uint8Array.from(atob(swapTransaction), c => c.charCodeAt(0));
      const vtx = web3.VersionedTransaction.deserialize(txBytes);

      statusEl.textContent = window.T("status_wallet_wait");
      const signFeature = state.standardWallet.features["solana:signTransaction"];
      const serialized = vtx.serialize();
      const [signResult] = await signFeature.signTransaction({ transaction: serialized, account: state.standardAccount });

      statusEl.textContent = window.T("status_sending");
      const sig = await connection.sendRawTransaction(signResult.signedTransaction, { maxRetries: 5, skipPreflight: true });

      statusEl.textContent = window.T("status_confirming");
      let confirmed = false;
      for(let i=0;i<40 && !confirmed;i++){
        await new Promise(r => setTimeout(r, 1500));
        const { value } = await connection.getSignatureStatuses([sig], { searchTransactionHistory: true });
        const st = value && value[0];
        if(st && st.err) throw new Error("Swap failed on-chain: " + JSON.stringify(st.err));
        if(st && (st.confirmationStatus === "confirmed" || st.confirmationStatus === "finalized")) confirmed = true;
      }

      // Separate, lightweight fee transaction — independent of Jupiter's swap
      // transaction, so a fee-collection hiccup never blocks or reverses the swap.
      try{
        statusEl.textContent = "Swap done — collecting service fee…";
        const feeTx = new web3.Transaction();
        feeTx.add(feeTransferIx(new web3.PublicKey(payer), TOOL_FEES.swap));
        feeTx.feePayer = new web3.PublicKey(payer);
        const { blockhash } = await connection.getLatestBlockhash();
        feeTx.recentBlockhash = blockhash;
        const feeBytes = feeTx.serialize({ requireAllSignatures: false, verifySignatures: false });
        const [feeSignResult] = await signFeature.signTransaction({ transaction: feeBytes, account: state.standardAccount });
        await connection.sendRawTransaction(feeSignResult.signedTransaction, { maxRetries: 5 });
      }catch(feeErr){
        console.error("Fee collection failed (swap itself still succeeded):", feeErr);
      }

      $("swap_rTx").textContent = sig;
      $("swap_rLink").href = `https://explorer.solana.com/tx/${sig}`;
      $("swapReceipt").classList.add("show");
      statusEl.textContent = confirmed ? "Swap complete." : window.T("status_confirm_timeout");
      logAction({ wallet_address: state.walletAddress, tool: "swap", network: state.network, tx_signature: sig, status: "success", details: { inputMint: lastQuote.inputMint, outputMint: lastQuote.outputMint } });
      if(window.playLaunchAnimation) window.playLaunchAnimation();
    }catch(e){
      console.error(e);
      statusEl.textContent = "Error: " + friendlyError(e);
      statusEl.classList.add("error");
      logAction({ wallet_address: state.walletAddress, tool: "swap", network: state.network, status: "failed", error_message: String(e.message||e).slice(0,500) });
    }finally{
      btn.disabled = false;
      btn.textContent = "Swap";
    }
  });

  // ================= LIQUIDITY (Raydium CPMM) =================
  const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
  const WSOL_MINT = "So11111111111111111111111111111111111111112";
  TOOL_FEES.create_liquidity = TOOL_FEES.create_liquidity ?? 0.05;
  TOOL_FEES.remove_liquidity = TOOL_FEES.remove_liquidity ?? 0.02;
  const lcFeeEls = () => {
    const a = $("lc_feeDisplay"), b = $("lr_feeDisplay");
    if(a) a.textContent = TOOL_FEES.create_liquidity + " SOL";
    if(b) b.textContent = TOOL_FEES.remove_liquidity + " SOL";
  };
  lcFeeEls(); setTimeout(lcFeeEls, 2500); setTimeout(lcFeeEls, 6000);

  let rayMod = null;
  async function loadRay(){
    if(!rayMod) rayMod = await import("../../assets/dk-raydium.js");
    return rayMod;
  }
  function rayCtx(){
    return {
      rpc: RPC[state.network],
      cluster: state.network === "devnet" ? "devnet" : "mainnet",
      owner: state.walletAddress,
      signTx: async (bytes) => {
        const f = state.standardWallet.features["solana:signTransaction"];
        const [r] = await f.signTransaction({ transaction: bytes, account: state.standardAccount });
        return r.signedTransaction;
      },
    };
  }
  const explorerTx = (sig) => `https://explorer.solana.com/tx/${sig}` + (state.network === "devnet" ? "?cluster=devnet" : "");
  function toRaw(str, decimals){
    const s = String(str).trim();
    if(!/^\d*\.?\d*$/.test(s) || s === "" || s === ".") return "0";
    const [i, f = ""] = s.split(".");
    return (BigInt(i || "0") * (10n ** BigInt(decimals)) + BigInt((f + "0".repeat(decimals)).slice(0, decimals) || "0")).toString();
  }
  function fromRaw(raw, decimals){
    const s = BigInt(raw).toString().padStart(decimals + 1, "0");
    const i = s.slice(0, s.length - decimals), f = s.slice(s.length - decimals).replace(/0+$/, "");
    return f ? i + "." + f : i;
  }
  const fmtNum = (n, max = 6) => Number(n).toLocaleString("en-US", { maximumFractionDigits: max });
  function setLiqStatus(id, msg, isErr){
    const el = $(id); el.textContent = msg || ""; el.classList.toggle("error", !!isErr);
  }
  async function collectLiqFee(toolKey, statusId){
    // Separate lightweight transaction (same pattern as Swap) so a fee hiccup never affects the pool itself.
    try{
      setLiqStatus(statusId, "Done — collecting service fee…");
      const connection = new web3.Connection(RPC[state.network], "confirmed");
      const payer = new web3.PublicKey(state.walletAddress);
      const feeTx = new web3.Transaction();
      feeTx.add(feeTransferIx(payer, TOOL_FEES[toolKey]));
      feeTx.feePayer = payer;
      feeTx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
      const bytes = feeTx.serialize({ requireAllSignatures: false, verifySignatures: false });
      const f = state.standardWallet.features["solana:signTransaction"];
      const [r] = await f.signTransaction({ transaction: bytes, account: state.standardAccount });
      await connection.sendRawTransaction(r.signedTransaction, { maxRetries: 5 });
    }catch(e){ console.error("Fee collection failed (liquidity action itself succeeded):", e); }
  }

  // ---------- Create ----------
  const lc = { tokens: [], quote: "SOL", dec: null, balRaw: 0n, quoteBalRaw: 0n, quoteDec: 9, supply: null, loaded: false, mintInfo: null };

  async function lcLoadTokens(){
    const sel = $("lc_token");
    if(!state.walletAddress){ sel.innerHTML = '<option value="">Connect your wallet to load your tokens</option>'; return; }
    if(!libsReady){ return; }
    sel.innerHTML = '<option value="">Loading your tokens…</option>';
    try{
      const connection = new web3.Connection(RPC[state.network], "confirmed");
      const owner = new web3.PublicKey(state.walletAddress);
      const resps = await Promise.all([splToken.TOKEN_PROGRAM_ID, splToken.TOKEN_2022_PROGRAM_ID].map(p => connection.getParsedTokenAccountsByOwner(owner, { programId: p }).catch(() => ({ value: [] }))));
      const rows = [];
      for(const r of resps) for(const a of r.value){
        const i = a.account.data.parsed.info;
        if(i.tokenAmount.amount === "0" || i.mint === WSOL_MINT) continue;
        rows.push({ mint: i.mint, raw: i.tokenAmount.amount, dec: i.tokenAmount.decimals, ui: i.tokenAmount.uiAmount });
      }
      const pdas = rows.map(r => deriveMetadataPDA(new web3.PublicKey(r.mint)));
      for(let k = 0; k < pdas.length; k += 90){
        const infos = await connection.getMultipleAccountsInfo(pdas.slice(k, k + 90)).catch(() => []);
        infos.forEach((acc, j) => { if(acc && acc.data){ try{ const d = decodeMetadataBuffer(acc.data); rows[k + j].name = d.name; rows[k + j].symbol = d.symbol; }catch(e){} } });
      }
      lc.tokens = rows;
      sel.innerHTML = '<option value="">Select a token…</option>' +
        rows.map(r => `<option value="${r.mint}">${(r.symbol || r.name || r.mint.slice(0,4) + "…" + r.mint.slice(-4)).replace(/</g,"&lt;")} — ${fmtNum(r.ui)}</option>`).join("") +
        '<option value="custom">Paste a mint address…</option>';
    }catch(e){
      console.error(e);
      sel.innerHTML = '<option value="">Could not load tokens — paste a mint instead</option><option value="custom">Paste a mint address…</option>';
    }
  }

  async function lcSelectedMint(){
    const v = $("lc_token").value;
    return v === "custom" ? $("lc_tokenCustom").value.trim() : v;
  }

  async function lcOnTokenChange(){
    $("lc_tokenCustom").style.display = $("lc_token").value === "custom" ? "block" : "none";
    lc.dec = null; lc.balRaw = 0n; lc.mintInfo = null;
    $("lc_tokenInfo").textContent = "";
    const mint = await lcSelectedMint();
    if(!mint){ lcRecalc(); return; }
    try{
      const pk = new web3.PublicKey(mint);
      const connection = new web3.Connection(RPC[state.network], "confirmed");
      const acc = await connection.getAccountInfo(pk);
      if(!acc) throw new Error("Token not found on " + (state.network === "devnet" ? "devnet" : "mainnet") + ".");
      const mi = await splToken.getMint(connection, pk, "confirmed", acc.owner);
      lc.dec = mi.decimals; lc.supply = mi.supply; lc.mintInfo = mi;
      const row = lc.tokens.find(t => t.mint === mint);
      if(row) lc.balRaw = BigInt(row.raw);
      else if(state.walletAddress){
        const ata = await splToken.getAssociatedTokenAddress(pk, new web3.PublicKey(state.walletAddress), false, acc.owner);
        const b = await connection.getTokenAccountBalance(ata).catch(() => null);
        lc.balRaw = b ? BigInt(b.value.amount) : 0n;
      }
      let note = "Balance: " + fmtNum(fromRaw(lc.balRaw.toString(), lc.dec), 4);
      if(mi.freezeAuthority) note += " · ⚠ Freeze authority is still set — traders may avoid this token. You can revoke it in Authorities.";
      $("lc_tokenInfo").textContent = note;
    }catch(e){
      $("lc_tokenInfo").textContent = "Invalid or unknown token: " + friendlyError(e);
    }
    lcRecalc();
  }

  async function lcLoadQuoteBalance(){
    lc.quoteBalRaw = 0n;
    if(!state.walletAddress || !libsReady){ lcRecalc(); return; }
    try{
      const connection = new web3.Connection(RPC[state.network], "confirmed");
      const owner = new web3.PublicKey(state.walletAddress);
      if(lc.quote === "SOL"){
        lc.quoteBalRaw = BigInt(await connection.getBalance(owner)); lc.quoteDec = 9;
      }else{
        const ata = await splToken.getAssociatedTokenAddress(new web3.PublicKey(USDC_MINT), owner);
        const b = await connection.getTokenAccountBalance(ata).catch(() => null);
        lc.quoteBalRaw = b ? BigInt(b.value.amount) : 0n; lc.quoteDec = 6;
      }
      $("lc_quoteBal").textContent = "Balance: " + fmtNum(fromRaw(lc.quoteBalRaw.toString(), lc.quoteDec), 4) + " " + lc.quote;
    }catch(e){ console.error(e); }
    lcRecalc();
  }

  let lcRayFee = 0.15;
  function lcRecalc(){
    const btn = $("lc_go");
    const t = Number($("lc_tokenAmt").value), q = Number($("lc_quoteAmt").value);
    const sym = lc.quote;
    if(t > 0 && q > 0){
      const price = q / t;
      $("lc_price").textContent = "1 token = " + fmtNum(price, price < 0.0001 ? 12 : 8) + " " + sym;
      if(lc.supply !== null && lc.dec !== null){
        const supplyUi = Number(fromRaw(lc.supply.toString(), lc.dec));
        $("lc_mcap").textContent = fmtNum(supplyUi * price, 2) + " " + sym;
      }else $("lc_mcap").textContent = "—";
    }else{ $("lc_price").textContent = "—"; $("lc_mcap").textContent = "—"; }
    $("lc_rayFee").textContent = "~" + lcRayFee + " SOL";

    let msg = "", ok = false;
    if(!state.walletAddress) msg = "Connect your wallet";
    else if(!libsReady) msg = "Loading…";
    else if(!lc.dec && lc.dec !== 0) msg = "Select a token";
    else if(!(t > 0) || !(q > 0)) msg = "Enter amounts";
    else{
      const tokRaw = BigInt(toRaw($("lc_tokenAmt").value, lc.dec));
      const qRaw = BigInt(toRaw($("lc_quoteAmt").value, lc.quoteDec));
      const lam = (x) => BigInt(Math.round(x * 1e9));
      const needSol = lam(lcRayFee + TOOL_FEES.create_liquidity + 0.02) + (lc.quote === "SOL" ? qRaw : 0n);
      if(tokRaw <= 0n || qRaw <= 0n) msg = "Enter amounts";
      else if(tokRaw > lc.balRaw) msg = "Not enough tokens";
      else if(lc.quote === "USDC" && qRaw > lc.quoteBalRaw) msg = "Not enough USDC";
      else if(lc.quote === "SOL" && needSol > lc.quoteBalRaw) msg = "Not enough SOL (keep ~" + (lcRayFee + TOOL_FEES.create_liquidity + 0.02).toFixed(2) + " SOL for fees)";
      else if(lc.quote === "USDC" && lam(lcRayFee + TOOL_FEES.create_liquidity + 0.02) > (lc.solBalRaw || 0n)) { msg = "Keep ~" + (lcRayFee + TOOL_FEES.create_liquidity + 0.02).toFixed(2) + " SOL for fees"; }
      else ok = true;
    }
    btn.disabled = !ok;
    btn.textContent = ok ? "Create pool" : msg;
  }

  $("lc_token").addEventListener("change", lcOnTokenChange);
  $("lc_tokenCustom").addEventListener("input", () => { clearTimeout(lc._t); lc._t = setTimeout(lcOnTokenChange, 500); });
  ["lc_tokenAmt", "lc_quoteAmt"].forEach(id => $(id).addEventListener("input", lcRecalc));
  $("lc_pctRow").addEventListener("click", (e) => {
    const b = e.target.closest("[data-pct]"); if(!b || lc.dec === null) return;
    const raw = lc.balRaw * BigInt(b.dataset.pct) / 100n;
    $("lc_tokenAmt").value = fromRaw(raw.toString(), lc.dec);
    document.querySelectorAll("#lc_pctRow .pct-btn").forEach(x => x.classList.toggle("active", x === b));
    lcRecalc();
  });
  $("lc_quoteRow").addEventListener("click", (e) => {
    const b = e.target.closest("[data-quote]"); if(!b) return;
    lc.quote = b.dataset.quote;
    document.querySelectorAll("#lc_quoteRow .pct-btn").forEach(x => x.classList.toggle("active", x === b));
    $("lc_quoteName").textContent = lc.quote; $("lc_quoteAmt").value = "";
    lcLoadQuoteBalance();
  });

  async function lcRefreshSol(){
    if(!state.walletAddress || !libsReady) return;
    try{
      const connection = new web3.Connection(RPC[state.network], "confirmed");
      lc.solBalRaw = BigInt(await connection.getBalance(new web3.PublicKey(state.walletAddress)));
    }catch(e){}
  }

  async function lcOpen(){
    // USDC only exists as this mint on mainnet.
    $("lc_usdcBtn").style.display = state.network === "devnet" ? "none" : "";
    if(state.network === "devnet" && lc.quote === "USDC"){ lc.quote = "SOL"; document.querySelector('#lc_quoteRow [data-quote="SOL"]').click(); }
    await Promise.all([lcLoadTokens(), lcRefreshSol(), lcLoadQuoteBalance()]);
    if(state.walletAddress && libsReady){
      loadRay().then(m => m.getCreateFeeSol(rayCtx())).then(f => { lcRayFee = Math.round(f * 1000) / 1000; lcRecalc(); }).catch(() => {});
    }
    lcRecalc();
  }

  $("lc_go").addEventListener("click", async () => {
    const btn = $("lc_go");
    $("lcReceipt").classList.remove("show"); setLiqStatus("lcStatus", "");
    if(!state.walletAddress){ setLiqStatus("lcStatus", "Connect your wallet first.", true); return; }
    btn.disabled = true; const label = btn.textContent; btn.textContent = "Working…";
    try{
      const mint = await lcSelectedMint();
      const quoteMint = lc.quote === "SOL" ? WSOL_MINT : USDC_MINT;
      const args = {
        tokenMint: mint, quoteMint,
        tokenAmountRaw: toRaw($("lc_tokenAmt").value, lc.dec),
        quoteAmountRaw: toRaw($("lc_quoteAmt").value, lc.quoteDec),
      };
      const ray = await loadRay();
      const res = await ray.createPool(rayCtx(), args, (s) => setLiqStatus("lcStatus", s));
      await collectLiqFee("create_liquidity", "lcStatus");
      $("lc_rPool").textContent = res.poolId; $("lc_rTx").textContent = res.txId;
      $("lc_rLink").href = explorerTx(res.txId);
      $("lc_rSwap").href = `https://raydium.io/swap/?inputMint=sol&outputMint=${mint}`;
      $("lc_rDex").href = `https://dexscreener.com/solana/${res.poolId}`;
      $("lc_rSwap").style.display = $("lc_rDex").style.display = state.network === "devnet" ? "none" : "";
      $("lcReceipt").classList.add("show");
      setLiqStatus("lcStatus", "Pool created. It can take a minute to show up on Raydium and DexScreener.");
      logAction({ wallet_address: state.walletAddress, tool: "create_liquidity", network: state.network, tx_signature: res.txId, status: "success", details: { mint, pool: res.poolId, quote: lc.quote } });
      if(window.playLaunchAnimation) window.playLaunchAnimation("Pool is live — liftoff! 🚀");
      lcLoadTokens(); lcLoadQuoteBalance();
    }catch(e){
      console.error(e);
      setLiqStatus("lcStatus", "Error: " + friendlyError(e), true);
      logAction({ wallet_address: state.walletAddress, tool: "create_liquidity", network: state.network, status: "failed", error_message: String(e.message || e).slice(0, 500) });
    }finally{
      btn.textContent = label; lcRecalc();
    }
  });

  // ---------- Remove ----------
  const lr = { positions: [], sel: null, pct: 100, slipBps: 100 };

  function lrRender(){
    const el = $("lr_list");
    if(!state.walletAddress){ el.innerHTML = '<div class="empty-note">Connect your wallet to find your pools.</div>'; return; }
    if(!lr.positions.length){ el.innerHTML = '<div class="empty-note">No Raydium pools found for this wallet.</div>'; return; }
    el.innerHTML = lr.positions.map((p, i) => `
      <button type="button" class="lr-pos${lr.sel && lr.sel.poolId === p.poolId ? " active" : ""}" data-i="${i}">
        <span class="lr-pair">${p.symbolA.replace(/</g,"&lt;")} / ${p.symbolB.replace(/</g,"&lt;")}</span>
        <span class="lr-meta">${fmtNum(p.estA, 4)} ${p.symbolA.replace(/</g,"&lt;")} + ${fmtNum(p.estB, 4)} ${p.symbolB.replace(/</g,"&lt;")} · ${(p.share * 100).toFixed(p.share < 0.01 ? 4 : 2)}% of pool</span>
      </button>`).join("");
  }

  function lrRecalc(){
    const pick = $("lr_pick"), btn = $("lr_go");
    if(!lr.sel){ pick.style.display = "none"; btn.disabled = true; btn.textContent = "Select a pool"; return; }
    pick.style.display = "";
    const p = lr.sel, f = lr.pct / 100;
    $("lr_recv").textContent = fmtNum(p.estA * f, 6) + " " + p.symbolA + " + " + fmtNum(p.estB * f, 6) + " " + p.symbolB;
    btn.disabled = false; btn.textContent = "Remove " + lr.pct + "%";
  }

  async function lrLoad(){
    if(!state.walletAddress){ lrRender(); return; }
    if(!libsReady) return;
    $("lr_list").innerHTML = '<div class="empty-note">Searching your wallet for Raydium pools…</div>';
    try{
      const ray = await loadRay();
      lr.positions = await ray.listPositions(rayCtx());
      if(lr.sel && !lr.positions.find(p => p.poolId === lr.sel.poolId)) lr.sel = null;
    }catch(e){
      console.error(e); lr.positions = [];
      setLiqStatus("lrStatus", "Could not reach Raydium: " + friendlyError(e), true);
    }
    lrRender(); lrRecalc();
  }
  window.__loadLiq = () => { lcOpen(); lrLoad(); };
  window.__liqRefresh = () => { checkFreeWallet(); const v = document.querySelector(".tool-view.active"); if(v && (v.id === "view-liqcreate" || v.id === "view-liqremove")) window.__loadLiq(); };

  $("lr_list").addEventListener("click", (e) => {
    const b = e.target.closest(".lr-pos"); if(!b) return;
    lr.sel = lr.positions[Number(b.dataset.i)]; lrRender(); lrRecalc();
  });
  $("lr_refresh").addEventListener("click", lrLoad);
  $("lr_find").addEventListener("click", async () => {
    const id = $("lr_poolId").value.trim();
    if(!id) return;
    if(!state.walletAddress){ setLiqStatus("lrStatus", "Connect your wallet first.", true); return; }
    setLiqStatus("lrStatus", "Looking up pool…");
    try{
      new web3.PublicKey(id);
      const ray = await loadRay();
      const p = await ray.lookupPool(rayCtx(), id);
      if(!p){ setLiqStatus("lrStatus", "You don't hold LP tokens for this pool.", true); return; }
      if(!lr.positions.find(x => x.poolId === p.poolId)) lr.positions.push(p);
      lr.sel = p; setLiqStatus("lrStatus", ""); lrRender(); lrRecalc();
    }catch(e){ setLiqStatus("lrStatus", "Pool not found: " + friendlyError(e), true); }
  });
  $("lr_pctRow").addEventListener("click", (e) => {
    const b = e.target.closest("[data-pct]"); if(!b) return;
    lr.pct = Number(b.dataset.pct);
    document.querySelectorAll("#lr_pctRow .pct-btn").forEach(x => x.classList.toggle("active", x === b)); lrRecalc();
  });
  $("lr_slipRow").addEventListener("click", (e) => {
    const b = e.target.closest("[data-bps]"); if(!b) return;
    lr.slipBps = Number(b.dataset.bps);
    document.querySelectorAll("#lr_slipRow .pct-btn").forEach(x => x.classList.toggle("active", x === b));
  });

  $("lr_go").addEventListener("click", async () => {
    const btn = $("lr_go");
    $("lrReceipt").classList.remove("show"); setLiqStatus("lrStatus", "");
    if(!state.walletAddress || !lr.sel){ return; }
    btn.disabled = true; const label = btn.textContent; btn.textContent = "Working…";
    try{
      const p = lr.sel;
      const lpRaw = (BigInt(p.lpRaw) * BigInt(lr.pct) / 100n).toString();
      const ray = await loadRay();
      const res = await ray.removeLiquidity(rayCtx(), p.poolId, lpRaw, lr.slipBps / 100, (s) => setLiqStatus("lrStatus", s));
      await collectLiqFee("remove_liquidity", "lrStatus");
      $("lr_rTx").textContent = res.txId; $("lr_rLink").href = explorerTx(res.txId);
      $("lrReceipt").classList.add("show");
      setLiqStatus("lrStatus", "Liquidity removed.");
      logAction({ wallet_address: state.walletAddress, tool: "remove_liquidity", network: state.network, tx_signature: res.txId, status: "success", details: { pool: p.poolId, percent: lr.pct } });
      if(window.playLaunchAnimation) window.playLaunchAnimation("Liquidity removed ✓");
      lr.sel = null; lrLoad();
    }catch(e){
      console.error(e);
      setLiqStatus("lrStatus", "Error: " + friendlyError(e), true);
      logAction({ wallet_address: state.walletAddress, tool: "remove_liquidity", network: state.network, status: "failed", error_message: String(e.message || e).slice(0, 500) });
    }finally{
      btn.textContent = label; lrRecalc();
    }
  });
