/* 1.0-3-97 (vlákno C, Pavel 4. 12. 2026): Bratrstva – guildy jako v MMO.
   Obrazovka Bratrstvo (hostinec → Bratrstva, Majetek → Tvrz bratrstva): vývěska, založení, síň, bratři, pokladna,
   tvrz, činnosti, soupeření (diplomacie, svár, turnaj, vliv), kronika a správa. Všechny akce jdou přes op br_* (webapi.py). */
const BRS = { tab: "", D: null, timer: 0, navsteva: null };
const brC = (cs, en) => L([cs, en || cs]);
const brCas = (t) => { if (!t) return ""; const d = new Date(t * 1000); return d.toLocaleDateString("cs-CZ", { day: "numeric", month: "numeric" }) + " " + d.toLocaleTimeString("cs-CZ", { hour: "2-digit", minute: "2-digit" }); };
const brZa = (t) => { const s = Math.round(t - Date.now() / 1000); if (s <= 0) return brC("teď", "now"); const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h >= 24 ? `${Math.round(h / 24)} d` : h ? `${h} h ${m} min` : `${m} min`; };
const brPrapor = (b64, cls = "") => b64 ? `<img class="br-prapor ${cls}" alt="" src="data:image/png;base64,${b64}">` : `<span class="br-prapor ${cls} prazdny">🛡️</span>`;
const brProg = (ma, treba) => `<span class="br-prog"><i style="width:${Math.min(100, Math.round(100 * ma / Math.max(1, treba)))}%"></i></span>`;
const brSmi = (p) => !!(BRS.D && BRS.D.ja && BRS.D.ja.prava.includes(p));

VIEWS.bratrstvo = async (view) => {
  const zTvrze = S.arg === "tvrz";
  view.replaceChildren(h(`${sceneHead(zTvrze ? "bratrstvo/tvrz-" + Math.max(0, Math.min(5, ((S.me || {}).bratrstvo || {}).tvrz || 0)) : "mesto-hostinec",
      zTvrze ? brC("Tvrz bratrstva", "Brotherhood keep") : brC("Bratrstva", "Brotherhoods"),
      zTvrze ? brC("Pod Kaňkem, kousek za městem, roste vaše tvrz.", "Your keep grows below Kaňk.") : brC("Hostinský: „Na téhle vývěsce visí prapory všech bratrstev v kraji.“", "Innkeeper: \"Every brotherhood's banner hangs on this board.\""), true)}
    <div id="br"><div class="panel empty">…</div></div>
    <p><button class="btn" data-zpet>← ${esc(t("back"))}</button></p>`));
  mountLive(view);
  view.querySelector("[data-zpet]").onclick = () => go(zTvrze ? "mesto" : "misto/hostinec");   // 1.0-3-98 (E): tvrz je na mapě města (Sídlo bratrstva)
  if (S.arg && S.arg !== "tvrz") BRS.tab = S.arg; else if (zTvrze) BRS.tab = "tvrz";
  try { BRS.D = await call("br_stav", {}); } catch { return; }
  if (!BRS.tab || (!BRS.D.ja && !["vyveska", "pozvanky", "zalozit", "zakazky"].includes(BRS.tab))) BRS.tab = BRS.D.ja ? "sin" : (BRS.D.pozvanky.length ? "pozvanky" : "vyveska");
  brKresli();
  clearInterval(BRS.timer);
  BRS.timer = setInterval(async () => {   // chat síně se obnovuje, dokud je obrazovka otevřená
    if (S.tab !== "bratrstvo") { clearInterval(BRS.timer); return; }
    if (BRS.tab !== "sin" || !BRS.D || !BRS.D.ja || document.hidden) return;
    try { const r = await call("br_chat_cist", {}, true); if (r.chat && JSON.stringify(r.chat) !== JSON.stringify(BRS.D.chat)) { BRS.D.chat = r.chat; const box = $("#br-chat"); if (box) { box.innerHTML = brChatHtml(); box.scrollTop = box.scrollHeight; } } } catch { /* nic */ }
  }, 8000);
};

async function brAkce(op, data = {}, potvrdit = "") {
  if (potvrdit && !confirm(potvrdit)) return null;
  try {
    const r = await call(op, data);
    if (r.me) { S.me = r.me; setMe(r.me); }
    if (r.ja !== undefined) BRS.D = r;
    if (r.zprava) toast(r.zprava);
    if (typeof Zvuk !== "undefined") Zvuk.sfx(op === "br_vlozit" || op === "br_dodat" || op === "br_vyplatit" ? "mince" : "klik");
    if (r.mission_id) { go("vyprava"); return r; }
    if (BRS.D && !BRS.D.ja && !["vyveska", "pozvanky", "zalozit", "zakazky"].includes(BRS.tab)) BRS.tab = "vyveska";
    if (op === "br_zalozit" || (op === "br_pozvanka" && data.ano)) BRS.tab = "sin";
    brKresli();
    return r;
  } catch { return null; }
}

function brZalozky() {
  const D = BRS.D;
  if (!D.ja) return [["vyveska", brC("Vývěska", "Board")], ["pozvanky", brC("Pozvánky", "Invites") + (D.pozvanky.length ? ` (${D.pozvanky.length})` : "")],
    ["zalozit", brC("Založit", "Found")], ["zakazky", brC("Zakázky", "Orders")]];
  return [["sin", brC("Síň", "Hall")], ["bratri", brC("Bratři", "Members") + (D.zadosti.length ? ` (${D.zadosti.length})` : "")], ["pokladna", brC("Pokladna", "Treasury")],
    ["tvrz", brC("Tvrz", "Keep")], ["cinnosti", brC("Činnosti", "Activities")], ["soupeni", brC("Soupeření", "Rivalry") + (D.soupeni.listy.some((x) => x.stav === "ceka" && x.komu === D.b.id) ? " ✉️" : "")],
    ["kronika", brC("Kronika", "Chronicle")], ["vyveska", brC("Vývěska", "Board")], ["sprava", brC("Správa", "Manage")]];
}

function brKresli() {
  const box = $("#br"); if (!box || !BRS.D) return;
  const D = BRS.D, b = D.b;
  const hlava = b ? `<div class="br-hlava panel${b.ramecek ? " ram-" + b.ramecek : ""}">${brPrapor(D.prapor)}
      <div class="br-hl-t"><h3>${esc(b.jmeno)} <span class="br-zk">[${esc(b.zkratka)}]</span></h3>
        ${b.heslo ? `<p class="br-heslo">„${esc(b.heslo)}“</p>` : ""}
        <p class="small"><b>${esc(brC("Sláva", "Glory"))} ${b.uroven}. ${esc(brC("úrovně", "level"))}</b> · ${b.slava}${b.dalsi ? ` / ${b.dalsi}` : ""} ${b.dalsi ? brProg(b.slava - b.od_urovne, b.dalsi - b.od_urovne) : ""}</p>
        <p class="small muted">${esc(D.ja.hn)} · ${b.clenu}/${b.strop} ${esc(brC("bratří", "members"))} · ${esc(brC("pokladna", "treasury"))} ${b.pokladna} gr${b.stav === "zarodek" ? ` · <b class="br-zarodek">${esc(brC(`v zárodku – do ${brZa(b.lhuta)} potřebuje ${D.min_clenu} členy`, "unconfirmed"))}</b>` : ""}</p></div></div>` : "";
  const zal = brZalozky();
  const obsah = ({ vyveska: brVyveska, pozvanky: brPozvanky, zalozit: brZalozit, zakazky: brZakazky, sin: brSin, bratri: brBratri, pokladna: brPokladna,
    tvrz: brTvrz, cinnosti: brCinnosti, soupeni: brSoupeni, kronika: brKronika, sprava: brSprava }[BRS.tab] || brVyveska)();
  box.innerHTML = `${hlava}<div class="dk-zal br-zal">${zal.map(([k, n]) => `<button class="dk-zal-b${BRS.tab === k ? " on" : ""}" data-brtab="${k}">${esc(n)}</button>`).join("")}</div><div class="br-obsah">${obsah}</div>`;
  box.querySelectorAll("[data-brtab]").forEach((x) => x.onclick = () => { BRS.tab = x.dataset.brtab; brKresli(); });
  brDvurNavaz(box);   // 1.0-3-98 (E): dvůr dostavěné tvrze jako interakční obraz
  brNapoj(box);
  const ch = $("#br-chat"); if (ch) ch.scrollTop = ch.scrollHeight;
}

// jednotné napojení tlačítek: data-op="br_…" + data-* parametry, formuláře data-form="br_…"
function brNapoj(box) {
  box.querySelectorAll("[data-op]").forEach((el) => el.onclick = () => {
    const d = { ...el.dataset }; const op = d.op; delete d.op; const ask = d.ask || ""; delete d.ask;
    Object.keys(d).forEach((k) => { if (d[k] === "true") d[k] = true; else if (d[k] === "false") d[k] = false; });
    brAkce(op, d, ask);
  });
  box.querySelectorAll("form[data-form]").forEach((f) => f.onsubmit = (e) => {
    e.preventDefault();
    const d = {}; new FormData(f).forEach((v, k) => { if (d[k] !== undefined) d[k] = [].concat(d[k], v); else d[k] = v; });
    f.querySelectorAll("input[type=checkbox][name]").forEach((c) => { if (!c.dataset.multi) d[c.name] = c.checked; });
    Object.assign(d, { ...f.dataset }); delete d.form; const ask = d.ask || ""; delete d.ask;
    brAkce(f.dataset.form, d, ask);
  });
  box.querySelectorAll("[data-navsteva]").forEach((el) => el.onclick = () => brNavsteva(el.dataset.navsteva));
  box.querySelectorAll("[data-go]").forEach((el) => el.onclick = () => go(el.dataset.go));
  const nav = box.querySelector("[data-navrh]");
  if (nav) nav.onclick = async () => {
    try { const r = await call("br_navrh", {}); const sel = $("#br-navrhy");
      if (sel) { sel.innerHTML = r.navrhy.map((x) => `<button type="button" class="btn small" data-jm="${esc(x.jmeno)}" data-zk="${esc(x.zkratka)}">${esc(x.jmeno)} [${esc(x.zkratka)}]</button>`).join("");
        sel.querySelectorAll("[data-jm]").forEach((x) => x.onclick = () => { $("#br-jm").value = x.dataset.jm; $("#br-zk").value = x.dataset.zk; }); } } catch { /* nic */ }
  };
}

async function brNavsteva(bid) {
  let r; try { r = (await call("br_navsteva", { bid })).navsteva; } catch { return; }
  r.prapor = r.prapor || "";
  const o = document.createElement("div"); o.className = "vmodal br-navsteva";
  o.innerHTML = `<div class="panel">${brPrapor(r.prapor)}<h3>${esc(r.jmeno)} [${esc(r.zkratka)}]</h3>${r.heslo ? `<p class="br-heslo">„${esc(r.heslo)}“</p>` : ""}
    <p class="small">${esc(brC("Sláva", "Glory"))} ${r.uroven}. ${esc(brC("úrovně", "level"))} · ${r.clenu} ${esc(brC("bratří", "members"))} · ${esc(brC("hejtman", "captain"))} ${esc(r.hejtman)}</p>
    <p><b>${esc(brC("Tvrz", "Keep"))}:</b> ${r.stupen ? esc(r.stupen_n) : esc(brC("zatím jen sen o pozemku", "not yet built"))}${r.pristavky.length ? " · " + esc(r.pristavky.join(", ")) : ""}</p>
    ${r.trofeje.length ? `<h4>${esc(brC("Síň trofejí", "Trophy hall"))}</h4><ul class="br-trofeje">${r.trofeje.map((x) => `<li>🏆 ${esc(x.n)}</li>`).join("")}</ul>` : ""}
    <h4>${esc(brC("Z kroniky", "From the chronicle"))}</h4><ul class="br-kron">${r.kronika.map((k) => `<li><small>${esc(brCas(k.t))}</small> ${esc(k.text)}</li>`).join("")}</ul>
    <p class="muted small">${esc(brC(`Tvrz navštívilo už ${r.navstevy}×.`, `Visited ${r.navstevy}×.`))}</p>
    ${S.me && S.me.origin === "lapka" && r.stupen ? `<button class="btn" data-lapka="${esc(r.id)}">🌑 ${esc(brC("Vykrást truhly tvrze", "Rob the chests"))}</button> ` : ""}<button class="btn" data-zavrit>${esc(brC("Zavřít", "Close"))}</button></div>`;
  o.onclick = (e) => { if (e.target.dataset.lapka) { o.remove(); go("loupez/brtvrz:" + e.target.dataset.lapka); return; }
    if (e.target === o || e.target.dataset.zavrit !== undefined) o.remove(); };
  document.body.appendChild(o);
}

// ------------------------------------------------------------------ bez bratrstva
function brVyveska() {
  const D = BRS.D, V = D.verejne || {};
  const tur = V.turnaj || {};
  const karty = D.seznam.map((x) => `<div class="br-karta${x.stav === "uznane" ? "" : " zarodek"}${x.ramecek ? " ram-" + x.ramecek : ""}">${brPrapor((D.prapory || {})[x.id], "maly")}
      <div><b>${esc(x.jmeno)}</b> <span class="br-zk">[${esc(x.zkratka)}]</span>${x.stav === "uznane" ? "" : ` <span class="tag">${esc(brC("v zárodku", "forming"))}</span>`}
        <p class="small muted">${esc(brC("Sláva", "Glory"))} ${x.uroven} · ${x.clenu}/${x.strop} · ${esc(x.zamereni)} · ${esc(brC("hejtman", "captain"))} ${esc(x.hejtman)}${x.nabor.min > 1 ? ` · ${esc(brC("od úr.", "lvl"))} ${x.nabor.min}` : ""}</p>
        ${x.nabor.popis ? `<p class="small">${esc(x.nabor.popis)}</p>` : x.heslo ? `<p class="small br-heslo">„${esc(x.heslo)}“</p>` : ""}
        <div class="br-akce"><button class="btn small" data-navsteva="${esc(x.id)}">${esc(brC("Navštívit tvrz", "Visit"))}</button>
          ${!D.ja && x.nabor.otevreno && !x.zadano && !x.pozvan ? `<button class="btn small primary" data-op="br_zadost" data-bid="${esc(x.id)}">${esc(brC("Požádat o přijetí", "Ask to join"))}</button>` : ""}
          ${x.zadano ? `<em class="small">${esc(brC("žádost čeká", "request pending"))}</em>` : ""}${!x.nabor.otevreno ? `<em class="small">${esc(brC("nábor zavřený", "closed"))}</em>` : ""}
          ${S.me && S.me.admin && x.nahlaseno ? `<button class="btn small" data-op="br_admin_jmeno" data-bid="${esc(x.id)}" data-ask="${esc(brC("Vynutit nové jméno?", "Force rename?"))}">⚠️ ${x.nahlaseno}× ${esc(brC("nahlášeno – vynutit přejmenování", "reported"))}</button>` : ""}
          ${D.ja && D.b && x.id !== D.b.id ? "" : ""}${x.id !== (D.b || {}).id ? `<button class="btn small" data-op="br_nahlasit" data-bid="${esc(x.id)}" data-ask="${esc(brC("Nahlásit jméno tohoto bratrstva správci jako nevhodné?", "Report name?"))}">${esc(brC("Nahlásit jméno", "Report"))}</button>` : ""}</div></div></div>`).join("");
  const vliv = Object.entries(V.vliv || {});
  return `${D.odchod_do ? `<div class="panel notice">${esc(brC(`Do jiného bratrstva můžeš vstoupit za ${brZa(D.odchod_do)}.`, "Cooldown."))}</div>` : ""}
    ${tur.kdy ? `<div class="panel br-tur-info">🎪 <b>${esc(brC("Turnaj bratrstev", "Tournament"))}</b> ${esc(brCas(tur.kdy))}${tur.ucastnici && tur.ucastnici.length ? ` · ${esc(brC("přihlášeni", "entered"))}: ${esc(tur.ucastnici.map((x) => x.zkratka).join(", "))}` : ""}${tur.vitez ? ` · ${esc(brC("korouhev vítězů drží", "holder"))} <b>${esc(tur.vitez)}</b>` : ""}
      ${tur.stav === "prihlasky" && tur.ucastnici && tur.ucastnici.length >= 2 ? brSazkaForm(tur.ucastnici) : ""}</div>` : ""}
    ${vliv.length ? `<div class="panel"><b>🚩 ${esc(brC("Oblasti v kraji drží", "Held regions"))}:</b> ${vliv.map(([, x]) => `${esc(x.jmeno)} [${esc(x.zkratka)}]`).join(" · ")}</div>` : ""}
    ${karty || `<div class="panel empty">${esc(brC("Zatím žádné bratrstvo. Buď první – založ ho!", "No brotherhoods yet."))}</div>`}`;
}

function brSazkaForm(ucastnici) {
  return `<form class="br-radek" data-form="br_sazka"><select name="bid">${ucastnici.map((x) => `<option value="${esc(x.id)}">${esc(x.jmeno)} [${esc(x.zkratka)}]</option>`).join("")}</select>
    <input name="gr" type="number" min="5" max="200" value="20"><button class="btn small">${esc(brC("Vsadit", "Bet"))}</button></form>`;
}

function brPozvanky() {
  const P = BRS.D.pozvanky;
  if (!P.length) return `<div class="panel empty">${esc(brC("Žádná pozvánka. Bratrstva tě můžou pozvat, nebo sám požádej na vývěsce.", "No invites."))}</div>`;
  return P.map((p) => `<div class="panel br-radek">🛡️ <b>${esc(p.jmeno)} [${esc(p.zkratka)}]</b> ${esc(brC("tě zve mezi sebe.", "invites you."))}
    <button class="btn small primary" data-op="br_pozvanka" data-bid="${esc(p.bid)}" data-ano="true">${esc(brC("Přijmout", "Accept"))}</button>
    <button class="btn small" data-op="br_pozvanka" data-bid="${esc(p.bid)}" data-ano="false">${esc(brC("Odmítnout", "Decline"))}</button></div>`).join("");
}

function brZalozit() {
  const D = BRS.D;
  if (D.ja) return `<div class="panel">${esc(brC("Už jsi v bratrstvu.", "Already a member."))}</div>`;
  return `<div class="panel br-zal-form"><h3>${esc(brC("Zakládací list", "Founding charter"))}</h3>
    <p class="small">${esc(brC(`Písař zapíše bratrstvo za ${D.cena} gr. Do tří dnů musí mít aspoň ${D.min_clenu} členy (pozvi dva další), jinak list propadne a písař vrátí 400 gr. Každý další člen stojí ${D.za_clena} gr (platí pokladna, nebo ten, kdo ho přijme). Bratrstvo zakládá postava od ${D.od_urovne}. úrovně.`, "Founding costs."))}</p>
    ${D.muze_zalozit.length ? D.muze_zalozit.map((x) => `<p class="upozorneni ne">${esc(x)}</p>`).join("") : ""}
    <form data-form="br_zalozit" class="br-form"><label>${esc(brC("Jméno (3–28 písmen)", "Name"))}<input id="br-jm" name="jmeno" maxlength="28" required></label>
      <label>${esc(brC("Zkratka (2–4 velká písmena)", "Tag"))}<input id="br-zk" name="zkratka" maxlength="4" required style="text-transform:uppercase"></label>
      <label>${esc(brC("Heslo bratrstva (nepovinné)", "Motto"))}<input name="heslo" maxlength="60"></label>
      <p><button type="button" class="btn small" data-navrh>🎲 ${esc(brC("Navrhni jméno", "Suggest"))}</button></p><div id="br-navrhy" class="br-navrhy"></div>
      <p class="muted small">${esc(brC("Prapor bratrstva namaluješ hned po založení (Správa → Prapor). Když máš vlastní erb, převezme se.", "Banner after founding."))}</p>
      <button class="btn primary big"${D.muze_zalozit.length ? " disabled" : ""}>${esc(brC(`Zapečetit zakládací list · ${D.cena} gr`, "Seal"))}</button></form></div>`;
}

function brZakazky() {
  const Z = BRS.D.zakazky;
  if (!Z.length) return `<div class="panel empty">${esc(brC("Žádné zakázky na výrobu nevisí.", "No orders."))}</div>`;
  return `<p class="muted small">${esc(brC("Bratrstva tu shání výrobky a suroviny. Dodáš z batohu, odměnu dostaneš hned za každý kus.", "Deliver from your bag."))}</p>` + Z.map((z) => `<div class="panel br-zak">
    <b>${esc(z.vec)}</b> · ${z.dodano}/${z.kusu} ${brProg(z.dodano, z.kusu)} · <b>${z.za_kus} gr/ks</b> <span class="muted small">(${esc(z.bratrstvo)} [${esc(z.zkratka)}] · ${esc(brC("do", "until"))} ${esc(brZa(z.do))}${z.verejna ? "" : " · " + esc(brC("jen pro bratry", "members only"))})</span>
    <form class="br-radek" data-form="br_dodat" data-id="${esc(z.id)}"><input name="kusu" type="number" min="1" max="${z.kusu - z.dodano}" value="${Math.min(((S.me && S.me.inventory) || {})[z.vec] || 1, z.kusu - z.dodano)}"><button class="btn small primary">${esc(brC("Dodat", "Deliver"))}</button></form></div>`).join("");
}

// ------------------------------------------------------------------ síň
function brChatHtml() {
  const C = BRS.D.chat || [];
  if (!C.length) return `<li class="muted">${esc(brC("V síni je ticho. Řekni něco bratřím…", "Quiet hall."))}</li>`;
  const jm = Object.fromEntries((BRS.D.clenove || []).map((c) => [c.id, c]));
  return C.map((m) => { const c = jm[m.u] || {}; return `<li${m.u === BRS.D.ja.id ? ' class="ja"' : ""}><small>${esc(brCas(m.t))}</small> <b>${esc(m.jm)}</b>${c.prezdivka ? ` <i>„${esc(c.prezdivka)}“</i>` : ""}${c.titul ? ` <span class="br-titul">${esc(c.titul)}</span>` : ""}: ${esc(m.text)}</li>`; }).join("");
}

function brSin() {
  const D = BRS.D, b = D.b, sv = b.svolani && b.svolani.t + 3600 > Date.now() / 1000 ? b.svolani : null;
  return `${b.motd || brSmi("slovo") ? `<div class="panel br-motd"><h4>📜 ${esc(brC("Slovo hejtmana", "Captain's word"))}</h4>${b.motd ? `<p>${esc(b.motd)}</p><p class="muted small">— ${esc(b.motd_kdo || "")}, ${esc(brCas(b.motd_t))}</p>` : `<p class="muted">${esc(brC("Zatím nic.", "Nothing yet."))}</p>`}
      ${brSmi("slovo") ? `<form data-form="br_slovo" class="br-radek"><input name="text" maxlength="300" placeholder="${esc(brC("Nové slovo hejtmana…", "New message…"))}"><button class="btn small">${esc(brC("Vyvěsit", "Post"))}</button></form>` : ""}</div>` : ""}
    ${sv ? `<div class="panel notice">📯 ${esc(brC("Bratrstvo je svoláno", "Called to arms"))}${sv.kam ? ": " + esc(sv.kam) : ""} (${esc(brCas(sv.t))})${sv.lobby ? ` <button class="btn small primary" data-op="br_vyprava_pridat" data-id="${esc(sv.lobby)}">${esc(brC("Přidat se k výpravě", "Join"))}</button>` : ""}</div>` : ""}
    <div class="panel br-chat-p"><ul id="br-chat" class="br-chat">${brChatHtml()}</ul>
      <form data-form="br_chat" class="br-radek" id="br-chat-f"><input name="text" maxlength="300" autocomplete="off" placeholder="${esc(brC("Napiš bratřím…", "Say something…"))}"><button class="btn small primary">${esc(brC("Poslat", "Send"))}</button></form></div>
    ${b.uroven >= 2 && brSmi("svolat") ? `<form data-form="br_svolat" class="panel br-radek"><input name="kam" maxlength="80" placeholder="${esc(brC("Kam a proč (nepovinné)", "Where (optional)"))}"><button class="btn">📯 ${esc(brC("Svolat bratrstvo", "Call the brotherhood"))}</button></form>` : ""}
    <details class="panel"><summary>⭐ ${esc(brC("Výsady podle slávy", "Privileges"))}</summary><ul class="br-vysady">${b.vysady.map((v) => `<li class="${v.ok ? "ok" : "ne"}"><b>${v.u}.</b> ${esc(v.t)}</li>`).join("")}</ul></details>`;
}

// ------------------------------------------------------------------ bratři
function brBratri() {
  const D = BRS.D, H = D.b.hodnosti, ja = D.ja;
  const radky = D.clenove.map((c) => {
    const nizsi = !c.ja && c.h > ja.h;
    const akce = [];
    if (nizsi && brSmi("povysovat")) akce.push(`<select data-hodnost="${esc(c.id)}">${H.map((x, i) => i > ja.h ? `<option value="${i}"${i === c.h ? " selected" : ""}>${esc(x.n)}</option>` : "").join("")}</select>`);
    if (nizsi && brSmi("vylucovat")) akce.push(`<button class="btn small" data-op="br_vyloucit" data-koho="${esc(c.id)}" data-ask="${esc(brC(`Vyloučit ${c.jm} z bratrstva?`, "Expel?"))}">${esc(brC("Vyloučit", "Expel"))}</button>`);
    if (ja.hejtman && !c.ja) akce.push(`<button class="btn small" data-op="br_predat" data-komu="${esc(c.id)}" data-ask="${esc(brC(`Předat vedení bratrstva hráči ${c.jm}? Ty budeš setníkem.`, "Hand over?"))}">${esc(brC("Předat vedení", "Hand over"))}</button>`);
    if (ja.hejtman) akce.push(`<button class="btn small" data-prezdivka="${esc(c.id)}">${esc(brC("Přezdívka", "Nickname"))}</button>`);
    if (c.pozn !== undefined && !c.ja) akce.push(`<button class="btn small" data-pozn="${esc(c.id)}" title="${esc(c.pozn || "")}">${esc(brC("Poznámka", "Note"))}${c.pozn ? " ✎" : ""}</button>`);
    return `<div class="br-clen${c.ja ? " ja" : ""}"><div><b>${esc(c.jm)}</b>${c.prezdivka ? ` <i>„${esc(c.prezdivka)}“</i>` : ""}${c.titul ? ` <span class="br-titul">${esc(c.titul)}</span>` : ""}
      <p class="small muted">${esc(c.hn)} · ${esc(brC("úr.", "lvl"))} ${c.lvl} · <span class="br-kde ${c.online ? "on" : ""}">${esc(c.kde)}</span> · ${esc(brC("zásluhy", "merit"))} ${c.zasl}${c.pozn ? ` · <i>${esc(c.pozn)}</i>` : ""}</p></div><div class="br-akce">${akce.join("")}</div></div>`;
  }).join("");
  const zad = D.zadosti.length ? `<div class="panel"><h4>${esc(brC("Žádosti o přijetí", "Requests"))}</h4>${D.zadosti.map((z) => `<div class="br-radek"><b>${esc(z.jm)}</b> (${esc(brC("úr.", "lvl"))} ${z.lvl})${z.text ? ` – <i>${esc(z.text)}</i>` : ""}
      <button class="btn small primary" data-op="br_zadost_vyridit" data-komu="${esc(z.id)}" data-ano="true" data-ask="${esc(brC(`Přijmout? Zápis stojí ${D.za_clena} gr (pokladna, nebo tvůj měšec).`, "Accept?"))}">${esc(brC("Přijmout", "Accept"))}</button>
      <button class="btn small" data-op="br_zadost_vyridit" data-komu="${esc(z.id)}" data-ano="false">${esc(brC("Odmítnout", "Decline"))}</button></div>`).join("")}</div>` : "";
  const poz = brSmi("zvat") ? `<form class="panel br-radek" data-form="br_pozvat"><label>${esc(brC("Pozvat hráče", "Invite"))} <input name="komu" list="br-hraci" placeholder="${esc(brC("jméno postavy", "character name"))}"></label>
      <datalist id="br-hraci">${D.pozvat_kdo.map((x) => `<option value="${esc(x.jm)}">${esc(brC("úr.", "lvl"))} ${x.lvl}</option>`).join("")}</datalist><button class="btn small primary">${esc(brC("Pozvat", "Invite"))}</button>
      ${D.pozvani.length ? `<span class="small muted">${esc(brC("Pozváni", "Invited"))}: ${esc(D.pozvani.map((x) => x.jm).join(", "))}</span>` : ""}</form>` : "";
  setTimeout(() => {
    document.querySelectorAll("[data-hodnost]").forEach((s) => s.onchange = () => brAkce("br_hodnost", { koho: s.dataset.hodnost, h: +s.value }));
    document.querySelectorAll("[data-prezdivka]").forEach((x) => x.onclick = () => { const v = prompt(brC("Přezdívka uvnitř bratrstva (prázdné = žádná):", "Nickname:"), ""); if (v !== null) brAkce("br_prezdivka", { koho: x.dataset.prezdivka, text: v }); });
    document.querySelectorAll("[data-pozn]").forEach((x) => x.onclick = () => { const v = prompt(brC("Poznámka setníků (vidí jen hodnosti s právem povyšovat):", "Officer note:"), x.title || ""); if (v !== null) brAkce("br_poznamka", { koho: x.dataset.pozn, text: v }); });
  });
  return `${zad}${poz}<div class="panel br-seznam">${radky}</div>`;
}

// ------------------------------------------------------------------ pokladna a ekonomika
function brPokladna() {
  const D = BRS.D, b = D.b, ja = D.ja, volno = b.pokladna - b.blokace;
  const limit = ja.zbyva_gr === null ? brC("bez limitu", "no limit") : `${ja.zbyva_gr} gr ${brC("dnes", "today")}`;
  return `<div class="panel br-pokl"><h3>🏦 ${b.pokladna} gr</h3><p class="small muted">${esc(brC("Pokladna je účet ve směnárně v Kutné Hoře – vkládat a vybírat jde jen tam. Při vykradení směnárny přijde o podíl jako každý účet.", "The treasury is an account at the Kutná Hora exchange."))}</p><p class="small muted">${esc(brC(`volné ${volno} gr · drží zakázky ${b.blokace} gr · desátek ${b.desatek} %`, "free / reserved / tithe"))}</p>
      <div class="br-dva">${brSmi("vklad") ? `<form class="br-radek" data-form="br_vlozit"><input name="gr" type="number" min="1" placeholder="gr"><button class="btn small primary">${esc(brC("Vložit", "Deposit"))}</button></form>` : ""}
      ${brSmi("vyber") || ja.hejtman ? `<form class="br-radek" data-form="br_vybrat"><input name="gr" type="number" min="1" placeholder="gr"><button class="btn small">${esc(brC("Vybrat", "Withdraw"))}</button> <small class="muted">${esc(limit)}</small></form>` : ""}</div></div>
    ${brSmi("pokladna") ? `<div class="panel"><h4>${esc(brC("Správa pokladny", "Treasury management"))}</h4>
      <form class="br-radek" data-form="br_desatek"><label>${esc(brC("Desátek z grošů z výprav", "Tithe"))} <select name="procent">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((p) => `<option value="${p}"${p === b.desatek ? " selected" : ""}>${p} %</option>`).join("")}</select></label><button class="btn small">${esc(brC("Nastavit", "Set"))}</button></form>
      <form class="br-radek" data-form="br_vyplatit"><select name="komu">${D.clenove.map((c) => `<option value="${esc(c.id)}">${esc(c.jm)}</option>`).join("")}</select><input name="gr" type="number" min="1" placeholder="gr"><input name="proc" maxlength="80" placeholder="${esc(brC("za co", "for"))}"><button class="btn small">${esc(brC("Vyplatit", "Pay"))}</button></form></div>
    <div class="panel"><h4>🔨 ${esc(brC("Vypsat zakázku na výrobu", "New production order"))}</h4><p class="small muted">${esc(brC("Odměna se hned zablokuje v pokladně. Dodávat se dá po částech, věci jdou do skladu tvrze (bez truhel hejtmanovi do zásilek). Zakázka platí 7 dní.", "Reward is reserved."))}</p>
      <form class="br-radek" data-form="br_zakazka"><input name="vec" placeholder="${esc(brC("věc, např. Šíp", "item"))}" required><input name="kusu" type="number" min="1" max="200" placeholder="${esc(brC("kusů", "qty"))}" required><input name="odmena" type="number" min="1" placeholder="${esc(brC("odměna celkem gr", "total reward"))}" required>
        <label class="small"><input type="checkbox" name="verejna" checked> ${esc(brC("pro všechny hráče", "public"))}</label><button class="btn small primary">${esc(brC("Vypsat", "Post"))}</button></form></div>` : ""}
    <div class="panel"><h4>${esc(brC("Zakázky bratrstva", "Our orders"))}</h4>${D.zakazky_vyroba.length ? D.zakazky_vyroba.map((z) => `<div class="br-radek"><b>${esc(z.vec)}</b> ${z.dodano}/${z.kusu} ${brProg(z.dodano, z.kusu)} · ${z.odmena} gr · <span class="tag">${esc({ otevrena: brC("otevřená", "open"), splnena: brC("splněná", "done"), zrusena: brC("zrušená", "cancelled"), propadla: brC("propadlá", "expired") }[z.stav] || z.stav)}</span>
        ${z.stav === "otevrena" ? `<form class="br-radek" data-form="br_dodat" data-id="${esc(z.id)}"><input name="kusu" type="number" min="1" max="${z.kusu - z.dodano}" value="1"><button class="btn small">${esc(brC("Dodat", "Deliver"))}</button></form>${brSmi("pokladna") ? `<button class="btn small" data-op="br_zakazka_zrusit" data-id="${esc(z.id)}" data-ask="${esc(brC("Zrušit zakázku a uvolnit groše?", "Cancel?"))}">${esc(brC("Zrušit", "Cancel"))}</button>` : ""}` : ""}</div>`).join("") : `<p class="muted">${esc(brC("Zatím žádné.", "None yet."))}</p>`}</div>
    ${D.ucty.length ? `<details class="panel"><summary>📒 ${esc(brC("Kniha účtů", "Ledger"))}</summary><table class="br-ucty">${D.ucty.map((u) => `<tr><td><small>${esc(brCas(u.t))}</small></td><td class="${u.c > 0 ? "plus" : u.c < 0 ? "minus" : ""}">${u.c > 0 ? "+" : ""}${u.c || ""}</td><td>${esc(u.text)}</td><td class="muted small">${u.z} gr</td></tr>`).join("")}</table></details>` : ""}`;
}

// ------------------------------------------------------------------ tvrz
function brPotreba(P, attrs, mam) {
  return P.map((p) => `<div class="br-pot"><span>${esc(p.n)}</span> <b>${p.ma}/${p.treba}</b> ${brProg(p.ma, p.treba)}
    ${p.ma < p.treba ? `<form class="br-radek" data-form="br_tvrz" data-co="${esc(p.co)}" ${attrs}><input name="kolik" type="number" min="1" max="${p.treba - p.ma}" value="${Math.max(1, Math.min(p.treba - p.ma, p.co === "gr" ? 50 : (mam[p.co] || 1)))}"><button class="btn small">${esc(brC("Přispět", "Contribute"))}</button>${p.co !== "gr" ? `<small class="muted">${esc(brC("máš", "you have"))} ${mam[p.co] || 0}</small>` : ""}</form>` : "✔"}</div>`).join("");
}

// 1.0-3-98 (vlákno E, Pavel): dostavěná tvrz = přirozený obraz dvora; po najetí obrys a jmenovka, klik otevře přístavek níže
const BR_DVUR = [
  ["sin", "Síň bratrstva", 0, 0, 41.406, 46.973, ""], ["trofeje", "Síň trofejí", 18.945, 23.145, 11.523, 32.422, "trofeje"],
  ["truhly", "Truhly", 0, 25.977, 19.01, 47.363, "truhla"], ["bratri", "Bratři", 19.531, 44.629, 20.247, 30.859, ""],
  ["kovarna", "Kovárna", 38.346, 28.613, 17.969, 28.516, "kovarna"], ["kaple", "Kaple", 54.102, 14.648, 16.471, 32.715, "kaple"],
  ["vez", "Věž s korouhví", 65.495, 1.074, 18.49, 28.809, ""], ["cviciste", "Cvičiště", 49.544, 44.141, 37.891, 27.344, "cviciste"],
  ["stal", "Stáj s povozem", 70.117, 28.711, 20.703, 24.023, "stal"], ["straz", "Stráž u brány", 86.003, 38.574, 10.938, 51.367, "straz"]];
function brDvur(T) {
  const ma = Object.fromEntries(T.pristavky.map((p) => [p.k, p.ma]));
  return `<div class="br-dvur msc-ram" style="position:relative;aspect-ratio:3/2;width:100%;overflow:hidden;border-radius:6px">
    <img class="msc-poz" alt="" src="${IMG_BASE}scena/tvrz/obraz-5${innerWidth <= 760 ? "-m" : ""}.webp" style="position:absolute;inset:0;width:100%;height:100%">
    ${BR_DVUR.map(([id, n, x, y, w, h, pk], i) => `<img class="msc-vr${pk && !ma[pk] ? " br-nema" : ""}" data-i="${i}" crossorigin="anonymous" alt="" src="${IMG_BASE}scena/tvrz/${id}${innerWidth <= 760 ? "-m" : ""}.webp" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%">`).join("")}
    <span class="msc-jm br-dvur-jm" style="display:none"></span></div>`;
}
function brDvurNavaz(box) {
  const ram = box.querySelector(".br-dvur"); if (!ram) return;
  const body = BR_DVUR.map(([id, n, x, y, w, h, pk], i) => ({ i, x, y, w, h, n, pk }));
  ram.querySelectorAll(".msc-vr").forEach((im) => { const b = body[+im.dataset.i];
    const nacti = () => { try { const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0); b.alfa = x.getImageData(0, 0, c.width, c.height); } catch { /* bez průhlednosti */ } };
    if (im.complete && im.naturalWidth) nacti(); else im.onload = nacti; });
  const jm = ram.querySelector(".br-dvur-jm"); let naj = -1;
  const stav = (k) => { ram.querySelectorAll(".msc-vr").forEach((im) => im.classList.toggle("h", +im.dataset.i === k));
    jm.classList.toggle("v", k >= 0); if (k < 0) { jm.style.display = "none"; return; } const b = body[k];
    jm.textContent = b.n; Object.assign(jm.style, { display: "", position: "absolute", left: (b.x + b.w / 2) + "%", top: Math.max(2, b.y) + "%", transform: "translateX(-50%)" }); };
  ram.onpointermove = (ev) => { if (ev.pointerType !== "mouse") return; const k = mscKdo(ram, body, ev); if (k !== naj) { naj = k; stav(k); ram.style.cursor = k >= 0 ? "var(--k-klik)" : ""; } };
  ram.onpointerleave = () => { naj = -1; stav(-1); };
  ram.onclick = (ev) => { const k = mscKdo(ram, body, ev); if (k < 0) return; stav(k); const pk = body[k].pk;
    const cil = pk ? box.querySelector(`details[data-pk="${pk}"]`) : box.querySelector(".br-kroky");
    if (cil) { if (cil.tagName === "DETAILS") cil.open = true; cil.scrollIntoView({ behavior: "smooth", block: "center" }); } };
  // 1.0-3-100 (Pavel): bez úvodního zvýraznění všech zón
  if (typeof mscEfekty === "function") mscEfekty(ram, [["ohen", 45, 46, 3], ["jiskry", 45, 47], ["kour", 28, 6, .8], ["kour", 44, 36, .6], ["prach", 40, 40, 90, 80]]);
}
function brTvrz() {
  const T = BRS.D.tvrz;
  // 1.0-3-98 (Pavel): nejdřív hejtman koupí pozemek (bez výsady), stavba dál až s výsadou „tvrz“
  if (T.stupen < 1) return `<div class="panel">${IMG("bratrstvo/tvrz-0")}<p>${esc(brC(`Pod Kaňkem, kousek za městem, je volný kus země pro tvrz bratrstva. Pozemek stojí ${T.pozemek_cena} gr a kupuje ho hejtman (z měšce, jinak z pokladny).`, "A free plot below Kaňk."))}</p>
    ${T.pozemek_lze ? `<p><button class="btn" data-op="br_pozemek" data-ask="${esc(brC(`Koupit pozemek za ${T.pozemek_cena} gr?`, "Buy the plot?"))}">${esc(brC(`Koupit pozemek (${T.pozemek_cena} gr)`, "Buy the plot"))}</button></p>` : `<p class="muted small">${esc(brC("Pozemek koupí hejtman, až bude bratrstvo mít aspoň tři členy.", "The leader buys the plot."))}</p>`}</div>`;
  if (!T.odemceno) return `<div class="panel">${IMG("bratrstvo/tvrz-1")}<p>${esc(brC(`Pozemek je váš. Stavbu tvrze bratrstvo odemkne na ${T.od_urovne}. úrovni slávy. Sláva roste z výprav bratří, honů, zakázek a turnajů.`, "Locked."))}</p></div>`;
  const kroky = T.stupne.map((s) => `<li class="${s.hotovo ? "ok" : ""}">${s.hotovo ? "✔" : "○"} ${esc(s.n)}</li>`).join("");
  const dalsi = T.dalsi ? `<div class="panel"><h4>🏗️ ${esc(brC("Staví se", "Building"))}: ${esc(T.dalsi.n)}</h4><p class="small">${esc(T.dalsi.popis)}</p>${brPotreba(T.dalsi.potreba, "", T.mam)}
      <p class="muted small">${esc(brC("Groše jdou z tvého měšce (kdo má právo stavět, může platit i z pokladny). Suroviny z batohu, nebo ze skladu.", "Coins from your purse."))}</p></div>` : `<div class="panel">🏰 ${esc(brC("Tvrz je dostavěná!", "The keep is complete!"))}</div>`;
  const pr = T.pristavky.map((p) => `<details data-pk="${esc(p.k)}" class="panel br-prist${p.ma ? " stoji" : ""}"${p.lze && !p.ma ? " open" : ""}><summary><b>${esc(p.n)}</b>${p.ma ? ` ✔${p.max > 1 ? " " + p.ma + "/" + p.max : ""}` : ""} <span class="small muted">${esc(p.popis)}</span></summary>
      ${p.lze ? brPotreba(p.potreba, `data-pristavek="${esc(p.k)}"`, T.mam) : p.ma >= p.max ? "" : `<p class="muted small">${esc(brC(`Až po stupni ${T.stupne[p.stupen - 1].n.toLowerCase()}.`, "Later."))}</p>`}</details>`).join("");
  const sklad = T.mist ? `<div class="panel"><h4>📦 ${esc(brC("Sklad v truhlách", "Chests"))} (${T.obsazeno}/${T.mist})</h4>
      <p class="small muted">${esc(brC("Do truhel v tvrzi se nosí osobně (tvrz stojí u Kutné Hory). Truhly může vykrást lapka a vyplenit nepřítel.", "Carried in person; can be robbed."))}</p>
      <div class="br-radek"><span>💰 ${esc(brC("Groše v truhle", "Coins in the chest"))}: <b>${T.truhla_gr || 0} gr</b></span>
        ${brSmi("vklad") ? `<form class="br-radek" data-form="br_truhla_vlozit"><input name="gr" type="number" min="1" placeholder="gr"><button class="btn small">${esc(brC("Uložit", "Store"))}</button></form>` : ""}
        <form class="br-radek" data-form="br_truhla_vzit"><input name="gr" type="number" min="1" placeholder="gr"><button class="btn small">${esc(brC("Vzít", "Take"))}</button></form></div>
      ${T.sklad.length ? T.sklad.map((x) => `<div class="br-radek"><span>${esc(x.n)} ×${x.q}</span><form class="br-radek" data-form="br_sklad_vzit" data-vec="${esc(x.n)}"><input name="kusu" type="number" min="1" max="${x.q}" value="1"><button class="btn small">${esc(brC("Vzít", "Take"))}</button></form></div>`).join("") : `<p class="muted">${esc(brC("Truhly jsou prázdné.", "Empty."))}</p>`}
      ${brSmi("vklad") && T.batoh.length ? `<form class="br-radek" data-form="br_sklad_vlozit"><select name="vec">${T.batoh.map((x) => `<option value="${esc(x.n)}">${esc(x.n)} ×${x.q}</option>`).join("")}</select><input name="kusu" type="number" min="1" value="1"><button class="btn small primary">${esc(brC("Uložit do truhly", "Store"))}</button></form>` : ""}</div>` : "";
  return `<div class="panel br-tvrz-obr">${T.stupen >= 5 ? brDvur(T) : IMG("bratrstvo/tvrz-" + Math.min(5, T.stupen))}<ul class="br-kroky">${kroky}</ul>
      <p class="small muted">${esc(brC(`Týdenní údržba ${T.udrzba} gr z pokladny (v pondělí).`, "Weekly upkeep."))}${T.neplaceno ? ` <b class="br-zarodek">${esc(brC("Nezaplaceno – přístavky nefungují.", "Unpaid."))}</b>${brSmi("tvrz") ? ` <button class="btn small" data-op="br_udrzba">${esc(brC("Doplatit", "Pay"))}</button>` : ""}` : ""}</p></div>
    ${dalsi}${sklad}<h4>${esc(brC("Přístavky", "Annexes"))}</h4>${pr}
    ${T.trofeje.length ? `<div class="panel"><h4>🏆 ${esc(brC("Síň trofejí", "Trophies"))}</h4><ul class="br-trofeje">${T.trofeje.map((x) => `<li>${esc(x.n)} <small class="muted">${esc(brCas(x.t))}</small></li>`).join("")}</ul></div>` : ""}`;
}

// ------------------------------------------------------------------ činnosti
function brCinnosti() {
  const A = BRS.D.akce, D = BRS.D;
  const H = A.hon, HO = A.hostina, V = A.vyprava;
  const hon = !H.odemceno ? `<p class="muted">${esc(brC(`Hon odemkne ${H.od}. úroveň slávy.`, "Locked."))}</p>`
    : H.aktivni ? `<p>🌲 <b>${esc(brC("Hon na", "Hunt"))} ${esc(H.aktivni.zver)}</b> · ${esc(brC("svolal", "by"))} ${esc(H.aktivni.kdo)} · ${esc(brC("rozejde se za", "ends in"))} ${esc(brZa(H.aktivni.do))}</p>
        <ul>${H.aktivni.ucastnici.map((u) => `<li>${esc(u.jm)} – ${esc(u.role)}</li>`).join("") || `<li class="muted">${esc(brC("Zatím nikdo.", "Nobody yet."))}</li>`}</ul>
        <div class="br-akce">${H.role.map((r) => `<button class="btn small${H.aktivni.ja === r.k ? " primary" : ""}" data-op="br_hon_role" data-role="${r.k}" title="${esc(r.d)}"${(r.k === "strelec" && !H.strelec) || (r.k === "psovod" && !H.zvire) ? " disabled" : ""}>${esc(r.n)}</button>`).join("")}
          ${H.aktivni.ja ? `<button class="btn small" data-op="br_hon_odejit">${esc(brC("Nepůjdu", "Leave"))}</button>` : ""}
          ${H.aktivni.muj || brSmi("akce") ? `<button class="btn primary" data-op="br_hon_vyrazit">${esc(brC("Vyrazit na hon", "Start the hunt"))}</button>` : ""}</div>
        <p class="muted small">${esc(brC("Aspoň 3 bratři, z toho naháněč a střelec. Psovod se zvířetem přidá střelcům +2.", "Min 3 hunters."))}</p>`
      : H.dnes ? `<p class="muted">${esc(brC("Dnes už bratrstvo na honu bylo.", "Already hunted today."))}</p>${H.posledni ? `<pre class="br-log">${esc(H.posledni.join("\n"))}</pre>` : ""}`
        : brSmi("akce") ? `<div class="br-akce">${H.zver.map((z) => `<button class="btn" data-op="br_hon" data-zver="${z.k}"${z.ok ? "" : " disabled"} title="${esc(z.korist)}">${esc(z.n)}${z.ok ? "" : ` (${z.od}.)`}</button>`).join("")}</div><p class="muted small">${esc(brC("Svolej hon – bratři mají půl hodiny na to se přidat.", "Call a hunt."))}</p>`
          : `<p class="muted">${esc(brC("Hon svolává hejtman nebo hodnost s právem vyhlašovat akce.", "Called by officers."))}</p>`;
  const hostina = !HO.odemceno ? `<p class="muted">${esc(brC(`Hostinu odemkne ${HO.od}. úroveň slávy.`, "Locked."))}</p>`
    : HO.aktivni ? `<p>🍖 <b>${esc(brC("Hostina", "Feast"))} ${esc(brCas(HO.aktivni.t))}</b> · ${esc(brC("na stole za", "on the table"))} ${HO.aktivni.body} gr · ${esc(brC("u stolu", "seated"))}: ${esc(HO.aktivni.pritomni.join(", ") || "–")} · ${esc(brC("požehnání", "blessing"))} +${HO.aktivni.zk} %</p>
        ${Object.keys(HO.aktivni.stul).length ? `<p class="small">${esc(Object.entries(HO.aktivni.stul).map(([n, q]) => `${n} ×${q}`).join(", "))}</p>` : ""}
        ${HO.jidlo.length ? `<form class="br-radek" data-form="br_hostina_prinest"><select name="vec">${HO.jidlo.map((x) => `<option value="${esc(x.n)}">${esc(x.n)} ×${x.q}</option>`).join("")}</select><input name="kusu" type="number" min="1" value="1"><button class="btn small">${esc(brC("Donést na stůl", "Bring"))}</button></form>` : `<p class="muted small">${esc(brC("V batohu nemáš nic k jídlu ani k pití.", "No food."))}</p>`}
        ${HO.aktivni.lze_prisednout && !HO.aktivni.ja_u_stolu ? `<button class="btn primary" data-op="br_hostina_prisednout">${esc(brC("Přisednout ke stolu", "Take a seat"))}</button>` : HO.aktivni.ja_u_stolu ? `<p>✔ ${esc(brC("Sedíš u stolu.", "Seated."))}</p>` : `<p class="muted small">${esc(brC(`Přisedá se v hodinu hostiny (za ${brZa(HO.aktivni.t)}), na to je hodina.`, "Seat at feast time."))}</p>`}`
      : `${HO.posledni ? `<p class="small">${esc(brC(`Poslední hostina: ${HO.posledni.pritomni} u stolu, požehnání +${HO.posledni.zk} %.`, "Last feast."))}</p>` : ""}
        ${brSmi("akce") && !HO.tento_tyden ? `<form class="br-radek" data-form="br_hostina"><label>${esc(brC("Za kolik hodin", "In hours"))} <input name="za" type="number" min="1" max="72" value="24"></label><button class="btn">${esc(brC("Vyhlásit hostinu", "Announce a feast"))}</button></form>` : `<p class="muted small">${esc(brC("Hostina bývá jednou týdně, vyhlašuje ji hejtman nebo hodnost s právem akcí.", "Once a week."))}</p>`}`;
  const poz = HO.pozehnani ? `<p class="small">✨ ${esc(brC(`Požehnání hostiny: +${HO.pozehnani.zk} % grošů a ZK ještě ${brZa(HO.pozehnani.do)}.`, "Feast blessing."))}</p>` : "";
  const tyd = A.tydenni.map((z) => `<div class="br-pot${z.hotovo ? " ok" : ""}"><span>${esc(z.text)}</span> <b>${z.stav}/${z.cil}</b> ${brProg(z.stav, z.cil)}${z.ja ? ` <small class="muted">${esc(brC("ty", "you"))} ${z.ja}</small>` : ""}${z.hotovo ? " ✔" : ""}</div>`).join("");
  const vyp = !V.odemceno ? `<p class="muted">${esc(brC(`Výpravu bratrstva odemkne ${V.od}. úroveň slávy.`, "Locked."))}</p>`
    : `<p class="small">${esc(brC("Sklepení pod Pirkštejnem: 2–4 bratři, dvě patra, pokladnice a síň kastelána. Kořist bratrstva (sláva, žetony, trofej a suroviny do tvrze) jednou týdně za postavu.", "Guild dungeon."))}${V.korist_tyden ? ` <b>${esc(brC("Kořist bratrstva máš tento týden vybranou.", "Claimed this week."))}</b>` : ""}</p>
      ${V.lobby.map((m) => `<div class="br-radek">🏰 ${esc(m.clenove.join(", "))} · ${esc(m.stav === "lobby" ? brC("příprava", "forming") : brC("ve sklepení", "inside"))}${m.stav === "lobby" && !m.ja ? ` <button class="btn small primary" data-op="br_vyprava_pridat" data-id="${esc(m.id)}">${esc(brC("Přidat se", "Join"))}</button>` : m.ja ? ` <button class="btn small" data-go="vyprava">${esc(brC("Otevřít", "Open"))}</button>` : ""}</div>`).join("")}
      ${brSmi("akce") && !V.lobby.length ? `<button class="btn primary" data-op="br_vyprava">${esc(brC("Chystat výpravu bratrstva", "Prepare guild run"))}</button>` : ""}`;
  const int = `<p class="small">${esc(brC(`Máš ${D.zetony} žetonů bratrstva (za týdenní zakázky, výpravu bratrstva a turnaj).`, "Tokens."))}</p>
    <div class="br-int">${D.intendant.map((x) => `<button class="btn small" data-op="br_intendant" data-k="${esc(x.k)}"${x.cena > D.zetony ? " disabled" : ""}>${esc(x.n)} · ${x.cena} 🪙</button>`).join("")}</div>
    ${D.ja.tituly.length ? `<form class="br-radek" data-form="br_titul"><select name="titul"><option value="">${esc(brC("bez titulu", "no title"))}</option>${D.ja.tituly.map((x) => `<option${x === D.ja.titul ? " selected" : ""}>${esc(x)}</option>`).join("")}</select><button class="btn small">${esc(brC("Nosit titul", "Use title"))}</button></form>` : ""}`;
  return `<div class="panel"><h4>📜 ${esc(brC("Zakázky bratrstva na tento týden", "Weekly orders"))}</h4>${tyd}<p class="muted small">${esc(brC("Splněná zakázka: sláva, 150 gr do pokladny a žetony všem, kdo přispěli.", "Rewards."))}</p></div>
    <div class="panel"><h4>🏰 ${esc(brC("Výprava bratrstva", "Guild run"))}</h4>${vyp}</div>
    <div class="panel"><h4>🌲 ${esc(brC("Hon", "Hunt"))}</h4>${hon}</div>
    <div class="panel"><h4>🍖 ${esc(brC("Hostina", "Feast"))}</h4>${poz}${hostina}</div>
    <div class="panel"><h4>🪙 ${esc(brC("Intendant bratrstev", "Quartermaster"))}</h4>${int}</div>`;
}

// ------------------------------------------------------------------ soupeření
function brSoupeni() {
  const X = BRS.D.soupeni, D = BRS.D, mujId = D.b.id;
  const vz = X.vztahy;
  const listy = X.listy.map((l) => { const prichozi = l.komu === mujId;
    return `<div class="br-list${prichozi ? " in" : " out"}"><small>${esc(brCas(l.t))} · ${prichozi ? esc(brC("od", "from")) + " " + esc(l.od_jm) + " [" + esc(l.od_zk) + "]" : esc(brC("pro", "to")) + " " + esc(l.komu_jm) + " [" + esc(l.komu_zk) + "]"} · ${esc(l.kdo)}</small>
      <b>${esc(X.typy[l.typ] || l.typ)}</b>${l.stav ? ` <span class="tag">${esc({ ceka: brC("čeká na odpověď", "pending"), prijato: brC("přijato", "accepted"), odmitnuto: brC("odmítnuto", "declined"), propadlo: brC("propadlo", "expired") }[l.stav] || l.stav)}</span>` : ""}
      ${l.text ? `<p>${esc(l.text).replace(/\n/g, "<br>")}</p>` : ""}
      ${prichozi && l.stav === "ceka" && X.prava ? `<div class="br-akce"><button class="btn small primary" data-op="br_list_odpoved" data-id="${esc(l.id)}" data-ano="true"${l.typ === "svar" ? ` data-ask="${esc(brC("Přijmout opovědní list? Začne třídenní svár.", "Accept the feud?"))}"` : ""}>${esc(l.typ === "svar" ? brC("Přijmout svár", "Accept") : brC("Přijmout", "Accept"))}</button>
        <button class="btn small" data-op="br_list_odpoved" data-id="${esc(l.id)}" data-ano="false">${esc(brC("Odmítnout", "Decline"))}</button></div>` : ""}</div>`; }).join("");
  const dip = `<div class="panel"><h4>🕊️ ${esc(brC("Diplomacie – kancelář sídla", "Diplomacy"))}</h4>
      <p class="small">${vz.spojenci.length ? `🤝 ${esc(brC("Spojenci", "Allies"))}: ${esc(vz.spojenci.map((x) => `${x.jmeno} [${x.zkratka}]`).join(", "))}` : esc(brC("Bez spojenců.", "No allies."))}
        ${vz.svar ? ` · ⚔️ ${esc(brC("Svár s", "Feud with"))} ${esc(vz.svar.jmeno)}` : ""}${vz.smir.length ? ` · 🕊️ ${esc(brC("Smír s", "Truce"))} ${esc(vz.smir.map((x) => x.zkratka).join(", "))}` : ""}</p>
      ${!X.sidlo ? `<p class="muted">${esc(brC("Listy mezi bratrstvy se píšou v kanceláři sídla – bratrstvo nejdřív potřebuje pozemek pro tvrz (Tvrz).", "Need a keep plot."))}</p>`
        : X.prava ? `<form class="br-form" data-form="br_list"><div class="br-radek"><select name="komu">${X.bratrstva.map((x) => `<option value="${esc(x.id)}">${esc(x.jmeno)} [${esc(x.zkratka)}]${x.spojenec ? " 🤝" : ""}</option>`).join("")}</select>
          <select name="typ">${Object.entries(X.typy).map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join("")}</select></div>
          <textarea name="text" maxlength="800" rows="3" placeholder="${esc(brC("Vážení bratři…", "Dear brothers…"))}"></textarea><button class="btn small primary">${esc(brC("Zapečetit a poslat", "Seal and send"))}</button></form>` : `<p class="muted small">${esc(brC("Psát listy smí hejtman a hodnosti s právem diplomacie.", "Officers only."))}</p>`}
      ${listy ? `<div class="br-listy">${listy}</div>` : ""}</div>`;
  const S2 = X.svar;
  const svar = S2 ? `<div class="panel br-svar"><h4>⚔️ ${esc(brC("Svár s", "Feud with"))} ${esc(S2.proti)} [${esc(S2.zkratka)}] · ${esc(brC("končí za", "ends in"))} ${esc(brZa(S2.do))}</h4>
      <p class="br-skore"><b>${S2.my}</b> : <b>${S2.oni}</b></p>
      <div class="br-akce">${S2.ja_straz ? `<em>${esc(brC("Dnes doprovázíš naši karavanu.", "Escorting today."))}</em>` : `<button class="btn small" data-op="br_karavana_straz">🛡️ ${esc(brC("Doprovodit naši karavanu", "Escort caravan"))} (${S2.straz.length}/5)</button>`}
        ${S2.ja_prepadl ? `<em>${esc(brC("Jejich karavanu jsi dnes už přepadl.", "Raided today."))}</em>` : `<button class="btn small primary" data-op="br_karavana_prepad" data-ask="${esc(brC(`Přepadnout jejich karavanu? Stráž: ${S2.jejich_straz}. Když neuspěješ, utržíš rány.`, "Raid?"))}">💥 ${esc(brC("Přepadnout jejich karavanu", "Raid their caravan"))}</button>`}</div>
      <ul class="br-kron">${S2.log.map((x) => `<li><small>${esc(brCas(x.t))}</small> ${esc(x.text)}</li>`).join("")}</ul>
      <p class="muted small">${esc(brC("Body: úspěšná výprava 1, pán místa +2, přepadená karavana 3, ubráněná 1. Vítěz bere slávu a výkupné (10 % volné pokladny, nejvýš 1000 gr).", "Scoring."))}</p></div>`
    : `<div class="panel"><h4>⚔️ ${esc(brC("Svár", "Feud"))}</h4><p class="muted small">${esc(X.svar_odemceno ? brC("Svár se vyhlašuje opovědním listem v diplomacii – jen bratrstvu podobné síly (±2 úrovně slávy), nejvýš jednou týdně.", "Declare via a letter.") : brC(`Opovědní list odemkne ${X.svar_od}. úroveň slávy.`, "Locked."))}</p></div>`;
  const T = X.turnaj;
  const tur = `<div class="panel"><h4>🎪 ${esc(brC("Turnaj bratrstev", "Tournament"))}</h4>
      <p class="small">${esc(brC("Každý sudý týden v neděli v 19:00 – tři bojovníci: klání, lukostřelba, pěsti. Vítěz: korouhev u brány, pohár, titul a žetony.", "Biweekly."))} ${T.kdy ? `<b>${esc(brC("Nejbližší", "Next"))}: ${esc(brCas(T.kdy))}</b>` : ""}</p>
      ${!T.odemceno ? `<p class="muted small">${esc(brC(`Turnaj odemkne ${T.od}. úroveň slávy.`, "Locked."))}</p>` : T.prihlaseno.length ? `<p>✔ ${esc(brC("Přihlášeni", "Entered"))}: ${esc(T.prihlaseno.join(", "))}${X.prava ? ` <button class="btn small" data-op="br_turnaj_odhlasit">${esc(brC("Odhlásit", "Withdraw"))}</button>` : ""}</p>`
        : X.prava && T.stav === "prihlasky" ? `<form class="br-radek" data-form="br_turnaj">${[0, 1, 2].map((i) => `<select name="bojovnici">${D.clenove.map((c, j) => `<option value="${esc(c.id)}"${j === i ? " selected" : ""}>${esc(DISC_BR[i])}: ${esc(c.jm)}</option>`).join("")}</select>`).join("")}<button class="btn small primary">${esc(brC("Přihlásit", "Enter"))}</button></form>` : ""}
      ${T.ucastnici.length >= 2 && T.stav === "prihlasky" && !T.sazka ? brSazkaForm(T.ucastnici) : T.sazka ? `<p class="small">${esc(brC(`Tvá sázka: ${T.sazka.gr} gr.`, "Your bet."))}</p>` : ""}
      ${T.vysledek && T.vysledek.log ? `<details><summary>${esc(brC("Poslední turnaj", "Last tournament"))}${T.vysledek.vitez ? `: ${esc(T.vysledek.vitez)}` : ""}</summary><pre class="br-log">${esc(T.vysledek.log.join("\n"))}</pre></details>` : ""}</div>`;
  const V = X.vliv;
  const vliv = `<div class="panel"><h4>🚩 ${esc(brC("Vliv v kraji", "Influence"))}</h4>${!V.odemceno ? `<p class="muted small">${esc(brC(`Vliv v kraji odemkne ${V.od}. úroveň slávy.`, "Locked."))}</p>` : `
      <table class="br-vliv"><tr><th>${esc(brC("Oblast", "Region"))}</th><th>${esc(brC("Drží", "Held by"))}</th><th>${esc(brC("Naše body", "Ours"))}</th><th>${esc(brC("Nejvíc", "Top"))}</th></tr>
      ${V.oblasti.map((o) => `<tr class="${o.nase ? "nase" : ""}"><td>${esc(o.n)}${o.najezd ? ` <b class="br-zarodek">🔥 ${esc(brC(`nájezd ${o.najezd.stav}/3, zbývá ${brZa(o.najezd.do)}`, "raid"))}</b>` : ""}</td><td>${o.drzi ? `${esc(o.drzi)} [${esc(o.drzi_zk)}]` : "–"}</td><td>${o.my}</td><td>${o.prvni}</td></tr>`).join("")}</table>
      <p class="muted small">${esc(brC(`Vliv se drží nad sídly kraje – Vysoká, Bylany, Grund a Sedlec. Body dostane sídlo, odkud bratři vyrazili na úspěšnou výpravu (lehká 1, střední 2, těžká 3, pán místa +2). V neděli o půlnoci zúčtování: kdo má nejvíc (aspoň 5), drží sídlo – prapor na mapě kraje, mýto z cizích výprav odtud do pokladny (tento týden ${V.myto}/${V.myto_strop} gr) a +5 % ZK a grošů z výprav, které odtud vyrážejí. Nejvýš 2 sídla; těsný souboj rozhodne bitva 5 na 5. Tvrze Suchdol a Malešov se kupují nebo dobývají.`, "Rules."))}</p>`}</div>`;
  return dip + svar + tur + vliv;
}
const DISC_BR = ["Klání", "Lukostřelba", "Pěsti"];

// ------------------------------------------------------------------ kronika a správa
function brKronika() {
  const D = BRS.D;
  return `${D.ja.h < 4 ? `<form class="panel br-radek" data-form="br_kronika"><input name="text" maxlength="200" placeholder="${esc(brC("Zápis do kroniky…", "Chronicle entry…"))}"><button class="btn small">${esc(brC("Zapsat", "Write"))}</button></form>` : ""}
    <div class="panel"><ul class="br-kron">${D.kronika.map((k) => `<li><small>${esc(brCas(k.t))}</small> ${esc(k.text)}</li>`).join("")}</ul>
    ${D.b.stara_jmena.length ? `<p class="muted small">${esc(brC("Dříve", "Formerly"))}: ${esc(D.b.stara_jmena.join(" · "))}</p>` : ""}</div>`;
}

function brSprava() {
  const D = BRS.D, b = D.b, ja = D.ja;
  const hodn = ja.hejtman ? `<details class="panel"><summary>🎖️ ${esc(brC("Hodnosti a práva", "Ranks and rights"))}</summary><form id="br-hodn" class="br-hodn">
      ${b.hodnosti.map((x, i) => i === 0 ? `<p><b>${esc(x.n)}</b> – ${esc(brC("vše", "all"))}</p>` : `<fieldset data-i="${i}"><input class="br-hn" value="${esc(x.n)}" maxlength="20">
        ${Object.entries(D.prava_popis).map(([k, n]) => `<label class="small"><input type="checkbox" data-p="${k}"${x.p.includes(k) ? " checked" : ""}> ${esc(n)}</label>`).join("")}
        <label class="small">${esc(brC("Denně z pokladny gr", "Daily coins"))} <input type="number" class="br-gr" min="0" value="${x.gr || 0}"></label><label class="small">${esc(brC("ze skladu ks", "items"))} <input type="number" class="br-ks" min="0" value="${x.ks || 0}"></label></fieldset>`).join("")}
      <button class="btn small primary">${esc(brC("Uložit hodnosti", "Save ranks"))}</button></form></details>` : "";
  setTimeout(() => {
    const f = $("#br-hodn");
    if (f) f.onsubmit = (e) => { e.preventDefault();
      const H = b.hodnosti.map((x, i) => { const fs = f.querySelector(`fieldset[data-i="${i}"]`); if (!fs) return x;
        return { n: fs.querySelector(".br-hn").value, p: [...fs.querySelectorAll("[data-p]")].filter((c) => c.checked).map((c) => c.dataset.p), gr: +fs.querySelector(".br-gr").value, ks: +fs.querySelector(".br-ks").value }; });
      brAkce("br_hodnosti", { hodnosti: H }); };
  });
  const nb = b.nabor;
  return `${b.uroven >= 4 ? `<div class="panel br-radek"><label><input type="checkbox" id="br-stit"${ja.stit ? " checked" : ""}> ${esc(brC("Nosit prapor bratrstva na štítu (místo vlastního erbu)", "Show banner on shield"))}</label></div>` : ""}
    ${ja.hejtman ? `<div class="panel"><h4>🚩 ${esc(brC("Prapor", "Banner"))}</h4>${brPrapor(D.prapor)}<p class="small muted">${esc(brC("Malíř korouhví: první prapor zdarma, každý další 50 gr z pokladny.", "First free."))}</p><button class="btn" data-go="erb/bratrstvo">${esc(brC("Namalovat prapor", "Paint banner"))}</button></div>` : ""}
    ${brSmi("nabor") ? `<form class="panel br-form" data-form="br_nabor"><h4>📋 ${esc(brC("Nábor na vývěsce", "Recruitment"))}</h4>
      <label class="small"><input type="checkbox" name="otevreno"${nb.otevreno ? " checked" : ""}> ${esc(brC("Přijímáme žádosti", "Open"))}</label>
      <div class="br-radek"><select name="zamereni">${Object.entries(D.zamereni).map(([k, n]) => `<option value="${k}"${k === nb.zamereni ? " selected" : ""}>${esc(n)}</option>`).join("")}</select><label class="small">${esc(brC("od úrovně", "min level"))} <input name="min" type="number" min="1" max="40" value="${nb.min}"></label></div>
      <textarea name="popis" maxlength="300" rows="2" placeholder="${esc(brC("Koho hledáte a co spolu děláte…", "Who you look for…"))}">${esc(nb.popis || "")}</textarea><button class="btn small primary">${esc(brC("Uložit", "Save"))}</button></form>` : ""}
    ${hodn}
    ${ja.hejtman ? `<details class="panel"><summary>✒️ ${esc(brC("Přejmenovat bratrstvo", "Rename"))}</summary>${b.lze_prejmenovat ? `<form class="br-form" data-form="br_prejmenovat"><input name="jmeno" maxlength="28" placeholder="${esc(brC("nové jméno", "new name"))}" required><input name="zkratka" maxlength="4" placeholder="${esc(brC("zkratka", "tag"))}" required style="text-transform:uppercase"><button class="btn small">${esc(brC(`Přejmenovat · ${b.prejmenovat_cena} gr z pokladny`, "Rename"))}</button></form>` : `<p class="muted small">${esc(brC("Přejmenovat jde jednou za 30 dní.", "Once per 30 days."))}</p>`}</details>` : ""}
    <div class="panel br-akce">${ja.hejtman ? `<button class="btn" data-op="br_rozpustit" data-jiste="true" data-ask="${esc(brC("Opravdu rozpustit bratrstvo? Pokladna se rozdělí podle zásluh, sklad dostane hejtman do zásilek. Nejde to vrátit.", "Disband?"))}">${esc(brC("Rozpustit bratrstvo", "Disband"))}</button>` : ""}
      <button class="btn" data-op="br_odejit" data-ask="${esc(brC("Opravdu odejít z bratrstva? Do jiného můžeš až za 48 hodin.", "Leave?"))}">${esc(brC("Odejít z bratrstva", "Leave"))}</button></div>`;
}

document.addEventListener("change", (e) => { if (e.target && e.target.id === "br-stit") brAkce("br_stit", { ano: e.target.checked }); });
