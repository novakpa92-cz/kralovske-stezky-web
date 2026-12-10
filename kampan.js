// 1.0-3: Dobrodružství — příběhová kampaň „Falešné stříbro“ (server kampan.py). Načítá se před hra.js;
// používá jeho pomocníky (h, esc, call, go, IMG_BASE, chatRebuild, chatHtml, wireChat, Zvuk, toast) až při běhu.
"use strict";
const KAMP = { st: null, timer: null, v: -1, busy: false, pick: { vahy: null, cil: 0, kus: null }, anim: null, posledniLog: 0, zvuk: {} };

function kmd(t) {          // **tučně**, *kurzíva*, odstavce; 1.0-3-30: přímá řeč „…“ zvýrazněná
  return esc(t || "").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<i>$1</i>")
    .replace(/„([^“]{1,400})“/g, '<q class="kp-rec">$1</q>')
    .split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("");
}

// 1.0-3-30: pergamen — deník scény rozdělený na kroky (každá volba začíná nový). Poslední krok je nahoře a celý,
// starší jsou sbalené pod ním, ať se nemusí rolovat.
function kpDenik(log) {
  const kroky = [[]];
  let pred = null;
  for (const x of log || []) {
    const novy = x.volba || (!x.hod && pred && !pred.volba && !pred.hod);   // volba, nebo další vyprávění po minihře / boji
    if (novy && kroky[kroky.length - 1].length) kroky.push([]);
    kroky[kroky.length - 1].push(x);
    pred = x;
  }
  const radek = (x) => x.hod ? `<div class="kp-hod">${esc(x.t)}</div>` : x.volba ? `<div class="kp-txt volba">${esc(x.t)}</div>`
    : `<div class="kp-txt">${kmd(x.t)}</div>`;
  const posl = kroky.pop();
  const novy = `<div class="kp-krok novy">${posl.map(radek).join("")}</div>`;
  const stare = kroky.length ? `<details class="kp-drive"><summary>📜 Dříve v této scéně (${kroky.length})</summary>${kroky.map((k) => `<div class="kp-krok">${k.map(radek).join("")}</div>`).join("")}</details>` : "";
  return novy + stare;
}
function kobr(o) { return o ? `${IMG_BASE}${o}.webp` : ""; }

async function kampanView(view) {
  clearInterval(KAMP.timer); KAMP.v = -1; cancelAnimationFrame(KAMP.anim || 0);
  view.replaceChildren(h(`<div class="kp" id="kp"><div class="empty">…</div></div>`));
  await kampanNacti();
  KAMP.timer = setInterval(() => { if (S.tab !== "kampan") { clearInterval(KAMP.timer); cancelAnimationFrame(KAMP.anim || 0); return; } if (!KAMP.busy) kampanNacti(true); }, 1500);
}

async function kampanNacti(quiet = false) {
  try { KAMP.st = (await call("kampan", {}, quiet)).kampan; } catch { return; }
  if (S.tab === "kampan") kampanKresli();
}

async function kampanAkce(op, data = {}) {
  if (KAMP.busy) return;
  KAMP.busy = true;
  try {
    const r = await call(op, data);
    KAMP.st = r.kampan;
    if (r.info) toast(r.info);
  } catch { /* toast už ukázal chybu */ } finally { KAMP.busy = false; }
  kampanKresli();
}

// 1.1-11 (Pavel 10. 12.: „i audio“): zvuky prostředí v příběhu podle obrazu scény (smyčky ze zvuk/prostredi)
const KP_ZVUK = [[/kanek-04/, ["kapky", "potok"], true], [/kanek-11|vyhen|tavirna/, ["forge", "kapky"], true], [/kanek-0[2-9]|kanek-1[0-2]|chodba|stola/, ["kapky"], true],
  [/krcma|hostinec/, ["murmur", "fire"], true], [/kulna|sit-noc|nadvori-noc/, ["night"], false], [/chalupa|ondrej|pokoj|kniha|vyslech/, ["fire"], true],
  [/kovarna/, ["forge"], true], [/rynek|trziste|jarmark|vetesnik/, ["crowd"], false], [/kostel|chram|sedlec/, ["church"], true], [/kanek-01|vypravy|kuklik|brod|cesta/, ["wind", "birds"], false],
  [/ulicka|ctvrt|strechy|vozy|brana/, ["street"], false], [/smenarna|radnice|pisar|soud/, ["murmur"], true], [/sklep/, ["kapky"], true], [/bylany/, ["wind", "birds"], false]];
function kpZvuk(obr) {
  if (typeof Zvuk === "undefined" || KAMP.zvukObr === obr) return;
  KAMP.zvukObr = obr;
  const z = KP_ZVUK.find(([re]) => re.test(obr || ""));
  Zvuk.scene(z ? z[1] : [], S.me || {}, z ? z[2] : true);
}
function kampanKresli() {
  const box = document.getElementById("kp"), s = KAMP.st;
  if (!box || !s) return;
  if (s.rel && s.rel.obr) kpZvuk(s.rel.obr);
  if (!s.smi) { box.replaceChildren(h(`<div class="panel"><h2>Dobrodružství</h2><p>Příběhová kampaň se ještě dokončuje. Brzy!</p><p><button class="btn" data-zpet>← Zpět</button></p></div>`)); wireKp(box); return; }
  const R = s.rel;
  let html;
  if (!R) html = kpUvod(s);
  else if (R.stav === "lobby") html = kpLobby(s, R);
  else if (R.stav === "konec") html = kpKonec(s, R);
  else html = kpHra(s, R);
  if (typeof setkaniIkona === "function") setkaniIkona(R && !R.solo && R.stav !== "konec" ? "kampan:" + R.id : "", "kampan");   // 1.0-3-75: chat skupiny vždy po ruce
  if (!chatRebuild(box, html, {})) return;
  wireKp(box);
  if (R && R.mini) kpMiniPo(box, R.mini);
  const jb = box.querySelector("[data-jdi-boj]");                 // 1.0-3-33: boj z dobrodružství = okno boje výpravy
  if (jb) jb.onclick = () => go("vyprava");
  if (R && R.boj && R.boj.vyprava && S.tab === "kampan" && KAMP.bojMid !== R.boj.mid) { KAMP.bojMid = R.boj.mid; setTimeout(() => go("vyprava"), 900); }
  const log = box.querySelector(".kp-log");
  if (log && R && R.v !== KAMP.v) { log.scrollTop = 0; }
  if (R && R.v !== KAMP.v) { kpZvuky(R); KAMP.v = R.v; }
}

function kpZvuky(R) {
  const n = (R.log || []).length, last = (R.log || [])[n - 1];
  if (KAMP.posledniScena !== R.scena) { KAMP.posledniScena = R.scena; Zvuk.sfx("stranka"); }
  else if (last && last.hod && KAMP.posledniLog !== n) Zvuk.sfx("kostky");
  KAMP.posledniLog = n;
}

// ------------------------------------------------------------------ úvod (bez relace)
function kpUvod(s) {
  const poz = (s.pozvanky || []).map((p) => `<div class="kp-pozvanka"><span>📜 <b>${esc(p.vudce)}</b> tě zve do skupiny${p.clenove.length > 1 ? " (" + esc(p.clenove.join(", ")) + ")" : ""}.</span>
    <span class="row"><button class="btn small primary" data-kp="kampan_odpoved" data-rid="${esc(p.id)}" data-ano="1">Přidat se</button><button class="btn small" data-kp="kampan_odpoved" data-rid="${esc(p.id)}" data-ano="0">Odmítnout</button></span></div>`).join("");
  const kron = (s.kroniky || []).map((k) => `<div class="panel kp-kronika"><h3>📖 Tvoje kronika — kapitola ${k.faze}: ${esc(k.nazev)}</h3><ul>${k.kronika.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("");
  const nf = s.dalsi_faze;
  const kap = (s.kapitoly || []).map((k) => `<li class="kp-kap${k.hotovo ? " hotovo" : ""}${k.odemceno ? "" : " zamceno"}">${k.obr ? `<span class="kp-kap-obr">${IMG(k.obr)}</span>` : ""}
      <span class="kp-kap-txt"><b>Kapitola ${k.n} — ${esc(k.nazev)}</b>${k.popis ? `<i>${esc(k.popis)}</i>` : ""}</span>
      <small>${k.hotovo ? "✔ odehráno" : k.odemceno ? (nf && nf.faze === k.n ? "▶ na řadě" : "odemčeno") : k.kdy ? "🔒 odemkne se " + esc(k.kdy) : "🔒 ve vývoji"}</small></li>`).join("")
    + `<li class="kp-kap zamceno"><b>Další kapitoly</b> <small>🔒 ve vývoji</small></li>`;
  const admin = s.admin ? `<div class="panel kp-admin"><h3>⚙ Testeři dobrodružství</h3><p class="muted small">Dokud není dobrodružství pro všechny, vidí ho jen správce, zkušební postava a tihle testeři: <b>${esc((s.testeri || []).join(", ") || "nikdo")}</b></p>
    <form class="row" data-tester><input name="jm" placeholder="jméno postavy" required><button class="btn small" name="p" value="1">Přidat</button><button class="btn small" name="p" value="0">Odebrat</button></form>
    <h3>🔓 Odemčení kapitol pro všechny</h3><p class="row">${(s.kapitoly || []).map((k) => { const ot = (s.odemceno_rucne || []).includes(k.n);
      return `<button class="btn small${ot ? " primary" : ""}" data-kp="kampan_odemknout" data-n="${k.n}" data-ano="${ot ? 0 : 1}" data-potvrd="${ot ? "Zamknout" : "Odemknout pro všechny hráče"} kapitolu ${k.n}?">${ot ? "🔓" : "🔒"} ${k.n}</button>`; }).join("")}</p></div>` : "";
  return `<div class="kp-uvod" style="--obr:url('${kobr("pribehy/pribeh-klaster")}')"><div class="kp-uvod-text"><small>Dobrodružství 1</small><h2>${esc(s.dil || "Falešné stříbro")}</h2>
      <p>V Kutné Hoře se objevují groše, které nezvoní — měď pod tenkou vrstvou stříbra. A jeden z nich máš i ty v měšci.</p>
      <p class="muted small">Příběh na pokračování: rozhovory, hádanky, minihry a volby s následky pro tvou postavu (vztahy ve městě, pověst, ceny). Hraje se sám, nebo ve skupině — o všem se hlasuje, rozhoduje vůdce. Od ${s.min_uroven}. úrovně, každá kapitola jednou za postavu a navazuje na předchozí.</p>
      <ol class="kp-kapitoly">${kap}</ol>
      ${!nf ? `<p><b>Všechny připravené kapitoly máš odehrané.</b> Další přibude brzy.</p>` : !nf.odemceno ? `<p><b>Kapitola ${nf.faze} — ${esc(nf.nazev)}</b> se odemkne ${esc(nf.kdy)}.</p>`
        : `${nf.faze > 1 ? `<p><b>Kapitola ${nf.faze}: ${esc(nf.nazev)}</b> — navazuje na tvoje rozhodnutí z minulé kapitoly. Do skupiny můžeš pozvat ty, kdo mají odehranou kapitolu ${nf.faze - 1}.</p>` : ""}
        <p class="row"><button class="btn primary" data-kp="kampan_zalozit" data-solo="1">▶ Hrát sám — kapitola ${nf.faze}</button><button class="btn" data-kp="kampan_zalozit" data-solo="0">👥 Založit skupinu</button></p>`}
    </div></div>${poz}${kron}${admin}<p><button class="btn" data-zpet>← Na bránu</button></p>`;
}

// ------------------------------------------------------------------ předsíň skupiny
function kpClenove(R) {
  return `<div class="kp-clenove">${R.clenove.map((c) => `<span class="kp-clen${c.ja ? " ja" : ""}" style="--b:${c.barva}"><i></i>${c.vudce ? "👑 " : ""}${esc(c.jm)}</span>`).join("")}</div>`;
}
function kpLobby(s, R) {
  const kand = (s.kandidati || []).map((n) => `<option value="${esc(n)}">`).join("");
  return `<div class="panel kp-lobby"><h2>👥 Skupina se schází</h2>${kpClenove(R)}
    ${R.pozvani && R.pozvani.length ? `<p class="muted small">⏳ Pozvaní: ${esc(R.pozvani.join(", "))}</p>` : ""}
    ${R.vudce ? `<form class="row kp-pozvat" data-pozvat><input name="jm" list="kp-kand" placeholder="jméno postavy" required><datalist id="kp-kand">${kand}</datalist><button class="btn small">Pozvat</button></form>
      <p class="muted small">Po vyražení už se nikdo nepřidá. O každé volbě se hlasuje, rozhoduje vůdce. Každý má svou barvu.</p>
      <p class="row"><button class="btn primary" data-kp="kampan_vyrazit">▶ Vyrazit${R.clenove.length === 1 ? " (sám)" : ""}</button><button class="btn" data-kp="kampan_odejit">Rozpustit</button></p>`
      : `<p class="muted">Čeká se, až vůdce vyrazí.</p><p><button class="btn" data-kp="kampan_odejit">Odejít ze skupiny</button></p>`}
</div>`;
}

// ------------------------------------------------------------------ konec kapitoly
function kpKonec(s, R) {
  const o = R.odmena || {};
  return `<div class="kp-hra">${kpHlava(R)}<div class="panel kp-konec"><div class="kp-log">${R.log.slice(-3).map((x) => `<div class="kp-txt">${kmd(x.t)}</div>`).join("")}</div>
    <h3>📖 Kronika kapitoly</h3><ul>${(R.kronika || []).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
    <p class="kp-odmena">Odměna: <b>${o.zk || 0} ZK</b> a <b>${o.gr || 0} gr.</b> pro každého.${R.dalsi ? "" : " Další kapitola se připravuje."}</p>
    <p class="row">${R.dalsi ? (!R.dalsi.odemceno ? `<span class="muted">Kapitola ${R.dalsi.faze} — ${esc(R.dalsi.nazev)} ${R.dalsi.kdy ? "se odemkne " + esc(R.dalsi.kdy) + "." : "je ve vývoji."}</span>`
      : R.vudce ? `<button class="btn primary" data-kp="kampan_pokracovat">▶ Pokračovat: kapitola ${R.dalsi.faze} — ${esc(R.dalsi.nazev)}</button>` : `<span class="muted">Na pokračování kapitolou ${R.dalsi.faze} rozhoduje vůdce.</span>`) : ""}
      <button class="btn${R.dalsi && R.dalsi.odemceno ? "" : " primary"}" data-kp="kampan_ukoncit">${R.dalsi && R.dalsi.odemceno ? "Teď ne, dohraju později" : "Zavřít kroniku"}</button></p></div></div>`;
}

// ------------------------------------------------------------------ hra
function kpHlava(R) {
  return `<div class="kp-hlava" style="--obr:url('${kobr(R.obr)}')"><div><small>Dobrodružství 1: ${esc(R.dil)} · kapitola ${R.faze}: ${esc(R.faze_nazev)}</small>
    <h2>${R.scena_c ? R.scena_c + "/" + R.scen + " · " : ""}${esc(R.scena_nazev || "")}</h2></div>${R.solo ? "" : kpClenove(R)}</div>`;
}

function kpHra(s, R) {
  const log = kpDenik(R.log);
  let akce = "";
  if (R.mini) akce = kpMini(R, R.mini);
  else if (R.boj && R.boj.vyprava) akce = `<div class="panel kp-boj-vyp"><p><b>⚔️ ${esc(R.boj.nazev)}</b></p><p class="muted">Boj probíhá na bojišti — stejně jako na výpravě.</p><button class="btn primary" data-jdi-boj>⚔️ Na bojiště</button></div>`;
  else if (R.boj) akce = kpBoj(R, R.boj);
  else akce = kpVolby(R);
  const nal = (R.nalezy || []).length ? `<div class="kp-nalezy">${R.nalezy.map((n) => `<span>${esc(n)}</span>`).join("")}</div>` : "";
  return `<div class="kp-hra">${kpHlava(R)}${R.zprava ? `<p class="kp-zprava">${esc(R.zprava)}</p>` : ""}
    <div class="kp-telo${R.mini || R.boj ? " s-mini" : ""}"><div class="kp-log">${R.mini ? "" : kpLide(R)}${log}</div><div class="kp-akce">${akce}</div></div>
    ${nal}
    <p class="row kp-paticka"><button class="btn small" data-zpet>← Na bránu</button><button class="btn small" data-kp="kampan_odejit" data-potvrd="${R.solo ? "Opravdu skončit? Rozehrané dobrodružství se zahodí." : "Odejít ze skupiny? Zpátky se už nepřidáš."}">${R.solo ? "Skončit" : "Odejít ze skupiny"}</button></p></div>`;
}

function kpVolby(R) {
  const vudce = R.clenove.find((c) => c.vudce);
  const tecky = (i) => R.clenove.filter((c) => c.hlas === i).map((c) => `<i class="kp-hlas" style="--b:${c.barva}" title="${esc(c.jm)}"></i>`).join("");
  const btn = (v) => `<button class="kp-volba${v.ok ? "" : " sedy"}" data-volba="${v.i}"${v.ok ? "" : ` disabled data-proc="${esc(v.proc || "Tuhle volbu teď nemáš — chybí ti potřebná věc, groše nebo vlastnost.")}"`}>
      <span>${esc(v.t)}</span>${v.hod ? `<small>🎲 ${esc(v.hod.attr)} · ${esc(v.hod.obtiznost || "")}</small>` : ""}${v.cena ? `<small>🪙 ${v.cena} gr.</small>` : ""}${v.dov ? `<small class="kp-dov">🎓 ${esc(v.dov)}</small>` : ""}${v.proc ? `<small>${esc(v.proc)}</small>` : ""}
      <span class="kp-tecky">${R.solo ? "" : tecky(v.i)}</span></button>`;
  return `<div class="kp-volby">${(R.volby || []).map(btn).join("")}</div>
    ${!R.solo ? `<p class="muted small">${R.vudce ? "👑 Rozhoduješ ty — ostatní vidíš podle barevných teček." : `Tvůj klik je hlas — rozhoduje ${esc(vudce ? vudce.jm : "vůdce")}.`}</p>` : ""}`;
}

// ------------------------------------------------------------------ minihry
function kpCas(M) { return M.zbyva != null ? `<span class="kp-cas${M.zbyva < 15 ? " malo" : ""}">⏳ ${M.zbyva} s</span>` : ""; }

function kpMini(R, M) {
  const hl = `<div class="kp-mini-hl"><b>${esc(M.nazev)}</b>${kpCas(M)}</div><p class="kp-navod">${esc(M.navod)}</p>`;
  // 1.0-3-75 (Pavel: „hráč musí pořád vědět, co se děje a co jeho akce způsobila“): poslední událost velká nahoře, starší pod ní
  const L = M.log || [];
  const posl = L.length ? `<div class="kp-mini-posl">${kmd(L[L.length - 1]).replace(/<\/?p>/g, "")}</div>` : "";
  const log = L.length > 1 ? `<details class="kp-mini-log-obal"><summary>Co se stalo předtím (${L.length - 1})</summary><ul class="kp-mini-log">${L.slice(-7, -1).reverse().map((x) => `<li>${kmd(x).replace(/<\/?p>/g, "")}</li>`).join("")}</ul></details>` : "";
  const f = { zvoneni: kpZvoneni, vahy: kpVahy, paceni: kpPaceni, prohledavani: kpPokoj, vyhen: kpVyhen, ulice: kpUlice, stavidla: kpStavidla, skladacka: kpSkladacka, vyslech: kpVyslech, sifra: kpSifra, plizeni: kpPlizeni }[M.typ];
  return `<div class="kp-mini kp-${M.typ}">${hl}${M.typ === "prohledavani" ? "" : posl}${f ? f(R, M) : ""}${log}</div>`;
}

// 1.0-3-75: zkouška grošů — vybrat groš, pustit ho na pult (cink) nebo prohlédnout hranu lupou, pak ukázat na falešný
const KP_LIDE = {   // portréty lidí z příběhu (jméno tučně v textu → obrázek)
  "Šmejkal": "bytosti/npc-vetesnik", "Matouš Vrána": "bytosti/npc-smenarnik", "Vrána": "bytosti/npc-smenarnik", "Jíra": "kampan/kp-npc-jira",
  "Havel": "kampan/kp-npc-havel", "Lidka": "kampan/kp-npc-lidka", "Bartoš": "bytosti/npc-hostinsky", "Lenhart": "kampan/kp-npc-lenhart",
  "Radim": "bytosti/npc-kovar", "Ota": "kampan/kp-npc-ota", "Vojta": "kampan/kp-npc-vojta", "Dorota": "kampan/kp-npc-dorota",
  "Pišťucha": "kampan/kp-npc-pistucha", "Kuba Pařez": "kampan/kp-npc-parez", "Ulricha z Míšně": "kampan/kp-npc-ulrich", "Ulrich": "kampan/kp-npc-ulrich",
  "Šebestián": "bytosti/npc-lazebnik",
  // 1.1-11: kapitola 2 Kaňk
  "Bořek": "kampan/kp-npc-borek", "Kubíček": "kampan/kp-npc-kubicek", "Ondřej": "kampan/kp-npc-ondrej", "Marta": "kampan/kp-npc-marta",
  "Anežka": "kampan/kp-npc-anezka", "Prokop": "kampan/kp-npc-prokop", "Mikuláš": "kampan/kp-npc-mikulas",
  // 1.1-11: kapitola 3 Svědek
  "Benedikt": "kampan/kp-npc-benedikt",
  // 1.1-11: kapitola 4 Obvinění
  "Lukáš": "kampan/kp-npc-lukas", "Hrnčíř": "kampan/kp-npc-hrncir", "Kunc": "bytosti/boss-kunc", "Imre": "bytosti/boss-hejtman-imre" };
function kpPortret(jm, cls = "") { const o = KP_LIDE[jm]; return o ? `<span class="kp-portret ${cls}"><img alt="" src="${IMG_BASE}${o}-m.webp" onerror="this.parentNode.remove()"><b>${esc(jm.replace(/ z Míšně$/, "").replace(/^Ulricha$/, "Ulrich"))}</b></span>` : ""; }
function kpLide(R) {      // kdo je ve scéně: jména tučně v posledním kroku deníku
  const posl = (R.log || []).slice(-3).map((x) => x.t || "").join(" ");
  const jm = [...new Set([...posl.matchAll(/\*\*([^*]+)\*\*/g)].map((m) => m[1]).filter((n) => KP_LIDE[n]))].slice(0, 3);
  return jm.length ? `<div class="kp-lide">${jm.map((n) => kpPortret(n)).join("")}</div>` : "";
}

function kpZvoneni(R, M) {
  const vyb = KAMP.pick.zv;
  const g = [0, 1, 2, 3, 4, 5].map((i) => {
    const c = M.cink[i], l = M.lupa[i], d = (M.lupa_druh || [])[i];
    return `<button class="kp-gros${c ? " " + c : ""}${d === "fake" ? " med" : ""}${vyb === i ? " vybrany" : ""}" data-zv="${i}"${M.nasel ? " disabled" : ""}>
      <img alt="" src="${kobr("predmety/ikony/sberatelsky-gros")}"><em>${i + 1}</em>
      <span>${c === "tupe" ? "🔕 ťuk…" : c === "jasne" ? "🔔 cink!" : "&nbsp;"}</span>${l ? `<small>🔍 ${esc(l)}</small>` : ""}</button>`; }).join("");
  const trp = [...Array(M.trp_max).keys()].map((i) => `<i class="${i < M.trp ? "on" : ""}"></i>`).join("");
  const ost = (M.ostatni || []).map((o) => `<span class="kp-ost${o.nasel ? " ok" : ""}">${esc(o.jm)} ${o.nasel ? "✔" : "…"}</span>`).join("");
  const tl = M.nasel ? `<p class="kp-rada">${M.minul ? "Vedle — falešný ti utekl." : "Našel jsi ho: pod stříbrem měď."} Čeká se na ostatní.</p>`
    : vyb == null ? `<p class="kp-rada">👆 Klepni na groš, se kterým chceš něco udělat.</p>`
    : `<div class="kp-zv-tl"><b>Groš č. ${vyb + 1}:</b>
        <button class="btn small" data-mini='{"gros":${vyb},"zkouska":"cink"}'${M.cink[vyb] || M.trp < M.cena.cink ? " disabled" : ""}>🔔 Pustit na pult <small>(${M.cena.cink})</small></button>
        <button class="btn small" data-mini='{"gros":${vyb},"zkouska":"lupa"}'${M.lupa[vyb] || M.trp < M.cena.lupa ? " disabled" : ""}><img class="kp-ik" alt="" src="${IMG_BASE}mini/kp-lupa-m.webp"> Hrana pod lupou <small>(${M.cena.lupa})</small></button>
        <button class="btn small primary" data-mini='{"gros":${vyb},"ukazat":1}'>👉 Tohle je ten falešný</button></div>`;
  return `<div class="kp-zv-scena" style="--obr:url('${kobr("kampan/kp-vetesnik")}')">${kpPortret("Šmejkal", "maly")}
      <div class="kp-zv-trp"><small>Šmejkalova trpělivost</small><span class="kp-trp">${trp}</span></div><div class="kp-grose">${g}</div></div>
    ${tl}<p class="muted small">Pravý groš zvoní jasně. Falešný ťukne tupě — ale tupě ťuká i prasklý pravý. Lupa řekne jistě, co je pod stříbrem, jen stojí víc trpělivosti.</p>
    ${ost ? `<div class="kp-ostatni">${ost}</div>` : ""}`;
}

// 1.0-3-75 (Pavel: „vážení nikdo nechápe“): klepnutí posílá groš pult → levá → pravá → pult; hra vede záznam podezřelých
function kpVahy(R, M) {
  const posledni = M.vazeni[M.vazeni.length - 1];
  const prazdne = !M.misky.l.length && !M.misky.r.length;
  const naklon = prazdne && posledni ? -posledni.vys * 9 : (M.misky.l.length || M.misky.r.length) ? 0 : 0;
  const ZN = { "?": ["podezrely", "?"], T: ["tezsi", "↑"], L: ["lehci", "↓"], ok: ["ciste", "✓"] };
  const mince = (i) => { const [c, z] = ZN[M.stav[i]] || ZN["?"];
    return `<button class="kp-mince ${c}" data-vg="${i}"${M.tah ? "" : " disabled"}><img alt="" src="${kobr("predmety/ikony/sberatelsky-gros")}"><b>${i + 1}</b>${M.znacky_on ? `<span class="kp-mz">${z}</span>` : ""}</button>`; };
  const ukaz = prazdne && posledni;            // po vážení zůstanou na miskách (vybledlé) groše z posledního vážení
  const misku = (s) => { const g = ukaz ? posledni[s] : M.misky[s];
    return `<div class="kp-miska ${s}${ukaz ? " minule" : ""}" data-cil="${s}"><small>${s === "l" ? "levá" : "pravá"} (${g.length})${ukaz ? " · minulé vážení" : ""}</small>${ukaz ? g.map((i) => `<span class="kp-mince ${({ "?": "podezrely", T: "tezsi", L: "lehci", ok: "ciste" })[M.stav[i]]}"><img alt="" src="${kobr("predmety/ikony/sberatelsky-gros")}"><b>${i + 1}</b></span>`).join("") : g.map(mince).join("")}</div>`; };
  const tray = [...Array(M.grosu).keys()].filter((i) => !M.misky.l.includes(i) && !M.misky.r.includes(i)).map(mince).join("");   // po vážení jsou všechny zpět na pultu
  const hist = M.vazeni.map((v, k) => `<li>${v.l.map((x) => x + 1).join(", ")} ⚖ ${v.r.map((x) => x + 1).join(", ")} → <b>${M.lehci ? (v.vys === 1 ? "pravá vyletěla nahoru" : v.vys === -1 ? "levá vyletěla nahoru" : "rovnováha – falešný je na pultu") : v.vys === 1 ? "levá těžší" : v.vys === -1 ? "pravá těžší" : "rovnováha"}</b></li>`).join("");
  const kandidati = M.stav.map((z, i) => z !== "ok" ? i : -1).filter((i) => i >= 0);   // bez značek = všech 12
  const vyber = (smer) => kandidati.filter((i) => M.stav[i] === "?" || M.stav[i] === (smer === "tezsi" ? "T" : "L"))
    .map((i) => `<button class="btn small" data-mini='{"ukazat":${i},"smer":"${smer}"}'>${i + 1}</button>`).join("");
  // 1.0-3-94 (Pavel): falešný je vždy lehčí – jedna řada „ukaž falešný“, Jíra radí vždy, po dvou omylech „Nechat to být“ (s postihem)
  const ukazRada = M.lehci ? `<div class="kp-vahy-ukaz"><span>👉 Falešný je groš č.:</span>${vyber("lehci") || "—"}</div>`
    : `<div class="kp-vahy-ukaz"><span>👉 Falešný je <b>lehčí</b>:</span>${vyber("lehci") || "—"}<span>👉 Falešný je <b>těžší</b>:</span>${vyber("tezsi") || "—"}</div>`;
  const vzdat = M.vzdat ? `<p class="row"><button class="btn small" data-mini='{"vzdat":1}'>🏳️ Nechat to být</button><span class="muted small">Vrána si to zapamatuje (pozornost +1) a knihu úschov už zadarmo neukáže.</span></p>` : "";
  // 1.0-3-75 (Pavel: „misky udělej graficky, přetahování jako u předmětů“): malované váhy — stojan, rameno a dvě misky
  // 1.0-3-75 (Pavel: „pozice naklonění na jednu i druhou stranu, ať je animace“): vykreslí se v předchozí poloze
  // a v kpMiniPo se váhy plynule překlopí do nové (rovnováha / levá dolů / pravá dolů) s dohoupnutím
  const uhel = KAMP.vahyUhel ?? 0, kx = (s) => kpVahyXY(s, uhel)[0], ky = (s) => kpVahyXY(s, uhel)[1];
  return `${M.napoveda ? `<div class="kp-vahy-rada">${kpPortret("Jíra", "maly")}<div><b>Jíra radí:</b> ${esc(M.napoveda)}</div></div>`
      : `<p class="row"><button class="btn small" data-mini='{"rada":1}'>💡 Zeptat se Jíry</button><span class="muted small">Jíra poradí, ale Vrána se při tom ušklíbne.</span></p>`}
    <div class="kp-vahy-hra" data-uhel="${naklon}">
      <img class="kp-vh-stojan" alt="" src="${kobr("kampan/kp-vahy-stojan")}">
      <img class="kp-vh-rameno" alt="" src="${kobr("kampan/kp-vahy-rameno")}" style="transform:translateX(-50%) rotate(${uhel}deg)">
      ${["l", "r"].map((sd) => `<div class="kp-vh-miska" style="left:${kx(sd)}%;top:${ky(sd)}%"><img alt="" src="${kobr("kampan/kp-vahy-miska")}">${misku(sd)}</div>`).join("")}
    </div>
    <div class="kp-tray" data-cil="pult"><small>Na pultu — groš přetáhni na misku (nebo klepni: levá → pravá → pult)</small>${tray}</div>
    <p class="kp-vahy-legenda">${M.znacky_on ? `<span class="kp-mz podezrely">?</span> podezřelý ${M.lehci ? "" : `<span class="kp-mz tezsi">↑</span> jen těžší <span class="kp-mz lehci">↓</span> jen lehčí `}<span class="kp-mz ciste">✓</span> pravý · podezřelých <b>${M.podezreli}</b> · ` : ""}vážení ${M.vazeni.length}/${M.max}${M.pokus > 1 ? ` · pokus ${M.pokus}` : ""}</p>
    ${M.tah ? `<p class="row"><button class="btn primary" data-mini='{"vazit":1}'${M.misky.l.length && M.misky.r.length && M.vazeni.length < M.max ? "" : " disabled"}>⚖ Zvážit</button>
      ${M.misky.l.length || M.misky.r.length ? `<button class="btn small" data-vsmaz>Vrátit vše na pult</button>` : ""}</p>
      ${M.vazeni.length ? ukazRada : ""}${vzdat}`
      : `<p>Na vahách je <b>${esc(M.tah_jm)}</b>.</p>`}
    ${hist ? `<ol class="kp-hist">${hist}</ol>` : ""}`;
}

function kpPaceni(R, M) {
  const volny = M.koliky.findIndex((x) => !x.drzi);
  const k = M.koliky.map((x, i) => `<div class="kp-kolik${x.drzi ? " drzi" : ""}${i === volny ? " aktivni" : ""}" data-kol="${i}"><div class="kp-dra"><i class="kp-uchyt" style="left:${x.a}%;width:${x.b - x.a}%"></i>${i === volny ? `<i class="kp-jaz"></i>` : `<i class="kp-jaz klid" style="left:${x.drzi ? (x.a + x.b) / 2 : 0}%"></i>`}</div>
      <small>kolík ${i + 1} ${x.drzi ? "✔ drží" : ""}</small></div>`).join("");
  const ticho = [...Array(M.ticho_max || 3).keys()].map((i) => `<i class="${i < M.ticho ? "on" : ""}"></i>`).join("");
  return `<div class="kp-zamek" style="--obr:url('${kobr("kampan/kp-chodba-noc")}')"><div class="kp-ticho">Ticho ${ticho}</div>${k}</div>
    <p>${M.tah ? `<b>Jsi na tahu.</b> Zvedni kolík ${volny + 1} — klepni na <b>Pustit</b>, když je jazýček ve světlém úchytu.` : `Kolík zvedá <b>${esc(M.tah_jm)}</b>…`}</p>
    ${M.tah ? `<p><button class="btn primary kp-pustit" data-pustit="${volny}">🔓 Pustit</button></p>` : ""}`;
}

// 1.0-3-75: prohledávání — stopy (👁) vedou dál, nálezy, kroky na schodech, na konci závěr
function kpPokoj(R, M) {
  if (M.zaver) return `<div class="kp-pokoj kroky" style="--obr:url('${kobr(M.obr || "kampan/kp-pokoj-ulrich")}')"></div>
    <div class="kp-zaver"><p><b>${esc(M.zaver.otazka)}</b></p>${M.nasel.length ? `<p class="muted small">Našli jste: ${esc(M.nasel.join(", "))}</p>` : ""}
      ${M.zaver.vudce ? M.zaver.moznosti.map((t, i) => `<button class="kp-volba" data-mini='{"zaver":${i}}'><span>${esc(t)}</span></button>`).join("") : `<p class="muted">Závěr řekne vůdce…</p>`}</div>`;
  const m = M.mista.map((x) => `<button class="kp-misto${x.x < 15 ? " vlevo" : x.x > 85 ? " vpravo" : ""}${x.prohledano ? " hotovo" : ""}${x.moje ? "" : " cizi"}${x.stopa ? " stopa" : ""}${x.cich ? " cich" : ""}${x.nalez ? " nalez" : ""}" style="left:${x.x}%;top:${x.y}%" data-mini='{"misto":"${x.id}"}'${x.prohledano || !x.moje || !M.tahy ? " disabled" : ""}>
      <i>${x.prohledano ? (x.ikona || "·") : x.stopa ? "👁" : ""}</i><span>${esc(x.jm)}</span></button>`).join("");
  const tahy = [...Array(Math.max(M.tahy_max, M.tahy)).keys()].map((i) => `<i class="${i < M.tahy ? "on" : ""}"></i>`).join("");
  const ost = (M.ostatni || []).map((o) => `<span class="kp-ost">${esc(o.jm)}: ${o.tahy} tahy</span>`).join("");
  return `<div class="kp-pokoj-obal"><div class="kp-pokoj${M.kroky ? " kroky" : ""}" style="--obr:url('${kobr(M.obr || "kampan/kp-pokoj-ulrich")}')">${m}${M.kroky ? `<div class="kp-kroky">👣 Kroky na schodech!</div>` : ""}</div></div>
    <p class="muted small kp-jen-mobil">↔ Místností se dá posouvat prstem.</p>
    ${M.posledni ? `<div class="kp-vysledek${M.posledni.nic ? " nic" : ""}"><b>${esc(M.posledni.misto)}:</b> ${M.posledni.nic ? "<span class=\"kp-nic\">Nic jsi nenašel.</span> " : ""}${kmd(M.posledni.t).replace(/<\/?p>/g, "")}
      ${M.posledni.stopa ? `<em>👁 Stopa vede k místu: ${esc(M.posledni.stopa)}</em>` : ""}</div>` : `<div class="kp-vysledek nic">Klepni na místo v pokoji — dozvíš se, co jsi tam našel, nebo že nic.</div>`}
    <p class="row kp-pokoj-stav"><span>Tahy <span class="kp-trp">${tahy}</span></span>${M.kroky ? `<b class="kp-zle">👣 Někdo jde po schodech!</b>` : `<span class="muted small">👣 kroky na schodech asi za ${M.do_kroku} ${M.do_kroku === 1 ? "tah" : M.do_kroku < 5 ? "tahy" : "tahů"}</span>`}${M.schovan ? " · 🫣 schovaný" : ""}</p>
    ${M.kroky && M.tahy ? `<p class="kp-rada">Kroky jsou blízko. Můžeš ještě hledat (riskuješ, že tě zastihne uprostřed pokoje), schovat se, utéct oknem, nebo zůstat a postavit se mu.</p>` : ""}
    <p class="row"><button class="btn small" data-mini='{"schovat":1}'${M.tahy && !M.schovan ? "" : " disabled"}>🫣 Schovat se</button>
      ${M.utek ? `<button class="btn small" data-mini='{"utek":1}'${M.tahy ? "" : " disabled"}>🪟 Utéct oknem</button>` : ""}
      <button class="btn small" data-mini='{"hotovo":1}'${M.tahy ? "" : " disabled"}>${M.kroky ? "Počkat na něj" : "Dost hledání"}</button></p>
    ${M.nasel.length ? `<p class="kp-nasel">🔎 Stopy: ${esc(M.nasel.join(" · "))}</p>` : ""}${ost ? `<div class="kp-ostatni">${ost}</div>` : ""}`;
}

function kpVyhen(R, M) {   // 1.0-3-32: tři fáze — rozpálit, kovat, kalit; 1.0-3-113: přehlednější (cíl žáru, rada ke kroku, škála barev)
  const role = M.role || [];
  const od = M.od || 62, doo = M.do || 78, cil = M.cil_zar || 70;
  const barva = (p) => p == null ? "#333" : p < 35 ? "#5a1a10" : p < od - 4 ? "#b2321a" : p <= doo ? "#f3c232" : "#fff6d8";
  const BARVY = { "bílá": "#fff8e6", "žlutá": "#f6d24a", "slámová": "#e2b85c", "hnědá": "#8a5a2b", "fialová": "#7a4a8f", "modrá": "#3d5fa8", "šedá": "#777" };
  const z = M.zakazka || {};
  const ka = z.kalit === "voda" ? "vody" : "oleje";
  // teploměr: v 1. kroku čára cíle, při kování zelený pás = žár, při kterém železo zůstává žluté
  const zar = M.zar == null ? `<div class="kp-skryto">žár vidí ${esc(M.kdo.mech || "")}</div>`
    : `<div class="kp-zar">${M.faze === "rozpal" ? `<i class="cil" style="bottom:${cil}%"><s>${cil}</s></i>` : M.faze === "kovani" ? `<i class="pas" style="bottom:${od}%;height:${doo - od}%"></i>` : ""}<i class="hod${M.faze === "rozpal" && M.zar >= cil ? " ok" : ""}" style="height:${M.zar}%"></i></div>
      <small>žár <b>${M.zar}</b>${M.faze === "rozpal" ? ` / ${cil}` : ""}</small>`;
  let kov;
  if (M.faze === "kaleni") {
    const rada = Object.keys(BARVY);
    kov = M.barva == null ? `<div class="kp-skryto">železo vidí ${esc(M.kdo.kladivo || "")}</div>`
      : `<div class="kp-pruh" style="--c:${BARVY[M.barva] || "#777"}"></div><small>železo je <b>${esc(M.barva)}</b></small>
        <div class="kp-skala">${rada.map((b) => `<i class="${b === M.barva ? "ted" : ""}${b === z.barva ? " cil" : ""}" style="--c:${BARVY[b]}" title="${esc(b)}"></i>`).join("")}</div>`;
  } else if (M.pruh == null) kov = `<div class="kp-skryto">železo vidí ${esc(M.kdo.kladivo || "")}</div>`;
  else kov = `<div class="kp-pruh" style="--c:${barva(M.pruh)}"></div><small>${M.faze === "rozpal" ? "železo se nahřívá — zatím nebij"
    : M.pruh < od ? "studené — dej do ohně" : M.pruh <= doo ? "<b>žluté — bij!</b>" : "přehřáté — počkej"}</small>`;
  const kroky = [["rozpal", "Rozpálit"], ["kovani", "Kovat"], ["kaleni", "Kalit"]];
  const fi = kroky.findIndex(([k]) => k === M.faze);
  const rada = {
    rozpal: `Měchem dostaň žár přes čáru <b>${cil}</b>. Teprve pak se dá kovat.${M.kolo < 4 ? " Stihneš-li to do 4. kola, Radim to ocení." : ""}`,
    kovani: `Bij jen do <b>žlutého</b> železa. Studené vrať <b>do ohně</b>, přehřáté nech chvíli být. Žár drž v zeleném pásu. Zbývá <b>${Math.max(0, z.rany - M.dobre)}</b> ${Math.max(0, z.rany - M.dobre) === 1 ? "rána" : "ran"}.`,
    kaleni: `Železo každé kolo chladne o barvu. Až bude <b>${esc(z.barva || "")}</b> (orámovaná), kal do <b>${ka}</b>.`,
  }[M.faze] || "";
  const zbyva = M.max_kol - M.kolo;
  const tl = [];
  if (M.udalost) {
    tl.push(`<div class="kp-vy-udalost"><p>${kmd(M.udalost.t)}</p>${M.udalost.ja ? `<span class="row">${M.udalost.volby.map(([k, t]) => `<button class="btn small" data-mini='{"udalost":"${k}"}'>${esc(t)}</button>`).join("")}</span>` : `<p class="muted">Rozhoduje ${esc(M.udalost.kdo)}…</p>`}</div>`);
  } else {
    if (role.includes("mech") && M.faze !== "kaleni") tl.push(`<span class="row kp-vy-rad"><span class="kp-vy-co">Měch${M.zvoleno.mech ? " ✔" : ""}</span><button class="btn small${M.faze === "rozpal" ? " primary" : ""}" data-mini='{"mech":"silne"}'>💨 Silně <small>+22 · 1 uhlí</small></button><button class="btn small" data-mini='{"mech":"slabe"}'>Slabě <small>+10</small></button><button class="btn small" data-mini='{"mech":"nic"}'>Nechat <small>−12</small></button></span>`);
    if (role.includes("kladivo") && M.faze === "kovani") tl.push(`<span class="row kp-vy-rad"><span class="kp-vy-co">Kladivo${M.zvoleno.kladivo ? " ✔" : ""}</span><button class="btn small primary" data-mini='{"kladivo":"uder"}'>🔨 Udeřit</button><button class="btn small" data-mini='{"kladivo":"ohen"}'>🔥 Do ohně</button><button class="btn small" data-mini='{"kladivo":"cekat"}'>Počkat</button></span>`);
    if (role.includes("kladivo") && M.faze === "kaleni") tl.push(`<span class="row kp-vy-rad"><span class="kp-vy-co">Kalit</span><button class="btn small primary" data-mini='{"kladivo":"voda"}'>💧 Do vody</button><button class="btn small primary" data-mini='{"kladivo":"olej"}'>🫗 Do oleje</button><button class="btn small" data-mini='{"kladivo":"cekat"}'>Ještě počkat</button></span>`);
    if (role.includes("uhli") && M.faze !== "kaleni") tl.push(`<span class="row kp-vy-rad"><span class="kp-vy-co">Uhlí</span><button class="btn small" data-mini='{"uhli":1}'>⚫ Přiložit <small>+2 uhlí</small></button></span>`);
  }
  return `<p class="kp-vy-zak">📜 <b>${esc(z.jm || "")}</b> — ${z.rany} dobrých ran, kalit do <b>${ka}</b>, až bude železo <b>${esc(z.barva || "")}</b>.</p>
    <div class="kp-vy-kroky">${kroky.map(([k, t], i) => `<span class="${i < fi ? "hotovo" : i === fi ? "ted" : ""}">${i + 1}. ${t}</span>`).join("")}
      <span class="kp-vy-kola${zbyva <= 3 ? " malo" : ""}">zbývá ${zbyva} ${zbyva === 1 ? "kolo" : zbyva < 5 ? "kola" : "kol"}</span></div>
    <p class="kp-vy-rada">${rada}</p>
    <div class="kp-vyhen-scena" style="--obr:url('${kobr("kampan/kp-vyhen")}')"><div class="kp-vy-sl">${zar}</div><div class="kp-vy-kov">${kov}</div>
      <div class="kp-vy-stav">rány <b>${M.dobre}/${z.rany}</b>${M.kazy ? ` · kazy <b>${M.kazy}</b>/3` : ""} · uhlí ${M.uhli}</div></div>
    ${tl.length ? `<div class="kp-vy-tl">${tl.join("")}</div>` : `<p class="muted">Měch: ${esc(M.kdo.mech || "")} · kladivo: ${esc(M.kdo.kladivo || "")}${M.kdo.uhli ? " · uhlí: " + esc(M.kdo.uhli) : ""}</p>`}`;
}

// 1.0-3-75 (Pavel: „pronásledování nikdo nechápe“): co Vojta uvidí po příštím kroku, je vidět předem (červeně),
// stopy ukazují, kudy šel, a ukazatel vzdálenosti říká, kdy se ztratí
function kpUlice(R, M) {
  const kdo = esc(M.kdo || "Vojta");   // 1.1-11: sledovat jde i jiné postavy
  const kdoImg = M.kdo_img || "kampan/kp-npc-vojta";
  const ja = (M.hraci || []).find((x) => x.ja) || { p: [0, 0] };
  const vidi = new Set((M.vidi || []).map((p) => p.join(","))), pristi = new Set((M.pristi_vidi || []).map((p) => p.join(",")));
  const stopy = new Set((M.stopy || []).map((p) => p.join(",")));
  const H = M.mapa.length, W = M.mapa[0].length;
  const dosah = (x, y) => Math.abs(x - ja.p[0]) + Math.abs(y - ja.p[1]) <= (M.dosah || 2);
  let cells = "";
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = M.mapa[y][x], k = x + "," + y;
    const kdo = M.hraci.filter((p) => p.p[0] === x && p.p[1] === y).map((p) => `<i class="kp-fig${p.ja ? " ja" : ""}" style="--b:${p.barva}" title="${esc(p.jm)}"></i>`).join("");
    const vojta = M.vojta && M.vojta[0] === x && M.vojta[1] === y ? `<i class="kp-vojta${M.otoceny ? " otoceny" : ""}" style="--obr:url('${IMG_BASE}${kdoImg}-m.webp')" title="${kdo}"></i>` : "";
    const muj = M.muj_tah && M.muj_tah[0] === x && M.muj_tah[1] === y;
    const lze = c !== "#" && dosah(x, y) && !M.muj_tah;
    cells += `<button class="kp-pole p-${c === "#" ? "dum" : c === "u" ? "ukryt" : c === "B" ? "brana" : "ulice"}${vidi.has(k) ? " videno" : ""}${pristi.has(k) ? " pristi" : ""}${stopy.has(k) ? " stopa" : ""}${M.cil && M.cil[0] === x && M.cil[1] === y ? " cil" : ""}${muj ? " muj" : ""}${lze ? " lze" : ""}" data-pole="${x},${y}"${lze ? "" : " disabled"}>${c === "u" ? "<s class=\"sud\"></s>" : c === "B" ? "<s class=\"brana\">brána</s>" : ""}${vojta}${kdo}</button>`;
  }
  const vedle = M.vojta && M.hraci.some((p) => Math.abs(p.p[0] - M.vojta[0]) + Math.abs(p.p[1] - M.vojta[1]) <= 1);
  const oko = `<span class="kp-oko">${[...Array(M.oko_max || 3).keys()].map((i) => `<i class="${i < M.oko ? "on" : ""}"></i>`).join("")}</span>`;
  const vz = Math.max(0, Math.min(100, Math.round(100 * (1 - (M.vzdal || 0) / ((M.ztrata || 7) + 1)))));
  const varov = (M.beh ? `<p class="kp-ul-varovani zle">🏃 <b>${kdo} tě zahlédl a utíká!</b> Teď běžíte oba — dvě pole za kolo.</p>` : "") + (!M.vojta ? `<p class="kp-ul-varovani zle">${kdo} je z dohledu — moc daleko! Pospěš si po jeho stopách.</p>`
    : M.pristi_otocka ? `<p class="kp-ul-varovani">⚠️ <b>Po příštím kroku se ${kdo} ohlédne.</b> Červeně šrafovaná pole uvidí — postav se za sud, nebo jinam.</p>`
    : `<p class="kp-ul-varovani klid">${kdo} se po příštím kroku neohlédne — můžeš jít volně.</p>`);
  return `${varov}<div class="kp-mesto-obal"><div class="kp-mesto${W > 12 ? " velka" : ""}" style="--dl:url('${IMG_BASE}kampan/kp-tex-dlazba-m.webp');--st:url('${IMG_BASE}kampan/kp-tex-strecha-m.webp');--sud:url('${IMG_BASE}mini/kp-sud-m.webp');--w:${W};--obr:url('${kobr("kampan/kp-ctvrt-mapa")}')">${cells}</div></div>
    <div class="kp-ul-stav"><span>Podezření ${oko}</span><span class="kp-vzdal" title="Když bude dál než ${M.ztrata} polí, ztratíš ho"><small>blízko</small><i style="--v:${vz}%"></i><small>ztratíš ho</small></span>
      ${vedle ? `<button class="btn small primary" data-mini='{"chytit":1}'>✋ Chytit ho!</button>` : ""}</div>
    <p class="muted small">${M.muj_tah ? "Tah zadán — čeká se na ostatní." : (M.dosah > 1 ? "Klepni na světlé pole (až dvě pole). " : "Klepni na sousední světlé pole. ") + "Za sudem ▢ tě nikdo nevidí. Tečky ukazují, kudy šel — zkratkou ho dohoníš."}</p>`;
}

// 1.0-3-19: stavidla — šachta, odvodní štola, potok; každý tah jedno ovládání
function kpStavidla(R, M) {
  const hlad = (v, max) => `<i class="kp-voda" style="height:${Math.min(100, Math.round(100 * v / max))}%"></i>`;
  const brana = (k, x) => `<div class="kp-st-brana ${M.otevreno[k] ? "otev" : "zav"}" style="left:${x}%"><b>${M.otevreno[k] ? "▲" : "▬"}</b><small>${esc({ nahon: "náhon", sachta: "šachta", potok: "potok" }[k])}</small></div>`;
  const jm = { nahon: "Náhon", sachta: "Šachta → štola", potok: "Štola → potok", rumpal: "Rumpál" };
  const tl = (M.moje || []).map((o) => o === "rumpal" ? `<button class="btn small" data-mini='{"akce":"rumpal"}'>⚙ Točit rumpálem</button>`
    : `<button class="btn small${M.otevreno[o] ? "" : " primary"}" data-mini='{"akce":"${o}"}'>${M.otevreno[o] ? "Zavřít" : "Otevřít"}: ${esc(jm[o])}</button>`).join("");
  return `<div class="kp-stavidla" style="--obr:url('${kobr("vypravy/kanek-04")}')">
      <div class="kp-st-nadrz sachta"><span>Šachta</span>${hlad(M.S, 10)}<b>${M.S}</b></div>
      <div class="kp-st-nadrz stola${M.O >= M.O_max ? " plna" : ""}"><span>Odvodní štola (havíři)</span>${hlad(M.O, M.O_max)}<b>${M.O}/${M.O_max}</b></div>
      ${brana("nahon", 8)}${brana("sachta", 40)}${brana("potok", 74)}</div>
    <p class="row">Tah ${M.kolo + 1}/${M.max} · přetečení k havířům: <b>${M.pretekl}</b>${M.pretekl ? " ⚠" : ""}</p>
    ${M.zvolil ? `<p class="muted">Tah zadán${M.ceka.length ? " — čeká se na: " + esc(M.ceka.join(", ")) : ""}.</p>`
      : tl ? `<p class="row">${tl}<button class="btn small" data-mini='{"akce":"nic"}'>Počkat</button></p>` : ""}
    ${R.solo ? "" : `<p class="muted small">${Object.entries(M.kdo).map(([o, j]) => esc(jm[o]) + ": " + esc(j)).join(" · ")}</p>`}`;
}

// 1.0-3-19: skládačka — kusy dopisu na pult a do mřížky
function kpSkladacka(R, M) {
  const kus = (k, kde) => k.shoreno ? `<span class="kp-kus shoreno">— spáleno —</span>`
    : `<button class="kp-kus${k.moje ? "" : " cizi"}${KAMP.pick.kus === k.i ? " vybrany" : ""}" data-kus="${k.i}" data-kde="${kde}"${k.moje ? "" : " disabled"}>${k.t ? esc(k.t) : `<i>kus drží ${esc(k.kdo)}</i>`}</button>`;
  const sloty = M.sloty.map((k, j) => `<div class="kp-slot${k ? "" : " prazdny"}" data-slot="${j}">${k ? kus(k, "slot") : `<span>${j + 1}</span>`}</div>`).join("");
  return `<div class="kp-skladacka" style="--sl:${M.sloupcu}">${sloty}</div>
    <div class="kp-pult">${M.pult.map((k) => kus(k, "pult")).join("") || `<span class="muted small">Všechny kusy leží na stole.</span>`}</div>
    <p class="row">Kontroly: <b>${M.kontroly}</b>${M.posledni != null ? ` · naposledy sedělo <b>${M.posledni}</b>` : ""}
      <button class="btn small primary" data-mini='{"kontrola":1}'${M.plno ? "" : " disabled"}>📜 Přečíst dopis</button></p>`;
}

// 1.0-3-22: výslech — otázky, odpovědi, tiky (vidí pozorovatel), soud „Lže / Věřím“
function kpVyslech(R, M) {
  const kola = M.kola.map((k) => `<li class="kp-vs-kolo"><b>„${esc(k.t)}“</b><span>${esc(M.kdo)}: „${esc(k.a)}“</span>
      ${k.tik ? `<em class="kp-tik">👁 ${esc(M.kdo)} ${esc(k.tik)}.</em>` : M.vidi_tik ? `<em class="kp-tik klid">👁 Klidný.</em>` : ""}
      ${k.soud ? `<small class="kp-soud ${k.soud}">${k.soud === "lez" ? "✋ Lže!" : "✔ Věříte"}</small>` : ""}</li>`).join("");
  const duv = [0, 1].map((i) => `<i class="${i < M.duvera ? "on" : ""}"></i>`).join("");
  let tl = "";
  if (M.tazatel && M.ceka_soud) tl = `<p class="row"><b>Lže?</b><button class="btn small primary" data-mini='{"soud":"lez"}'>✋ Lže!</button><button class="btn small" data-mini='{"soud":"pravda"}'>✔ Věřím</button></p>`;
  else if (M.tazatel) tl = `<div class="kp-vs-otazky">${M.otazky.map((q) => `<button class="kp-volba" data-mini='{"otazka":${q.i}}'><span>„${esc(q.t)}“</span></button>`).join("")}</div>`;
  else tl = `<p class="muted">Ptá se <b>${esc(M.role.tazatel)}</b>${M.vidi_tik ? " — ty sleduj tvář a řekni mu, kdy lže." : "."}</p>`;
  return `<div class="kp-vyslech">${kpPortret(M.kdo, "velky")}<div class="kp-vs-hl">${esc(M.kdo)} · otázka ${Math.min(M.kola.length + (M.ceka_soud ? 0 : 1), M.max)}/${M.max} · trpělivost <span class="kp-oko">${duv}</span></div>
    <ol class="kp-vs-kola">${kola}</ol>${tl}
    ${R.solo ? "" : `<p class="muted small">Ptá se ${esc(M.role.tazatel)}, tvář sleduje ${esc(M.role.pozorovatel)}.</p>`}</div>`;
}

// 1.0-3-22: šifra — značky, známý klíč, doplnit neznámé
function kpSifra(R, M) {
  const pis = "AÁBCČDĎEÉĚFGHIÍJKLMNŇOÓPRŘSŠTŤUÚŮVYÝZŽ".split("");
  const zn = M.znaky.map((x) => x.mezera ? `<span class="kp-si-mezera">${x.c === " " ? "" : esc(x.c)}</span>`
    : `<span class="kp-si-z${x.neznama ? " nez" : ""}"><i>${esc(x.z)}</i><b>${esc(x.c || x.tip || "·")}</b></span>`).join("");
  const nez = M.nezname.map((z) => `<label class="kp-si-vol"><i>${esc(z)}</i><select data-sifra="${esc(z)}"><option value="">?</option>${pis.map((c) => `<option${(M.znaky.find((x) => x.z === z) || {}).tip === c ? " selected" : ""}>${c}</option>`).join("")}</select></label>`).join("");
  const klic = M.muj_klic.map(([c, z]) => `<span><i>${esc(z)}</i>=${esc(c)}</span>`).join("");
  return `<div class="kp-sifra">${zn}</div>
    <p class="muted small">${R.solo ? "Klíč znáš skoro celý — doplň písmena k neznámým značkám podle slov, která už dávají smysl." : "Každý zná jen kus klíče (vidíš jen svá písmena). Řekněte si, co víte, a doplňte neznámé značky."}</p>
    ${R.solo ? "" : `<div class="kp-si-klic">Tvůj kus klíče: ${klic || "—"}</div>`}
    <div class="kp-si-nez">${nez}</div>
    <p class="row">Kontroly: <b>${M.kontroly}</b>${M.posledni != null ? ` · naposledy sedělo <b>${M.posledni}</b>` : ""}
      <button class="btn small primary" data-mini='{"kontrola":1}'${M.plno ? "" : " disabled"}>📜 Přečíst</button></p>`;
}

// 1.0-3-22: plížení — mřížka se strážemi a jejich pohledem v příštím kole
// 1.0-3-75: plížení — červeně kam stráže vidí teď, šrafovaně kam se podívají po tahu (už se nemusí hádat)
function kpPlizeni(R, M) {
  const ja = (M.hraci || []).find((x) => x.ja) || { p: [0, 0] };
  const vidi = new Set(M.vidi.map((p) => p.join(","))), pristi = new Set((M.pristi || []).map((p) => p.join(",")));
  const H = M.mapa.length, W = M.mapa[0].length;
  const sipka = { l: "◀", p: "▶", n: "▲", d: "▼" };
  let cells = "";
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = M.mapa[y][x], k = x + "," + y;
    const st = M.straze.find((s) => s.p[0] === x && s.p[1] === y);
    const kdo = M.hraci.filter((p) => p.p[0] === x && p.p[1] === y).map((p) => `<i class="kp-fig${p.ja ? " ja" : ""}" style="--b:${p.barva}" title="${esc(p.jm)}"></i>`).join("");
    const lze = !M.doma && !M.muj_tah && c !== "#" && !st && Math.abs(x - ja.p[0]) + Math.abs(y - ja.p[1]) <= 1;
    const muj = M.muj_tah && M.muj_tah[0] === x && M.muj_tah[1] === y;
    cells += `<button class="kp-pole p-${c === "#" ? "dum" : c === "u" ? "ukryt" : "ulice"}${vidi.has(k) ? " videno" : ""}${pristi.has(k) ? " pristi" : ""}${M.cil[0] === x && M.cil[1] === y ? " cil" : ""}${muj ? " muj" : ""}${lze ? " lze" : ""}" data-pole="${x},${y}"${lze ? "" : " disabled"}>${c === "u" ? "<s class=\"sud\"></s>" : ""}${st ? `<i class="kp-straz${st.img ? " s-obr" : ""}" ${st.img ? `style="--obr:url('${IMG_BASE}${st.img}-m.webp')"` : ""} title="${esc(st.jm)}"><b>${sipka[st.smer]}</b></i>` : ""}${M.cil[0] === x && M.cil[1] === y ? "<s class=\"brana\">schody</s>" : ""}${kdo}</button>`;
  }
  const pop = `<span class="kp-oko">${[0, 1].map((i) => `<i class="${i < M.poplach ? "on" : ""}"></i>`).join("")}</span>`;
  const otocky = M.straze.map((s) => `${esc(s.jm)} ${sipka[s.smer]} → ${sipka[s.pristi]}`).join(" · ");
  return `<p class="kp-ul-varovani">Po tvém kroku se otočí: <b>${otocky}</b>. Šrafovaná pole uvidí pak — tam nestůj.</p>
    <div class="kp-mesto kp-tvrz" style="--dl:url('${IMG_BASE}kampan/kp-tex-dlazba-m.webp');--st:url('${IMG_BASE}kampan/kp-tex-strecha-m.webp');--sud:url('${IMG_BASE}mini/kp-sud-m.webp');--w:${W}">${cells}</div>
    <p class="row">Poplach ${pop} · kolo ${M.kolo + 1}/${M.max} ${M.doma ? "· jsi u schodů, čekáš na ostatní" : M.muj_tah ? "· tah zadán" : "· klepni na sousední světlé pole"}</p>
    <p class="muted small">Červeně = vidí teď, šrafovaně = uvidí po tahu. Za sudem ▢ tě nikdo nevidí. Dojdi ke schodům na pavlač.</p>`;
}

function kpBoj(R, B) {
  const nep = B.nep.map((e) => `<button class="kp-nep${e.hp <= 0 ? " padl" : ""}${KAMP.pick.cil === e.i ? " cil" : ""}" data-cil="${e.i}"${e.hp <= 0 ? " disabled" : ""}>${e.img ? `<span class="kp-nep-obr">${IMG(e.img)}</span>` : ""}<b>${e.boss ? "👑 " : ""}${esc(e.jm)}</b>${e.chysta ? `<em class="kp-chysta">⚠️ napřahuje se!</em>` : ""}
      <span class="kp-hp"><i style="width:${Math.round(100 * e.hp / e.max)}%"></i></span><small>${e.hp}/${e.max}</small></button>`).join("");
  const hr = B.hraci.map((p) => `<div class="kp-bh${p.hp <= 0 ? " padl" : ""}" style="--b:${p.barva}"><b>${esc(p.jm)}${p.zvolil ? " ✔" : ""}</b><span class="kp-hp ja"><i style="width:${Math.round(100 * p.hp / p.max)}%"></i></span><small>${p.hp <= 0 ? "omráčený" : p.hp + "/" + p.max}</small></div>`).join("");
  const padli = B.hraci.filter((p) => p.hp <= 0 && !p.ja);
  const tl = !B.stojim ? `<p class="muted">Jsi omráčený — někdo tě musí ošetřit.</p>` : B.zvolil ? `<p class="muted">Čeká se na ostatní…</p>` :
    `<p class="row"><button class="btn primary" data-boj="utok">⚔️ Útok</button><button class="btn" data-boj="silny">💥 Silný úder</button><button class="btn${B.nep.some((e) => e.chysta) ? " primary" : ""}" data-boj="kryti">🛡️ Krytí</button>${B.lek ? `<button class="btn" data-boj="lek" title="Použít z batohu">🧴 ${esc(B.lek)}</button>` : ""}
      ${padli.map((p) => `<button class="btn" data-boj="osetrit" data-komu="${esc(p.id)}">🩹 Ošetřit ${esc(p.jm)}</button>`).join("")}</p>`;
  return `<div class="kp-boj"><div class="kp-mini-hl"><b>⚔️ ${esc(B.nazev)} · kolo ${B.kolo}</b>${kpCas(B)}</div><div class="kp-nepratele">${nep}</div><div class="kp-hraci">${hr}</div>
    ${tl}<ul class="kp-mini-log">${B.log.slice(-5).map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`;
}

// ------------------------------------------------------------------ obsluha
function wireKp(box) {
  box.querySelectorAll("[data-zpet]").forEach((b) => b.onclick = () => go("misto/brana"));
  box.querySelectorAll("[data-kp]").forEach((b) => b.onclick = () => {
    if (b.dataset.potvrd && !confirm(b.dataset.potvrd)) return;
    const d = {};
    if (b.dataset.solo != null) d.solo = b.dataset.solo === "1";
    if (b.dataset.rid) { d.rid = b.dataset.rid; d.ano = b.dataset.ano === "1"; }
    if (b.dataset.n) { d.n = Number(b.dataset.n); d.ano = b.dataset.ano === "1"; }
    if (b.dataset.kp === "kampan_zalozit") Zvuk.sfx("dvere");
    kampanAkce(b.dataset.kp, d);
  });
  const fp = box.querySelector("[data-pozvat]");
  if (fp) fp.onsubmit = (ev) => { ev.preventDefault(); kampanAkce("kampan_pozvat", { jmeno: fp.jm.value }); };
  const ft = box.querySelector("[data-tester]");
  if (ft) ft.onsubmit = (ev) => { ev.preventDefault(); kampanAkce("kampan_tester", { jmeno: ft.jm.value, pridat: (ev.submitter || {}).value !== "0" }); };
  box.querySelectorAll("[data-volba]").forEach((b) => b.onclick = () => { Zvuk.sfx("klik"); kampanAkce("kampan_volba", { i: Number(b.dataset.volba) }); });
  box.querySelectorAll("[data-mini]").forEach((b) => b.onclick = () => {
    const d = JSON.parse(b.dataset.mini);
    if (d.gros != null) Zvuk.sfx("mince");
    if (d.kladivo === "uder") Zvuk.sfx("kovadlina");
    kampanAkce("kampan_mini", { data: d });
  });
  // váhy (1.0-3-75): groš se přetáhne na misku / pult (myší i prstem), klepnutí ho posune pult → levá → pravá → pult
  box.querySelectorAll(".kp-mince[data-vg]").forEach((b) => { b.onclick = null; b.onpointerdown = (ev) => kpTahni(ev, b); });
  const vsm = box.querySelector("[data-vsmaz]");
  if (vsm) vsm.onclick = async () => { const M = KAMP.st.rel.mini; for (const i of [...M.misky.l, ...M.misky.r]) await kampanAkce("kampan_mini", { data: { gros: i, miska: null } }); };
  box.querySelectorAll("[data-zv]").forEach((b) => b.onclick = () => { const i = Number(b.dataset.zv); KAMP.pick.zv = KAMP.pick.zv === i ? null : i; Zvuk.sfx("mince"); kampanKresli(); });
  box.querySelectorAll("[data-pole]").forEach((b) => b.onclick = () => { const [x, y] = b.dataset.pole.split(",").map(Number); Zvuk.sfx("klik"); kampanAkce("kampan_mini", { data: { x, y } }); });
  box.querySelectorAll("[data-cil]").forEach((b) => b.onclick = () => { KAMP.pick.cil = Number(b.dataset.cil); kampanKresli(); });
  box.querySelectorAll("[data-boj]").forEach((b) => b.onclick = () => {
    const a = b.dataset.boj; Zvuk.sfx(a === "kryti" ? "odrazeno" : a === "osetrit" ? "klik" : "mec");
    kampanAkce("kampan_boj", { data: { akce: a, cil: a === "osetrit" ? b.dataset.komu : KAMP.pick.cil } });
  });
  // skládačka: klepnout na kus, pak na místo (klepnutí na položený kus ho vybere; druhé klepnutí na místo ho vrátí)
  box.querySelectorAll("[data-kus]").forEach((b) => b.onclick = (ev) => {
    ev.stopPropagation();
    const i = Number(b.dataset.kus);
    KAMP.pick.kus = KAMP.pick.kus === i ? null : i; Zvuk.sfx("stranka"); kampanKresli();
  });
  box.querySelectorAll("[data-slot]").forEach((sl) => sl.onclick = () => {
    const j = Number(sl.dataset.slot);
    if (KAMP.pick.kus == null) { if (!sl.classList.contains("prazdny")) kampanAkce("kampan_mini", { data: { zpet: j } }); return; }
    const i = KAMP.pick.kus; KAMP.pick.kus = null; Zvuk.sfx("klik");
    kampanAkce("kampan_mini", { data: { kus: i, slot: j } });
  });
  box.querySelectorAll("[data-sifra]").forEach((sel) => sel.onchange = () => kampanAkce("kampan_mini", { data: { znak: sel.dataset.sifra, pismeno: sel.value } }));
  const pus = box.querySelector("[data-pustit]");
  if (pus) pus.onclick = () => { const i = Number(pus.dataset.pustit); Zvuk.sfx("klik"); kampanAkce("kampan_mini", { data: { kolik: i, pos: kpJazPoz() } }); };
}

function kpTahni(ev, b) {
  if (b.disabled) return;
  ev.preventDefault();
  const i = Number(b.dataset.vg), M = (KAMP.st.rel || {}).mini || {};
  const kde = (M.misky || { l: [], r: [] }).l.includes(i) ? "l" : M.misky.r.includes(i) ? "r" : "pult";
  const x0 = ev.clientX, y0 = ev.clientY;
  let duch = null, cil = null;
  const pohyb = (e) => {
    if (!duch && Math.hypot(e.clientX - x0, e.clientY - y0) < 7) return;
    if (!duch) { duch = b.cloneNode(true); duch.classList.add("kp-duch"); document.body.append(duch); b.classList.add("tazeny"); KAMP.busy = true; }
    duch.style.left = e.clientX + "px"; duch.style.top = e.clientY + "px";
    duch.style.display = "none"; const pod = document.elementFromPoint(e.clientX, e.clientY); duch.style.display = "";
    const t = pod && pod.closest("[data-cil]");
    document.querySelectorAll("[data-cil].kp-nad").forEach((x) => x !== t && x.classList.remove("kp-nad"));
    if (t) t.classList.add("kp-nad");
    cil = t ? t.dataset.cil : null;
  };
  const konec = () => {
    removeEventListener("pointermove", pohyb); removeEventListener("pointerup", konec); removeEventListener("pointercancel", konec);
    document.querySelectorAll(".kp-nad").forEach((x) => x.classList.remove("kp-nad"));
    if (duch) { duch.remove(); b.classList.remove("tazeny"); KAMP.busy = false; }
    let kam;
    if (!duch) kam = kde === "pult" ? "l" : kde === "l" ? "r" : null;      // klepnutí
    else if (cil && cil !== kde) kam = cil === "pult" ? null : cil;
    else return;
    Zvuk.sfx("mince");
    kampanAkce("kampan_mini", { data: { gros: i, miska: kam } });
  };
  addEventListener("pointermove", pohyb); addEventListener("pointerup", konec); addEventListener("pointercancel", konec);
}

function kpVahyXY(s, uhel) {                 // poloha háčku na konci ramene (v % šířky / výšky scény 4:3)
  const rad = uhel * Math.PI / 180, L = 33, z = s === "l" ? -1 : 1;
  return [50 + z * L * Math.cos(rad), 20 + z * L * Math.sin(rad) * 1.333];
}
function kpVahyAnim(box) {
  const sc = box.querySelector(".kp-vahy-hra");
  if (!sc) return;
  const cil = Number(sc.dataset.uhel || 0);
  if (cil === (KAMP.vahyUhel ?? 0)) return;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const ram = sc.querySelector(".kp-vh-rameno");
    if (ram) ram.style.transform = `translateX(-50%) rotate(${cil}deg)`;
    sc.querySelectorAll(".kp-vh-miska").forEach((m, k) => { const [x, y] = kpVahyXY(k ? "r" : "l", cil); m.style.left = x + "%"; m.style.top = y + "%"; });
    if (cil) Zvuk.sfx("mince");
    KAMP.vahyUhel = cil;
  }));
}

// páčení: jazýček jezdí tam a zpět (trojúhelníková vlna 2,4 s); pozice se čte při stisku
function kpJazPoz() { const t = (performance.now() % 2400) / 2400; return Math.round((t < 0.5 ? t * 2 : 2 - t * 2) * 1000) / 10; }
function kpMiniPo(box, M) {
  cancelAnimationFrame(KAMP.anim || 0);
  if (M.typ === "vahy") return kpVahyAnim(box);
  if (M.typ !== "paceni") return;
  const krok = () => {
    const p = kpJazPoz();
    box.querySelectorAll(".kp-jaz:not(.klid)").forEach((j) => { j.style.left = p + "%"; });
    KAMP.anim = requestAnimationFrame(krok);
  };
  krok();
}

