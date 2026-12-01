/* 1.0-3-55: chyby v prohlížeči hráče se pošlou serveru (a ten je dá do skryté místnosti na Discordu pro správce).
   Načítá se jako první skript, aby zachytil i chyby ostatních souborů. Stejná chyba se za návštěvu pošle jen jednou,
   nejvýš 10 hlášení za návštěvu. Nic hráči neukazuje a nikdy nesmí hru shodit. */
"use strict";
(function () {
  const API = document.documentElement.dataset.api || "/api/v1";
  const videno = new Set();
  let poslano = 0;
  function posli(zprava, soubor, radek, stack) {
    try {
      zprava = String(zprava || "").slice(0, 300);
      if (!zprava || /^Script error\.?$/.test(zprava) || /ResizeObserver loop/.test(zprava)) return;   // cizí skripty a neškodné hlášky
      const klic = zprava + "|" + soubor + "|" + radek;
      if (videno.has(klic) || poslano >= 10) return;
      videno.add(klic); poslano++;
      let token = "";
      try { token = localStorage.getItem("stezky_token") || ""; } catch (e) { /* nic */ }
      const data = { op: "chyba", token, zprava, soubor: String(soubor || "").slice(0, 120), radek: String(radek || ""),
        stack: String(stack || "").slice(0, 2500), pohled: String(location.hash || "").slice(1, 40),
        verze: (typeof VERZE !== "undefined" && VERZE.moje) || "", prohlizec: navigator.userAgent.slice(0, 160) };
      fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data), keepalive: true }).catch(() => {});
    } catch (e) { /* hlášení chyby nesmí udělat další chybu */ }
  }
  window.addEventListener("error", (e) => {
    if (e.target && e.target !== window && (e.target.src || e.target.href)) return;   // nenačtený obrázek/zvuk není chyba kódu
    posli(e.message, e.filename, e.lineno + ":" + e.colno, e.error && e.error.stack);
  }, true);
  window.addEventListener("unhandledrejection", (e) => {
    const r = e.reason || {};
    if (r && (r.name === "AbortError" || r.ks)) return;                                  // zrušený požadavek; hláška serveru hráči (Nemáš dost grošů…)                                         // zrušený požadavek při přepnutí obrazovky
    const msg = r.message || String(r);
    if (/net_error|Failed to fetch|NetworkError|Load failed|server nedostupn|Přihlášení vypršelo/i.test(msg)) return;   // výpadek sítě, ne chyba kódu
    posli("Promise: " + msg, "", "", r.stack);
  });
  window.hlasChybu = posli;
})();
