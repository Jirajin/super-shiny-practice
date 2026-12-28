/* The team's page: check payments, send codes, see students, decide on reported questions. */
(() => {
  const API = "https://waxvtvontkilcscnhtaw.supabase.co/functions/v1/practice", SITE = "https://practice.supershinymocks.com", $ = (s, r = document) => r.querySelector(s), box = $("#team"), esc = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"), fmt = (n) => Number(n).toLocaleString("en-US");
  const NAMES = { english: "English Session", maths: "Math Session", mocks: "Mocks" }, PRICE = { english: 1000, maths: 1000, mocks: 3000 }, BUNDLE = 4500;
  const WORDS = { signed_out: "That key does not work.", bad_phone: "That is not a Bangladeshi mobile number.", bad_request: "Fill in the name, the number and at least one program.", no_student: "Verify the payment first.", bad_coupon: "Use 3 to 20 English letters and numbers for the code.", bad_discount: "Use 1 to 4,500 taka, or 1 to 100 percent.", coupon_exists: "That code is already on your list.", coupon_used: "Someone has used this code, so it stays. Turn it off instead.", offline: "No internet right now. Try again." };
  const price = (p) => (p.length === 3 ? BUNDLE : p.reduce((s, x) => s + PRICE[x], 0)), when = (t) => (t ? new Date(t).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }) : "never");
  let key = null, data = null, tab = "pay", find = "", codes = {}, open = new Set(), hush; try { key = sessionStorage.getItem("ssp-team") ?? localStorage.getItem("ssp-team"); } catch {}
  const say = (t) => { const e = $("#say"); e.textContent = t; e.classList.add("on"); clearTimeout(hush); hush = setTimeout(() => e.classList.remove("on"), 4000); };
  async function call(a, b = {}) { let r; try { r = await (await fetch(API, { method: "POST", body: JSON.stringify({ a, t: key, ...b }) })).json(); } catch { throw new Error("offline"); } if (r.error) throw new Error(r.error); return r; }
  const forget = () => { try { localStorage.removeItem("ssp-team"); } catch {} key = data = null; draw(); };
  const programs = (p) => (p.length ? p.map((x) => NAMES[x]).join(", ") : "Nothing open");
  const message = (c) => `Hi ${c.name.split(" ")[0]}, your Super Shiny practice website is open.\n\n${SITE}\n\nSign in with this WhatsApp number and the code ${c.code}. It works on two devices, so please keep it to yourself.`;
  const codeBlock = (phone) => { const c = codes[phone]; return c ? `<div class="big">${c.code.slice(0, 3)} ${c.code.slice(3)}</div><p class="mu">Shown only now. Making a new code stops this one.</p><a class="go g" target="_blank" rel="noopener noreferrer" href="https://wa.me/88${phone}?text=${encodeURIComponent(message(c))}">Open WhatsApp with the message</a>` : ""; };

  /* The same sum as on the enrol form: nothing off when the code needs the mocks (or all three) and they were not chosen. */
  const plain = (c) => String(c ?? "").replace(/\s/g, "").toUpperCase(), couponOf = (e) => (e.coupon ? data.coupons.find((c) => c.code === plain(e.coupon)) : null), cut = (n, c) => (c ? Math.min(n, Math.round(c.taka ?? (n * c.percent) / 100)) : 0), offers = (c) => (c.taka ? `${fmt(c.taka)} taka off` : `${c.percent}% off`) + (c.needs_mocks ? " with the mocks" : c.all_three ? " all three programs" : ""), fits = (e, c) => (c?.needs_mocks ? e.programs.includes("mocks") : !c?.all_three || e.programs.length === 3);
  const state = (e) => `<span class="tag ${e.status === "verified" ? "g" : e.status === "problem" ? "r" : "u"}" style="flex:none">${e.status === "checking" ? "To check" : e.status === "verified" ? "Verified" : "Problem"}</span>`;

  function payment(e) {
    const full = price(e.programs), with_ = couponOf(e), fair = fits(e, with_), want = full - (fair ? cut(full, with_) : 0), short = e.amount < want, sent = data.students.find((s) => s.phone === e.whatsapp)?.code_at, twin = data.enrolments.some((x) => x.id !== e.id && x.transaction_id === e.transaction_id);
    return `<article class="c ${e.status === "checking" ? "hot" : ""}"><div class="row" style="align-items:center"><h2 style="flex:1">${esc(e.name)}</h2>${state(e)}</div>
      <dl><dt>Paid</dt><dd>${fmt(e.amount)} taka by ${e.method === "bkash" ? "bKash" : "Nagad"}</dd><dt>Transaction</dt><dd>${esc(e.transaction_id)}</dd><dt>Sent from</dt><dd>${esc(e.sent_from)}</dd><dt>Reference</dt><dd>${esc(e.reference)}</dd><dt>For</dt><dd>${programs(e.programs)}</dd><dt>Unit</dt><dd>${esc(e.applying_to)}</dd><dt>WhatsApp</dt><dd>${esc(e.whatsapp)}</dd>${e.coupon ? `<dt>Coupon</dt><dd>${esc(e.coupon)}${with_ ? `, ${offers(with_)}` : ""}</dd>` : ""}<dt>Filled in</dt><dd>${when(e.created_at)}</dd></dl>
      ${short ? `<p class="warn">This costs ${fmt(want)} taka${with_ ? (fair ? ` with ${esc(with_.code)}` : `. The code ${esc(with_.code)} only works ${with_.needs_mocks ? "with the mocks" : "for all three programs"}`) : e.coupon ? `. The code ${esc(e.coupon)} is not on your list` : ", and no coupon was used"}.</p>` : ""}${twin ? `<p class="warn">Another form has the same transaction ID.</p>` : ""}
      ${e.status === "verified" ? codeBlock(e.whatsapp) || `<p class="mu">${sent ? `Code made ${when(sent)}.` : "No code yet."}</p>` : `<p class="mu">Find this transaction ID and amount in your ${e.method === "bkash" ? "bKash" : "Nagad"} app first.</p>`}
      <div class="row">${e.status === "verified" ? `<button data-do="code" data-phone="${e.whatsapp}" class="${sent ? "" : "u"}">${sent ? "Make a new code" : "Make the code"}</button>` : `<button class="g" data-do="status" data-id="${e.id}" data-status="verified">The money is there</button>`}${e.status === "problem" ? "" : `<button data-do="status" data-id="${e.id}" data-status="problem">Problem</button>`}</div></article>`;
  }
  function person(s) {
    return `<article class="c"><div><h2>${esc(s.name)}</h2><p class="mu">${s.nick ? `${esc(s.nick)} on the ranking` : "Has not signed in yet"}${s.off_board ? ", kept off it" : ""}</p></div><dl><dt>Open</dt><dd>${programs(s.programs)}</dd><dt>Answered</dt><dd>${fmt(s.n)}${s.n ? `, ${Math.round(s.correct / s.n * 100)}% right` : ""}</dd><dt>Points</dt><dd>${fmt(s.pts)}, ${fmt(s.week)} this week</dd><dt>Last seen</dt><dd>${when(s.seen_at)}</dd><dt>WhatsApp</dt><dd>${esc(s.phone)}</dd></dl>${codeBlock(s.phone)}<div class="row"><button data-do="code" data-phone="${s.phone}">${s.code_at ? "Make a new code" : "Make the code"}</button>${s.nick ? `<button data-do="nick" data-phone="${s.phone}">Clear the nickname</button>` : ""}</div></article>`;
  }
  function coupon(c) {
    const used = data.enrolments.filter((e) => e.coupon && plain(e.coupon) === c.code), people = (l) => new Set(l.map((e) => e.whatsapp)).size, paid = used.filter((e) => e.status === "verified"), up = people(used.filter((e) => e.status !== "problem"));
    return `<article class="c"><div class="row" style="align-items:center"><h2 style="flex:1;overflow-wrap:anywhere">${esc(c.code)}</h2><span class="tag ${c.lost ? "r" : c.active ? "g" : ""}" style="flex:none${c.lost || c.active ? "" : ";background:var(--d2)"}">${c.lost ? "Not on your list" : c.active ? "On" : "Off"}</span></div>${c.lost ? "" : `<p class="mu">${offers(c)}${c.note ? `, for ${esc(c.note)}` : ""}</p>`}
      <div class="nums"><div><b>${up}</b>signed up</div><div><b>${people(paid)}</b>paid</div><div><b>${fmt(paid.reduce((s, e) => s + e.amount, 0))}</b>taka in</div></div>
      ${used.length ? `<details ${open.has(c.code) ? "open" : ""} data-code="${esc(c.code)}"><summary>Who used it</summary><ul>${used.map((e) => `<li><div><strong>${esc(e.name)}</strong><span class="mu">${esc(e.whatsapp)}, ${fmt(e.amount)} taka, ${when(e.created_at)}</span></div>${state(e)}</li>`).join("")}</ul></details>` : `<p class="mu">Nobody has used it yet.</p>`}
      ${c.lost ? "" : `<div class="row"><button data-do="coupon" data-code="${c.code}" data-active="${c.active ? "" : 1}">${c.active ? "Turn it off" : "Turn it on"}</button>${used.length ? "" : `<button data-do="uncoupon" data-code="${c.code}">Delete</button>`}</div>`}</article>`;
  }
  const question = (item, f, n, removed) => `<article class="c">${f ? `<p class="mu">${removed ? "Removed" : `Reported by ${n}${n > 2 ? ", so students don't get it now" : ""}`}</p><h2 style="font-size:19px;letter-spacing:-.01em">${esc(f.q)}</h2><ol type="A">${f.o.map((o, i) => `<li class="${i === f.a ? "a" : ""}">${esc(o)}</li>`).join("")}</ol><p class="mu">${esc(f.x)}</p>` : `<p>This question is no longer in the bank.</p>`}<p class="mu" style="font-size:14px">${esc(item)}</p><div class="row">${removed ? "" : `<button class="r" data-do="verdict" data-item="${esc(item)}" data-verdict="removed">Remove it</button>`}<button class="${removed ? "" : "g"}" data-do="verdict" data-item="${esc(item)}" data-verdict="fine">${removed ? "Bring it back" : "It is fine"}</button></div></article>`;

  /* Codes on payment forms that the team never made, or that came from the old list. */
  const lost = () => [...new Set(data.enrolments.filter((e) => e.coupon && !couponOf(e)).map((e) => plain(e.coupon)))].map((code) => ({ code, lost: true }));

  function draw() {
    if (!key || !data) { box.innerHTML = `<form style="max-width:420px;margin:12vh auto 0;display:grid;gap:12px"><h1>Team page</h1><input class="in" name="key" type="password" autocomplete="current-password" placeholder="Your team key" aria-label="Your team key"><label class="k"><input type="checkbox" name="stay"> Remember it on this phone</label><button class="g">Open</button></form>`; return; }
    const wait = data.enrolments.filter((e) => e.status === "checking").length, hit = (x) => !find || `${x.name} ${x.whatsapp ?? x.phone} ${x.transaction_id ?? ""} ${x.nick ?? ""}`.toLowerCase().includes(find.toLowerCase());
    const order = { checking: 0, problem: 1, verified: 2 }, T = [["pay", `Payments${wait ? ` ${wait}` : ""}`], ["who", `Students<i> ${data.students.length}</i>`], ["off", `Coupons${data.coupons.length ? `<i> ${data.coupons.length}</i>` : ""}`], ["bad", `Questions${data.reports.length ? ` ${data.reports.length}` : ""}`]];
    const search = `<input class="in" name="find" placeholder="Search a name or number" aria-label="Search" value="${esc(find)}" style="background:var(--d);margin-bottom:10px">`, none = (t) => `<p class="mu" style="padding:20px 6px">${t}</p>`;
    const body = tab === "pay" ? search + `<div class="grid" data-list>${data.enrolments.filter(hit).sort((a, b) => order[a.status] - order[b.status] || b.id - a.id).map(payment).join("") || none("No payments here yet.")}</div>`
      : tab === "who" ? search + `<div class="grid" data-list>${data.students.filter(hit).map(person).join("") || none("No students here yet.")}</div><form class="c" data-add style="margin-top:10px;max-width:560px"><h2>Open the website for someone</h2><p class="mu">For cash payments, or to try the site yourselves. It sets which programs you open by hand.</p><input class="in" name="name" placeholder="Name" aria-label="Name"><input class="in" name="phone" inputmode="tel" placeholder="WhatsApp number" aria-label="WhatsApp number"><div class="row">${Object.entries(NAMES).map(([k, t]) => `<label class="k"><input type="checkbox" name="p" value="${k}"> ${t}</label>`).join("")}</div><label class="k"><input type="checkbox" name="off"> Team member, keep off the ranking</label><button class="u">Open it</button></form>`
      : tab === "off" ? `<form class="c" data-coupon style="margin-bottom:10px;max-width:560px"><h2>Add a coupon</h2><input class="in" name="code" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Code, like RAFI200" aria-label="Code" style="text-transform:uppercase"><div class="pick"><input class="in" name="off" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="Discount" aria-label="Discount"><label><input type="radio" name="kind" value="taka" checked><span>Taka</span></label><label><input type="radio" name="kind" value="percent"><span>Percent</span></label></div><input class="in" name="note" maxlength="60" autocomplete="off" placeholder="Who is it for? Only you see this" aria-label="Who is it for"><label class="k"><input type="checkbox" name="mocks" checked> Only when they buy the mocks</label><button class="u">Add it</button></form><div class="grid">${[...data.coupons, ...lost()].map(coupon).join("") || none("No coupons yet.")}</div>`
      : `<div class="grid">${data.reports.map((r) => question(r.item, r.full, r.n)).join("") + data.removed.map((r) => question(r.item, r.full, 0, true)).join("") || none("Nobody has reported a question.")}</div>`;
    box.innerHTML = `<div class="top"><h1>Team page</h1><div style="display:flex;gap:8px"><button data-do="load">Refresh</button><button data-do="out">Lock</button></div></div><div class="tabs">${T.map(([k, t]) => `<button class="${k === tab ? "on" : ""}" data-tab="${k}" aria-pressed="${k === tab}">${t}</button>`).join("")}</div>${body}`;
  }
  async function work(btn, f) { if (btn) btn.disabled = true; try { await f(); } catch (e) { if (e.message === "signed_out") forget(); say(WORDS[e.message] ?? "That did not work. Try again."); if (btn) btn.disabled = false; } }
  const load = async () => { data = await call("team"); data.coupons ??= []; $("#say").classList.remove("on"); draw(); };
  const make = async (phone) => { codes[phone] = await call("team_code", { phone }); await load(); };

  box.addEventListener("submit", (e) => {
    e.preventDefault(); const f = e.target, b = $("button.g, button.u", f);
    if (f.dataset.add != null) return work(b, async () => { const r = await call("team_add", { name: f.elements.name.value, phone: f.elements.phone.value, programs: [...f.querySelectorAll('[name="p"]:checked')].map((x) => x.value), off_board: f.elements.off.checked }); find = r.phone; await make(r.phone); say("Open. Now send the code."); });
    if (f.dataset.coupon != null) return work(b, async () => { const v = (n) => f.elements[n].value; const r = await call("team_coupon_add", { code: v("code"), off: v("off"), kind: v("kind"), note: v("note"), needs_mocks: f.elements.mocks.checked }); await load(); say(`${r.code} is ready.`); });
    key = f.elements.key.value.trim(); const stay = f.elements.stay.checked;
    work(b, async () => { await load(); try { (stay ? localStorage : sessionStorage).setItem("ssp-team", key); } catch {} });
  });
  box.addEventListener("input", (e) => { if (e.target.name !== "find") return; find = e.target.value; const at = e.target.selectionStart; draw(); const i = $('[name="find"]', box); i.focus(); i.setSelectionRange(at, at); });
  box.addEventListener("toggle", (e) => { const c = e.target.dataset?.code; if (c) open[e.target.open ? "add" : "delete"](c); }, true);
  box.addEventListener("click", (e) => {
    const b = e.target.closest("button"), d = b?.dataset; if (!d) return;
    if (d.tab) { tab = d.tab; find = ""; return draw(); }
    if (d.do === "load") return work(b, load);
    if (d.do === "out") { try { sessionStorage.removeItem("ssp-team"); } catch {} return forget(); }
    if (d.do === "code") return work(b, () => make(d.phone));
    if (d.do === "nick") return work(b, async () => { await call("team_nick", { phone: d.phone }); await load(); });
    if (d.do === "coupon") return work(b, async () => { await call("team_coupon_active", { code: d.code, active: !!d.active }); await load(); });
    if (d.do === "uncoupon") return work(b, async () => { await call("team_coupon_delete", { code: d.code }); await load(); });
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
