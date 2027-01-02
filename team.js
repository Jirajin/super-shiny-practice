/* The team's page: check payments, send codes, see students, decide on reported questions. */
(() => {
  const API = "https://waxvtvontkilcscnhtaw.supabase.co/functions/v1/practice", SITE = "https://practice.supershinymocks.com", $ = (s, r = document) => r.querySelector(s), box = $("#team"), esc = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"), fmt = (n) => Number(n).toLocaleString("en-US");
  const NAMES = { english: "English Session", maths: "Math Session", mocks: "Offline mocks", online: "Online mocks" };
  /* The same prices as on the enrol form (src/lib/program.ts there). Change both together. */
  const PRICE = { english: 1000, maths: 1000, mocks: 3000, online: 2000 }, SAVING = 500;
  const WORDS = { signed_out: "That key does not work.", bad_phone: "That is not a Bangladeshi mobile number.", bad_request: "Fill in the name, the number and at least one program.", no_student: "Verify the payment first.", bad_coupon: "Use 3 to 20 English letters and numbers for the code.", bad_discount: "Use 1 to 4,500 taka, or 1 to 100 percent.", coupon_exists: "That code is already on your list.", coupon_used: "Someone has used this code, so it stays. Turn it off instead.", offline: "No internet right now. Try again." };
  const kinds = (p, online) => p.map((x) => (x === "mocks" && online ? "online" : x)), price = (p, online) => kinds(p, online).reduce((s, x) => s + PRICE[x], 0) - (p.length === 3 ? SAVING : 0), when = (t) => (t ? new Date(t).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }) : "never");
  let key = null, data = null, tab = "pay", find = "", codes = {}, open = new Set(), hush; try { key = sessionStorage.getItem("ssp-team") ?? localStorage.getItem("ssp-team"); } catch {}
  const say = (t) => { const e = $("#say"); e.textContent = t; e.classList.add("on"); clearTimeout(hush); hush = setTimeout(() => e.classList.remove("on"), 4000); };
  async function call(a, b = {}) { let r; try { r = await (await fetch(API, { method: "POST", body: JSON.stringify({ a, t: key, ...b }) })).json(); } catch { throw new Error("offline"); } if (r.error) throw new Error(r.error); return r; }
  const forget = () => { try { localStorage.removeItem("ssp-team"); } catch {} key = data = D.all = D.one = D.id = D.text = D.seen = null; draw(); };
  const programs = (p, online) => (p.length ? kinds(p, online).map((x) => NAMES[x]).join(", ") : "Nothing open");
  const message = (c) => `Hi ${c.name.split(" ")[0]}, your Super Shiny practice website is open.\n\n${SITE}\n\nSign in with this WhatsApp number and the code ${c.code}. It works on two devices, so please keep it to yourself.${c.group ? `\n\nJoin our WhatsApp group too:\n${c.group}` : ""}`;
  const codeBlock = (phone) => { const c = codes[phone]; return c ? `<div class="big">${c.code.slice(0, 3)} ${c.code.slice(3)}</div><p class="mu">Shown only now. Making a new code stops this one.</p><a class="go g" target="_blank" rel="noopener noreferrer" href="https://wa.me/88${phone}?text=${encodeURIComponent(message(c))}">Open WhatsApp with the message</a>` : ""; };

  /* The same sum as on the enrol form: nothing off when the code needs the mocks (or all three) and they were not chosen. */
  const plain = (c) => String(c ?? "").replace(/\s/g, "").toUpperCase(), couponOf = (e) => (e.coupon ? data.coupons.find((c) => c.code === plain(e.coupon)) : null), cut = (n, c) => (c ? Math.min(n, Math.round(c.taka ?? (n * c.percent) / 100)) : 0), offers = (c) => (c.taka ? `${fmt(c.taka)} taka off` : `${c.percent}% off`) + (c.needs_mocks ? " with the mocks" : c.all_three ? " all three programs" : ""), fits = (e, c) => (c?.needs_mocks ? e.programs.includes("mocks") : !c?.all_three || e.programs.length === 3);
  const state = (e) => `<span class="tag ${e.status === "verified" ? "g" : e.status === "problem" ? "r" : "u"}" style="flex:none">${e.status === "checking" ? "To check" : e.status === "verified" ? "Verified" : "Problem"}</span>`;

  function payment(e) {
    const full = price(e.programs, e.online), with_ = couponOf(e), fair = fits(e, with_), want = full - (fair ? cut(full, with_) : 0), short = e.amount < want, sent = data.students.find((s) => s.phone === e.whatsapp)?.code_at, twin = data.enrolments.some((x) => x.id !== e.id && x.transaction_id === e.transaction_id);
    return `<article class="c ${e.status === "checking" ? "hot" : ""}"><div class="row" style="align-items:center"><h2 style="flex:1">${esc(e.name)}</h2>${state(e)}</div>
      <dl><dt>Paid</dt><dd>${fmt(e.amount)} taka by ${e.method === "bkash" ? "bKash" : "Nagad"}</dd><dt>Transaction</dt><dd>${esc(e.transaction_id)}</dd><dt>Sent from</dt><dd>${esc(e.sent_from)}</dd><dt>Reference</dt><dd>${esc(e.reference)}</dd><dt>For</dt><dd>${programs(e.programs, e.online)}</dd><dt>Unit</dt><dd>${esc(e.applying_to)}</dd><dt>WhatsApp</dt><dd>${esc(e.whatsapp)}</dd>${e.coupon ? `<dt>Coupon</dt><dd>${esc(e.coupon)}${with_ ? `, ${offers(with_)}` : ""}</dd>` : ""}<dt>Filled in</dt><dd>${when(e.created_at)}</dd></dl>
      ${short ? `<p class="warn">This costs ${fmt(want)} taka${with_ ? (fair ? ` with ${esc(with_.code)}` : `. The code ${esc(with_.code)} only works ${with_.needs_mocks ? "with the mocks" : "for all three programs"}`) : e.coupon ? `. The code ${esc(e.coupon)} is not on your list` : ", and no coupon was used"}.</p>` : ""}${twin ? `<p class="warn">Another form has the same transaction ID.</p>` : ""}
      ${e.status === "verified" ? codeBlock(e.whatsapp) || `<p class="mu">${sent ? `Code made ${when(sent)}.` : "No code yet."}</p>` : `<p class="mu">Find this transaction ID and amount in your ${e.method === "bkash" ? "bKash" : "Nagad"} app first.</p>`}
      <div class="row">${e.status === "verified" ? `<button data-do="code" data-phone="${e.whatsapp}" class="${sent ? "" : "u"}">${sent ? "Make a new code" : "Make the code"}</button>` : `<button class="g" data-do="status" data-id="${e.id}" data-status="verified">The money is there</button>`}${e.status === "problem" ? "" : `<button data-do="status" data-id="${e.id}" data-status="problem">Problem</button>`}</div></article>`;
  }
  function person(s) {
    return `<article class="c"><div><h2>${esc(s.name)}</h2><p class="mu">${s.nick ? `${esc(s.nick)} on the ranking` : "Has not signed in yet"}${s.off_board ? ", kept off it" : ""}</p></div><dl><dt>Open</dt><dd>${programs(s.programs, s.online)}</dd><dt>Answered</dt><dd>${fmt(s.n)}${s.n ? `, ${Math.round(s.correct / s.n * 100)}% right` : ""}</dd><dt>Points</dt><dd>${fmt(s.pts)}, ${fmt(s.week)} this week</dd><dt>Last seen</dt><dd>${when(s.seen_at)}</dd><dt>WhatsApp</dt><dd>${esc(s.phone)}</dd></dl>${codeBlock(s.phone)}<div class="row"><button data-do="code" data-phone="${s.phone}">${s.code_at ? "Make a new code" : "Make the code"}</button>${s.nick ? `<button data-do="nick" data-phone="${s.phone}">Clear the nickname</button>` : ""}</div></article>`;
  }
  function coupon(c) {
    const used = data.enrolments.filter((e) => e.coupon && plain(e.coupon) === c.code), people = (l) => new Set(l.map((e) => e.whatsapp)).size, paid = used.filter((e) => e.status === "verified"), up = people(used.filter((e) => e.status !== "problem"));
    return `<article class="c"><div class="row" style="align-items:center"><h2 style="flex:1;overflow-wrap:anywhere">${esc(c.code)}</h2><span class="tag ${c.lost ? "r" : c.active ? "g" : ""}" style="flex:none${c.lost || c.active ? "" : ";background:var(--d2)"}">${c.lost ? "Not on your list" : c.active ? "On" : "Off"}</span></div>${c.lost ? "" : `<p class="mu">${offers(c)}${c.note ? `, for ${esc(c.note)}` : ""}</p>`}
      <div class="nums"><div><b>${up}</b>signed up</div><div><b>${people(paid)}</b>paid</div><div><b>${fmt(paid.reduce((s, e) => s + e.amount, 0))}</b>taka in</div></div>
      ${used.length ? `<details ${open.has(c.code) ? "open" : ""} data-code="${esc(c.code)}"><summary>Who used it</summary><ul>${used.map((e) => `<li><div><strong>${esc(e.name)}</strong><span class="mu">${esc(e.whatsapp)}, ${fmt(e.amount)} taka, ${when(e.created_at)}</span></div>${state(e)}</li>`).join("")}</ul></details>` : `<p class="mu">Nobody has used it yet.</p>`}
      ${c.lost ? "" : `<div class="row"><button data-do="coupon" data-code="${c.code}" data-active="${c.active ? "" : 1}">${c.active ? "Turn it off" : "Turn it on"}</button>${used.length ? "" : `<button data-do="uncoupon" data-code="${c.code}">Delete</button>`}</div>`}</article>`;
  }
  const question = (item, f, n, removed) => `<article class="c">${f ? `<p class="mu">${removed ? "Removed" : `Reported by ${n}${n > 2 ? ", so students don't get it now" : ""}`}</p><h2 style="font-size:19px;letter-spacing:-.01em">${esc(f.q)}</h2><ol type="A">${f.o.map((o, i) => `<li class="${i === f.a ? "a" : ""}">${esc(o)}</li>`).join("")}</ol><p class="mu" style="white-space:pre-line">${esc(f.x)}</p>` : `<p>This question is no longer in the bank.</p>`}<p class="mu" style="font-size:14px">${esc(item)}</p><div class="row">${removed ? "" : `<button class="r" data-do="verdict" data-item="${esc(item)}" data-verdict="removed">Remove it</button>`}<button class="${removed ? "" : "g"}" data-do="verdict" data-item="${esc(item)}" data-verdict="fine">${removed ? "Bring it back" : "It is fine"}</button></div></article>`;

  /* Codes on payment forms that the team never made, or that came from the old list. */
  const lost = () => [...new Set(data.enrolments.filter((e) => e.coupon && !couponOf(e)).map((e) => plain(e.coupon)))].map((code) => ({ code, lost: true }));

  /* ---- the mock desk ---- */
  Object.assign(WORDS, { bad_title: "Give the mock a name.", bad_time: "Choose a date and a time.", bad_paper: "Fix the problems first.", mock_started: "Someone has already started, so this can't change.", mock_used: "This mock has students or results in it, so it stays.", mock_running: "The mock has to end first.", no_mock: "This mock is not here any more.", mock_answers: "Offline answers are saved for this paper, so the questions stay. You can still correct a right answer." });
  const PART = { english: "English", gk: "GK", maths: "Maths" }, LET = "ABCDE", num = (n) => String(+Number(n).toFixed(2)).replace("-", "\u2212"), many = (n, w) => `${fmt(n)} ${w}${n === 1 ? "" : "s"}`, sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  const local = (t) => (t ? new Date(Date.parse(t) + 6 * 36e5).toISOString().slice(0, 16) : ""), utc = (v) => (v ? v + ":00+06:00" : ""), long = (ms) => { const s = Math.round(ms / 1000), m = Math.floor(s / 60); return m ? `${m} min ${s % 60} s` : `${s} s`; };
  /* view: which mock is open, and which part of it. text and seen hold a paper that is not saved yet. */
  const D = { all: null, id: null, one: null, part: "time", text: null, seen: null, rows: "", bad: [], fix: null, who: new Set(), pad: { who: "", got: [], at: 0 }, done: null };
  const mocks = () => D.all?.mocks ?? [], mockOf = () => mocks().find((m) => m.id === D.id);
  const stageOf = (m) => { const now = Date.now(), a = Date.parse(m.opens), z = Date.parse(m.ends); return now >= z ? (m.results && Date.parse(m.results) <= now ? ["Results out", "g"] : ["Results hidden", "r"]) : now >= a ? (m.shown ? ["Running", "r"] : ["Not shown", ""]) : m.shown ? ["Coming", "u"] : ["Draft", ""]; };
  const tag = ([t, c]) => `<span class="tag ${c}" style="flex:none${c ? "" : ";background:var(--d2)"}">${t}</span>`, field = (label, input) => `<label class="f"><span>${label}</span>${input}</label>`;
  const askN = (m) => (m.n.english ?? 0) + (m.n.gk ?? 0) + (m.n.maths ?? 0);
  async function loadDesk() { const [a, o] = await Promise.all([call("team_mocks"), D.id ? call("team_mock", { mock: D.id }) : null]); D.all = a; D.one = o; draw(); }
  const openMock = async (id) => { Object.assign(D, { id, one: await call("team_mock", { mock: id }), part: "time", text: null, seen: null, rows: "", bad: [], fix: null, pad: { who: "", got: [], at: 0 }, done: null }); draw(); scrollTo(0, 0); };

  function timeForm(m) {
    const last = mocks().at(-1), on = m?.online > 0;
    return `<form class="c" data-mock><h2>${m ? "Name and time" : "Add a mock"}</h2>${field("Name", `<input class="in" name="title" maxlength="40" autocomplete="off" value="${esc(m?.title ?? `Mock ${mocks().length + 1}`)}">`)}
      ${field("Starts, Dhaka time", `<input class="in" name="opens" type="datetime-local" ${on ? "disabled" : ""} value="${local(m?.opens)}">`)}
      <div class="two">${field("Minutes", `<input class="in" name="minutes" inputmode="numeric" maxlength="3" value="${m?.minutes ?? last?.minutes ?? 60}">`)}${field("Doors open, minutes", `<input class="in" name="late" inputmode="numeric" maxlength="2" value="${m?.late ?? last?.late ?? 10}">`)}</div>
      <label class="k"><input type="checkbox" name="shown" ${m?.shown ? "checked" : ""} ${on ? "disabled" : ""}> Students can see it on their Mocks page</label>${on ? `<p class="mu">Someone has started, so the start stays. You can still add minutes.</p>` : ""}<button class="u">${m ? "Save" : "Add it"}</button></form>`;
  }
  function resultsForm(m) {
    const now = Date.now(), over = now >= Date.parse(m.ends), at = m.results && Date.parse(m.results), out = at && at <= now;
    return `<form class="c" data-out><div class="row" style="align-items:center"><h2 style="flex:1">Results</h2>${tag(out ? ["Students see them", "g"] : at ? ["Set", "u"] : ["Hidden", ""])}</div><p class="mu">${out ? `Open since ${when(m.results)}.` : at ? `They open ${when(m.results)}.` : "Students see marks, answers and the ranking only after you open them."}</p>
      ${out ? "" : field("Open them at, Dhaka time", `<input class="in" name="at" type="datetime-local" value="${local(m.results)}">`)}<div class="row">${out ? "" : `<button class="u">Set the time</button>`}${over && !out ? `<button type="button" class="g" data-do="outnow">Open them now</button>` : ""}${at ? `<button type="button" data-do="hide">Hide them</button>` : ""}</div>${over && !out && !m.offline ? `<p class="warn">No offline marks are in yet, so the ranking would be empty.</p>` : ""}</form>`;
  }
  const asked = (q, i, live) => `<article class="c q"><div class="row" style="align-items:center"><p class="mu" style="flex:1">${i}. ${PART[q.sec]}${q.topic && q.topic !== q.sec ? `, ${esc(q.topic)}` : ""}</p>${live && q.n ? `<span class="tag ${q.r / q.n < .35 ? "r" : ""}" style="flex:none${q.r / q.n < .35 ? "" : ";background:var(--d2)"}">${Math.round(q.r / q.n * 100)}% right</span>` : ""}</div>${q.passage ? `<details><summary>Passage</summary><p class="pre">${esc(q.passage)}</p></details>` : ""}<h3 class="pre">${esc(q.q)}</h3>
      <ol type="A">${q.options.map((o, j) => `<li class="${j === q.answer ? "a" : ""}">${D.fix === q.id ? `<button data-do="key" data-q="${q.id}" data-to="${j}" ${j === q.answer ? "disabled" : ""}>${esc(o)}</button>` : esc(o)}</li>`).join("")}</ol>${q.why ? `<p class="mu">${esc(q.why)}</p>` : ""}${live && q.n ? `<p class="mu">${many(q.w, "wrong answer")}, ${q.n - q.r - q.w} blank${q.ms ? `, ${long(+q.ms)} each online` : ""}</p>` : ""}${q.made ? `<p class="mu">Made by the engine. Each student gets different numbers.</p>` : live && q.id ? `<div class="row"><button data-do="fix" data-q="${q.id}">${D.fix === q.id ? "Keep it as it is" : "Change the right answer"}</button></div>` : ""}${D.fix === q.id && q.id ? `<p class="mu">Tap the right option. ${q.n ? "Everyone who finished is marked again." : ""}</p>` : ""}</article>`;
  const HOW = `Write the mock paper as plain text in exactly this form.

ENGLISH

1. Choose the word closest in meaning to ABATE.
A) lessen
B) grow
C) begin
D) keep
Answer: A
Why: To abate is to become less.
Topic: vocabulary

Passage: Put the whole passage here.

2. The first question about the passage?
A) one
B) two
C) three
D) four
Answer: C
Why: One short reason.

End of passage

GK
(10 questions, same form)

MATHS
(40 questions, same form)

Rules:
- Start each part with its heading: ENGLISH, GK or MATHS.
- The real exam has 25 English, 10 GK and 40 maths and analytical questions.
- Number the questions from 1 in each part. Give four options, one right.
- Each question needs an Answer line. Why and Topic are extra, but the student's report uses them.
- English topics: vocabulary, grammar, prepositions, idioms.
- Maths topics: percent, ratio, speed, algebra, geometry, numbers, logic, series, probability, data.
- No tables, pictures or formatting codes. Write fractions as 3/4 and powers as x².`;
  function paperPart(m) {
    const Q = D.one.questions, edit = D.text != null || !Q.length, s = D.seen;
    if (!edit) {
      const hard = Q.filter((q) => q.n).sort((a, b) => a.r / a.n - b.r / b.n).slice(0, 5), c = {};
      const cards = Q.map((q) => [q, (c[q.sec] = (c[q.sec] ?? 0) + 1)]);
      return `<div class="c" style="margin-bottom:10px">${counts(m.n)}${hard.length ? `<p>Hardest so far: ${hard.map((q) => { const [, i] = cards.find((x) => x[0] === q); return `${PART[q.sec]} ${i}`; }).join(", ")}</p>` : ""}${m.online || D.one.results.some((r) => r.picks) ? `<p class="mu">${m.online ? "Someone has started" : "Offline answers are saved"}, so the paper stays. You can still correct a right answer.</p>` : `<div class="row"><button data-do="edit">Change the questions</button></div>`}</div><div class="grid">${cards.map(([q, i]) => asked(q, i, true)).join("")}</div>`;
    }
    return `<form class="c" data-paper style="margin-bottom:10px"><h2>${Q.length ? "Change the questions" : "Add the questions"}</h2><p class="mu">Paste all of them at once. Nothing is saved until you have seen them.</p><textarea class="in" name="text" spellcheck="false" placeholder="Paste the whole paper here" aria-label="The paper">${esc(D.text ?? "")}</textarea><div class="row"><button class="${s && !s.problems.length ? "" : "u"}">Check it</button>${Q.length ? `<button type="button" data-do="unedit">Cancel</button>` : ""}</div>
      <details data-code="how" ${open.has("how") ? "open" : ""}><summary>How to write them</summary><p class="mu" style="margin-bottom:12px">Send this to whoever writes the paper.</p><pre>${esc(HOW)}</pre><div class="row" style="margin-top:12px"><button type="button" data-do="copy">Copy it</button></div></details></form>
      ${s ? `<div class="c" id="seen" style="margin-bottom:10px;scroll-margin-top:14px">${counts(s.n)}${s.problems.length ? `<div class="warn"><p>${many(s.problems.length, "problem")} to fix first</p><ul class="dots">${s.problems.slice(0, 30).map((p) => `<li>${esc(p)}</li>`).join("")}</ul></div>` : ""}${s.notes.length ? `<ul class="dots mu">${s.notes.slice(0, 12).map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}${s.problems.length ? "" : `<button class="g" data-do="keep">Save ${many(s.questions.length, "question")}</button>`}</div><div class="grid">${(() => { const c = {}; return s.questions.map((q) => { c[q.sec] = (c[q.sec] ?? 0) + 1; return q.item ? `<article class="c q"><p class="mu">${c[q.sec]}. ${PART[q.sec]}</p><p>Made by the engine: ${esc(q.item)}</p></article>` : asked(q, c[q.sec], false); }).join(""); })()}</div>` : ""}`;
  }
  const counts = (n) => `<div class="nums">${Object.keys(PART).map((k) => `<div><b>${n[k] ?? 0}</b>${PART[k]}</div>`).join("")}</div>`;
  const parts = (s) => Object.keys(PART).filter((k) => s?.[k]).map((k) => `${PART[k]} ${num(s[k].m)}`).join(", ");
  /* The answer pad: one tap for each question, in the order of the printed paper. On a computer the keys A to E, - and Backspace work too. */
  const asks = () => D.one.questions, letter = (p) => (p === undefined ? "" : p == null ? "\u2212" : LET[p]), spot = (i) => { const q = asks()[i]; return q ? `${PART[q.sec]} ${asks().slice(0, i + 1).filter((x) => x.sec === q.sec).length}` : ""; };
  const nameFor = (w) => { const p = D.all.people.find((x) => x.phone === w.trim()); return p ? `${esc(p.name)}${p.online ? ", bought online mocks" : ""}` : /^01\d{9}$/.test(w.trim()) ? "No mock student has this number. Check it." : ""; };
  function padNow() {
    const Q = asks(), P = D.pad, full = P.at >= Q.length, n = P.got.filter((x) => x !== undefined).length;
    return `<div class="row" style="align-items:end;flex-wrap:nowrap"><div style="min-width:0"><p class="mu">${n} of ${Q.length} in</p><p class="spot">${full ? "All in" : spot(P.at)}</p></div><button type="button" data-do="undo" style="flex:none" ${P.at ? "" : "disabled"}>Back</button></div>
      <div class="keys" style="--k:${Math.max(4, ...Q.map((q) => q.options.length))}">${[...LET.slice(0, Math.max(4, ...Q.map((q) => q.options.length)))].map((l, i) => `<button type="button" data-do="tap" data-n="${i}" ${full || i >= Q[P.at].options.length ? "disabled" : ""} aria-label="${l}">${l}</button>`).join("")}<button type="button" data-do="tap" data-n="" ${full ? "disabled" : ""} class="bk">Blank</button></div>
      ${Object.keys(PART).map((k) => { const L = Q.map((q, i) => [q, i]).filter(([q]) => q.sec === k); return L.length ? `<div><p class="mu">${PART[k]}</p><div class="dotz">${L.map(([, i], j) => `<button type="button" data-do="spot" data-i="${i}" class="${i === P.at ? "at" : ""} ${P.got[i] === undefined ? "" : "in_"}" aria-label="${PART[k]} ${j + 1}, ${P.got[i] === undefined ? "empty" : P.got[i] == null ? "blank" : LET[P.got[i]]}">${letter(P.got[i]) || `<i>${j + 1}</i>`}</button>`).join("")}</div></div>` : ""; }).join("")}`;
  }
  const padDone = () => D.pad.got.filter((x) => x !== undefined).length === asks().length;
  function padDraw() { const e = $("#pad"); if (!e) return; e.innerHTML = padNow(); const b = $("[data-pad] .save"); b.classList.toggle("g", padDone()); }
  function padTap(v) { const P = D.pad; if (P.at >= asks().length || (v != null && v >= asks()[P.at].options.length)) return; P.got[P.at] = v; do P.at++; while (P.at < asks().length && P.got[P.at] !== undefined); D.done = null; $("#done")?.remove(); padDraw(); }
  function padBack() { const P = D.pad; if (!P.at) return; P.got[--P.at] = undefined; padDraw(); }
  function hallPart(m) {
    const R = D.one.results, Q = asks(), made = Q.some((q) => q.made), short = R.filter((r) => !r.picks).length, X = `<svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`;
    const names = `<datalist id="people">${D.all.people.map((p) => `<option value="${esc(p.phone)}">${esc(p.name)}${p.online ? ", online" : ""}</option>`).join("")}</datalist>`;
    return `${names}<div class="grid hall"><form class="c" data-pad><h2>Enter answers</h2><p class="mu">Copy each student's answer sheet. We mark it, and they get the full report.</p>
      ${D.done ? `<div class="c g" id="done"><h2>${esc(D.done.name)}: ${num(D.done.total)}</h2><p>${parts(D.done.sections)}. Check it against the paper.</p></div>` : ""}
      ${!Q.length ? `<p class="warn">Add the paper under Questions first.</p>` : made ? `<p class="warn">This paper has engine questions, which are different for each student. Only marks work here.</p>` : `${field("Name or WhatsApp number", `<input class="in" name="who" list="people" autocomplete="off" value="${esc(D.pad.who)}">`)}<p class="mu" id="whose">${nameFor(D.pad.who)}</p><div id="pad">${padNow()}</div><button class="save ${padDone() ? "g" : ""}">Save this student</button>`}</form>
      <div class="side"><form class="c" data-sheet><h2>Paste many at once</h2><p class="mu">One student on each line: name or number, then the answers. A dash is a blank. If you only have marks, write English, GK, Maths instead.</p><textarea class="in" style="min-height:150px" name="rows" spellcheck="false" placeholder="01712345678, ACBD-ABCDA...\n01812345678, 18.5, 6, 27" aria-label="Offline answers or marks">${esc(D.rows)}</textarea><button>Save them</button></form>
      <details class="c" data-code="only" ${open.has("only") ? "open" : ""}><summary>Only have the marks?</summary><form data-hall style="display:grid;gap:12px"><p class="mu">They get a short report: marks, rank and progress.</p>${field("Name or WhatsApp number", `<input class="in" name="whom" list="people" autocomplete="off">`)}<div class="three">${["English", "GK", "Maths"].map((t, i) => field(t, `<input class="in" name="m${i}" inputmode="text" maxlength="5" autocomplete="off">`)).join("")}</div><button>Add marks</button></form></details></div></div>
      ${D.bad.length ? `<div class="warn" id="bad" style="margin-top:10px"><p>Look at these</p><ul class="dots">${D.bad.map((p) => `<li>${esc(p)}</li>`).join("")}</ul></div>` : ""}
      <article class="c" style="margin-top:10px"><h2>Ranking</h2>${R.length ? `<p class="mu">What every student sees once the results are open.${short && Q.length && !made ? ` ${many(short, "student")} ${short === 1 ? "has" : "have"} only marks, so a short report.` : ""}</p><ul>${R.map((r) => `<li><b class="rk">${r.rank}</b><div style="min-width:0;flex:1"><strong>${esc(r.name)}</strong><span class="mu">${parts(r.sections)}</span><span class="mu">${r.phone ? esc(r.phone) : "No account, so only the ranking shows it"}</span>${Q.length && !made ? `<button class="ln" data-do="again" data-id="${r.id}">${r.picks ? "Change answers" : "Add answers"}</button>` : ""}</div><b class="tot">${num(r.total)}</b><button class="x" data-do="unhall" data-id="${r.id}" data-name="${esc(r.name)}" aria-label="Remove ${esc(r.name)}">${X}</button></li>`).join("")}</ul>` : `<p class="mu">No offline students yet.</p>`}</article>`;
  }
  /* Clues, not proof. Each one is a plain sentence about what happened. */
  const EV = { full: "left full screen", split: "split the screen", copy: "tried to copy", print: "tried to print", moved: "changed phones", gap: "lost connection for over a minute", robot: "used an automatic browser", screens: "had a second screen" };
  function clues(o) {
    const c = []; if (o.leaves) c.push(`Left the page ${many(o.leaves, "time")}, ${long(o.away_ms)} in all${o.leaves > 3 ? ". No rank" : ""}.`);
    if (o.fast_right >= 5) c.push(`${o.fast_right} right answers in under 5 seconds each.`);
    if (o.same_wrong >= 5) c.push(`${o.same_wrong} of the same wrong answers as ${o.same_as}.`);
    const p = o.answered ? Math.round(o.right / o.answered * 100) : 0; if (o.practice != null && o.practice_n >= 50 && p - o.practice >= 30) c.push(`${p}% right here, ${o.practice}% in practice.`);
    if (o.answered >= 30 && o.spread != null && o.spread < .35) c.push("Almost the same time on every question.");
    for (const [k, n] of Object.entries(o.events)) if (EV[k] && k !== "full") c.push(`${EV[k][0].toUpperCase()}${EV[k].slice(1)}${n > 1 ? `, ${n} times` : ""}.`); return c;
  }
  function netPart(m) {
    const O = D.one.online; if (!O.length) return `<p class="mu" style="padding:20px 6px">Nobody has sat this mock online yet.</p>`;
    const L = O.map((o) => [o, clues(o)]).sort((a, b) => b[1].length - a[1].length || (b[0].total ?? 0) - (a[0].total ?? 0));
    return `<p class="mu" style="padding:0 6px 12px">The notes are clues, not proof. Talk to the student before you decide anything.</p><div class="grid">${L.map(([o, c]) => `<article class="c"><div class="row" style="align-items:center"><h2 style="flex:1">${esc(o.name)}</h2>${o.total == null ? tag(["Inside now", "u"]) : `<b class="tot">${num(o.total)}</b>`}</div><p class="mu">${esc(o.phone)}. ${o.answered ? `${o.answered} answered, ${o.right} right, ${long(o.avg_ms ?? 0)} each.` : "No answers yet."}</p>${c.length ? `<ul class="dots">${c.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p>Nothing unusual.</p>`}</article>`).join("")}</div>`;
  }
  function track() {
    const M = mocks().filter((m) => D.all.marks.some((x) => x.mock === m.id)); if (!M.length) return "";
    const P = new Map(); for (const p of D.all.people) P.set(p.phone, { ...p, got: {} }); for (const x of D.all.marks) { const k = x.phone ?? "~" + x.name.toLowerCase(); if (!P.has(k)) P.set(k, { name: x.name, phone: x.phone, got: {} }); P.get(k).got[x.mock] = x; }
    const avg = (p) => { const t = Object.values(p.got).map((x) => +x.total); return t.length ? t.reduce((a, b) => a + b) / t.length : -99; }, L = [...P].sort((a, b) => avg(b[1]) - avg(a[1]) || a[1].name.localeCompare(b[1].name));
    return `<article class="c" style="margin-top:10px"><h2>Every student, every mock</h2><p class="mu">Blue marks were online. Tap a name for the parts.</p><div class="wide"><table><thead><tr><th>Name</th>${M.map((m) => `<th>${esc(m.title.replace(/^mock\s*/i, "") || m.title)}</th>`).join("")}<th>Average</th></tr></thead><tbody>${L.map(([k, p]) => `<tr><th><button data-do="who" data-who="${esc(k)}" aria-expanded="${D.who.has(k)}">${esc(p.name)}</button></th>${M.map((m) => { const x = p.got[m.id]; return `<td class="${x?.online ? "on" : ""}">${x ? num(x.total) + (x.online ? `<i class="sr"> online</i>` : "") : ""}</td>`; }).join("")}<td>${avg(p) > -99 ? num(Math.round(avg(p) * 10) / 10) : ""}</td></tr>${D.who.has(k) ? `<tr class="more"><td colspan="${M.length + 2}">${M.filter((m) => p.got[m.id]).map((m) => `<p><b>${esc(m.title)}</b> ${parts(p.got[m.id].sections)}</p>`).join("") || "<p>No mock yet.</p>"}</td></tr>` : ""}`).join("")}</tbody></table></div></article>`;
  }
  function desk() {
    if (!D.all) return `<p class="mu" style="padding:20px 6px">Loading.</p>`; const m = mockOf();
    if (!m || !D.one) return `<div class="grid">${mocks().map((m) => { const need = Date.parse(m.ends) > Date.now() && !askN(m); return `<article class="c"><div class="row" style="align-items:center"><h2 style="flex:1">${esc(m.title)}</h2>${tag(stageOf(m))}</div><p class="mu">${when(m.opens)}, ${m.minutes} minutes</p><div class="nums"><div><b>${askN(m)}</b>questions</div><div><b>${m.online}</b>online</div><div><b>${m.offline}</b>offline</div></div>${need ? `<p class="warn">It has no questions yet.</p>` : ""}<div class="row"><button class="${need ? "u" : ""}" data-do="mock" data-id="${m.id}">Open</button></div></article>`; }).join("")}${timeForm(null)}</div>${track()}`;
    const T = [["time", "Time"], ["paper", "Questions"], ["hall", "Offline"], ["net", "Online"]];
    return `<div class="row" style="align-items:center;margin:4px 0 14px;flex-wrap:nowrap"><button data-do="mocks" style="flex:none">All mocks</button><h2 style="overflow-wrap:anywhere">${esc(m.title)}</h2>${tag(stageOf(m))}</div><div class="tabs">${T.map(([k, t]) => `<button class="${k === D.part ? "on" : ""}" data-part="${k}" aria-pressed="${k === D.part}">${t}</button>`).join("")}</div>
      ${D.part === "time" ? `<div class="grid">${timeForm(m)}${resultsForm(m)}</div>${m.online || m.offline ? "" : `<div class="row" style="margin-top:10px"><button data-do="unmock" style="flex:none">Delete this mock</button></div>`}` : D.part === "paper" ? paperPart(m) : D.part === "hall" ? hallPart(m) : netPart(m)}`;
  }
  /* What is typed survives a refresh. A paper changed after the check has to be checked again before it can be saved. */
  const padOpen = () => D.pad.got.some((x) => x !== undefined), unsaved = () => (D.text != null && !!D.text.trim() && D.text !== (D.one?.text ?? "")) || padOpen();
  box.addEventListener("input", ({ target: x }) => { if (x.name === "rows") D.rows = x.value; if (x.name === "who") { D.pad.who = x.value; $("#whose").innerHTML = nameFor(x.value); } if (x.name !== "text") return; D.text = x.value; if (D.seen) { D.seen = null; $("#seen").nextElementSibling?.remove(); $("#seen").remove(); $("[data-paper] button:not([type])").classList.add("u"); } });
  addEventListener("keydown", (e) => {
    if (tab !== "mock" || D.part !== "hall" || !$("#pad") || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SUMMARY)$/.test(e.target.tagName)) return;
    const i = LET.indexOf(e.key.toUpperCase()); if (e.key.length === 1 && i >= 0) padTap(i); else if (e.key === "-") padTap(null); else if (e.key === "Backspace") padBack(); else return; e.preventDefault();
  });
  addEventListener("beforeunload", (e) => { if (key && unsaved()) e.preventDefault(); });
  async function deskSubmit(f, b) {
    const v = (n) => f.elements[n]?.value ?? "", m = mockOf();
    if (f.dataset.mock != null) return work(b, async () => { const r = await call("team_mock_save", { mock: D.one ? D.id : null, title: v("title"), opens: f.elements.opens.disabled ? m.opens : utc(v("opens")), minutes: v("minutes"), late: v("late"), shown: f.elements.shown.checked }); if (D.one) await loadDesk(); else { D.all = await call("team_mocks"); await openMock(r.id); D.part = "paper"; draw(); } say(m && D.one ? "Saved." : "Added. Now put in the questions."); });
    if (f.dataset.out != null) return work(b, async () => { await call("team_mock_results_at", { mock: D.id, at: utc(v("at")) }); await loadDesk(); say("The time is set."); });
    if (f.dataset.paper != null) return work(b, async () => { D.text = v("text"); D.seen = await call("team_mock_read", { mock: D.id, text: D.text }); draw(); $("#seen").scrollIntoView({ block: "start", behavior: "smooth" }); });
    const kind = f.dataset.sheet != null ? "sheet" : f.dataset.pad != null ? "pad" : "hall", clean = (x) => x.replace(/[\t,;]/g, " ").trim(), P = D.pad;
    if (kind === "pad") { const gap = asks().findIndex((_, i) => P.got[i] === undefined); if (!P.who.trim()) return say("Whose answers are these?"); if (gap >= 0) { P.at = gap; padDraw(); return say(`${spot(gap)} is empty. Tap Blank if they left it.`); } }
    const text = kind === "sheet" ? v("rows") : kind === "pad" ? `${clean(P.who)}\t${P.got.map((x) => (x == null ? "-" : LET[x])).join("")}` : [clean(v("whom")), v("m0"), v("m1"), v("m2")].join("\t");
    return work(b, async () => {
      const r = await call("team_mock_results", { mock: D.id, text }); D.done = null; if (kind === "sheet") D.rows = r.problems ? text : "";
      D.bad = r.problems ? (kind === "sheet" ? r.problems : r.problems.map((p) => p.replace(/^Line 1: (.)/, (_, c) => c.toUpperCase()))) : [...r.online.map((n) => `${n} sat this mock online, so there is no offline result.`), ...(r.bought ?? []).map((n) => `${n} paid for the online mocks, but now has an offline result.`), ...(r.kept ?? []).map((n) => `${n} has answers saved already, so those marks stay. Use Change answers.`), ...r.unknown.map((n) => `Nobody enrolled with ${n}. Add the name too.`), ...r.loose.map((n) => `${n} is on the ranking, but matches no account, so there is no report.`)];
      if (r.problems) { b.disabled = false; const keep = kind === "hall" ? ["whom", "m0", "m1", "m2"].map(v) : null; draw(); if (keep) ["whom", "m0", "m1", "m2"].forEach((n, i) => ($(`[data-hall] [name=${n}]`).value = keep[i])); return say("Nothing was saved."); }
      if (kind === "pad") { D.done = r.marks[0] ?? null; if (r.saved) D.pad = { who: "", got: [], at: 0 }; }
      await loadDesk(); say(r.saved ? `${many(r.saved, "student")} saved.` : "Nothing was saved."); if (kind === "pad" && r.saved) $("[data-pad]").scrollIntoView({ block: "start", behavior: "smooth" });
    });
  }
  function deskClick(b, d) {
    if (d.do === "tap") { padTap(d.n === "" ? null : +d.n); return true; } if (d.do === "undo") { padBack(); return true; } if (d.do === "spot") { D.pad.at = +d.i; padDraw(); return true; }
    if (d.part) { Object.assign(D, { part: d.part, bad: [], fix: null }); return draw(); }
    const act = { mock: () => openMock(+d.id), mocks: async () => { if (unsaved() && !confirm(padOpen() ? "Leave without saving these answers?" : "Leave without saving the questions?")) return void (b.disabled = false); D.id = D.one = D.text = D.seen = null; D.pad = { who: "", got: [], at: 0 }; await loadDesk(); }, outnow: async () => { await call("team_mock_results_at", { mock: D.id, at: "now" }); await loadDesk(); say("Students can see the results."); }, hide: async () => { await call("team_mock_results_at", { mock: D.id, at: null }); await loadDesk(); say("The results are hidden."); },
      edit: async () => { D.text = D.one.text; D.seen = null; draw(); }, unedit: async () => { if (unsaved() && !confirm("Leave without saving the changes?")) return void (b.disabled = false); D.text = D.seen = null; draw(); }, copy: async () => { await navigator.clipboard.writeText(HOW); b.disabled = false; say("Copied."); }, keep: async () => { await call("team_mock_read", { mock: D.id, text: D.text, save: true }); D.text = D.seen = null; await loadDesk(); scrollTo(0, 0); say("Saved."); },
      fix: async () => { D.fix = D.fix === +d.q ? null : +d.q; draw(); }, key: async () => { const r = await call("team_mock_key", { q: +d.q, answer: +d.to }); D.fix = null; await loadDesk(); say(r.marked ? `Changed. ${many(r.marked, "student")} marked again.` : "Changed."); }, who: async () => { D.who[D.who.has(d.who) ? "delete" : "add"](d.who); draw(); },
      again: async () => { const r = D.one.results.find((x) => x.id === +d.id); if (padOpen() && !confirm("Leave the answers you are typing?")) return void (b.disabled = false); D.pad = { who: r.phone ?? r.name, got: r.picks ? [...r.picks] : [], at: r.picks ? asks().length : 0 }; D.done = null; draw(); $("[data-pad]").scrollIntoView({ block: "start", behavior: "smooth" }); },
      unhall: async () => { if (!confirm(`Remove ${d.name} from this ranking?`)) return void (b.disabled = false); await call("team_mock_unresult", { id: +d.id }); D.bad = []; D.done = null; await loadDesk(); }, unmock: async () => { if (!confirm(`Delete ${mockOf().title} and its questions?`)) return void (b.disabled = false); await call("team_mock_delete", { mock: D.id }); D.id = D.one = null; await loadDesk(); } }[d.do];
    if (act) work(b, act); return !!act;
  }

  function draw() {
    if (!key || !data) { box.innerHTML = `<form style="max-width:420px;margin:12vh auto 0;display:grid;gap:12px"><h1>Team page</h1><input class="in" name="key" type="password" autocomplete="current-password" placeholder="Your team key" aria-label="Your team key"><label class="k"><input type="checkbox" name="stay"> Remember it on this phone</label><button class="g">Open</button></form>`; return; }
    const wait = data.enrolments.filter((e) => e.status === "checking").length, hit = (x) => !find || `${x.name} ${x.whatsapp ?? x.phone} ${x.transaction_id ?? ""} ${x.nick ?? ""}`.toLowerCase().includes(find.toLowerCase());
    const order = { checking: 0, problem: 1, verified: 2 }, T = [["pay", `Payments${wait ? ` ${wait}` : ""}`], ["mock", "Mocks"], ["who", `Students<i> ${data.students.length}</i>`], ["off", `Coupons${data.coupons.length ? `<i> ${data.coupons.length}</i>` : ""}`], ["bad", `Reports${data.reports.length ? ` ${data.reports.length}` : ""}`]];
    const search = `<input class="in" name="find" placeholder="Search a name or number" aria-label="Search" value="${esc(find)}" style="background:var(--d);margin-bottom:10px">`, none = (t) => `<p class="mu" style="padding:20px 6px">${t}</p>`;
    const body = tab === "pay" ? search + `<div class="grid" data-list>${data.enrolments.filter(hit).sort((a, b) => order[a.status] - order[b.status] || b.id - a.id).map(payment).join("") || none("No payments here yet.")}</div>`
      : tab === "who" ? search + `<div class="grid" data-list>${data.students.filter(hit).map(person).join("") || none("No students here yet.")}</div><form class="c" data-add style="margin-top:10px;max-width:560px"><h2>Open the website for someone</h2><p class="mu">For cash payments, or to try the site yourselves. It sets which programs you open by hand.</p><input class="in" name="name" placeholder="Name" aria-label="Name"><input class="in" name="phone" inputmode="tel" placeholder="WhatsApp number" aria-label="WhatsApp number"><div class="row">${Object.entries(NAMES).map(([k, t]) => `<label class="k"><input type="checkbox" name="p" value="${k}"> ${t}</label>`).join("")}</div><label class="k"><input type="checkbox" name="off"> Team member, keep off the ranking</label><button class="u">Open it</button></form>`
      : tab === "off" ? `<form class="c" data-coupon style="margin-bottom:10px;max-width:560px"><h2>Add a coupon</h2><input class="in" name="code" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Code, like RAFI200" aria-label="Code" style="text-transform:uppercase"><div class="pick"><input class="in" name="off" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="Discount" aria-label="Discount"><label><input type="radio" name="kind" value="taka" checked><span>Taka</span></label><label><input type="radio" name="kind" value="percent"><span>Percent</span></label></div><input class="in" name="note" maxlength="60" autocomplete="off" placeholder="Who is it for? Only you see this" aria-label="Who is it for"><label class="k"><input type="checkbox" name="mocks" checked> Only when they buy the mocks</label><button class="u">Add it</button></form><div class="grid">${[...data.coupons, ...lost()].map(coupon).join("") || none("No coupons yet.")}</div>`
      : tab === "mock" ? desk()
      : `<div class="grid">${data.reports.map((r) => question(r.item, r.full, r.n)).join("") + data.removed.map((r) => question(r.item, r.full, 0, true)).join("") || none("Nobody has reported a question.")}</div>`;
    box.innerHTML = `<div class="top"><h1>Team page</h1><div style="display:flex;gap:8px"><button data-do="load">Refresh</button><button data-do="out">Lock</button></div></div><div class="tabs">${T.map(([k, t]) => `<button class="${k === tab ? "on" : ""}" data-tab="${k}" aria-pressed="${k === tab}">${t}</button>`).join("")}</div>${body}`;
  }
  async function work(btn, f) { if (btn) btn.disabled = true; try { await f(); } catch (e) { if (e.message === "signed_out") forget(); say(WORDS[e.message] ?? "That did not work. Try again."); if (btn) btn.disabled = false; } }
  const load = async () => { data = await call("team"); data.coupons ??= []; if (tab === "mock") await loadDesk(); $("#say").classList.remove("on"); draw(); };
  const make = async (phone) => { codes[phone] = await call("team_code", { phone }); await load(); };

  box.addEventListener("submit", (e) => {
    e.preventDefault(); const f = e.target, b = e.submitter ?? $("button.g, button.u", f);
    if (f.dataset.add != null) return work(b, async () => { const r = await call("team_add", { name: f.elements.name.value, phone: f.elements.phone.value, programs: [...f.querySelectorAll('[name="p"]:checked')].map((x) => x.value), off_board: f.elements.off.checked }); find = r.phone; await make(r.phone); say("Open. Now send the code."); });
    if (f.dataset.coupon != null) return work(b, async () => { const v = (n) => f.elements[n].value; const r = await call("team_coupon_add", { code: v("code"), off: v("off"), kind: v("kind"), note: v("note"), needs_mocks: f.elements.mocks.checked }); await load(); say(`${r.code} is ready.`); });
    if (tab === "mock" && data) return deskSubmit(f, b);
    key = f.elements.key.value.trim(); const stay = f.elements.stay.checked;
    work(b, async () => { await load(); try { (stay ? localStorage : sessionStorage).setItem("ssp-team", key); } catch {} });
  });
  box.addEventListener("input", (e) => { if (e.target.name !== "find") return; find = e.target.value; const at = e.target.selectionStart; draw(); const i = $('[name="find"]', box); i.focus(); i.setSelectionRange(at, at); });
  box.addEventListener("toggle", (e) => { const c = e.target.dataset?.code; if (c) open[e.target.open ? "add" : "delete"](c); }, true);
  box.addEventListener("click", (e) => {
    const b = e.target.closest("button"), d = b?.dataset; if (!d) return;
    if (d.tab) { tab = d.tab; find = ""; draw(); if (tab === "mock") work(null, loadDesk); return; }
    if (tab === "mock" && data && (d.part || d.do) && deskClick(b, d) !== false) return;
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
