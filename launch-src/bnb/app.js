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

  // ---------- chain-select dropdown ----------
  document.getElementById("chainSelectBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    document.getElementById("chainSelectMenu").classList.toggle("open");
  });
  document.addEventListener("click", () => {
    document.getElementById("chainSelectMenu").classList.remove("open");
  });
  document.getElementById("chainSelectMenu").addEventListener("click", (e) => e.stopPropagation());

  // ---------- sidebar / mobile hamburger ----------
  document.getElementById("mobileToolsToggle").addEventListener("click", () => {
    document.getElementById("sidebarEl").classList.toggle("mobile-open");
  });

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
    document.getElementById("sidebarEl").classList.remove("mobile-open");
    window.scrollTo(0,0);
    if(viewKey === "manage" && window.__loadMyTokens) window.__loadMyTokens();
  }
  document.querySelectorAll(".sidebar-item[data-view]").forEach(item => {
    item.addEventListener("click", () => switchView(item.dataset.view));
  });

  // ---------- copy-to-clipboard ----------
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

  // ---------- mint success animation ----------
  window.playLaunchAnimation = function(){
    const overlay = document.getElementById("launchOverlay");
    const rocket = document.getElementById("launchRocket");
    overlay.classList.remove("show");
    rocket.classList.remove("go");
    void overlay.offsetWidth;
    overlay.classList.add("show");
    rocket.classList.add("go");
    setTimeout(() => { overlay.classList.remove("show"); rocket.classList.remove("go"); }, 1900);
  };

  // ---------- live coin preview (letter avatar, name, symbol, supply) ----------
  function refreshPreview(){
    const name = $("eth_name").value.trim();
    const symbol = $("eth_symbol").value.trim();
    const supply = Number($("eth_supply").value || 0);
    $("coinLetter").textContent = (symbol || name || "?").slice(0,1).toUpperCase();
    $("coinName").textContent = name || "Token name";
    $("coinSymbol").textContent = symbol ? symbol.toUpperCase() : "SYMBOL";
    $("sumSupply").textContent = supply.toLocaleString("en-US");
  }
  ["eth_name","eth_symbol","eth_supply"].forEach(id => $(id).addEventListener("input", refreshPreview));
  refreshPreview();
