/* The team's page: check payments, send codes, see students, decide on reported questions. */
(() => {
  const API = "https://waxvtvontkilcscnhtaw.supabase.co/functions/v1/practice", SITE = "https://practice.supershinymocks.com", $ = (s, r = document) => r.querySelector(s), box = $("#team"), esc = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"), fmt = (n) => Number(n).toLocaleString("en-US");
  const NAMES = { english: "English Session", maths: "Math Session", mocks: "Mocks" }, PRICE = { english: 1000, maths: 1000, mocks: 3000 }, BUNDLE = 4500;
  const WORDS = { signed_out: "That key does not work.", bad_phone: "That is not a Bangladeshi mobile number.", bad_request: "Fill in the name, the number and at least one program.", no_student: "Verify the payment first.", offline: "No internet right now. Try again." };
  const price = (p) => (p.length === 3 ? BUNDLE : p.reduce((s, x) => s + PRICE[x], 0)), when = (t) => (t ? new Date(t).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }) : "never");
  let key = null, data = null, tab = "pay", find = "", codes = {}, hush; try { key = sessionStorage.getItem("ssp-team") ?? localStorage.getItem("ssp-team"); } catch {}
  const say = (t) => { const e = $("#say"); e.textContent = t; e.classList.add("on"); clearTimeout(hush); hush = setTimeout(() => e.classList.remove("on"), 4000); };
  async function call(a, b = {}) { let r; try { r = await (await fetch(API, { method: "POST", body: JSON.stringify({ a, t: key, ...b }) })).json(); } catch { throw new Error("offline"); } if (r.error) throw new Error(r.error); return r; }
  const forget = () => { try { localStorage.removeItem("ssp-team"); } catch {} key = data = null; draw(); };
  const programs = (p) => (p.length ? p.map((x) => NAMES[x]).join(", ") : "Nothing open");
  const message = (c) => `Hi ${c.name.split(" ")[0]}, your Super Shiny practice website is open.\n\n${SITE}\n\nSign in with this WhatsApp number and the code ${c.code}. It works on two devices, so please keep it to yourself.`;
  const codeBlock = (phone) => { const c = codes[phone]; return c ? `<div class="big">${c.code.slice(0, 3)} ${c.code.slice(3)}</div><p class="mu">Shown only now. Making a new code stops this one.</p><a class="go g" target="_blank" rel="noopener noreferrer" href="https://wa.me/88${phone}?text=${encodeURIComponent(message(c))}">Open WhatsApp with the message</a>` : ""; };

  function payment(e) {
    const want = price(e.programs), short = e.amount < want && !e.coupon, sent = data.students.find((s) => s.phone === e.whatsapp)?.code_at, twin = data.enrolments.some((x) => x.id !== e.id && x.transaction_id === e.transaction_id);
    return `<article class="c ${e.status === "checking" ? "hot" : ""}"><div class="row" style="align-items:center"><h2 style="flex:1">${esc(e.name)}</h2><span class="tag ${e.status === "verified" ? "g" : e.status === "problem" ? "r" : "u"}" style="flex:none">${e.status === "checking" ? "To check" : e.status === "verified" ? "Verified" : "Problem"}</span></div>
      <dl><dt>Paid</dt><dd>${fmt(e.amount)} taka by ${e.method === "bkash" ? "bKash" : "Nagad"}</dd><dt>Transaction</dt><dd>${esc(e.transaction_id)}</dd><dt>Sent from</dt><dd>${esc(e.sent_from)}</dd><dt>Reference</dt><dd>${esc(e.reference)}</dd><dt>For</dt><dd>${programs(e.programs)}</dd><dt>Unit</dt><dd>${esc(e.applying_to)}</dd><dt>WhatsApp</dt><dd>${esc(e.whatsapp)}</dd>${e.coupon ? `<dt>Coupon</dt><dd>${esc(e.coupon)}</dd>` : ""}<dt>Filled in</dt><dd>${when(e.created_at)}</dd></dl>
      ${short ? `<p class="warn">This costs ${fmt(want)} taka, and no coupon was used.</p>` : ""}${twin ? `<p class="warn">Another form has the same transaction ID.</p>` : ""}
      ${e.status === "verified" ? codeBlock(e.whatsapp) || `<p class="mu">${sent ? `Code made ${when(sent)}.` : "No code yet."}</p>` : `<p class="mu">Find this transaction ID and amount in your ${e.method === "bkash" ? "bKash" : "Nagad"} app first.</p>`}
      <div class="row">${e.status === "verified" ? `<button data-do="code" data-phone="${e.whatsapp}" class="${sent ? "" : "u"}">${sent ? "Make a new code" : "Make the code"}</button>` : `<button class="g" data-do="status" data-id="${e.id}" data-status="verified">The money is there</button>`}${e.status === "problem" ? "" : `<button data-do="status" data-id="${e.id}" data-status="problem">Problem</button>`}</div></article>`;
  }
  function person(s) {
    return `<article class="c"><div><h2>${esc(s.name)}</h2><p class="mu">${s.nick ? `${esc(s.nick)} on the ranking` : "Has not signed in yet"}${s.off_board ? ", kept off it" : ""}</p></div><dl><dt>Open</dt><dd>${programs(s.programs)}</dd><dt>Answered</dt><dd>${fmt(s.n)}${s.n ? `, ${Math.round(s.correct / s.n * 100)}% right` : ""}</dd><dt>Points</dt><dd>${fmt(s.pts)}, ${fmt(s.week)} this week</dd><dt>Last seen</dt><dd>${when(s.seen_at)}</dd><dt>WhatsApp</dt><dd>${esc(s.phone)}</dd></dl>${codeBlock(s.phone)}<div class="row"><button data-do="code" data-phone="${s.phone}">${s.code_at ? "Make a new code" : "Make the code"}</button>${s.nick ? `<button data-do="nick" data-phone="${s.phone}">Clear the nickname</button>` : ""}</div></article>`;
  }
  const question = (item, f, n, removed) => `<article class="c">${f ? `<p class="mu">${removed ? "Removed" : `Reported by ${n}${n > 2 ? ", so students don't get it now" : ""}`}</p><h2 style="font-size:19px;letter-spacing:-.01em">${esc(f.q)}</h2><ol type="A">${f.o.map((o, i) => `<li class="${i === f.a ? "a" : ""}">${esc(o)}</li>`).join("")}</ol><p class="mu">${esc(f.x)}</p>` : `<p>This question is no longer in the bank.</p>`}<p class="mu" style="font-size:14px">${esc(item)}</p><div class="row">${removed ? "" : `<button class="r" data-do="verdict" data-item="${esc(item)}" data-verdict="removed">Remove it</button>`}<button class="${removed ? "" : "g"}" data-do="verdict" data-item="${esc(item)}" data-verdict="fine">${removed ? "Bring it back" : "It is fine"}</button></div></article>`;

  function draw() {
    if (!key || !data) { box.innerHTML = `<form style="max-width:420px;margin:12vh auto 0;display:grid;gap:12px"><h1>Team page</h1><input class="in" name="key" type="password" autocomplete="current-password" placeholder="Your team key" aria-label="Your team key"><label class="k"><input type="checkbox" name="stay"> Remember it on this phone</label><button class="g">Open</button></form>`; return; }
    const wait = data.enrolments.filter((e) => e.status === "checking").length, hit = (x) => !find || `${x.name} ${x.whatsapp ?? x.phone} ${x.transaction_id ?? ""} ${x.nick ?? ""}`.toLowerCase().includes(find.toLowerCase());
    const order = { checking: 0, problem: 1, verified: 2 }, T = [["pay", `Payments${wait ? ` ${wait}` : ""}`], ["who", `Students ${data.students.length}`], ["bad", `Questions${data.reports.length ? ` ${data.reports.length}` : ""}`]];
    const search = `<input class="in" name="find" placeholder="Search a name or number" aria-label="Search" value="${esc(find)}" style="background:var(--d);margin-bottom:10px">`, none = (t) => `<p class="mu" style="padding:20px 6px">${t}</p>`;
    const body = tab === "pay" ? search + `<div class="grid" data-list>${data.enrolments.filter(hit).sort((a, b) => order[a.status] - order[b.status] || b.id - a.id).map(payment).join("") || none("No payments here yet.")}</div>`
      : tab === "who" ? search + `<div class="grid" data-list>${data.students.filter(hit).map(person).join("") || none("No students here yet.")}</div><form class="c" data-add style="margin-top:10px;max-width:560px"><h2>Open the website for someone</h2><p class="mu">For cash payments, or to try the site yourselves. It sets which programs you open by hand.</p><input class="in" name="name" placeholder="Name" aria-label="Name"><input class="in" name="phone" inputmode="tel" placeholder="WhatsApp number" aria-label="WhatsApp number"><div class="row">${Object.entries(NAMES).map(([k, t]) => `<label class="k"><input type="checkbox" name="p" value="${k}"> ${t}</label>`).join("")}</div><label class="k"><input type="checkbox" name="off"> Team member, keep off the ranking</label><button class="u">Open it</button></form>`
      : `<div class="grid">${data.reports.map((r) => question(r.item, r.full, r.n)).join("") + data.removed.map((r) => question(r.item, r.full, 0, true)).join("") || none("Nobody has reported a question.")}</div>`;
    box.innerHTML = `<div class="top"><h1>Team page</h1><div style="display:flex;gap:8px"><button data-do="load">Refresh</button><button data-do="out">Lock</button></div></div><div class="tabs">${T.map(([k, t]) => `<button class="${k === tab ? "on" : ""}" data-tab="${k}" aria-pressed="${k === tab}">${t}</button>`).join("")}</div>${body}`;
  }
  async function work(btn, f) { if (btn) btn.disabled = true; try { await f(); } catch (e) { if (e.message === "signed_out") forget(); say(WORDS[e.message] ?? "That did not work. Try again."); if (btn) btn.disabled = false; } }
  const load = async () => { data = await call("team"); $("#say").classList.remove("on"); draw(); };
  const make = async (phone) => { codes[phone] = await call("team_code", { phone }); await load(); };

  box.addEventListener("submit", (e) => {
    e.preventDefault(); const f = e.target, b = $("button.g, button.u", f);
    if (f.dataset.add != null) return work(b, async () => { const r = await call("team_add", { name: f.elements.name.value, phone: f.elements.phone.value, programs: [...f.querySelectorAll('[name="p"]:checked')].map((x) => x.value), off_board: f.elements.off.checked }); find = r.phone; await make(r.phone); say("Open. Now send the code."); });
    key = f.elements.key.value.trim(); const stay = f.elements.stay.checked;
    work(b, async () => { await load(); try { (stay ? localStorage : sessionStorage).setItem("ssp-team", key); } catch {} });
  });
  box.addEventListener("input", (e) => { if (e.target.name !== "find") return; find = e.target.value; const at = e.target.selectionStart; draw(); const i = $('[name="find"]', box); i.focus(); i.setSelectionRange(at, at); });
  box.addEventListener("click", (e) => {
    const b = e.target.closest("button"), d = b?.dataset; if (!d) return;
    if (d.tab) { tab = d.tab; find = ""; return draw(); }
    if (d.do === "load") return work(b, load);
    if (d.do === "out") { try { sessionStorage.removeItem("ssp-team"); } catch {} return forget(); }
    if (d.do === "code") return work(b, () => make(d.phone));
    if (d.do === "nick") return work(b, async () => { await call("team_nick", { phone: d.phone }); await load(); });
    if (d.do === "verdict") return work(b, async () => { await call("team_verdict", { item: d.item, verdict: d.verdict }); await load(); });
    if (d.do === "status") return work(b, async () => {
      const r = await call("team_status", { id: +d.id, status: d.status });
      // The first time a payment is verified, its code is made at once.
      if (d.status === "verified" && !data.students.find((s) => s.phone === r.phone)?.code_at) return make(r.phone);
      await load();
    });
  });
  draw(); if (key) work(null, load);
})();
