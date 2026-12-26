/* EnergyControl Growth V1.4. Configured with the supplied Umami Cloud website ID. Consent required. */
(() => {
  "use strict";
  const config = Object.freeze({websiteId: "83060c38-d637-4c4e-a321-322ee732493b", scriptUrl: "https://cloud.umami.is/script.js", hostUrl: "https://gateway.umami.is"});
  const events = new Set(["calculator_used","report_created","report_print_requested","plus_preview_clicked","price_interest_yes","price_interest_no"]);
  const seen = new Set();
  const key = "ec-analytics-consent-v1";
  let choice = null, ready = false, loading = false, pageSent = false;
  const allowedPaths = new Set(["/","/index.html","/premium.html","/terugleverkosten-2027.html","/thuisbatterij-berekenen.html"]);
  const path = location.pathname === "/index.html" ? "/" : location.pathname;
  const configured = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(config.websiteId) &&
      /^https:\/\/[a-z0-9.-]+\.umami\.is\/[a-zA-Z0-9._/-]+$/.test(config.scriptUrl) && /^https:\/\/[a-z0-9.-]+\.umami\.is$/.test(config.hostUrl);
  const optedOut = navigator.globalPrivacyControl === true || navigator.doNotTrack === "1";
  const canSend = () => configured && location.hostname === "energycontrol-jm6p.onrender.com" && !optedOut && choice === "yes" && allowedPaths.has(path);
  const cleanPayload = (name) => {
    const obj = {website:config.websiteId,hostname:location.hostname,url:path,title:document.title};
    if (name) obj.name = name;
    return obj;
  };
  window.ecGrowth = Object.freeze({
    record(name) {
      if (!events.has(name) || !canSend() || !ready || seen.has(name)) return false;
      if ((name === "price_interest_yes" || name === "price_interest_no") &&
          (seen.has("price_interest_yes") || seen.has("price_interest_no"))) return false;
      try {
        Promise.resolve(window.umami.track(cleanPayload(name))).catch(() => {});
        seen.add(name);
        return true;
      } catch (_) { return false; }
    }
  });
  // No network request or storage access when unconfigured.
  if (!configured || location.hostname !== "energycontrol-jm6p.onrender.com" || optedOut || !allowedPaths.has(path)) return;
  try { choice = sessionStorage.getItem(key); } catch (_) {}
  const get = id => document.getElementById(id);
  const display = () => {
    const panel = get("ec-analytics-panel"), settings = get("ec-analytics-settings"), survey = get("ec-price-survey");
    if (panel) panel.hidden = choice === "yes" || choice === "no";
    if (settings) settings.hidden = false;
    if (survey) survey.hidden = !canSend() || !ready || seen.has("price_interest_yes") || seen.has("price_interest_no");
    const state = get("ec-analytics-state");
    if (state) state.textContent = choice === "yes" ? (ready ? "Toegestaan" : "Toegestaan; verbinding nog niet actief") : choice === "no" ? "Geweigerd" : "Nog geen keuze";
  };
  const pageview = () => {
    if (!canSend() || !ready || pageSent) return;
    try { Promise.resolve(window.umami.track(cleanPayload())).catch(() => {}); pageSent = true; } catch (_) {}
  };
  const load = () => {
    if (!canSend() || loading || ready) { pageview(); return; }
    loading = true;
    window.ecBeforeSend = (_, payload) => {
      if (!canSend() || !payload || (payload.name && !events.has(payload.name))) return false;
      return cleanPayload(payload.name);
    };
    const script = document.createElement("script");
    script.src = config.scriptUrl;
    script.async = true;
    script.referrerPolicy = "no-referrer";
    script.setAttribute("data-website-id",config.websiteId);
    script.setAttribute("data-host-url",config.hostUrl);
    script.setAttribute("data-auto-track","false");
    script.setAttribute("data-errors","false");
    script.setAttribute("data-performance","false");
    script.setAttribute("data-exclude-search","true");
    script.setAttribute("data-exclude-hash","true");
    script.setAttribute("data-do-not-track","true");
    script.setAttribute("data-before-send","ecBeforeSend");
    script.setAttribute("data-domains","energycontrol-jm6p.onrender.com");
    script.onload = () => { loading=false; ready=typeof window.umami?.track==="function"; pageview(); display(); };
    script.onerror = () => { loading=false; ready=false; display(); };
    document.head.appendChild(script);
  };
  const decide = value => {
    choice = value;
    try { sessionStorage.setItem(key,value); } catch (_) {}
    display();
    if (value === "yes") load();
  };
  document.addEventListener("DOMContentLoaded", () => {
    get("ec-analytics-yes")?.addEventListener("click",()=>decide("yes"));
    get("ec-analytics-no")?.addEventListener("click",()=>decide("no"));
    get("ec-analytics-change")?.addEventListener("click",()=>{const p=get("ec-analytics-panel");if(p){p.hidden=false;p.scrollIntoView({block:"nearest"});}});
    for(const answer of ["yes","no"]) get("ec-price-"+answer)?.addEventListener("click",()=>{
      if(window.ecGrowth.record("price_interest_"+answer)){const s=get("ec-price-survey");if(s)s.hidden=true;const thanks=get("ec-price-thanks");if(thanks)thanks.hidden=false;}
    });
    document.querySelectorAll('a[href="/premium.html"],a[href="#plus"]').forEach(a=>a.addEventListener("click",()=>window.ecGrowth.record("plus_preview_clicked")));
    display();
    load();
  });
})();