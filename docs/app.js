const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
const storageKey = "postloypa-demo-v1";
const initialState = () => ({
  role: "participant", page: "overview", campaignStatus: "aktiv",
  participant: null, onboardingStep: "welcome",
  posts: [
    { id: 1, title: "En god begynnelse", location: "Ved hovedinngangen", points: 10, active: true },
    { id: 2, title: "Opp et nivå", location: "Ved trappen i 2. etasje", points: 10, active: true },
    { id: 3, title: "Mellom hyllene", location: "Ved biblioteket", points: 10, active: true },
    { id: 4, title: "Den grønne kroken", location: "Ved planterommet", points: 10, active: true },
    { id: 5, title: "Rundt hjørnet", location: "Ved kantinen", points: 10, active: true },
    { id: 6, title: "Siste stopp", location: "Ved møterommene", points: 10, active: true }
  ],
  tickets: [{ name: "Ola Hansen", message: "QR-koden på post 3 er vanskelig å skanne.", post: "3", status: "Ny" }]
});
let state;
try { state = JSON.parse(localStorage.getItem(storageKey)) || initialState(); } catch { state = initialState(); }
let modal = "";
let toastTimer;
const app = document.querySelector("#app");
const save = () => localStorage.setItem(storageKey, JSON.stringify(state));
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const activePosts = () => state.posts.filter((post) => post.active);
const foundPosts = () => state.posts.filter((post) => state.participant && state.participant.found.includes(post.id));
const score = () => foundPosts().reduce((sum, post) => sum + post.points, 0);
const elapsed = () => {
  if (!state.participant?.startedAt) return "–";
  const mins = Math.max(0, Math.floor(((state.participant.finishedAt || Date.now()) - state.participant.startedAt) / 60000));
  return `${mins} min`;
};
const statusLabel = () => ({ aktiv: "Løpet er aktivt", pause: "Løpet er satt på pause", avsluttet: "Løpet er avsluttet", pamelding: "Påmelding er åpen" }[state.campaignStatus]);
function notify(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3500);
}
function navigation() {
  const participant = state.role === "participant";
  const items = participant
    ? [["overview", "grid", "Min oversikt"], ["posts", "map", "Mine poster"], ["help", "help", "Hjelp"]]
    : [["overview", "grid", "Oversikt"], ["posts", "map", "Poster"], ["results", "chart", "Resultater"], ["support", "help", "Support"]];
  return items.map(([page, symbol, label]) => `<button type="button" data-page="${page}" class="${state.page === page ? "active" : ""}">${icon(symbol)}<span>${label}</span></button>`).join("");
}
function shell(content) {
  const participant = state.role === "participant";
  const initials = participant && state.participant ? state.participant.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() : participant ? "D" : "AD";
  return `<div class="shell">
    <aside class="sidebar">
      <div class="brand"><div class="brand-mark">${icon("pin")}</div><div class="brand-name">postløypa<span>.</span></div></div>
      <p class="side-label">${participant ? "DIN LØYPE" : "ARRANGØR"}</p><nav class="nav" aria-label="Hovedmeny">${navigation()}</nav>
      <div class="sidebar-bottom"><div class="role-card"><p>Du ser demoen som</p><button class="role-switch" data-action="switch-role">${participant ? "Deltaker" : "Arrangør"} <span>⇄</span></button></div><p class="demo-note">En prototype for små og store oppdagelsesferder.</p></div>
    </aside>
    <main class="main"><header class="topbar"><div class="breadcrumb">Postløypa &nbsp;/&nbsp; <strong>${participant ? "Deltaker" : "Arrangør"}</strong></div><div class="top-right"><span class="demo-pill">DEMO</span><div class="avatar">${escapeHtml(initials)}</div></div></header>
    <div class="content">${content}<p class="footer-note">Laget for oppdagelsesglede &nbsp;✳&nbsp; Dette er en demo med eksempeldata</p></div></main>
    ${modal ? modalContent() : ""}
  </div>`;
}
function heading(eyebrow, title, subtitle, right = "") {
  return `<div class="page-heading"><div><p class="eyebrow">${eyebrow}</p><h1>${title}</h1><p class="subtext">${subtitle}</p></div>${right}</div>`;
}
function postRows(limit = state.posts.length) {
  return state.posts.slice(0, limit).map((post) => {
    const found = state.participant?.found.includes(post.id);
    return `<div class="post-row"><div class="post-number ${found ? "found" : ""}">${found ? icon("check") : String(post.id).padStart(2, "0")}</div><div class="post-info"><strong>Post ${post.id} <span>·</span> ${escapeHtml(post.title)}</strong><span>${!post.active ? "Midlertidig ute av drift" : found ? "Registrert på din runde" : "Klar til å oppdages"}</span></div>${found ? '<span class="found-label">Funnet</span>' : `<span class="points">${post.points} poeng</span>`}</div>`;
  }).join("");
}
function participantOverview() {
  const p = state.participant;
  if (!p) return registration();
  if (!p.started) return readyToStart();
  const foundActive = activePosts().filter((post) => p.found.includes(post.id)).length;
  const percent = activePosts().length ? Math.round(foundActive / activePosts().length * 100) : 0;
  const canScan = p.started && !p.finished && state.campaignStatus === "aktiv";
  const heroAction = p.finished || state.campaignStatus === "avsluttet" ? `<span class="status avsluttet">Runden er avsluttet</span>` : `<button class="btn btn-lime" data-action="scan">${icon("scan")} Skann en post</button>`;
  return `${heading("DIN OVERSIKT", `Hei, ${escapeHtml(p.name.split(" ")[0])} 👋`, "Klar for å oppdage noe nytt i dag?", '<div class="date">Din kampanje &nbsp; <strong>Innendørsløypa</strong></div>')}
    <section class="hero"><div class="hero-copy"><div class="hero-meta"><p class="eyebrow">DAGENS LILLE EVENTYR</p><span>✦ &nbsp; ${statusLabel()}</span></div><h2>På oppdagelsesferd<br>innendørs.</h2><p>Finn postene, skann kodene og samle poeng underveis. Hvor mange klarer du å finne?</p>${heroAction}</div><div class="hero-art" aria-hidden="true"><div class="orbit"></div><div class="art-pin"></div><div class="art-dot"></div></div></section>
    <div class="dashboard-grid"><div><div class="section-heading"><div><h2>Din fremgang</h2><p>Hver post er et lite steg videre.</p></div></div>
    <div class="card progress-card"><div class="progress-top"><div><span class="small-label">DINE POENG</span><div class="score">${score()} <span>poeng</span></div></div><div class="progress-stats"><div><strong>${foundActive} / ${activePosts().length}</strong><span>poster funnet</span></div><div><strong>${elapsed()}</strong><span>løpetid</span></div></div></div><div class="progress-label"><span>Du er godt på vei!</span><strong>${percent} %</strong></div><div class="progress-track" role="progressbar" aria-label="Poster funnet" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100"><div class="progress-fill" style="width:${percent}%"></div></div></div>
    <div class="section-heading"><div><h2>Poster i løypa</h2><p>Se hva du har funnet så langt.</p></div><button class="text-button" data-page="posts">Se alle poster &nbsp; →</button></div><div class="card post-list">${postRows(4)}</div></div>
    <aside class="side-stack"><div class="card side-card"><div class="scan-illustration"><div class="scan-box">${icon("scan")}</div></div><h3>Funnet en post?</h3><p>Skann QR-koden på posten for å registrere den og samle poeng.</p><button class="btn btn-green" data-action="scan" ${canScan ? "" : "disabled"}>${icon("scan")} Skann post</button></div><div class="card side-card tip"><div class="tip-icon">${icon("help")}</div><div><h3>Et lite tips på veien</h3><p>Postene kan gjemme seg på de mest uventede steder. Se deg godt rundt!</p></div></div></aside></div>
    <div class="action-row">${p.started && !p.finished ? '<button class="text-button" data-action="finish">Avslutt løpet</button>' : ""}<button class="text-button" data-action="register-again">Prøv påmelding på nytt</button></div>`;
}
function onboardingSteps(current) {
  const steps = ["Velkommen", "Påmelding", "Klar til start"];
  return `<ol class="onboarding-steps" aria-label="Steg i påmeldingen">${steps.map((label, index) => `<li class="${index + 1 === current ? "current" : index + 1 < current ? "completed" : ""}" ${index + 1 === current ? 'aria-current="step"' : ""}><span>${index + 1 < current ? "✓" : index + 1}</span>${label}</li>`).join("")}</ol>`;
}
function registration() {
  const isForm = state.onboardingStep === "register";
  const closed = state.campaignStatus === "avsluttet";
  return `${heading("VELKOMMEN TIL POSTLØYPA", "Et lite eventyr venter.", "Bli med på oppdagelsesferd, rett rundt hjørnet.")}
    <div class="onboarding">${onboardingSteps(isForm ? 2 : 1)}
    ${isForm && !closed ? `<section class="card panel onboarding-panel">
      <p class="eyebrow">STEG 2 AV 3</p><h2>Først, hvem er du?</h2><p>Du trenger ikke konto eller passord. E-postadressen brukes til påmeldingen, men du får ingen e-post.</p>
      <form class="form" id="register-form"><label>E-postadresse <input type="email" name="email" required autocomplete="email" placeholder="din@epost.no"></label><label>Navn eller lagnavn (valgfritt)<input name="name" maxlength="80" autocomplete="name" placeholder="Hva skal vi kalle deg?"></label><button class="btn btn-green" type="submit">Meld meg på ${icon("arrow")}</button></form>
      <div class="notice">Dette er en demo. Bruk gjerne en eksempeladresse, ikke ekte personopplysninger.</div><button class="text-button" data-action="onboarding-back">← Tilbake</button>
    </section>` : `<section class="hero onboarding-hero"><div class="hero-copy"><p class="eyebrow">INNENDØRSLØYPA</p><h2>Klar for å finne<br>noe nytt?</h2><p>Utforsk bygget, finn postene og samle poeng på veien. Du bestemmer selv tempoet.</p><span class="status ${state.campaignStatus}">${statusLabel()}</span></div><div class="hero-art" aria-hidden="true"><div class="orbit"></div><div class="art-pin"></div><div class="art-dot"></div></div></section>
    <section class="card panel onboarding-panel"><p class="eyebrow">STEG 1 AV 3</p><h2>Slik fungerer det</h2><div class="onboarding-guide"><div><span class="guide-icon">${icon("users")}</span><div><strong>Meld deg på</strong><p>Registrer deg med e-post. Ingen konto trengs.</p></div></div><div><span class="guide-icon">${icon("map")}</span><div><strong>Finn postene</strong><p>Gå på oppdagelsesferd og skann hver post på stedet.</p></div></div><div><span class="guide-icon">${icon("chart")}</span><div><strong>Samle poeng</strong><p>Følg fremgangen din og avslutt når du er ferdig.</p></div></div></div>
    ${closed ? '<div class="notice warning">Løpet er avsluttet. Kontakt arrangøren hvis du trenger hjelp.</div>' : `<button class="btn btn-green" data-action="onboarding-register">Bli med på løypa ${icon("arrow")}</button>`}</section>`}
    <p class="onboarding-help">Lurer du på noe? <button class="text-button" data-page="help">Trenger du hjelp? →</button></p></div>`;
}
function readyToStart() {
  const p = state.participant;
  const canStart = state.campaignStatus === "aktiv";
  const unavailable = state.campaignStatus === "pause" ? "Løpet er midlertidig satt på pause. Prøv igjen når arrangøren har startet det på nytt." : state.campaignStatus === "avsluttet" ? "Løpet er avsluttet. Kontakt arrangøren hvis du trenger hjelp." : "Løpet har ikke startet ennå. Kom tilbake når arrangøren åpner løpet.";
  return `${heading("SNART KLAR", `Velkommen, ${escapeHtml(p.name.split(" ")[0])}!`, "Du er påmeldt. Les gjennom før du starter.")}
    <div class="onboarding">${onboardingSteps(3)}<section class="card panel onboarding-panel">
    <span class="status ${state.campaignStatus}">${statusLabel()}</span><p class="eyebrow ready-eyebrow">STEG 3 AV 3</p><h2>Klar til å starte?</h2><p>Du skal finne ${activePosts().length} tilgjengelige poster i Innendørsløypa. Tiden starter når du trykker på knappen under.</p>
    <div class="rules"><h3>Før du legger ut på tur</h3><ul><li>Skann postene på stedet. Ikke del QR-bilder eller skjermbilder.</li><li>Hver post gir poeng bare én gang. Du kan avslutte løpet når du er ferdig.</li><li>Bruk samme nettleser og enhet hele veien. Ved bytte av enhet eller slettede nettleserdata kan identiteten ikke gjenopprettes automatisk.</li></ul></div>
    ${canStart ? `<button class="btn btn-green" data-action="start">Start løpet ${icon("arrow")}</button>` : `<div class="notice warning">${unavailable}</div>`}
    <div class="action-row"><button class="text-button" data-action="register-again">Start påmeldingen på nytt</button><button class="text-button" data-page="help">Trenger du hjelp? →</button></div></section></div>`;
}
function participantPosts() {
  if (!state.participant) return registration();
  if (!state.participant.started) return readyToStart();
  return `${heading("DIN LØYPE", "Postene dine", "Finn dem i bygget og samle poeng underveis.")}<div class="card post-list">${postRows()}</div><div class="action-row"><button class="btn btn-green" data-action="scan">${icon("scan")} Skann post</button></div>`;
}
function helpPage() {
  return `${heading("VI HJELPER DEG", "Trenger du hjelp?", "Her finner du svar og kan kontakte arrangøren.")}
    <section class="card panel faq"><h2>Ofte stilte spørsmål</h2>
    <details><summary>QR-koden skanner ikke</summary><p>Prøv mobilkameraet igjen, eller kontakt arrangøren med postnummeret.</p></details>
    <details><summary>Jeg mistet siden</summary><p>Åpne appen igjen i samme nettleser på samme enhet.</p></details>
    <details><summary>Jeg skannet feil post</summary><p>Hver post kan bare registreres én gang. Kontakt arrangøren hvis noe er feil.</p></details>
    <details><summary>Poengene mine mangler</summary><p>Sjekk at du har startet løpet, og kontakt arrangøren dersom poengene fortsatt mangler.</p></details>
    <details><summary>Jeg slettet nettleserdataene eller byttet telefon</summary><p>Identiteten kan ikke gjenopprettes automatisk. Kontakt arrangøren for hjelp. Det sendes ingen startlenke på e-post.</p></details></section>
    <section class="card panel"><h2>Send en melding</h2><p>Fortell oss hva som har skjedd. I denne demoen lagres meldingen bare i denne nettleseren.</p><form class="form" id="help-form"><label>Navn (valgfritt)<input name="name" maxlength="80"></label><label>Postnummer (valgfritt)<input name="post" type="number" min="1"></label><label>Melding<textarea name="message" required></textarea></label><button class="btn btn-green" type="submit">Send melding ${icon("arrow")}</button></form><p>Du kan også kontakte arrangøren på <strong>support@example.no</strong>.</p></section>`;
}
function adminOverview() {
  const p = state.participant;
  return `${heading("ARRANGØR", "God oversikt, god løype.", "Alt du trenger for å følge arrangementet.", `<span class="status ${state.campaignStatus}">${statusLabel()}</span>`)}
    <section class="hero"><div class="hero-copy"><p class="eyebrow">DIN KAMPANJE</p><h2>Innendørsløypa</h2><p>En liten oppdagelsesferd gjennom bygget. Følg med på løypa og deltakerne herfra.</p><div class="hero-meta"><span>${icon("map")} &nbsp; ${state.posts.length} poster</span><span>·</span><span>${icon("users")} &nbsp; Eksempelarrangement</span></div></div><div class="hero-art" aria-hidden="true"><div class="orbit"></div><div class="art-pin"></div><div class="art-dot"></div></div></section>
    <div class="metrics"><div class="card metric"><span>Påmeldte</span><strong>${p ? 4 : 3}</strong><small>inkludert eksempeldata</small></div><div class="card metric"><span>Pågående</span><strong>${2 + (p?.started && !p.finished ? 1 : 0)}</strong><small>ute på oppdagelsesferd</small></div><div class="card metric"><span>Registrerte poster</span><strong>${12 + foundPosts().length}</strong><small>totalt i demoen</small></div><div class="card metric"><span>Åpne henvendelser</span><strong>${state.tickets.filter((t) => t.status !== "Løst").length}</strong><small>trenger oppfølging</small></div></div>
    <section class="card panel"><div class="section-heading"><div><h2>Styr kampanjen</h2><p>Endringer påvirker også deltakervisningen i denne nettleseren.</p></div></div><div class="action-row">
    ${state.campaignStatus === "aktiv" ? '<button class="btn btn-light" data-action="pause">Sett på pause</button><button class="btn btn-danger" data-action="end-campaign">Avslutt løpet</button>' : state.campaignStatus === "pause" ? '<button class="btn btn-green" data-action="resume">Fortsett løpet</button><button class="btn btn-danger" data-action="end-campaign">Avslutt løpet</button>' : '<button class="btn btn-green" data-action="resume">Gjenåpne løpet</button>'}
    <button class="btn btn-light" data-action="reset">Nullstill demo</button></div></section>`;
}
function adminPosts() {
  return `${heading("ARRANGØR", "Poster i løypa", "Hold oversikt over postene og tilgjengeligheten deres.")}<section class="card panel"><div class="notice warning">QR-koder og utskrift er ikke implementert i denne visuelle demoen.</div><div class="table-wrap"><table class="data-table"><thead><tr><th>Post</th><th>Plassering</th><th>Poeng</th><th>Status</th><th></th></tr></thead><tbody>${state.posts.map((post) => `<tr><td>${post.id}. ${escapeHtml(post.title)}</td><td>${escapeHtml(post.location)}</td><td>${post.points}</td><td>${post.active ? "Aktiv" : "Ute av drift"}</td><td><button class="table-action" data-toggle-post="${post.id}">${post.active ? "Sett ute av drift" : "Aktiver"}</button></td></tr>`).join("")}</tbody></table></div></section>`;
}
function adminResults() {
  const rows = [{ name: "Emil Berg", points: 60, count: 6, time: "24 min" }, { name: "Sara Lund", points: 50, count: 5, time: "31 min" }, { name: "Ola Hansen", points: 40, count: 4, time: "27 min" }];
  if (state.participant) rows.push({ name: state.participant.name, points: score(), count: foundPosts().length, time: elapsed() });
  rows.sort((a, b) => b.points - a.points || parseInt(a.time, 10) - parseInt(b.time, 10));
  return `${heading("ARRANGØR", "Resultater", "En oversikt over innsatsen så langt.")}<section class="card panel"><div class="section-heading"><div><h2>Resultatliste</h2><p>Sortert etter poeng, deretter kortest tid.</p></div><button class="btn btn-light" data-action="export">Last ned CSV</button></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Plass</th><th>Deltaker</th><th>Poeng</th><th>Poster</th><th>Tid</th></tr></thead><tbody>${rows.map((row, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(row.name)}</td><td>${row.points}</td><td>${row.count}</td><td>${row.time}</td></tr>`).join("")}</tbody></table></div></section>`;
}
function adminSupport() {
  return `${heading("ARRANGØR", "Support", "Hjelp deltakerne videre på veien.")}<section class="card panel"><h2>Henvendelser</h2><p>Meldinger fra deltakerne i demoen.</p>${state.tickets.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Deltaker</th><th>Melding</th><th>Post</th><th>Status</th><th></th></tr></thead><tbody>${state.tickets.map((ticket, i) => `<tr><td>${escapeHtml(ticket.name || "Ukjent")}</td><td>${escapeHtml(ticket.message)}</td><td>${escapeHtml(ticket.post || "–")}</td><td>${ticket.status}</td><td>${ticket.status !== "Løst" ? `<button class="table-action" data-resolve="${i}">Marker som løst</button>` : ""}</td></tr>`).join("")}</tbody></table></div>` : '<div class="empty">Ingen henvendelser ennå.</div>'}</section>`;
}
function modalContent() {
  return `<div class="modal-backdrop" data-action="close-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-head"><h2 id="modal-title">Prøv en skanning</h2><button class="close" data-action="close" aria-label="Lukk">×</button></div><p>Dette er en simulering. Velg en post for å se hvordan det føles å skanne en QR-kode.</p><div class="scan-options">${state.posts.map((post) => `<button class="scan-option" data-scan="${post.id}"><span>Post ${post.id} · ${escapeHtml(post.title)}</span><span>${post.points} poeng &nbsp; →</span></button>`).join("")}</div><p>Trenger du hjelp? <button class="text-button" data-page="help">Gå til hjelpesiden →</button></p></section></div>`;
}
function render() {
  let content;
  if (state.role === "participant") content = state.page === "posts" ? participantPosts() : state.page === "help" ? helpPage() : participantOverview();
  else content = state.page === "posts" ? adminPosts() : state.page === "results" ? adminResults() : state.page === "support" ? adminSupport() : adminOverview();
  app.innerHTML = shell(content);
}
function scan(id) {
  const p = state.participant;
  const post = state.posts.find((item) => item.id === id);
  if (!p || !p.started) return notify("Du må melde deg på og starte løpet først.");
  if (p.finished || state.campaignStatus === "avsluttet") return notify("Løpet er avsluttet. Se resultatet ditt i oversikten.");
  if (state.campaignStatus === "pause") return notify("Løpet er midlertidig satt på pause. Prøv igjen senere.");
  if (!post.active) return notify("Posten er ute av drift. Prøv en annen post.");
  if (p.found.includes(id)) return notify("Du har allerede tatt denne posten.");
  p.found.push(id);
  save(); modal = ""; render();
  notify(`Post ${id} registrert! +${post.points} poeng. Totalt ${score()} poeng.`);
}
app.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) {
    if (event.target.classList.contains("modal-backdrop")) { modal = ""; render(); }
    return;
  }
  if (button.dataset.page) { state.page = button.dataset.page; modal = ""; save(); render(); return; }
  if (button.dataset.scan) { scan(Number(button.dataset.scan)); return; }
  if (button.dataset.togglePost) {
    const post = state.posts.find((item) => item.id === Number(button.dataset.togglePost));
    post.active = !post.active; save(); render(); notify(post.active ? "Posten er aktivert." : "Posten er satt ute av drift."); return;
  }
  if (button.dataset.resolve !== undefined) { state.tickets[Number(button.dataset.resolve)].status = "Løst"; save(); render(); notify("Henvendelsen er markert som løst."); return; }
  switch (button.dataset.action) {
    case "switch-role": state.role = state.role === "participant" ? "admin" : "participant"; state.page = "overview"; modal = ""; break;
    case "onboarding-register": state.onboardingStep = "register"; break;
    case "onboarding-back": state.onboardingStep = "welcome"; break;
    case "scan": modal = "scan"; break;
    case "close": modal = ""; break;
    case "start":
      if (state.campaignStatus !== "aktiv") { notify("Løpet har ikke startet ennå. Prøv igjen senere."); return; }
      state.participant.started = true; state.participant.startedAt = Date.now(); state.page = "overview"; notify("Løpet er i gang. Lykke til!"); break;
    case "finish":
      if (!confirm("Vil du avslutte løpet? Du kan ikke registrere flere poster etterpå.")) return;
      state.participant.finished = true; state.participant.finishedAt = Date.now(); notify("Løpet ditt er avsluttet. Godt jobbet!"); break;
    case "pause": state.campaignStatus = "pause"; notify("Løpet er satt på pause."); break;
    case "resume": state.campaignStatus = "aktiv"; notify("Løpet er aktivt."); break;
    case "end-campaign":
      if (!confirm("Vil du avslutte kampanjen? Ingen kan registrere flere poster.")) return;
      state.campaignStatus = "avsluttet";
      if (state.participant?.started && !state.participant.finished) { state.participant.finished = true; state.participant.finishedAt = Date.now(); }
      notify("Kampanjen er avsluttet."); break;
    case "reset":
      if (!confirm("Nullstille all demodata i denne nettleseren?")) return;
      state = initialState(); state.role = "admin"; notify("Demoen er nullstilt."); break;
    case "export": {
      const rows = [["Navn", "Poeng", "Poster", "Tid"], ["Emil Berg", 60, 6, "24 min"], ["Sara Lund", 50, 5, "31 min"], ["Ola Hansen", 40, 4, "27 min"]];
      if (state.participant) rows.push([state.participant.name, score(), foundPosts().length, elapsed()]);
      const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(";")).join("\r\n");
      const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a"); link.href = url; link.download = "resultater-demo.csv"; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); return;
    }
    case "register-again":
      if (!confirm("Vil du starte påmeldingen på nytt? Den nåværende demodeltakeren fjernes.")) return;
      state.participant = null; state.onboardingStep = "welcome"; state.page = "overview"; break;
    default: return;
  }
  save(); render();
}
);
app.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.target);
  if (event.target.id === "register-form") {
    state.participant = { name: String(data.get("name")).trim() || "Deltaker", email: String(data.get("email")).trim(), started: false, finished: false, startedAt: null, finishedAt: null, found: [] };
    notify("Du er påmeldt! Start løpet når du er klar.");
  } else if (event.target.id === "help-form") {
    const message = String(data.get("message")).trim();
    if (!message) { notify("Skriv en melding før du sender."); return; }
    state.tickets.push({ name: String(data.get("name")).trim() || state.participant?.name || "", post: String(data.get("post")), message, status: "Ny" });
    event.target.reset(); notify("Meldingen er registrert i demoen.");
  }
  save(); render();
});
render();
