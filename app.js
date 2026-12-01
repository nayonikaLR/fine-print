
/* Fine Print: nine connected tools. Everything runs in the browser; nothing is sent anywhere.
   Every number you type is kept in one place (D) so the tools can feed each other, especially "My First Year".
   To edit: search for the banner comments (TAX, LEASE_RULES, SCEN, PARENT_GUIDE, LETTER_MAP, SAMPLE_LETTERS, GLOSS). */
"use strict";
const $ = (s) => document.querySelector(s);
const money = (n) => (n < 0 ? "-" : "") + "$" + Math.abs(Math.round(n)).toLocaleString();
const money2 = (n) => (n < 0 ? "-" : "") + "$" + Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const set = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };

/* ---------- shared state: every input lives in D and survives switching tools ---------- */
const KEY = "fineprint_state_v2", EVKEY = "fineprint_events_v1";
let D = {}, EV = { terms: {}, tools: {} };
try { D = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (_) { D = {}; }
try { EV = JSON.parse(localStorage.getItem(EVKEY) || "") || EV; } catch (_) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (_) {} };
const saveEv = () => { try { localStorage.setItem(EVKEY, JSON.stringify(EV)); } catch (_) {} };
const num = (id) => +D[id] || 0;
const txt = (id) => String(D[id] ?? "").trim();
const val = (id) => String(D[id] ?? "");
const chk = (id) => !!D[id];
const OPEN = {};

/* ---------- plain-English glossary (hover or tap any dotted term) ---------- */
const GLOSS = {
  coa: ["Cost of attendance", "Cost of attendance: tuition, fees, housing, food, books and travel the school estimates for one year."],
  netprice: ["Net price", "Net price: cost of attendance minus grants and scholarships. What you still have to cover."],
  grant: ["Grants", "Free money you never repay, like a grant or scholarship."],
  sub: ["Subsidized loan", "Subsidized loan: the government pays the interest while you are in school at least half time."],
  unsub: ["Unsubsidized loan", "Unsubsidized loan: interest starts building the day the money is paid out, even while you study."],
  plus: ["Parent PLUS loan", "Parent PLUS loan: a loan in a parent's name. Rates and fees are higher and the parent is on the hook."],
  deductible: ["Deductible", "What you pay for care before insurance starts sharing the cost."],
  copay: ["Copay", "A flat fee for a visit or prescription, like $30 for a doctor visit."],
  coins: ["Coinsurance", "Coinsurance: after the deductible, the percent of each bill you pay (like 20%) while insurance pays the rest."],
  oop: ["Out-of-pocket max", "Out-of-pocket maximum: the most you pay in a year for covered in-network care. Insurance pays 100% after this."],
  eob: ["EOB", "Explanation of Benefits: a statement from your insurer showing what was billed, what they allowed and what you owe. It is not a bill."],
  allowed: ["Allowed amount", "Allowed amount: the discounted price your insurer agreed to with an in-network provider."],
  premium: ["Premium", "The monthly price of having insurance, whether or not you use it."],
  fica: ["FICA", "FICA: Social Security (6.2%) and Medicare (1.45%) taxes taken from every paycheck."],
  match: ["Employer match", "Employer match: free money your employer adds to your 401(k) when you contribute."],
  pretax: ["401(k)", "A retirement account. Money goes in before income tax is figured, which lowers your tax bill."],
  deposit: ["Security deposit", "Security deposit: money held for damage or unpaid rent. Ask for the return deadline in writing."],
};
const T = (k, label) => `<span class="term" tabindex="0" data-k="${k}" data-def="${esc(GLOSS[k][1])}">${label}</span>`;
function logTerm(e) {
  const t = e.target.closest && e.target.closest(".term");
  if (!t || (e.relatedTarget && t.contains(e.relatedTarget))) return;
  EV.terms[t.dataset.k] = (EV.terms[t.dataset.k] || 0) + 1; saveEv();
}
document.addEventListener("mouseover", logTerm);
document.addEventListener("focusin", logTerm);

/* ---------- form helpers (all values come from, and go back to, D) ---------- */
const field = (id, label, v, step = 1) => { D[id] = D[id] ?? v; return `<label for="${id}"><span>${label}</span><input type="number" id="${id}" value="${esc(D[id])}" step="${step}" min="0"></label>`; };
const textField = (id, label, v, w = 190) => { D[id] = D[id] ?? v; return `<label for="${id}"><span>${label}</span><input type="text" class="plain" id="${id}" value="${esc(D[id])}" style="max-width:${w}px"></label>`; };
const nameField = (id, v, aria) => { D[id] = D[id] ?? v; return `<input type="text" id="${id}" value="${esc(D[id])}" aria-label="${aria}">`; };
const sel = (id, label, opts, def, w = 190) => { D[id] = D[id] ?? def; return `<label for="${id}"><span>${label}</span><select id="${id}" style="max-width:${w}px">${opts.map(([v, l]) => `<option value="${v}" ${String(D[id]) === String(v) ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`; };
const cbox = (id, label, def = false) => { D[id] = D[id] ?? def; return `<label for="${id}"><input type="checkbox" id="${id}" ${D[id] ? "checked" : ""}><span>${label}</span></label>`; };
const area = (id, v, ph = "", h = 110) => { D[id] = D[id] ?? v; return `<textarea id="${id}" placeholder="${esc(ph)}" style="min-height:${h}px">${esc(D[id])}</textarea>`; };
const copyBtn = (srcId, label = "Copy") => `<button class="mini" data-copy="${srcId}">${label}</button><span class="toast" id="${srcId}-t"></span>`;
const how = (id, lines) => `<details class="how" data-id="${id}" ${OPEN[id] ? "open" : ""}><summary>Show the math</summary><div>${lines.map((l) => `<div>${l}</div>`).join("")}</div></details>`;
document.addEventListener("toggle", (e) => { if (e.target.matches && e.target.matches("details.how")) OPEN[e.target.dataset.id] = e.target.open; }, true);

document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-copy]");
  if (!b) return;
  const src = document.getElementById(b.dataset.copy), text = src.textContent, t = document.getElementById(b.dataset.copy + "-t");
  try { await navigator.clipboard.writeText(text); t.textContent = "Copied"; }
  catch (_) { const r = document.createRange(); r.selectNodeContents(src); const s = getSelection(); s.removeAllRanges(); s.addRange(r); t.textContent = "Selected. Press Ctrl/Cmd+C."; }
  setTimeout(() => (t.textContent = ""), 2500);
});

/* =====================================================================
   AID DECODER  (+ paste-your-letter reader)
   ===================================================================== */
const AID = {
  defaults: [
    { n: "State University", coa: 30000, grant: 6000, sub: 3500, unsub: 2000, plus: 0 },
    { n: "Private College", coa: 62000, grant: 28000, sub: 3500, unsub: 2000, plus: 12000 },
  ],
  fields: [["coa", "Cost of attendance / yr", "coa"], ["grant", "Grants & scholarships / yr", "grant"], ["sub", "Subsidized loan / yr", "sub"], ["unsub", "Unsubsidized loan / yr", "unsub"], ["plus", "Parent PLUS loan / yr", "plus"]],
};
function pmt(P, rate) {
  if (P <= 0) return 0;
  const r = rate / 1200, n = 120;
  return r === 0 ? P / n : (P * r) / (1 - Math.pow(1 + r, -n));
}
function aidCalc(v, sal, r1, r2) {
  const net = Math.max(0, v.coa - v.grant), lw = 10; // loan-years weighting 4+3+2+1
  const intU = v.unsub * (r1 / 100) * lw, intP = v.plus * (r2 / 100) * lw;
  const subT = v.sub * 4, unsubT = v.unsub * 4 + intU, plusT = v.plus * 4 + intP;
  const total = subT + unsubT + plusT;
  const payStudent = pmt(subT + unsubT, r1), payPlus = pmt(plusT, r2), pay = payStudent + payPlus;
  return { net, intU, intP, subT, unsubT, plusT, total, payStudent, payPlus, pay, share: sal > 0 ? (pay * 12 / sal) * 100 : 0, gap: Math.max(0, net - v.sub - v.unsub - v.plus), borrowed: (v.sub + v.unsub + v.plus) * 4 };
}
function aidSchool(i) {
  AID.fields.forEach(([k]) => { D[`a${i}${k}`] = D[`a${i}${k}`] ?? AID.defaults[i][k]; });
  D[`a${i}n`] = D[`a${i}n`] ?? AID.defaults[i].n;
  const v = {}; AID.fields.forEach(([k]) => (v[k] = num(`a${i}${k}`)));
  return { n: txt(`a${i}n`) || `School ${i + 1}`, v, c: aidCalc(v, num("asal"), num("ar1"), num("ar2")) };
}

/* Letter reader: finds dollar amounts next to common aid-letter labels.
   Add your school's own wording with the Campus Edition "Custom line names" box. */
const LETTER_MAP = [
  ["coa", /cost of attendance|estimated cost|total cost|\bcoa\b/i],
  ["unsub", /unsubsidized|unsub\b/i],
  ["sub", /subsidized|\bsub\b/i],
  ["plus", /parent\s*plus|(?:grad(?:uate)?|parent)?\s*plus\s+loan|direct plus|grad plus/i],
  ["work", /work[\s-]?study/i],
  ["grant", /pell|seog|grant|scholarship|waiver|gift aid|tuition (?:discount|remission)|merit|institutional aid/i],
];
const SKIP_LINE = /\btotal\b|sub-?total|net (?:price|cost)|you (?:owe|pay)|balance|remaining|\bgap\b|\bpay\b|declined|decline|cancel+ed|rejected|not (?:accepted|eligible)|returned|reduced to|unmet/i;
const FIELD_NAMES = { coa: "Cost of attendance", grant: "Grants & scholarships", sub: "Subsidized loan", unsub: "Unsubsidized loan", plus: "Parent PLUS loan", work: "Work-study (not a loan; kept separate)" };
const SAMPLE_LETTERS = {
  list: `Your 2026-27 Financial Aid Award
Cost of Attendance  $41,500
University Scholarship  $9,000
Federal Pell Grant  $3,200
Federal Direct Subsidized Loan  $3,500
Federal Direct Unsubsidized Loan  $2,000
Parent PLUS Loan (eligible)  $8,000
Federal Work-Study  $2,500
Total aid offered  $28,200`,
  sheet: `Financial Aid Shopping Sheet
Total cost of attendance: $38,400
Grants and scholarships
  Federal Pell Grant $2,100
  State grant $1,500
  School scholarship $5,000
Total grants and scholarships $8,600
Net costs: $29,800
Work options
  Federal Work-Study $2,000
Loan options
  Federal Direct Subsidized Loan $3,500
  Federal Direct Unsubsidized Loan $2,000`,
  term: `AWARD SUMMARY     Fall      Spring     Total
Estimated cost of attendance  $20,000  $20,000  $40,000
Merit Scholarship  $4,000  $4,000  $8,000
Subsidized Loan  $1,750  $1,750  $3,500
Unsubsidized Loan  $1,000  $1,000  $2,000
Parent PLUS  $6,000  $6,000  $12,000`,
};
function customRules() {
  return txt("ccustom").split(/\n/).map((l) => l.split("=")).filter((p) => p.length === 2 && p[0].trim() && /^(coa|grant|sub|unsub|plus|work)$/.test(p[1].trim()))
    .map((p) => [p[1].trim(), new RegExp(p[0].trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")]);
}
function parseLetter(text) {
  const rules = [...customRules(), ...LETTER_MAP], got = { coa: 0, grant: 0, sub: 0, unsub: 0, plus: 0, work: 0 }, found = [];
  const lines = text.split(/\r?\n/);
  lines.forEach((line, li) => {
    const amtsIn = (l) => [...l.matchAll(/\$\s?(\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{2})?|(?<![\d.\w-])(\d{1,3}(?:,\d{3})+)(?:\.\d{2})?(?![\d%])/g)].map((m) => +(m[1] || m[2]).replace(/,/g, ""));
    const hit = rules.find(([, re]) => re.test(line));
    if (!hit) return;
    let amts = amtsIn(line);
    if (!amts.length) { const nx = lines[li + 1] || ""; if (/^[\s$\d,.]+$/.test(nx)) amts = amtsIn(nx); }
    if (!amts.length) return;
    if (hit[0] !== "coa" && SKIP_LINE.test(line)) return;
    const f = hit[0], a = amts[amts.length - 1];
    if (f === "coa") got.coa = Math.max(got.coa, a); else got[f] += a;
    found.push([line.trim().replace(/\s{2,}/g, " "), f, a]);
  });
  return { got, found };
}
function aidHTML() {
  const cols = [0, 1].map((i) => { aidSchool(i); return `<div class="col"><div class="tag">Example school ${i + 1}</div>${nameField(`a${i}n`, "", `School ${i + 1} name`)}` +
    AID.fields.map(([k, l, g]) => field(`a${i}${k}`, T(g, l), 0, 500)).join("") + `<div class="res" id="a${i}res"></div></div>`; }).join("");
  return `<div class="demo">${cols}</div>
  <div class="sal">${field("asal", "Expected starting salary (per year)", 55000, 1000)}${field("ar1", T("unsub", "Unsubsidized") + " loan interest rate (%)", 6.39, 0.01)}${field("ar2", T("plus", "Parent PLUS") + " loan interest rate (%)", 8.94, 0.01)}</div>
  <div class="verdict" id="averdict"></div>
  <div class="col" style="margin-top:16px"><div class="tag">Skip the typing: drop your award letter</div>
    <p class="fine" style="margin:0 0 8px">Drop the file or paste the text of your letter. Fine Print finds the amounts next to words like Pell, Subsidized, Unsubsidized, Parent PLUS and Work-Study, then fills a school column. Use per-year amounts.</p>
    ${sel("afill", "Fill which school column?", [["0", "School 1"], ["1", "School 2"]], "0", 130)}${dz("aid", "your award letter or Shopping Sheet")}
    <p class="fine" style="margin:10px 0 4px">Or paste the text:</p>${area("apaste", "", "Paste award letter text here", 110)}
    <div class="row2"><button class="mini" id="aread">Read my letter</button>
    <button class="mini" data-sample="list">Sample: list</button><button class="mini" data-sample="sheet">Sample: Shopping Sheet</button><button class="mini" data-sample="term">Sample: by term</button></div>
    <div id="aparse"></div></div>
  <p class="fine">Estimates only. Assumes 4 years, simple interest on unsubsidized and parent loans from each year's disbursement until graduation, then a 10-year standard repayment. Rates are examples; check studentaid.gov for current rates. Nothing you type leaves this page.</p>`;
}
function aidUpdate() {
  const out = [];
  [0, 1].forEach((i) => {
    const { n, v, c } = aidSchool(i), ok = c.share <= 10;
    set(`a${i}res`, `<div class="tag">Monthly payment after graduation</div><div class="big">${money(c.pay)}</div>
      <span class="pill ${ok ? "ok" : "bad"}">${c.share.toFixed(1)}% of gross pay ${ok ? "· manageable" : "· heavy (10% rule of thumb)"}</span><div style="margin-top:12px"></div>
      <div class="kv"><span>${T("netprice", "Net price")} / yr (cost − grants)</span><b>${money(c.net)}</b></div>
      <div class="kv"><span>Still to cover from savings or work / yr</span><b>${money(c.gap)}</b></div>
      <div class="kv"><span>Total borrowed over 4 yrs</span><b>${money(c.borrowed)}</b></div>
      <div class="kv"><span>Interest added while in school</span><b>${money(c.intU + c.intP)}</b></div>
      <div class="kv"><span>Balance at graduation</span><b>${money(c.total)}</b></div>` +
      how(`ahow${i}`, [
        `Net price = ${money(v.coa)} cost − ${money(v.grant)} grants = <b>${money(c.net)}</b> a year.`,
        `Still to cover = net price − all loans = ${money(c.net)} − ${money(v.sub + v.unsub + v.plus)} = <b>${money(c.gap)}</b> a year.`,
        `Interest in school: each year's unsubsidized and PLUS loan earns simple interest until you graduate. A year-1 loan runs 4 years, year-2 runs 3, then 2, then 1 (4+3+2+1 = 10 loan-years). So ${money(v.unsub)} × ${num("ar1")}% × 10 + ${money(v.plus)} × ${num("ar2")}% × 10 = <b>${money(c.intU + c.intP)}</b>.`,
        `Balance at graduation = ${money(c.subT)} subsidized + ${money(c.unsubT)} unsubsidized + ${money(c.plusT)} PLUS = <b>${money(c.total)}</b>.`,
        `Monthly payment over 120 months = P × r ÷ (1 − (1 + r)<sup>−120</sup>), where r is the yearly rate ÷ 12. Student loans: ${money(c.subT + c.unsubT)} at ${num("ar1")}% = ${money(c.payStudent)}. PLUS: ${money(c.plusT)} at ${num("ar2")}% = ${money(c.payPlus)}.`,
        `Share of pay = ${money(c.pay)} × 12 ÷ ${money(num("asal"))} salary = <b>${c.share.toFixed(1)}%</b>.`]));
    out.push({ n, pay: c.pay, total: c.total });
  });
  const [a, b] = out, ch = a.pay <= b.pay ? a : b, ot = ch === a ? b : a;
  $("#averdict").textContent = a.pay === b.pay && a.total === b.total ? `${a.n} and ${b.n} cost the same per month and in total debt.`
    : `${ch.n} costs ${money(ot.pay - ch.pay)} less per month after graduation and about ${money(ot.total - ch.total)} less in debt. The "better aid package" is not always the cheaper school.`;
}
function aidBind() {
  $("#aread").onclick = () => {
    const { got, found } = parseLetter(val("apaste")), i = +val("afill") || 0;
    if (!found.length) { set("aparse", `<div class="flag med"><b>Nothing found</b>Paste lines that show a dollar amount next to a label such as "Subsidized Loan $3,500". Add your school's wording in Campus Edition under Custom line names.</div>`); return; }
    ["coa", "grant", "sub", "unsub", "plus"].forEach((k) => (D[`a${i}${k}`] = got[k]));
    save(); aidUpdate_inputs();
    aidUpdate();
    set("aparse", `<div class="flag good"><b>Filled ${esc(txt(`a${i}n`) || "School " + (i + 1))}</b>Check each amount. Letters differ, so this can miss or misread a line.</div>` +
      `<div class="tblwrap"><table class="tbl"><thead><tr><th>Line found</th><th>Treated as</th><th>Amount</th></tr></thead><tbody>${found.map(([l, f, a]) => `<tr><td>${esc(l)}</td><td>${FIELD_NAMES[f]}</td><td>${money(a)}</td></tr>`).join("")}</tbody></table></div>` +
      (!got.coa ? `<div class="flag med"><b>No cost of attendance found</b>Type it in the column so the net price is right.</div>` : ""));
  };
  document.querySelectorAll("[data-sample]").forEach((b) => (b.onclick = () => { D.apaste = SAMPLE_LETTERS[b.dataset.sample]; save(); $("#apaste").value = D.apaste; $("#aread").click(); }));
}
function aidUpdate_inputs() { [0, 1].forEach((i) => AID.fields.forEach(([k]) => { const el = document.getElementById(`a${i}${k}`); if (el) el.value = D[`a${i}${k}`]; })); }

/* =====================================================================
   AID APPEAL LETTER  (ask the school to reconsider)
   ===================================================================== */
const APPEAL_REASONS = [
  ["ap1", "My family's income dropped since the FAFSA", "recent pay stubs or a letter from an employer, and last year's tax return"],
  ["ap2", "A parent or guardian lost a job or had hours cut", "a layoff or termination letter and unemployment records"],
  ["ap3", "Large medical or dental costs", "bills or receipts for those costs, and insurance statements"],
  ["ap4", "Another family member is in college or I support dependents", "a copy of the other student's enrollment or aid letter"],
  ["ap5", "I received a better offer from another school", "the other school's award letter"],
  ["ap6", "Another unusual circumstance (describe below)", "any documents that show what changed"],
];
function appealHTML() {
  return `<div class="demo"><div class="col"><div class="tag">Your details</div>
    ${textField("apname", "Your name", "[Your name]")}${textField("apschool", "School", "[School name]")}${textField("apoffice", "Addressed to", "Financial Aid Office", 200)}${textField("apyear", "Aid year", "2026-27", 100)}
    ${sel("apidx", "Use numbers from", [["0", "Aid Decoder school 1"], ["1", "Aid Decoder school 2"]], "0")}
    ${field("apamt", "Extra grant you are asking for / yr", 3000, 500)}
    <div class="tag" style="margin-top:12px">What changed? (tick all that apply)</div><div class="check">${APPEAL_REASONS.map(([id, l]) => cbox(id, l, id === "ap1")).join("")}</div>
    ${textField("apcomp", "Other school (if you ticked that)", "[Other school]")}${field("apcompamt", "Its grant aid per year", 0, 500)}
    <label for="apstory"><span>In your own words (2 to 3 sentences)</span></label>${area("apstory", "My parent's hours were reduced in March, which lowers our household income by about [amount] a year.", "", 90)}
    </div>
    <div class="col"><div class="tag">Your appeal letter</div><div class="out" id="apout"></div><div class="row2">${copyBtn("apout", "Copy letter")}</div>
    <div class="tag" style="margin-top:16px">Before you send it</div>
    <div id="aptips"></div></div></div>
    <p class="fine">Schools decide appeals case by case and nothing here guarantees more aid. Appealing is normal and costs nothing. Ask your school for its own appeal form or deadline, since some require one.</p>`;
}
function appealUpdate() {
  const s = aidSchool(+val("apidx") || 0), picked = APPEAL_REASONS.filter(([id]) => chk(id));
  const reasons = picked.map(([, l]) => "• " + l.charAt(0).toLowerCase() + l.slice(1).replace(/ \(describe below\)/, "")).join("\n");
  const comp = chk("ap5") && num("apcompamt") > 0 ? `\n\n${txt("apcomp") || "Another school"} has offered me ${money(num("apcompamt"))} per year in grant aid. ${txt("apschool") || "Your school"} is my first choice, and I would like to be able to attend.` : "";
  const docs = picked.map(([, , d]) => d);
  $("#apout").textContent = `Dear ${txt("apoffice") || "Financial Aid Office"},\n\nMy name is ${txt("apname") || "[Your name]"}, and I am a student at ${txt("apschool") || "[School]"}. I am writing to ask you to review my financial aid award for ${txt("apyear") || "[year]"}.\n\nAfter grants and scholarships, my cost for the year is about ${money(s.c.net)}, and even after federal loans I still need to cover about ${money(s.c.gap)} each year. Since I applied, my family's situation has changed in these ways:\n${reasons || "• [describe what changed]"}\n\n${txt("apstory")}${comp}\n\nI am asking if you can reconsider my award and add ${money(num("apamt"))} per year in grant or scholarship aid, rather than loans. I can send documents to support this${docs.length ? ", including " + docs.join("; ") : ""}.\n\nIf there is a form, a deadline or a meeting I should complete, please tell me. Thank you for your time and for helping me stay enrolled.\n\nSincerely,\n${txt("apname") || "[Your name]"}\n[Student ID] [Phone] [Email]`;
  set("aptips", `<div class="flag good"><b>Send it in writing, and keep a copy</b>Email the aid office and ask for a reply in writing too.</div>
    <div class="flag good"><b>Attach proof</b>${docs.length ? "Gather: " + esc(docs.join("; ")) + "." : "Tick a reason on the left to see what to attach."}</div>
    <div class="flag good"><b>Ask for a meeting</b>A short call often goes further than an email. Ask who handles special circumstances.</div>
    <div class="flag low"><b>What it is worth</b>If it works, ${money(num("apamt"))} a year is ${money(num("apamt") * 4)} over four years, plus the interest you do not pay on that borrowing.</div>`);
}

/* =====================================================================
   BILL DECODER
   ===================================================================== */
const BILL_STEPS = [
  "Ask the provider for an itemized bill with billing codes (CPT codes). A summary total is not enough.",
  "Match every line to your EOB. Circle anything you do not recognize or that appears twice.",
  "Confirm the provider was in your insurance network on the date of service.",
  "Call your insurer and ask: was this claim processed correctly, and is there an appeal deadline?",
  "Call the billing office. Ask them to hold the account from collections while you dispute it, and get that in writing.",
  "If the bill is still high, ask about financial assistance or a charity care application, and a 0% payment plan.",
  "Keep notes: date, name, and what was said on each call. Send disputes by mail or portal so there is a record.",
];
function billHTML() {
  return `<div class="col" style="margin-bottom:16px"><div class="tag">Skip the typing</div><p class="fine" style="margin:0 0 8px">Drop your ${T("eob", "EOB")} and your bill. You can drop both at once. Fine Print reads the amounts, fills the boxes and checks them against each other.</p>${dz("bill", "your EOB and your bill")}</div>
    <div class="demo"><div class="col"><div class="tag">From your insurer's ${T("eob", "EOB")}</div>
    ${field("bbilled", "Amount the provider billed", 4200, 50)}${field("ballowed", T("allowed", "Allowed amount") + " (what insurer approved)", 1450, 50)}
    ${field("bpaid", "Insurer paid", 950, 50)}${field("bowe", "EOB says you owe", 500, 25)}
    ${sel("bnet", "Provider was in network?", [["1", "Yes"], ["0", "No / not sure"]], "1", 130)}</div>
    <div class="col"><div class="tag">From the bill you received</div>
    ${field("bdemand", "Amount the bill asks you to pay", 1450, 25)}${field("bpaidalready", "You already paid", 0, 25)}
    <div class="res" id="bres"></div></div></div>
    <div class="sal check"><div class="tag" style="margin-top:8px">Dispute checklist (tick as you go)</div>
    ${BILL_STEPS.map((s, i) => cbox(`bs${i}`, s)).join("")}</div>
    <div class="col" style="margin-top:16px"><div class="tag">Ready-to-send dispute note</div><div class="out" id="bletter"></div>
    <div class="row2">${copyBtn("bletter", "Copy note")}</div></div>
    <p class="fine">If the bill is for emergency care or an out-of-network provider at an in-network hospital, federal rules can limit what you can be charged. Ask your insurer and the provider about the No Surprises Act protections. This is general information, not legal advice.</p>`;
}
function billCalc() {
  const billed = num("bbilled"), allowed = num("ballowed"), paid = num("bpaid"), owe = num("bowe"), demand = num("bdemand"), already = num("bpaidalready"), inNet = val("bnet") !== "0";
  return { billed, allowed, paid, owe, demand, already, inNet, discount: Math.max(0, billed - allowed), owed: Math.max(0, owe - already), over: inNet ? Math.max(0, demand - owe) : 0 };
}
function billUpdate() {
  const b = billCalc(), flags = [], sum = b.paid + b.owe;
  if (b.allowed > b.billed) flags.push(["high", "Allowed amount is higher than billed", "That should not happen. Re-check the numbers on your EOB."]);
  if (Math.abs(sum - b.allowed) > 1) flags.push(["med", `Insurer paid + you owe = ${money2(sum)}, but the allowed amount is ${money2(b.allowed)}`, "These should match. The difference might be a deductible, copay or an error on the EOB. Ask your insurer to explain it."]);
  if (b.demand > b.owe + 1 && b.inNet) flags.push(["high", `The bill asks for ${money2(b.demand - b.owe)} more than your EOB says you owe`, "In-network providers generally cannot charge you more than the EOB patient responsibility. Dispute the difference."]);
  if (Math.abs(b.demand - b.billed) < 1 && b.billed > b.allowed) flags.push(["high", "The bill matches the full billed price, before the insurance discount", "You are being asked to pay the pre-discount price. Ask them to re-bill the insurer's allowed amount."]);
  if (!b.inNet) flags.push(["med", "Network status is unclear", "Out-of-network care can mean higher charges. Confirm network status on the date of service with your insurer before paying."]);
  if (b.already > 0 && b.demand - b.already > b.owe + 1) flags.push(["med", "You already paid part of this", "Make sure your payment is credited before you pay again."]);
  if (!flags.length) flags.push(["good", "The numbers line up", `The bill (${money2(b.demand)}) matches your EOB. You owe ${money2(b.owed)}${b.already ? " after your earlier payment" : ""}.`]);
  set("bres", `<div class="tag">What you should actually pay</div><div class="big">${money2(b.owed)}</div>
    <div class="kv"><span>Provider billed</span><b>${money2(b.billed)}</b></div><div class="kv"><span>Insurance discount</span><b>${money2(b.discount)}</b></div>
    <div class="kv"><span>Insurer paid</span><b>${money2(b.paid)}</b></div><div class="kv"><span>You owe per EOB</span><b>${money2(b.owe)}</b></div>` +
    flags.map(([s, t, d]) => `<div class="flag ${s}"><b>${esc(t)}</b>${esc(d)}</div>`).join("") +
    how("bhow", [`Insurance discount = billed − allowed = ${money2(b.billed)} − ${money2(b.allowed)} = <b>${money2(b.discount)}</b>.`,
      `Check: insurer paid + you owe should equal the allowed amount. ${money2(b.paid)} + ${money2(b.owe)} = ${money2(sum)} vs. ${money2(b.allowed)}.`,
      `You should pay = EOB amount − what you already paid = ${money2(b.owe)} − ${money2(b.already)} = <b>${money2(b.owed)}</b>.`,
      `Possible overbilling = bill − EOB amount = ${money2(b.demand)} − ${money2(b.owe)} = <b>${money2(b.over)}</b>${b.inNet ? "" : " (not counted: network status unclear)"}.`]));
  $("#bletter").textContent = b.over > 1
    ? `Hello,\n\nI received a bill for ${money2(b.demand)}. My insurance Explanation of Benefits shows the provider's billed amount was ${money2(b.billed)}, the allowed amount was ${money2(b.allowed)}, insurance paid ${money2(b.paid)}, and my responsibility is ${money2(b.owe)}.\n\nPlease review the account and correct the balance to ${money2(b.owed)}, or send an itemized bill with billing codes and an explanation of the difference. Please also place the account on hold and do not send it to collections while this is under review.\n\nThank you,\n[Your name]\n[Account number] [Date of service]`
    : `Hello,\n\nI am reviewing a bill for ${money2(b.demand)}. My Explanation of Benefits shows my responsibility is ${money2(b.owe)}. Please send an itemized bill with billing codes so I can confirm each charge, and place the account on hold while I review it.\n\nThank you,\n[Your name]\n[Account number] [Date of service]`;
}

/* =====================================================================
   OFFER DECODER   (2026 federal brackets, single filer; edit TAX to update)
   ===================================================================== */
const TAX = { std: 16100, brackets: [[12400, 0.10], [50400, 0.12], [105700, 0.22], [201775, 0.24], [256225, 0.32], [640600, 0.35], [Infinity, 0.37]], ssBase: 184500 };
function fedBreakdown(ti) {
  let t = 0, prev = 0; const rows = [];
  for (const [cap, r] of TAX.brackets) { if (ti > prev) { const part = Math.min(ti, cap) - prev; rows.push([r, part, part * r]); t += part * r; } prev = cap; }
  return { t, rows };
}
const OFFER_DEF = { a: { n: "Offer A", base: 62000, bonus: 3000, k: 6, m: 4, prem: 120, st: 3.07, rent: 1100 }, b: { n: "Offer B", base: 70000, bonus: 0, k: 6, m: 3, prem: 210, st: 5, rent: 2100 } };
function offerGet(p) {
  const d = OFFER_DEF[p]; Object.entries(d).forEach(([k, v]) => { D[`o${p}${k}`] = D[`o${p}${k}`] ?? v; });
  return { n: txt(`o${p}n`) || `Offer ${p.toUpperCase()}`, base: num(`o${p}base`), bonus: num(`o${p}bonus`), k: num(`o${p}k`), m: num(`o${p}m`), prem: num(`o${p}prem`), st: num(`o${p}st`), rent: num(`o${p}rent`) };
}
function offerCalc(o) {
  const gross = o.base + o.bonus, k = (o.base * o.k) / 100, prem = o.prem * 12, ti = Math.max(0, gross - k - prem - TAX.std);
  const fb = fedBreakdown(ti), fw = Math.max(0, gross - prem);
  const ss = Math.min(fw, TAX.ssBase) * 0.062, med = fw * 0.0145, fica = ss + med;
  const st = (Math.max(0, gross - k - prem) * o.st) / 100;
  const net = gross - k - prem - fb.t - fica - st, match = (o.base * Math.min(o.k, o.m)) / 100;
  return { gross, k, prem, ti, fed: fb.t, fbRows: fb.rows, ss, med, fica, st, net, match, comp: gross + match, left: net / 12 - o.rent };
}
const offerIn = (p) => `<div class="col"><div class="tag">Offer ${p.toUpperCase()}</div>${nameField(`o${p}n`, OFFER_DEF[p].n, `Offer ${p} name`)}
  ${field(`o${p}base`, "Base salary / yr", OFFER_DEF[p].base, 1000)}${field(`o${p}bonus`, "Bonus or signing / yr", OFFER_DEF[p].bonus, 500)}
  ${field(`o${p}k`, T("pretax", "401(k)") + " you contribute (%)", OFFER_DEF[p].k, 1)}${field(`o${p}m`, T("match", "Employer match") + " up to (% of pay)", OFFER_DEF[p].m, 1)}
  ${field(`o${p}prem`, "Your health " + T("premium", "premium") + " / month", OFFER_DEF[p].prem, 25)}${field(`o${p}st`, "State + local income tax (%)", OFFER_DEF[p].st, 0.1)}
  ${field(`o${p}rent`, "Monthly rent in that city", OFFER_DEF[p].rent, 50)}<div class="res" id="o${p}res"></div></div>`;
function offerHTML() {
  return `<div class="col" style="margin-bottom:16px"><div class="tag">Skip the typing</div><p class="fine" style="margin:0 0 8px">Drop your offer letter. Fine Print reads the base salary, bonus, 401(k) match and health premium.</p>${sel("dzoffer", "Fill which offer?", [["a", "Offer A"], ["b", "Offer B"]], "a", 130)}${dz("offer", "your offer letter")}</div>
  <div class="demo">${offerIn("a")}${offerIn("b")}</div><div class="verdict" id="overdict"></div>
  <div class="col" style="margin-top:16px"><div class="tag">Negotiation script for Offer A</div>
  ${textField("ocomp", "Company", "[Company]")}${textField("orole", "Role", "[Role]")}${textField("ocontact", "Recruiter's first name", "[Name]")}
  ${field("oask", "How much more base are you asking for (%)", 8, 1)}<div class="out" id="oscript"></div><div class="row2">${copyBtn("oscript", "Copy script")}</div></div>
  <p class="fine">Estimates only. Uses 2026 U.S. federal tax brackets and the standard deduction for a single filer, ${T("fica", "FICA")}, a flat state rate you enter, and treats 401(k) and health premiums as pre-tax. It ignores local quirks, other income and tax credits. Check IRS.gov or a tax professional before relying on it.</p>`;
}
function offerUpdate() {
  const res = {}, ins = {};
  ["a", "b"].forEach((p) => {
    const o = offerGet(p), c = offerCalc(o); res[p] = c; ins[p] = o;
    set(`o${p}res`, `<div class="tag">Take-home per month</div><div class="big">${money(c.net / 12)}</div>
      <span class="pill ${c.left >= 0 ? "ok" : "bad"}">${money(c.left)} left after rent</span><div style="margin-top:12px"></div>
      <div class="kv"><span>Gross pay / yr</span><b>${money(c.gross)}</b></div><div class="kv"><span>Federal income tax</span><b>-${money(c.fed)}</b></div>
      <div class="kv"><span>${T("fica", "FICA")} (Social Security + Medicare)</span><b>-${money(c.fica)}</b></div><div class="kv"><span>State tax</span><b>-${money(c.st)}</b></div>
      <div class="kv"><span>Your 401(k)</span><b>-${money(c.k)}</b></div><div class="kv"><span>Health premium</span><b>-${money(c.prem)}</b></div>
      <div class="kv"><span>Take-home / yr</span><b>${money(c.net)}</b></div><div class="kv"><span>Free match from employer</span><b>+${money(c.match)}</b></div>
      <div class="kv"><span>Total pay value / yr</span><b>${money(c.comp)}</b></div>` +
      how(`ohow${p}`, [`Taxable income = gross ${money(c.gross)} − 401(k) ${money(c.k)} − health premium ${money(c.prem)} − standard deduction ${money(TAX.std)} = <b>${money(c.ti)}</b>.`,
        ...c.fbRows.map(([r, part, t]) => `${(r * 100).toFixed(0)}% bracket: ${money(part)} × ${(r * 100).toFixed(0)}% = ${money(t)}`),
        `Federal tax = <b>${money(c.fed)}</b>.`,
        `FICA is figured on pay after the premium (${money(c.gross - c.prem)}): Social Security 6.2% = ${money(c.ss)}, Medicare 1.45% = ${money(c.med)}. 401(k) does not reduce FICA.`,
        `State tax = (gross − 401(k) − premium) × ${o.st}% = <b>${money(c.st)}</b>.`,
        `Take-home = ${money(c.gross)} − ${money(c.k)} − ${money(c.prem)} − ${money(c.fed)} − ${money(c.fica)} − ${money(c.st)} = <b>${money(c.net)}</b> a year, ${money(c.net / 12)} a month.`,
        `Match = base × the smaller of your contribution (${o.k}%) and the match limit (${o.m}%) = <b>${money(c.match)}</b>.`]));
  });
  const A = res.a, B = res.b, nA = ins.a.n, nB = ins.b.n, best = A.left >= B.left ? nA : nB, gap = Math.abs(A.left - B.left);
  $("#overdict").textContent = gap < 1 ? `${nA} and ${nB} leave you the same amount each month after rent.` : `After taxes, benefits and rent, ${best} leaves you ${money(gap)} more per month (${money(gap * 12)} a year). A bigger salary does not always mean more money in your pocket.`;
  const ask = askBase(), who = txt("ocontact") || "[Name]", co = txt("ocomp") || "[Company]", role = txt("orole") || "[Role]";
  $("#oscript").textContent = `Hi ${who},\n\nThank you again for the offer to join ${co} as ${role}. I'm excited about the team and the work, and I'd like to make this decision quickly.\n\nBased on my research on similar roles in this market and the skills I'd bring (add 2 specifics: an internship result, a project, a tool), I was hoping we could move the base salary to ${money(ask)}. Is there flexibility there?\n\nIf base is fixed, I'd also love to talk about a signing bonus, a start date, or a salary review at 6 months.\n\nThank you for working with me on this.\n[Your name]`;
}
function askBase() { const o = offerGet("a"); return Math.round((o.base * (1 + (D.oask === undefined ? 8 : num("oask")) / 100)) / 500) * 500; }

/* =====================================================================
   LEASE DECODER
   ===================================================================== */
const LEASE_RULES = [
  { n: "Auto-renewal", sev: "high", re: /auto(?:matic(?:ally)?)?[\s-]*renew|renews? automatically|automatically (?:extend|continue)/i, why: "The lease may continue on its own, sometimes for a full year, if you miss the notice deadline.", ask: "What is the exact notice date and format? Put the deadline in your calendar the day you sign." },
  { n: "Early termination or lease-break penalty", sev: "high", re: /early termination|terminate (?:this lease )?early|break(?:ing)? (?:the|this) lease|liquidated damages|reletting fee|re-?letting/i, why: "Leaving early can cost you rent until a new tenant is found, plus fees.", ask: "What is the exact cost to leave at month 6? Is there a fixed buyout?" },
  { n: "Non-refundable charge", sev: "high", re: /non[\s-]?refundable/i, why: "Money you will not get back, even if you move out clean.", ask: "What exactly does this cover, and is it allowed in my state?" },
  { n: "Joint and several liability", sev: "high", re: /jointly and severally|joint and several|each tenant is (?:fully )?responsible/i, why: "If a roommate stops paying, the landlord can ask you to cover the whole rent.", ask: "Can we sign separate leases or add a roommate-replacement process?" },
  { n: "Arbitration or jury waiver", sev: "high", re: /arbitration|waive[sd]?[^.]{0,40}jury|jury[^.]{0,20}waiver/i, why: "You may be giving up the right to go to court or have a jury.", ask: "Is this required? Ask whether it can be removed." },
  { n: "Late fee", sev: "med", re: /late (?:fee|charge)/i, why: "Fees for rent paid after a due date. Some are small, some grow every day.", ask: "How many days of grace? Is the fee flat or per day, and is there a cap?" },
  { n: "Other fees", sev: "med", re: /(?:cleaning|admin(?:istrative)?|processing|move[\s-]?(?:in|out)|pet|parking|amenity|convenience|trash|pest|technology|package)[\s-]*(?:fee|charge)s?/i, why: "Extra charges that can add up to hundreds per year on top of rent.", ask: "Please list every fee I will pay in the first year, one-time and monthly." },
  { n: "Rent increase", sev: "med", re: /rent (?:increase|escalat)|increase (?:the |your )?rent|increase in rent|rent may (?:be )?increase|rent (?:will|shall) increase/i, why: "Rent may go up during the lease or at renewal.", ask: "How much notice do I get, and is there a cap on increases?" },
  { n: "Attorney's fees", sev: "med", re: /attorney'?s?['’]? fees|legal fees/i, why: "You may owe the landlord's legal costs in a dispute.", ask: "Does this apply both ways, to the landlord as well?" },
  { n: "Holdover charges", sev: "med", re: /hold[\s-]?over/i, why: "Staying past the lease end can trigger double rent.", ask: "What is the holdover rate and how many days of warning?" },
  { n: "Notice period to move out", sev: "med", re: /\b(?:\d{1,3}|thirty|sixty|ninety)\b[\s-]*(?:\(\d+\))?[\s-]*days?['’]?\s+(?:written\s+)?notice/i, why: "How early you must tell the landlord you are leaving.", ask: "Does notice need to be by mail, email or a portal, and when does the clock start?" },
  { n: "Subletting or assignment", sev: "low", re: /sublet|sublease|assign(?:ment)? of (?:this )?lease/i, why: "Whether you can hand the lease to someone else if plans change.", ask: "What approval and fees apply to a sublet?" },
  { n: "Landlord entry", sev: "low", re: /right to enter|landlord may enter|entry (?:into|to) the|enter the (?:unit|premises|apartment)/i, why: "When the landlord can come in.", ask: "How much notice is given before entry for non-emergencies?" },
  { n: "Utilities", sev: "low", re: /utilit(?:y|ies)|water|sewer|trash|internet/i, why: "Which bills are yours on top of rent.", ask: "Which are included, and what was the average monthly cost last year?" },
  { n: "Renter's insurance", sev: "low", re: /renter'?s? insurance/i, why: "Many leases require a policy before move-in.", ask: "What coverage amount is required?" },
];
const SAMPLE_LEASE = `RESIDENTIAL LEASE. The term is twelve (12) months. Tenant shall pay a security deposit of $1,800, of which $300 is a non-refundable cleaning fee. Rent is $1,500 per month due on the 1st. A late fee of $75 plus $10 per day applies after the 3rd. Unless Tenant gives sixty (60) days written notice, this lease will automatically renew for an additional twelve month term. Rent may increase upon renewal. Early termination requires payment of two months' rent as liquidated damages. All tenants are jointly and severally liable for all obligations. Tenant pays electricity, water and trash. A $35 monthly amenity fee applies. Landlord may enter the unit with reasonable notice. Disputes shall be resolved by binding arbitration. Tenant is responsible for the landlord's attorney's fees. Renter's insurance is required.`;
function leaseHTML() {
  return `<div class="demo"><div class="col"><div class="tag">Drop your lease or paste the text</div>
    ${dz("lease", "your lease")}<p class="fine" style="margin:10px 0 4px">Or paste it:</p>${area("ltext", "", "Paste the lease, or just the parts about fees, renewal and deposits.", 150)}
    <div class="row2"><button class="mini" id="lsample">Try a sample lease</button><button class="mini" id="lclear">Clear</button></div><div id="lflags"></div></div>
    <div class="col"><div class="tag">What it will really cost</div>
    ${field("lrent", "Monthly rent", 1500, 25)}${field("ldep", T("deposit", "Security deposit"), 1800, 50)}${field("lapp", "Application fee", 50, 5)}${field("ladmin", "Admin / move-in fees", 300, 25)}
    ${field("lpet", "One-time pet fee", 0, 25)}${field("lmo", "Monthly extras (parking, amenity, pet rent)", 35, 5)}${field("lutil", "Monthly utilities you pay", 120, 10)}${field("llen", "Lease length (months)", 12, 1)}
    <div class="res" id="lres"></div></div></div>
    <p class="fine">This scans for common red-flag wording. It does not read every clause or know your state's tenant laws, so it cannot find everything. For anything high-stakes, ask a campus legal-aid office or a local tenant rights group.</p>`;
}
function leaseCalc() {
  const rent = num("lrent"), dep = num("ldep"), mo = Math.max(1, num("llen")), extras = num("lmo"), util = num("lutil"), monthly = rent + extras + util, oneTime = dep + num("lapp") + num("ladmin") + num("lpet");
  return { rent, dep, mo, extras, util, monthly, oneTime, total: oneTime + monthly * mo };
}
function leaseUpdate() {
  const text = val("ltext"), flags = [], order = { high: 0, med: 1, low: 2 };
  LEASE_RULES.forEach((r) => {
    const m = r.re.exec(text);
    if (m) {
      const s = Math.max(0, m.index - 70), e = Math.min(text.length, m.index + m[0].length + 90);
      flags.push({ sev: r.sev, html: `<div class="flag ${r.sev}"><b>${r.n}</b>${esc(r.why)}<q>…${esc(text.slice(s, m.index))}<mark>${esc(m[0])}</mark>${esc(text.slice(m.index + m[0].length, e))}…</q><i>Ask: ${esc(r.ask)}</i></div>` });
    }
  });
  if (text.trim().length > 150 && !/deposit[^.]{0,160}(?:return|refund)[^.]{0,100}\d+\s*days|\d+\s*days[^.]{0,100}(?:return|refund)[^.]{0,60}deposit/i.test(text))
    flags.push({ sev: "med", html: `<div class="flag med"><b>No deposit return deadline found</b>Many states require landlords to return deposits within a set number of days.<i>Ask: By what date will my deposit be returned, and will I get an itemized list of deductions?</i></div>` });
  flags.sort((a, b) => order[a.sev] - order[b.sev]);
  const hi = flags.filter((f) => f.sev === "high").length;
  set("lflags", !text.trim() ? `<p class="fine">Paste lease text above and the red flags will show here.</p>` : `<div class="tag" style="margin-top:14px">${flags.length} item${flags.length === 1 ? "" : "s"} found${hi ? ` · ${hi} high priority` : ""}</div>` + (flags.map((f) => f.html).join("") || `<div class="flag good"><b>No common red flags found</b>That does not mean there are none. Read the whole lease.</div>`));
  const c = leaseCalc();
  set("lres", `<div class="tag">Due before you move in</div><div class="big">${money(c.rent + c.oneTime)}</div>
    <div class="kv"><span>First month's rent</span><b>${money(c.rent)}</b></div><div class="kv"><span>${T("deposit", "Deposit")} + fees</span><b>${money(c.oneTime)}</b></div>
    <div class="res"><div class="kv"><span>True monthly cost</span><b>${money(c.monthly)}</b></div><div class="kv"><span>Over ${c.mo} months, all in</span><b>${money(c.total)}</b></div>
    <div class="kv"><span>Extra vs. advertised rent</span><b>${c.rent > 0 ? ((c.total / (c.rent * c.mo) - 1) * 100).toFixed(0) : 0}% more</b></div></div>
    ${c.dep > c.rent * 2 ? `<div class="flag high"><b>Deposit is over 2 months of rent</b>Many states cap deposits. Check your state's limit.</div>` : ""}` +
    how("lhow", [`Due before move-in = first month ${money(c.rent)} + deposit ${money(c.dep)} + fees ${money(c.oneTime - c.dep)} = <b>${money(c.rent + c.oneTime)}</b>.`,
      `True monthly cost = rent ${money(c.rent)} + extras ${money(c.extras)} + utilities ${money(c.util)} = <b>${money(c.monthly)}</b>.`,
      `All in over ${c.mo} months = one-time ${money(c.oneTime)} + ${money(c.monthly)} × ${c.mo} = <b>${money(c.total)}</b>. Compare that with advertised rent × ${c.mo} = ${money(c.rent * c.mo)}.`]));
}
function leaseBind() {
  $("#lsample").onclick = () => { D.ltext = SAMPLE_LEASE; save(); $("#ltext").value = SAMPLE_LEASE; leaseUpdate(); };
  $("#lclear").onclick = () => { D.ltext = ""; save(); $("#ltext").value = ""; leaseUpdate(); };
}

/* =====================================================================
   INSURANCE DECODER
   ===================================================================== */
const SCEN = {
  healthy: { n: "Healthy year", ev: [["v", 150], ["v", 150], ["s", 180]] },
  ankle: { n: "Sprained ankle", ev: [["v", 150], ["s", 2500], ["s", 400], ["s", 150], ["s", 150], ["s", 150]] },
  surgery: { n: "Surgery", ev: [["v", 150], ["s", 28000], ["s", 3200], ["v", 150]] },
};
function insCost(p, events) {
  let ded = p.ded, spent = 0; const steps = [];
  events.forEach(([t, c]) => {
    let pay, note;
    if (t === "v") { pay = Math.min(p.copay, c); note = `visit: copay ${money(pay)}`; }
    else { const d = Math.min(ded, c); ded -= d; pay = d + (c - d) * (p.coins / 100); note = `${money(c)} care: ${money(d)} toward deductible + ${money(c - d)} × ${p.coins}% = ${money(pay)}`; }
    const before = spent; spent = Math.min(p.oop, spent + pay);
    steps.push(`${note}${spent < before + pay - 0.5 ? ` (capped at out-of-pocket max ${money(p.oop)})` : ""}; your total so far <b>${money(spent)}</b>`);
  });
  return { spent, total: spent + p.prem * 12, steps };
}
const INS_DEF = { a: { n: "Low premium plan", prem: 180, ded: 5000, coins: 30, oop: 8500, copay: 40 }, b: { n: "High premium plan", prem: 420, ded: 500, coins: 10, oop: 3000, copay: 25 } };
function insPlan(id) {
  Object.entries(INS_DEF[id]).forEach(([k, v]) => { D[`p${id}${k}`] = D[`p${id}${k}`] ?? v; });
  return { n: txt(`p${id}n`) || `Plan ${id.toUpperCase()}`, prem: num(`p${id}prem`), ded: num(`p${id}ded`), coins: Math.min(100, num(`p${id}coins`)), oop: num(`p${id}oop`), copay: num(`p${id}copay`) };
}
function insEvents(k) { return k === "custom" ? [...Array(Math.max(0, Math.round(num("ivis")))).fill(["v", 150]), ["s", num("isvc")]] : (SCEN[k] || SCEN.healthy).ev; }
const planIn = (id) => `<div class="col"><div class="tag">Plan ${id.toUpperCase()}</div>${nameField(`p${id}n`, INS_DEF[id].n, `Plan ${id} name`)}
  ${field(`p${id}prem`, T("premium", "Premium") + " / month", INS_DEF[id].prem, 10)}${field(`p${id}ded`, T("deductible", "Deductible"), INS_DEF[id].ded, 100)}${field(`p${id}coins`, T("coins", "Coinsurance") + " you pay (%)", INS_DEF[id].coins, 5)}
  ${field(`p${id}oop`, T("oop", "Out-of-pocket max"), INS_DEF[id].oop, 100)}${field(`p${id}copay`, T("copay", "Copay") + " per doctor visit", INS_DEF[id].copay, 5)}<div class="res" id="p${id}res"></div></div>`;
function insHTML() {
  return `<div class="col" style="margin-bottom:16px"><div class="tag">Skip the typing</div><p class="fine" style="margin:0 0 8px">Drop a plan's Summary of Benefits and Coverage (SBC). Every plan has one and your insurer or HR can send it. Fine Print reads the deductible, out-of-pocket max, coinsurance and copay.</p>${sel("dzplan", "Fill which plan?", [["a", "Plan A"], ["b", "Plan B"]], "a", 130)}${dz("ins", "a plan summary (SBC)")}</div>
  <div class="demo">${planIn("a")}${planIn("b")}</div>
  <div class="sal">${sel("iscen", "Pick a year to test", [...Object.entries(SCEN).map(([k, v]) => [k, v.n]), ["custom", "My own numbers"]], "healthy", 220)}
  <div id="icustom" ${val("iscen") === "custom" ? "" : "hidden"}>${field("ivis", "Doctor visits this year", 3, 1)}${field("isvc", "Other care this year (labs, ER, surgery, therapy)", 6000, 250)}</div></div>
  <div class="verdict" id="iverdict"></div>
  <div class="col" style="margin-top:16px"><div class="tag">Every scenario, side by side (premiums included)</div><div class="tblwrap" id="itable"></div></div>
  <p class="fine">Simplified: visits cost the copay, other care goes to the deductible first and then coinsurance, and your total stops at the out-of-pocket max. Dollar amounts are the insurer's allowed prices for in-network care. Out-of-network care and prescriptions work differently. Check your plan documents.</p>`;
}
function insUpdate() {
  const plans = { a: insPlan("a"), b: insPlan("b") }, k = val("iscen") || "healthy";
  $("#icustom").hidden = k !== "custom";
  const evs = insEvents(k), rs = {};
  ["a", "b"].forEach((id) => {
    const c = insCost(plans[id], evs); rs[id] = c;
    set(`p${id}res`, `<div class="tag">Your total for the year</div><div class="big">${money(c.total)}</div>
      <div class="kv"><span>Premiums (${money(plans[id].prem)} x 12)</span><b>${money(plans[id].prem * 12)}</b></div><div class="kv"><span>Care costs you pay</span><b>${money(c.spent)}</b></div>
      <div class="kv"><span>Worst case in a year</span><b>${money(plans[id].oop + plans[id].prem * 12)}</b></div>` +
      how(`ihow${id}`, [`Premiums = ${money(plans[id].prem)} × 12 = <b>${money(plans[id].prem * 12)}</b>.`, ...c.steps, `Total = premiums + care = ${money(plans[id].prem * 12)} + ${money(c.spent)} = <b>${money(c.total)}</b>.`]));
  });
  const lab = k === "custom" ? "this year" : `in a "${(SCEN[k] || SCEN.healthy).n.toLowerCase()}"`, d = rs.a.total - rs.b.total;
  $("#iverdict").textContent = Math.abs(d) < 1 ? `Both plans cost the same ${lab}.` : `${d > 0 ? plans.b.n : plans.a.n} costs ${money(Math.abs(d))} less ${lab}. Check the table below to see how that changes if your year goes better or worse.`;
  const rows = Object.values(SCEN).map((s) => [s.n, insCost(plans.a, s.ev).total, insCost(plans.b, s.ev).total]);
  set("itable", `<table class="tbl"><thead><tr><th>Scenario</th><th>${esc(plans.a.n)}</th><th>${esc(plans.b.n)}</th><th>Cheaper</th></tr></thead><tbody>` +
    rows.map(([n, a, b]) => `<tr><td>${n}</td><td>${money(a)}</td><td>${money(b)}</td><td>${a === b ? "Same" : a < b ? "A" : "B"}</td></tr>`).join("") + `</tbody></table>`);
}

/* =====================================================================
   MY FIRST YEAR  (connects the other tools into one monthly budget)
   ===================================================================== */
/* =====================================================================
   MY FIRST YEAR  (connects the other tools into one monthly budget)
   Fixed costs (housing, loans, health) come from the other tools. Everything else gets a
   recommended amount: the money left after fixed costs, split by the BUDGET weights below.
   Type your own number in any row; leave it blank to use the recommendation. Edit BUDGET to change categories.
   t = n (need), w (want), s (saving), used for the 50/30/20 check.
   ===================================================================== */
const BUDGET = [
  ["groc", "Groceries", "n", 18, "Food you cook at home"],
  ["dine", "Dining out and takeout", "w", 8, "Restaurants, coffee, delivery"],
  ["trans", "Transportation", "n", 12, "Gas, transit, car insurance, parking, upkeep"],
  ["phone", "Phone and internet", "n", 4, "Skip the internet if your lease includes it"],
  ["rins", "Renter's insurance", "n", 1, "Often required by the lease"],
  ["subs", "Subscriptions and memberships", "w", 3, "Streaming, apps, gym"],
  ["cloth", "Clothing and work wardrobe", "w", 5, "Including interview and office clothes"],
  ["care", "Personal care and laundry", "n", 4, "Haircuts, toiletries, laundry"],
  ["ent", "Entertainment and social life", "w", 7, "Going out, hobbies, events"],
  ["travel", "Travel and trips home", "w", 5, "Flights, gas, holidays with family"],
  ["gift", "Gifts, birthdays and holidays", "w", 4, "Presents, cards, weddings, hosting"],
  ["house", "Household and furniture", "n", 3, "Cleaning supplies, bedding, kitchen basics"],
  ["edu", "Books, certifications and career costs", "n", 2, "Exam fees, memberships, networking"],
  ["give", "Giving and family support", "w", 1, "Charity, helping family"],
  ["misc", "Miscellaneous and surprises", "w", 6, "Repairs, late fees, things you forgot to plan"],
  ["emer", "Emergency fund", "s", 10, "Aim for 3 to 6 months of costs over time"],
  ["inv", "Extra saving and investing", "s", 7, "Roth IRA, a house or travel goal"],
];
const PAYFREQ = [["26", "Every 2 weeks"], ["24", "Twice a month"], ["12", "Monthly"], ["52", "Weekly"]];
function firstHTML() {
  BUDGET.forEach(([id]) => { D[`fb_${id}`] = D[`fb_${id}`] ?? ""; });
  return `<div class="demo"><div class="col"><div class="tag">1. Pick what you chose</div>
    ${sel("fyoffer", "Job offer", [["a", "Offer A"], ["b", "Offer B"]], "a", 150)}${sel("fyschool", "School", [["0", "Aid Decoder school 1"], ["1", "Aid Decoder school 2"]], "0", 190)}
    ${sel("fyplan", "Health plan", [["a", "Plan A"], ["b", "Plan B"]], "a", 150)}${sel("fyscen", "Expected health year", [...Object.entries(SCEN).map(([k, v]) => [k, v.n]), ["custom", "My own numbers"]], "healthy", 190)}
    <div class="check">${cbox("fyparent", "A parent pays the Parent PLUS loan", false)}</div>
    <p class="fine" style="margin-top:8px">Rent, loans and health costs come from the other tools. Change numbers there and they update here.</p></div>
    <div class="col"><div class="tag">2. Your income</div>
    ${sel("fyinc", "Where should income come from?", [["offer", "My job offer (Offer Decoder)"], ["doc", "My pay stubs or documents"], ["manual", "I will type it"]], "offer", 220)}
    <div id="fyi_doc"><p class="fine" style="margin:6px 0">Drop one or more pay stubs, an offer letter or a pay summary. Fine Print reads net (take-home) pay and how often you are paid. Several stubs are averaged.</p>${dz("income", "pay stubs or income documents")}
    ${field("fydocnet", "Take-home pay per paycheck", 1500, 25)}${sel("fydocfreq", "How often are you paid?", PAYFREQ, "26", 150)}<div class="check">${cbox("fypremin", "My stub already has the health premium taken out", true)}</div></div>
    <div id="fyi_man">${field("fyman", "Take-home pay per month", 3500, 50)}</div>
    ${field("fyextra", "Other monthly income (part-time job, family help, refunds)", 0, 25)}</div></div>
    <div class="col" style="margin-top:16px"><div class="tag">3. Your first year at a glance</div><div id="fysum"></div><div id="fybar"></div><div id="fyrows"></div></div>
    <div class="col" style="margin-top:16px"><div class="tag">4. Recommended budget, every category</div>
    <p class="fine" style="margin:0 0 8px">Fixed costs first, then the money left over is divided into the groups most first-year budgets need. Type your own amount in any row, or leave it blank to use the recommendation.</p>
    <div class="tblwrap"><table class="tbl"><thead><tr><th>Category</th><th>Recommended / mo</th><th>Your plan / mo</th><th>Difference</th></tr></thead><tbody id="fytbody">
    <tr><td colspan="4" class="tag" style="padding-top:12px">Fixed (from your other tools)</td></tr>
    <tr><td>Housing: rent, fees and utilities (Lease Decoder)</td><td id="fx_housing" colspan="3"></td></tr>
    <tr><td>Student loan payment (Aid Decoder)</td><td id="fx_loans" colspan="3"></td></tr>
    <tr><td>Health: premium and expected care (Insurance Decoder)</td><td id="fx_health" colspan="3"></td></tr>
    <tr><td colspan="4" class="tag" style="padding-top:12px">Everything else</td></tr>
    ${BUDGET.map(([id, label, t, , hint]) => `<tr><td>${esc(label)}<div class="fine" style="margin:0">${esc(hint)}</div></td><td id="fbrec_${id}"></td><td><input type="number" id="fb_${id}" min="0" step="5" value="${esc(D[`fb_${id}`])}" aria-label="${esc(label)} per month"></td><td id="fbd_${id}"></td></tr>`).join("")}
    </tbody><tfoot><tr><td><b>Total variable</b></td><td id="fbrect"></td><td id="fbplant"></td><td></td></tr></tfoot></table></div>
    <div class="row2"><button class="mini" id="fyfill">Use the recommended amounts</button><button class="mini" id="fyclear">Clear my plan</button></div></div>
    <div class="col" style="margin-top:16px"><div class="tag">What could change it</div><p class="fine" style="margin:0 0 6px">Each lever uses numbers already in your other tools. "Potential" means possible, not promised.</p><div class="tblwrap" id="fylev"></div></div>
    <p class="fine">Planning estimate, not advice. Recommended amounts are a common-sense split of what is left after fixed costs, not a rule. Adjust for your city and habits. Your documents are read on this device and never uploaded.</p>`;
}
function firstCalc() {
  const op = val("fyoffer") === "b" ? "b" : "a", si = val("fyschool") === "1" ? 1 : 0, pl = val("fyplan") === "b" ? "b" : "a", scen = val("fyscen") || "healthy", mode = val("fyinc") || "offer";
  const o = offerGet(op), oc = offerCalc(o), sch = aidSchool(si), plan = insPlan(pl), ic = insCost(plan, insEvents(scen)), lease = leaseCalc();
  const base = mode === "doc" ? (num("fydocnet") * (+val("fydocfreq") || 26)) / 12 : mode === "manual" ? num("fyman") : (oc.net + oc.prem) / 12;
  const income = base + num("fyextra"), parent = chk("fyparent"), premIn = mode === "doc" && chk("fypremin");
  const loans = sch.c.payStudent + (parent ? 0 : sch.c.payPlus), health = (premIn ? 0 : plan.prem) + ic.spent / 12, housing = lease.monthly;
  const fixed = housing + loans + health, left0 = Math.max(0, income - fixed);
  const rows = BUDGET.map(([id, label, t, w]) => { const rec = Math.max(0, Math.floor((left0 * w) / 100 / 5) * 5), typed = txt(`fb_${id}`); return { id, label, t, rec, use: typed === "" ? rec : num(`fb_${id}`), typed: typed !== "" }; });
  const variable = rows.reduce((s, r) => s + r.use, 0), recTotal = rows.reduce((s, r) => s + r.rec, 0), spend = fixed + variable, left = income - spend;
  const sumT = (t) => rows.filter((r) => r.t === t).reduce((s, r) => s + r.use, 0);
  return { o, oc, sch, plan, ic, lease, op, si, pl, scen, mode, parent, premIn, income, base, loans, health, housing, fixed, rows, variable, recTotal, spend, left, gm: oc.gross / 12, needs: housing + loans + health + sumT("n"), wants: sumT("w"), saves: sumT("s") };
}
function firstBind() {
  $("#fyfill").onclick = () => { const f = firstCalc(); f.rows.forEach((r) => (D[`fb_${r.id}`] = r.rec)); save(); syncInputs(); firstUpdate(); };
  $("#fyclear").onclick = () => { BUDGET.forEach(([id]) => (D[`fb_${id}`] = "")); save(); syncInputs(); firstUpdate(); };
}
function firstUpdate() {
  const f = firstCalc(), pct = (x) => (f.income > 0 ? ((x / f.income) * 100).toFixed(0) : "0");
  $("#fyi_doc").hidden = f.mode !== "doc"; $("#fyi_man").hidden = f.mode !== "manual";
  const segs = [["Housing", f.housing, "c1"], ["Student loans", f.loans, "c2"], ["Health", f.health, "c3"], ["Everyday needs", f.needs - f.housing - f.loans - f.health, "c4"], ["Wants", f.wants, "c5"], ["Savings", f.saves, "c6"]];
  if (f.left > 0) segs.push(["Left over", f.left, "c7"]);
  const tot = segs.reduce((s, x) => s + Math.max(0, x[1]), 0) || 1;
  set("fybar", `<div class="stack">${segs.map(([n, v, c]) => `<i class="${c}" style="width:${(Math.max(0, v) / tot) * 100}%" title="${n}"></i>`).join("")}</div>`);
  set("fyrows", `<table class="tbl"><tbody><tr><td><b>Take-home income${f.mode === "offer" ? " (" + esc(f.o.n) + ")" : ""}</b></td><td><b>${money(f.income)}</b></td><td></td></tr>` +
    segs.filter((s) => s[2] !== "c7").map(([n, v, c]) => `<tr><td><span class="dot ${c}"></span>${n}</td><td>-${money(v)}</td><td>${pct(v)}%</td></tr>`).join("") +
    `<tr><td><b>${f.left >= 0 ? "Left each month" : "Short each month"}</b></td><td><b>${money(f.left)}</b></td><td>${pct(Math.abs(f.left))}%</td></tr></tbody></table>`);
  const flags = [];
  if (f.left < 0) flags.push(["high", `You would be short ${money(-f.left)} a month`, "Lower a row in the budget, try the levers below, or look at a cheaper place."]);
  else flags.push(["good", `You would have ${money(f.left)} left each month`, f.left < 100 ? (f.rows.every((r) => !r.typed) ? "The recommendation assigns almost every dollar, including savings and a miscellaneous buffer." : "That is thin. One surprise bill could erase it.") : "Unplanned room. Move some into your emergency fund."]);
  if (f.income > 0 && f.fixed > f.income * 0.6) flags.push(["high", `Housing, loans and health take ${pct(f.fixed)}% of income`, "That leaves little for everything else. The recommended amounts are small because of it."]);
  if (f.housing / f.gm > 0.3) flags.push(["med", `Housing is ${(f.housing / f.gm * 100).toFixed(0)}% of gross pay`, "A common guideline is 30% or less."]);
  if (f.loans / f.gm > 0.1) flags.push(["med", `Loan payments are ${(f.loans / f.gm * 100).toFixed(0)}% of gross pay`, "Many advisors suggest staying near 10%."]);
  const split = [["Needs", f.needs, 50], ["Wants", f.wants, 30], ["Savings", f.saves, 20]].map(([n, v, g]) => `<div class="kv"><span>${n} (guide ${g}%)</span><b>${pct(v)}%</b></div>`).join("");
  set("fysum", `<div class="big">${money(f.left)}<span class="mo"> / month left</span></div>${flags.map(([s, t, d]) => `<div class="flag ${s}"><b>${esc(t)}</b>${esc(d)}</div>`).join("")}<div class="res"><div class="tag">50 / 30 / 20 check</div>${split}<p class="fine" style="margin:4px 0 0">A common rule of thumb: about half to needs, 30% to wants, 20% to saving. Housing-heavy first years often run high on needs.</p></div>` +
    how("fyhow", [f.mode === "doc" ? `Take-home = ${money(num("fydocnet"))} per paycheck × ${val("fydocfreq") || 26} paychecks ÷ 12 = <b>${money(f.base)}</b>.` : f.mode === "manual" ? `Take-home = the monthly amount you typed = <b>${money(f.base)}</b>.` : `Take-home = (${esc(f.o.n)} take-home ${money(f.oc.net)} + its premium ${money(f.oc.prem)}) ÷ 12 = <b>${money(f.base)}</b>. The offer's premium is added back because you chose a health plan.`,
      `Plus other income ${money(num("fyextra"))} = <b>${money(f.income)}</b>.`,
      `Housing = lease true monthly cost = <b>${money(f.housing)}</b> (rent + extras + utilities).`,
      `Loans = ${esc(f.sch.n)}: student loans ${money(f.sch.c.payStudent)} + ${f.parent ? "Parent PLUS paid by a parent (0)" : "Parent PLUS " + money(f.sch.c.payPlus)} = <b>${money(f.loans)}</b>.`,
      `Health = ${f.premIn ? "premium already on your stub (0)" : esc(f.plan.n) + " premium " + money(f.plan.prem)} + expected care ${money(f.ic.spent)} ÷ 12 = <b>${money(f.health)}</b>.`,
      `Money left after fixed costs = ${money(f.income)} − ${money(f.fixed)} = <b>${money(Math.max(0, f.income - f.fixed))}</b>. Each recommendation = that × the category's share (for example groceries 18%), rounded to $5.`,
      `Variable spending = <b>${money(f.variable)}</b>; left = ${money(f.income)} − ${money(f.fixed)} − ${money(f.variable)} = <b>${money(f.left)}</b>.`]));
  set("fx_housing", money(f.housing)); set("fx_loans", money(f.loans)); set("fx_health", money(f.health));
  f.rows.forEach((r) => {
    set(`fbrec_${r.id}`, money(r.rec)); const el = document.getElementById(`fb_${r.id}`); if (el) el.placeholder = String(r.rec);
    const d = r.use - r.rec; set(`fbd_${r.id}`, r.typed ? (d === 0 ? "On target" : (d > 0 ? "+" : "-") + money(Math.abs(d))) : "Using recommended");
  });
  set("fbrect", money(f.recTotal)); set("fbplant", money(f.variable));
  const rows = [];
  const raise = offerCalc({ ...f.o, base: askBase() }).net / 12 - f.oc.net / 12;
  rows.push(["Negotiate base to " + money(askBase()) + " (Offer Decoder)", "+" + money(raise) + " / month", "Monthly"]);
  const other = aidSchool(f.si === 0 ? 1 : 0), ol = other.c.payStudent + (f.parent ? 0 : other.c.payPlus), dl = f.loans - ol;
  rows.push([`Choose ${esc(other.n)} instead (Aid Decoder)`, (dl >= 0 ? "+" : "-") + money(Math.abs(dl)) + " / month", "Monthly"]);
  const op2 = insPlan(f.pl === "a" ? "b" : "a"), oc2 = insCost(op2, insEvents(f.scen)), dh = f.health - ((f.premIn ? 0 : op2.prem) + oc2.spent / 12);
  rows.push([`Switch to ${esc(op2.n)} (Insurance Decoder)`, (dh >= 0 ? "+" : "-") + money(Math.abs(dh)) + " / month", "Monthly"]);
  rows.push(["Dispute the overcharge on your bill (Bill Decoder)", money(billCalc().over), "One time"]);
  rows.push(["Appeal for more aid (Aid Appeal)", money(num("apamt") || 3000), "Per year"]);
  set("fylev", `<table class="tbl"><thead><tr><th>Lever</th><th>Potential</th><th>Type</th></tr></thead><tbody>${rows.map(([a, b, c]) => `<tr><td>${a}</td><td>${b}</td><td>${c}</td></tr>`).join("")}</tbody></table>`);
  const o1 = $("#fyoffer"); if (o1) { o1.options[0].text = txt("oan") || "Offer A"; o1.options[1].text = txt("obn") || "Offer B"; }
  const s1 = $("#fyschool"); if (s1) { s1.options[0].text = txt("a0n") || "School 1"; s1.options[1].text = txt("a1n") || "School 2"; }
  const p1 = $("#fyplan"); if (p1) { p1.options[0].text = txt("pan") || "Plan A"; p1.options[1].text = txt("pbn") || "Plan B"; }
}

/* =====================================================================
   PARENT GUIDE  (plain-language, several languages; numbers come from the Aid Decoder)
   Draft translations: have a native speaker check them before you share widely.
   ===================================================================== */
const PARENT_GUIDE = {
  en: { name: "English", dir: "ltr", title: "A guide for parents: the Parent PLUS loan", p: [
    "Grants and scholarships are free money. Loans must be paid back with interest.",
    "A Parent PLUS loan is in the parent's name, not the student's. The parent is legally responsible for repaying it, even if the student does not pay.",
    "In this letter, the Parent PLUS loan is {plus} per year. Over 4 years that is {borrowed}, and with {rate}% interest the balance at graduation is about {total}. Repaying over 10 years costs about {pay} per month.",
    "Interest starts building as soon as each payment is made, not after graduation.",
    "You do not have to accept it. You can ask the school for more grant aid, choose a lower-cost school, or borrow in the student's name first (federal student loans usually have lower interest rates).",
    "Questions to ask the financial aid office: Can you reconsider our aid? What happens if a payment is missed? Can I borrow less than the full amount?"], zero: "This school's letter does not include a Parent PLUS loan." },
  es: { name: "Español", dir: "ltr", title: "Guía para padres: el préstamo Parent PLUS", p: [
    "Las becas y subvenciones son dinero gratis. Los préstamos hay que devolverlos con intereses.",
    "Un préstamo Parent PLUS está a nombre del padre o la madre, no del estudiante. El padre o la madre es legalmente responsable de pagarlo, aunque el estudiante no pague.",
    "En esta carta, el préstamo Parent PLUS es de {plus} por año. En 4 años son {borrowed}, y con {rate}% de interés el saldo al graduarse es de unos {total}. Pagarlo en 10 años cuesta unos {pay} al mes.",
    "Los intereses empiezan a acumularse desde que se entrega cada pago, no después de la graduación.",
    "No es obligatorio aceptarlo. Puede pedir más ayuda gratuita a la universidad, elegir una universidad más económica, o pedir primero préstamos federales a nombre del estudiante, que suelen tener intereses más bajos.",
    "Preguntas para la oficina de ayuda financiera: ¿Pueden reconsiderar nuestra ayuda? ¿Qué pasa si se retrasa un pago? ¿Puedo pedir menos del monto máximo?"], zero: "La carta de esta universidad no incluye un préstamo Parent PLUS." },
  hi: { name: "हिन्दी", dir: "ltr", title: "माता-पिता के लिए गाइड: पेरेंट PLUS लोन", p: [
    "ग्रांट और स्कॉलरशिप मुफ़्त पैसा हैं। लोन ब्याज के साथ वापस चुकाना पड़ता है।",
    "पेरेंट PLUS लोन माता-पिता के नाम पर होता है, छात्र के नाम पर नहीं। इसे चुकाने की कानूनी ज़िम्मेदारी माता-पिता की होती है, चाहे छात्र भुगतान न करे।",
    "इस पत्र में पेरेंट PLUS लोन हर साल {plus} का है। 4 साल में यह {borrowed} होता है, और {rate}% ब्याज के साथ ग्रेजुएशन पर बकाया लगभग {total} होगा। 10 साल में चुकाने पर हर महीने लगभग {pay} देने होंगे।",
    "ब्याज हर भुगतान मिलते ही जुड़ना शुरू हो जाता है, ग्रेजुएशन के बाद नहीं।",
    "इसे स्वीकार करना ज़रूरी नहीं है। आप स्कूल से और ग्रांट मांग सकते हैं, कम खर्च वाला स्कूल चुन सकते हैं, या पहले छात्र के नाम पर फ़ेडरल स्टूडेंट लोन ले सकते हैं, जिन पर आमतौर पर ब्याज कम होता है।",
    "फ़ाइनेंशियल एड ऑफ़िस से पूछने के सवाल: क्या आप हमारी सहायता पर दोबारा विचार कर सकते हैं? किस्त छूटने पर क्या होता है? क्या मैं अधिकतम राशि से कम उधार ले सकता/सकती हूँ?"], zero: "इस स्कूल के पत्र में पेरेंट PLUS लोन शामिल नहीं है।" },
  ur: { name: "اردو", dir: "rtl", title: "والدین کے لیے رہنما: پیرنٹ PLUS قرض", p: [
    "گرانٹس اور اسکالرشپس مفت رقم ہیں۔ قرض سود کے ساتھ واپس کرنا پڑتا ہے۔",
    "پیرنٹ PLUS قرض والدین کے نام پر ہوتا ہے، طالب علم کے نام پر نہیں۔ اسے واپس کرنے کی قانونی ذمہ داری والدین کی ہوتی ہے، چاہے طالب علم ادائیگی نہ کرے۔",
    "اس خط میں پیرنٹ PLUS قرض ہر سال {plus} ہے۔ 4 سال میں یہ {borrowed} بنتا ہے، اور {rate}% سود کے ساتھ گریجویشن پر بقایا تقریباً {total} ہوگا۔ 10 سال میں ادا کرنے پر ہر ماہ تقریباً {pay} دینے ہوں گے۔",
    "سود ہر ادائیگی ملتے ہی بڑھنا شروع ہو جاتا ہے، گریجویشن کے بعد نہیں۔",
    "اسے قبول کرنا ضروری نہیں۔ آپ اسکول سے مزید گرانٹ مانگ سکتے ہیں، کم خرچ والا اسکول چن سکتے ہیں، یا پہلے طالب علم کے نام پر وفاقی اسٹوڈنٹ لون لے سکتے ہیں، جن پر عموماً سود کم ہوتا ہے۔",
    "فنانشل ایڈ آفس سے پوچھنے کے سوالات: کیا آپ ہماری امداد پر دوبارہ غور کر سکتے ہیں؟ قسط چھوٹ جائے تو کیا ہوتا ہے؟ کیا میں زیادہ سے زیادہ رقم سے کم قرض لے سکتا/سکتی ہوں؟"], zero: "اس اسکول کے خط میں پیرنٹ PLUS قرض شامل نہیں ہے۔" },
  ta: { name: "தமிழ்", dir: "ltr", title: "பெற்றோருக்கான வழிகாட்டி: பேரண்ட் PLUS கடன்", p: [
    "கிராண்ட் மற்றும் உதவித்தொகைகள் இலவசப் பணம். கடனை வட்டியுடன் திருப்பிச் செலுத்த வேண்டும்.",
    "பேரண்ட் PLUS கடன் பெற்றோரின் பெயரில் இருக்கும், மாணவரின் பெயரில் அல்ல. மாணவர் செலுத்தாவிட்டாலும், அதைத் திருப்பிச் செலுத்தும் சட்டப்பூர்வ பொறுப்பு பெற்றோருக்கே.",
    "இந்தக் கடிதத்தில் பேரண்ட் PLUS கடன் ஆண்டுக்கு {plus}. 4 ஆண்டுகளில் இது {borrowed}; {rate}% வட்டியுடன் பட்டம் பெறும்போது நிலுவை சுமார் {total} ஆகும். 10 ஆண்டுகளில் செலுத்தினால் மாதம் சுமார் {pay} செலுத்த வேண்டும்.",
    "ஒவ்வொரு தொகையும் வழங்கப்பட்டவுடனே வட்டி சேரத் தொடங்கும், பட்டம் பெற்ற பிறகு அல்ல.",
    "இதை ஏற்க வேண்டிய கட்டாயம் இல்லை. கூடுதல் கிராண்ட் கேட்கலாம், செலவு குறைந்த கல்லூரியைத் தேர்வு செய்யலாம், அல்லது முதலில் மாணவரின் பெயரில் மத்திய அரசு மாணவர் கடன் வாங்கலாம்; அவற்றில் வட்டி பொதுவாகக் குறைவு.",
    "நிதி உதவி அலுவலகத்திடம் கேட்க வேண்டிய கேள்விகள்: எங்கள் உதவியை மறுபரிசீலனை செய்ய முடியுமா? ஒரு தவணை தவறினால் என்ன ஆகும்? அதிகபட்சத் தொகையை விடக் குறைவாகக் கடன் வாங்கலாமா?"], zero: "இந்தப் பள்ளியின் கடிதத்தில் பேரண்ட் PLUS கடன் இல்லை." },
};
function parentHTML() {
  return `<div class="demo"><div class="col"><div class="tag">Choose</div>
    ${sel("pglang", "Language", Object.entries(PARENT_GUIDE).map(([k, v]) => [k, v.name]), "en", 170)}${sel("pgidx", "Use the Parent PLUS numbers from", [["0", "Aid Decoder school 1"], ["1", "Aid Decoder school 2"]], "1", 190)}
    <div class="flag med"><b>Draft translations</b>These were written quickly. Ask a fluent speaker to check them before you hand them to a family. Better still, send corrections to be added.</div>
    <p class="fine">The dollar amounts below come from the Aid Decoder, so the guide matches the letter you are looking at.</p></div>
    <div class="col"><div class="tag">Guide to share</div><div class="out" id="pgout"></div><div class="row2">${copyBtn("pgout", "Copy guide")}</div></div></div>`;
}
function parentUpdate() {
  const g = PARENT_GUIDE[val("pglang")] || PARENT_GUIDE.en, s = aidSchool(+val("pgidx") || 0), c = s.c, v = s.v;
  const fill = (t) => t.replace("{plus}", money(v.plus)).replace("{borrowed}", money(v.plus * 4)).replace("{rate}", String(num("ar2"))).replace("{total}", money(c.plusT)).replace("{pay}", money(c.payPlus));
  const items = g.p.map((t, i) => (i === 2 && v.plus <= 0 ? g.zero : fill(t)));
  const el = document.getElementById("pgout"); el.dir = g.dir; el.lang = val("pglang") || "en";
  el.textContent = g.title + "\n\n" + items.map((t, i) => `${i + 1}. ${t}`).join("\n\n");
}

/* =====================================================================
   CAMPUS EDITION  (handout, custom letter wording, what students look up)
   ===================================================================== */
const CAMPUS_TOOLS = [["first", "My First Year", "See pay, rent, loans and health costs in one monthly budget."], ["aid", "Aid Decoder", "Compare award letters by true cost: free money vs. loans, interest, and the monthly payment."], ["appeal", "Aid Appeal", "Write a polite, complete appeal letter asking the school to reconsider aid."], ["bill", "Bill Decoder", "Check a medical bill against your insurance EOB and get a dispute note."], ["offer", "Offer Decoder", "Compare job offers by real take-home pay and get a negotiation script."], ["lease", "Lease Decoder", "Scan a lease for auto-renewal, fees and other red flags."], ["ins", "Insurance Decoder", "Compare two health plans across a healthy year, an injury and surgery."], ["parent", "Parent Guide", "Explain Parent PLUS in English, Spanish, Hindi, Urdu and Tamil."]];
function campusHTML() {
  return `<div class="demo"><div class="col"><div class="tag">Advisor setup</div>
    ${textField("cschool", "Campus / office", "Your campus or office")}${textField("cname", "Advisor name", "[Your name]")}${textField("cmail", "Contact email", "advisor@school.edu")}
    <div class="tag" style="margin-top:12px">Include in the handout</div><div class="check">${CAMPUS_TOOLS.map(([k, n], i) => cbox("ct" + k, n, i < 6)).join("")}</div>
    <label for="cnote"><span>Note to students</span></label>${area("cnote", "Bring your award letter, a recent bill, or your lease to our next session and we will walk through it together.", "", 90)}</div>
    <div class="col"><div class="tag">Handout preview</div><div class="out" id="chand"></div><div class="row2">${copyBtn("chand", "Copy handout")}</div>
    <div class="tag" style="margin-top:16px">Orientation checklist</div><div class="check">${["Open the award letter and list every grant, scholarship and loan.", "Separate free money from loans. Only free money is aid you keep.", "Compare two schools by the monthly payment, not the headline package.", "Write down one question to ask the financial aid office."].map((s, i) => cbox("cc" + i, s)).join("")}</div></div></div>
    <div class="col" style="margin-top:16px"><div class="tag">Teach the reader your letter</div>
    <p class="fine" style="margin:0 0 6px">Your school's letters may use their own wording. Add one line per label, like <b>Nittany Grant = grant</b>. Allowed meanings: coa, grant, sub, unsub, plus, work. The Aid Decoder's letter reader will use these first, in this browser.</p>
    ${area("ccustom", "", "Nittany Grant = grant\nCommonwealth Award = grant", 90)}</div>
    <div class="col" style="margin-top:16px"><div class="tag">What students looked up (this device only)</div><div id="cinsights"></div>
    <div class="flag low"><b>Sample view for a campus dashboard (illustrative, not real students)</b>
    <div class="tblwrap"><table class="tbl"><thead><tr><th>Term students opened</th><th>Share</th></tr></thead><tbody><tr><td>Parent PLUS loan</td><td>38%</td></tr><tr><td>Unsubsidized loan</td><td>24%</td></tr><tr><td>Net price</td><td>17%</td></tr><tr><td>Work-study</td><td>11%</td></tr><tr><td>Other</td><td>10%</td></tr></tbody></table></div>
    Counts like these would help an advisor see which letter lines confuse the most students, with no names and no dollar amounts. A shared dashboard needs a small backend. This page only keeps counts on your own device.</div></div>
    <p class="fine">Copy the handout into an email, an LMS page or a slide. Fine Print runs in the browser, so there is nothing for students to install or sign up for.</p>`;
}
function campusUpdate() {
  const picked = CAMPUS_TOOLS.filter(([k]) => chk("ct" + k));
  $("#chand").textContent = `Fine Print: plain-English help with the paperwork of your first years\n${txt("cschool") || "[Campus]"}\n\nThe documents that shape your next few years are written to be skimmed, not understood. Fine Print turns them into real numbers, privately. Nothing you type is stored or sent anywhere.\n\n` +
    (picked.length ? picked.map(([, n, d]) => `• ${n}: ${d}`).join("\n") : "• (Pick at least one tool)") + `\n\n${txt("cnote")}\n\nQuestions? ${txt("cname") || "[Advisor]"}, ${txt("cmail") || "[email]"}`;
  const top = Object.entries(EV.terms).sort((a, b) => b[1] - a[1]).slice(0, 5), sum = Object.values(EV.terms).reduce((s, x) => s + x, 0);
  set("cinsights", top.length ? `<table class="tbl"><thead><tr><th>Term opened</th><th>Times</th><th>Share</th></tr></thead><tbody>${top.map(([k, n]) => `<tr><td>${GLOSS[k] ? GLOSS[k][0] : k}</td><td>${n}</td><td>${((n / sum) * 100).toFixed(0)}%</td></tr>`).join("")}</tbody></table>` : `<p class="fine">Hover or tap a dotted term in any tool and it will be counted here. Only the term is counted, never a number you typed.</p>`);
}

/* =====================================================================
   DOCUMENT DROP BOX  (drop a file, the tool reads it and fills the numbers)
   Files are read on this device and never uploaded. PDF, Word and photo readers are
   small libraries loaded the first time you use them (see LIBS). Plain text needs none.
   To teach a tool a new wording, edit the BILL_RULES / OFFER / INS rules below.
   ===================================================================== */
const LIBS = {
  pdf: ["https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js", "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"],
  docx: ["https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js"],
  ocr: ["https://cdnjs.cloudflare.com/ajax/libs/tesseract.js/5.1.0/tesseract.min.js"],
};
const loaded = {};
function loadScript(url) {
  return (loaded[url] = loaded[url] || new Promise((ok, no) => { const s = document.createElement("script"); s.src = url; s.onload = ok; s.onerror = () => { delete loaded[url]; no(new Error("Could not load the reader library (are you online?)")); }; document.head.appendChild(s); }));
}
const dz = (kind, what) => `<div class="drop" data-kind="${kind}" tabindex="0" role="button" aria-label="Drop ${esc(what)} here or press Enter to choose a file"><input type="file" class="dzfile" multiple accept=".pdf,.docx,.txt,.csv,.md,.png,.jpg,.jpeg,.webp,image/*,text/plain" hidden><b>Drop ${esc(what)} here</b><span>or click to choose · PDF, Word, photo or text file · read on this device, never uploaded</span></div><div class="dzmsg" id="dzmsg-${kind}" aria-live="polite"></div>`;

async function pdfText(file) {
  await loadScript(LIBS.pdf[0]);
  if (!window.pdfjsLib) throw new Error("PDF reader did not start");
  try { await loadScript(LIBS.pdf[1]); } catch (_) {} /* loading the worker as a plain script lets pdf.js run without a Web Worker, which works even when workers are blocked */
  if (!pdfjsLib.GlobalWorkerOptions.workerSrc) pdfjsLib.GlobalWorkerOptions.workerSrc = LIBS.pdf[1];
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise, pages = [];
  for (let n = 1; n <= Math.min(pdf.numPages, 15); n++) {
    const items = (await (await pdf.getPage(n)).getTextContent()).items, rows = [];
    items.forEach((it) => { if (!it.str.trim()) return; const y = Math.round(it.transform[5] / 3), r = rows.find((q) => q.y === y) || rows[rows.push({ y, a: [] }) - 1]; r.a.push([it.transform[4], it.str]); });
    pages.push(rows.sort((a, b) => b.y - a.y).map((r) => r.a.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join("  ")).join("\n"));
  }
  const text = pages.join("\n");
  if (text.replace(/\s/g, "").length > 40) return text;
  await loadScript(LIBS.ocr[0]); // scanned PDF: draw the first pages and read them as photos
  let out = "";
  for (let n = 1; n <= Math.min(pdf.numPages, 3); n++) {
    const pg = await pdf.getPage(n), vp = pg.getViewport({ scale: 2 }), c = document.createElement("canvas"); c.width = vp.width; c.height = vp.height;
    await pg.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise; out += (await Tesseract.recognize(c, "eng")).data.text + "\n";
  }
  return out;
}
async function docxText(file) { await loadScript(LIBS.docx[0]); return (await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value; }
async function ocrText(file) { await loadScript(LIBS.ocr[0]); return (await Tesseract.recognize(file, "eng")).data.text; }
async function extractText(file) {
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  if (/^(txt|csv|md|text|html?)$/.test(ext) || file.type.startsWith("text/")) return file.text();
  if (ext === "pdf" || file.type === "application/pdf") return pdfText(file);
  if (ext === "docx") return docxText(file);
  if (ext === "doc") throw new Error("Old .doc files are not supported. Save it as .docx or PDF and try again.");
  if (file.type.startsWith("image/") || /^(png|jpe?g|webp|bmp|gif)$/.test(ext)) { if (/heic|heif/.test(ext + file.type)) throw new Error("HEIC photos are not supported. Take a screenshot or save as JPG."); return ocrText(file); }
  throw new Error("That file type is not supported. Try PDF, Word (.docx), a photo or a text file.");
}

/* ---- shared parsing helpers ---- */
const AMT = /-?\$\s?\d[\d,]*(?:\.\d{1,2})?|\b\d[\d,]*\.\d{2}\b/g;
const toNum = (s) => parseFloat(String(s).replace(/[$,\s]/g, ""));
const amtsOf = (s) => (s.match(AMT) || []).map(toNum).filter((x) => isFinite(x));
const clean = (s) => s.trim().replace(/\s{2,}/g, " ").slice(0, 110);
function amtNear(lines, i, first) { const a = amtsOf(lines[i]); if (a.length) return first ? a[0] : a[a.length - 1]; const b = amtsOf(lines[i + 1] || ""); return b.length ? b[0] : null; }
function syncInputs() {
  document.querySelectorAll("#workspace input, #workspace select, #workspace textarea").forEach((el) => {
    if (!el.id || !(el.id in D) || el.type === "file") return;
    if (el.type === "checkbox") el.checked = !!D[el.id]; else el.value = D[el.id];
  });
}
const readTable = (rows) => `<div class="tblwrap"><table class="tbl"><thead><tr><th>Line read</th><th>Used for</th><th>Value</th></tr></thead><tbody>${rows.map(([l, f, v]) => `<tr><td>${esc(l)}</td><td>${esc(f)}</td><td>${esc(v)}</td></tr>`).join("")}</tbody></table></div>`;
const okMsg = (t, extra = "") => `<div class="flag good"><b>${t}</b>Check each number against your document. Layouts differ, so a line can be missed or misread.</div>${extra}`;
const warnMsg = (t, d) => `<div class="flag med"><b>${esc(t)}</b>${esc(d)}</div>`;

/* ---- bill / EOB ---- */
const BILL_RULES = [
  ["bbilled", "Amount billed", /amount billed|billed amount|provider(?:'s)? charge|total charges?|amount charged|charges? billed/i],
  ["ballowed", "Allowed amount", /allowed amount|amount allowed|plan allowed|approved amount|allowable|contracted rate/i],
  ["bpaid", "Insurer paid", /(?:plan|insurance|insurer|we) paid|paid by (?:plan|insurance|insurer)|plan pays|benefits paid|insurance payment/i],
  ["bowe", "You owe per EOB", /(?:your|patient|member) (?:responsibility|share|cost)|you (?:may )?owe|what you owe|patient owes|amount you owe/i],
  ["bdemand", "Amount the bill asks", /amount due|balance due|total due|please pay|pay this amount|current balance|patient balance|new balance|statement balance|total patient responsibility/i],
  ["bpaidalready", "You already paid", /patient payments?|payments? received from (?:you|patient)|you paid|your payments?|payments? applied|previous payments?/i],
];
function parseBill(text) {
  const lines = text.split(/\r?\n/), isEOB = /explanation of benefits|this is not a bill|\beob\b/i.test(text), got = {}, found = [];
  lines.forEach((ln, i) => {
    const hit = BILL_RULES.find(([k, , re]) => re.test(ln) && !(isEOB && k === "bdemand") );
    if (!hit) return;
    let [k, label] = hit; if (!isEOB && k === "bowe") k = "bdemand";
    if (k in got) return;
    const a = amtNear(lines, i); if (a === null) return;
    got[k] = Math.abs(a); found.push([clean(ln), label, money2(Math.abs(a))]);
  });
  /* table layout: a header row of labels, then a row of numbers underneath */
  lines.forEach((ln, i) => {
    const colHeads = [["bbilled", /billed|charges?/i], ["ballowed", /allowed|approved/i], ["bpaid", /plan paid|insurance paid|paid by|plan pays|insurer/i], ["bowe", /you owe|patient resp|your resp|member resp|patient owes/i]];
    const pos = colHeads.map(([k, re]) => { const m = re.exec(ln); return m ? [k, m.index] : null; }).filter(Boolean).sort((a, b) => a[1] - b[1]);
    if (pos.length >= 3 && !amtsOf(ln).length) {
      for (let j = i + 1; j <= i + 2 && j < lines.length; j++) {
        const a = amtsOf(lines[j]);
        if (a.length >= pos.length) { pos.forEach(([k], n) => { if (!(k in got)) { const lab = BILL_RULES.find((r) => r[0] === k)[1]; got[k] = Math.abs(a[n]); found.push([clean(lines[j]), lab + " (table column)", money2(Math.abs(a[n]))]); } }); break; }
      }
    }
  });
  if (!("ballowed" in got) && "bbilled" in got) {
    const ai = lines.findIndex((l) => /(?:insurance|contractual|network|plan) (?:adjustment|discount|write[\s-]?off)|adjustments?\b/i.test(l) && amtsOf(l).length);
    if (ai >= 0) { const adj = Math.abs(amtsOf(lines[ai])[0]); if (adj > 0 && adj < got.bbilled) { got.ballowed = Math.round((got.bbilled - adj) * 100) / 100; found.push([clean(lines[ai]), "Allowed amount (billed minus adjustment)", money2(got.ballowed)]); } }
  }
  if (/out[\s-]of[\s-]network/i.test(text) && !/in[\s-]network/i.test(text)) { got.bnet = "0"; found.push(["Out-of-network wording", "Network status", "No"]); }
  else if (/in[\s-]network/i.test(text) && !/out[\s-]of[\s-]network/i.test(text)) { got.bnet = "1"; found.push(["In-network wording", "Network status", "Yes"]); }
  return { got, found, isEOB };
}

/* ---- job offer letter ---- */
const per = (ctx, v) => /bi-?weekly|every two weeks|per pay ?period|per paycheck|semi-?monthly/i.test(ctx) ? (/semi-?monthly/i.test(ctx) ? v * 2 : (v * 26) / 12) : /annual|per year|yearly/i.test(ctx) ? v / 12 : v;
function parseOffer(text) {
  const t = text.replace(/\r/g, ""), got = {}, found = [];
  const add = (k, label, v, line) => { if (v !== null && isFinite(v) && !(k in got)) { got[k] = Math.round(v * 100) / 100; found.push([clean(line), label, k === "m" || k === "k" ? v + "%" : money2(v)]); } };
  let m = /(?:base (?:salary|pay)|annual (?:base )?salary|starting salary|salary of|annual (?:base )?compensation|base compensation)[^.\n$]{0,60}\$\s?([\d,]{4,})/i.exec(t) || /\$\s?([\d,]{5,7})(?:\.\d\d)?\s*(?:per year|annually|\/\s?year|a year|per annum)/i.exec(t);
  if (!m && (m = /\$\s?(\d{2,3})\s?[kK]\b/.exec(t))) add("base", "Base salary", toNum(m[1]) * 1000, m[0]);
  else if (m) add("base", "Base salary", toNum(m[1]), m[0]);
  else if ((m = /\$\s?([\d.]+)\s*(?:per hour|\/\s?hr|\/\s?hour|an hour)/i.exec(t))) add("base", "Base salary (hourly × 2,080 hours)", toNum(m[1]) * 2080, m[0]);
  m = /(?:signing|sign-on|sign on|relocation|annual|performance|target|retention)\s+(?:bonus|incentive)[^.\n$]{0,60}\$\s?([\d,]{3,})/i.exec(t);
  if (m) add("bonus", "Bonus", toNum(m[1]), m[0]);
  else if ((m = /(?:annual|performance|target|incentive)\s+(?:bonus|incentive)[^.\n$%]{0,60}?(\d+(?:\.\d+)?)\s?%/i.exec(t)) && got.base) add("bonus", "Bonus (" + m[1] + "% of base)", got.base * parseFloat(m[1]) / 100, m[0]);
  m = /(\d+(?:\.\d+)?)\s?%\s+(?:of\s+)?(?:the\s+|your\s+)?(?:first|initial)\s+(\d+(?:\.\d+)?)\s?%/i.exec(t) || /match(?:es|ing)?[^.\n]{0,60}?(\d+(?:\.\d+)?)\s?%[^.\n]{0,40}?(?:up to|of (?:the )?first|on (?:the )?first)\s+(\d+(?:\.\d+)?)\s?%/i.exec(t);
  if (m && m[2]) { const eff = Math.round((parseFloat(m[1]) * parseFloat(m[2]))) / 100; add("m", "401(k) match (" + m[1] + "% of the first " + m[2] + "% of pay = " + eff + "% of pay)", eff, m[0]); }
  else m = null;
  if (!m) m = /up to\s+(\d+(?:\.\d+)?)\s?%\s+of\s+(?:your |eligible |base )?(?:pay|salary|compensation|earnings)/i.exec(t) || /(?:match(?:es|ing)?|matching contributions?)[^.\n]{0,90}?(\d+(?:\.\d+)?)\s?%/i.exec(t) || /(\d+(?:\.\d+)?)\s?%[^.\n]{0,40}match/i.exec(t);
  if (m && !("m" in got)) add("m", "401(k) match limit", parseFloat(m[1]), m[0]);
  m = /(?:medical|health|dental|benefits?)[^.\n]{0,60}(?:premium|contribution|cost)[^.\n$]{0,60}\$\s?([\d,.]+)([^.\n]{0,40})/i.exec(t);
  if (m) add("prem", "Health premium (per month)", per(m[0], toNum(m[1])), m[0]);
  const co = /(?:welcome to|offer (?:to join|from)|join(?:ing)?|on behalf of)\s+([A-Z][A-Za-z0-9&.\- ]{1,38}?)(?:[.,!\n]| as | in | for | team)/.exec(t), role = /(?:position of|role of|as (?:an?|the) )\s*([A-Z][A-Za-z0-9&.,\- ]{2,50}?)(?:[.,\n]| at | with | in | for | reporting)/.exec(t);
  return { got, found, company: co ? co[1].trim() : "", role: role ? role[1].trim() : "" };
}

/* ---- health plan summary (SBC or plan brochure) ---- */
function parseInsurance(text) {
  const lines = text.split(/\r?\n/), got = {}, found = [];
  const add = (k, label, v, line) => { if (v !== null && isFinite(v) && !(k in got)) { got[k] = v; found.push([clean(line), label, k === "coins" ? v + "%" : money2(v)]); } };
  lines.forEach((ln, i) => {
    if (/overall deductible|(?:annual |plan |calendar year )?deductible/i.test(ln) && !("ded" in got)) { const a = amtNear(lines, i, true); if (a !== null) add("ded", "Deductible", a, ln); }
    if (/out[\s-]of[\s-]pocket (?:limit|maximum|max)/i.test(ln) && !("oop" in got)) { const a = amtNear(lines, i, true); if (a !== null) add("oop", "Out-of-pocket max", a, ln); }
    if (/primary care|doctor visit|office visit|physician visit|pcp/i.test(ln) && !("copay" in got)) { const c = /\$\s?(\d+(?:\.\d\d)?)\s*(?:copay|co-pay|per visit|\/visit)?/i.exec(ln) || (lines[i + 1] && /\$\s?(\d+(?:\.\d\d)?)/.exec(lines[i + 1])); if (c) add("copay", "Copay per doctor visit", parseFloat(c[1]), ln); }
    if (/premium/i.test(ln) && !("prem" in got)) { const a = amtNear(lines, i); if (a !== null && a > 0 && a < 5000) add("prem", "Premium (per month)", per(ln, a), ln); }
  });
  const c = /(\d{1,2})\s?%\s*(?:coinsurance|co-insurance)|coinsurance[^.\n]{0,30}?(\d{1,2})\s?%|you pay (\d{1,2})\s?%/i.exec(text);
  if (c) add("coins", "Coinsurance you pay", parseFloat(c[1] || c[2] || c[3]), c[0]);
  return { got, found };
}

/* INCOME_PARSER */
/* ---- lease: pull rent, deposit, fees and length into the cost boxes ---- */
function parseLease(text) {
  const t = text.replace(/\r/g, ""), got = {}, found = [], W = { one: 1, two: 2, three: 3, six: 6, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, eighteen: 18, twenty: 20, "twenty-four": 24 };
  const add = (k, label, v, src) => { if (isFinite(v) && v >= 0 && !(k in got)) { got[k] = v; found.push([clean(src), label, k === "llen" ? v + " months" : money2(v)]); } };
  const $$ = (re) => re.exec(t);
  let m = $$(/(?:monthly|base)\s+rent[^.\n$]{0,60}\$\s?([\d,]+(?:\.\d\d)?)/i) || $$(/\brent\b[^.\n$]{0,25}\$\s?([\d,]+(?:\.\d\d)?)\s*(?:per|a|each|\/)\s*month/i) || $$(/\$\s?([\d,]+(?:\.\d\d)?)\s*(?:per|a|each|\/)\s*month/i);
  if (m) add("lrent", "Monthly rent", toNum(m[1]), m[0]);
  m = $$(/(?:security\s+)?deposit[^.\n$]{0,60}\$\s?([\d,]+(?:\.\d\d)?)/i); if (m && !/pet deposit/i.test(m[0])) add("ldep", "Security deposit", toNum(m[1]), m[0]);
  m = $$(/application\s+fee[^.\n$]{0,40}\$\s?([\d,]+(?:\.\d\d)?)/i); if (m) add("lapp", "Application fee", toNum(m[1]), m[0]);
  const adm = [...t.matchAll(/(?:admin(?:istrative)?|move[\s-]?in|processing|amenity activation|lease (?:signing|preparation)|technology)\s+fee[^.\n$]{0,40}\$\s?([\d,]+(?:\.\d\d)?)(?![^.\n]{0,20}(?:per|\/)\s*month)/gi)];
  if (adm.length) add("ladmin", "Admin / move-in fees", adm.reduce((a, x) => a + toNum(x[1]), 0), adm.map((x) => x[0]).join(" + "));
  m = $$(/pet\s+(?:fee|deposit)[^.\n$]{0,40}\$\s?([\d,]+(?:\.\d\d)?)/i); if (m) add("lpet", "One-time pet fee", toNum(m[1]), m[0]);
  const mo = [...t.matchAll(/(?:pet rent|parking|garage|storage|amenity|trash|pest|package|internet|cable|valet trash)[^.\n$]{0,40}\$\s?([\d,]+(?:\.\d\d)?)\s*(?:per|a|each|\/)\s*month/gi)];
  if (mo.length) add("lmo", "Monthly extras", mo.reduce((a, x) => a + toNum(x[1]), 0), mo.map((x) => x[0]).join(" + "));
  m = $$(/term[^.\n]{0,40}?(?:\(\s*(\d{1,2})\s*\)|\b(\d{1,2})\b)\s*[- ]?months?/i) || $$(/(\d{1,2})[- ]month\s+(?:lease|term)/i);
  if (m) add("llen", "Lease length", +(m[1] || m[2]), m[0]);
  else if ((m = $$(/\b(one|two|three|six|nine|ten|eleven|twelve|fifteen|eighteen|twenty-four)\s*(?:\(\d+\)\s*)?months?\s+(?:lease|term)|term of (one|two|three|six|nine|ten|eleven|twelve|fifteen|eighteen|twenty-four)\s*(?:\(\d+\)\s*)?months?/i))) add("llen", "Lease length", W[(m[1] || m[2]).toLowerCase()], m[0]);
  return { got, found };
}
/* ---- run a drop ---- */
const DZ = {
  aid(text) {
    D.apaste = text; save(); const t = $("#apaste"); if (t) t.value = text; $("#aread").click();
    const { got, found } = parseLetter(text);
    if (!found.length) return warnMsg("No award amounts found", "Look for lines like \"Subsidized Loan $3,500\". You can paste the text into the box below, or type the numbers in.");
    const sch = txt(`a${+val("afill") || 0}n`) || "School " + ((+val("afill") || 0) + 1);
    return okMsg(`Read ${found.length} award line${found.length === 1 ? "" : "s"} into ${esc(sch)}`, !got.coa ? warnMsg("No cost of attendance found", "Type it into the column so the net cost is right.") : "") + `<p class="fine">The lines it used are listed under "Read my letter" below.</p>`;
  },
  lease(text) {
    D.ltext = text; const { got, found } = parseLease(text); ["lapp", "ladmin", "lpet", "lmo"].forEach((k) => { if (!(k in got)) D[k] = 0; }); Object.assign(D, got); save(); const t = $("#ltext"); if (t) t.value = text; syncInputs(); leaseUpdate();
    return okMsg("Lease read", `<p class="fine">Read ${text.length.toLocaleString()} characters. Red flags are listed under the box.</p>` + (found.length ? readTable(found) + warnMsg("Check the cost boxes", "Utilities are rarely in a lease, so that box keeps its starting guess. Fix anything that looks off.") : warnMsg("No dollar amounts found", "The red flags still work. Type rent, deposit and fees into the boxes on the right.")));
  },
  bill(texts) {
    const all = {}, found = [], types = [];
    texts.forEach((t) => { const r = parseBill(t); Object.entries(r.got).forEach(([k, v]) => { if (!(k in all)) all[k] = v; }); found.push(...r.found); types.push(r.isEOB ? "EOB" : "bill"); });
    if (!found.length) return warnMsg("No amounts found", "Make sure the file shows labels like Amount billed, Allowed amount, Plan paid and You owe. You can type the numbers in below.");
    Object.assign(D, all); save(); syncInputs(); billUpdate();
    window.BILL_SEEN = window.BILL_SEEN || new Set(); Object.keys(all).forEach((k) => window.BILL_SEEN.add(k)); /* remember fields filled by earlier drops */
    const miss = ["bbilled", "ballowed", "bpaid", "bowe", "bdemand"].filter((k) => !window.BILL_SEEN.has(k)).map((k) => BILL_RULES.find((r) => r[0] === k)[1]);
    return okMsg("Read " + types.join(" and "), (miss.length ? warnMsg("Still needed", miss.join(", ") + ". Drop the other document too, or type them in.") : "") + readTable(found));
  },
  offer(text) {
    const p = val("dzoffer") === "b" ? "b" : "a", { got, found, company, role } = parseOffer(text);
    if (!found.length) return warnMsg("No pay details found", "Look for a letter that states a base salary like \"$62,000 per year\". You can type the numbers in below.");
    Object.entries(got).forEach(([k, v]) => (D[`o${p}${k}`] = v));
    if (company) { D[`o${p}n`] = company; if (p === "a") D.ocomp = company; }
    if (role && p === "a") D.orole = role;
    save(); syncInputs(); offerUpdate();
    return okMsg(`Filled Offer ${p.toUpperCase()}`, warnMsg("Not in an offer letter", "State tax, your 401(k) percent and the rent in that city. Set those yourself.") + readTable(found));
  },
  ins(text, file) {
    const p = val("dzplan") === "b" ? "b" : "a", { got, found } = parseInsurance(text);
    if (!found.length) return warnMsg("No plan details found", "Try the plan's Summary of Benefits and Coverage (SBC). It lists the deductible, out-of-pocket limit and copays.");
    Object.entries(got).forEach(([k, v]) => (D[`p${p}${k}`] = v));
    const nm = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").slice(0, 40); if (nm) D[`p${p}n`] = nm;
    save(); syncInputs(); insUpdate();
    return okMsg(`Filled Plan ${p.toUpperCase()}`, ("prem" in got ? "" : warnMsg("Premium not found", "A plan summary rarely shows your monthly premium. Type it in below.")) + readTable(found));
  },
};
/* ---- income documents (pay stub, offer letter, pay summary) ---- */
function parseIncome(text) {
  const lines = text.split(/\r?\n/), found = [], r = { net: null, gross: null, freq: null };
  lines.forEach((ln, i) => {
    if (r.net === null && /net pay|take[\s-]?home|net amount|net deposit|direct deposit amount|amount deposited/i.test(ln) && !/ytd|year[\s-]to[\s-]date/i.test(ln.split(/\d/)[0] || "")) { const a = amtNear(lines, i, true); if (a !== null && a > 0) { r.net = a; found.push([clean(ln), "Take-home per paycheck", money2(a)]); } }
    if (r.gross === null && /gross pay|total earnings|gross earnings|gross wages|total gross/i.test(ln)) { const a = amtNear(lines, i, true); if (a !== null && a > 0) { r.gross = a; found.push([clean(ln), "Gross pay per paycheck", money2(a)]); } }
  });
  const fr = /bi-?weekly|every (?:two|2) weeks|26 pay/i.test(text) ? "26" : /semi-?monthly|twice a month|24 pay/i.test(text) ? "24" : /\bweekly\b|52 pay/i.test(text) ? "52" : /\bmonthly\b|12 pay/i.test(text) ? "12" : null;
  r.freq = fr; if (fr) found.push(["Pay frequency wording", "Pay frequency", PAYFREQ.find((x) => x[0] === fr)[1]]);
  const sal = /(?:annual (?:base )?salary|base salary|salary of)[^.\n$]{0,60}\$\s?([\d,]{5,})/i.exec(text) || /\$\s?([\d,]{5,7})(?:\.\d\d)?\s*(?:per year|annually|a year)/i.exec(text);
  r.salary = sal ? toNum(sal[1]) : null; if (r.salary) found.push([clean(sal[0]), "Annual salary", money2(r.salary)]);
  return { r, found };
}
DZ.income = function (texts) {
  const nets = [], est = [], found = []; let freq = null, note = "";
  texts.forEach((t) => {
    const { r, found: f } = parseIncome(t); found.push(...f); if (r.freq && !freq) freq = r.freq;
    const fq = +(r.freq || freq || val("fydocfreq") || 26);
    if (r.net !== null) nets.push(r.net);
    else if (r.gross !== null || r.salary !== null) { const annual = r.salary !== null ? r.salary : r.gross * fq, st = offerGet("a").st; est.push(offerCalc({ base: annual, bonus: 0, k: 0, m: 0, prem: 0, st, rent: 0 }).net / fq); }
  });
  const use = nets.length ? nets : est;
  if (!use.length) return warnMsg("No pay found", "Look for a pay stub with a Net Pay line, or an offer letter with a salary. You can type your take-home in below.");
  D.fydocnet = Math.round((use.reduce((s, x) => s + x, 0) / use.length) * 100) / 100; if (freq) D.fydocfreq = freq; D.fyinc = "doc";
  save(); syncInputs(); firstUpdate();
  const warn = (nets.length ? "" : warnMsg("Take-home estimated", "No net pay was found, so Fine Print estimated it from gross pay using 2026 federal tax, FICA and the state rate from your Offer Decoder. A real pay stub is more accurate.")) + (freq ? "" : warnMsg("Pay frequency not found", "Check the \"How often are you paid?\" box. Every 2 weeks is assumed."));
  return okMsg(`Take-home set to ${money2(D.fydocnet)} per paycheck`, warn + readTable(found));
};
async function handleDrop(kind, files) {
  const msg = (h) => set(`dzmsg-${kind}`, h), list = [...files];
  if (!list.length) return;
  try {
    msg(`<div class="flag low"><b>Reading ${list.length > 1 ? list.length + " files" : esc(list[0].name)}…</b>The first PDF or photo can take a few seconds while the reader loads.</div>`);
    const texts = [];
    for (const f of list) { if (f.size > 25e6) throw new Error(`${f.name} is over 25 MB.`); texts.push(await extractText(f)); }
    const merged = kind === "aid" || kind === "lease";
    let html = "";
    if (merged) html = DZ[kind](texts.join("\n"), list[0]);
    else if (kind === "bill" || kind === "income") html = DZ[kind](texts);
    else texts.forEach((t, i) => { const r = DZ[kind](t, list[i]); html += (list.length > 1 ? `<div class="tag" style="margin-top:10px">${esc(list[i].name)}</div>` : "") + r; });
    if (html) msg(html); else msg("");
    if (list.some((f) => /image|png|jpe?g|webp/i.test(f.type + f.name))) msg(document.getElementById(`dzmsg-${kind}`).innerHTML + warnMsg("Photo read by text recognition", "Photos can misread digits. Double-check every amount."));
  } catch (err) {
    msg(warnMsg("Could not read that file", (typeof err === "string" ? err : err && err.message ? err.message : "The reader could not process this file. Try a clearer photo or a JPG, or paste or type the text instead.") + (kind === "aid" || kind === "lease" ? " You can still paste the text into the box." : " You can still type the numbers in below.")));
  }
}
document.addEventListener("click", (e) => { const d = e.target.closest(".drop"); if (d && !e.target.classList.contains("dzfile")) d.querySelector(".dzfile").click(); });
document.addEventListener("keydown", (e) => { const d = e.target.closest && e.target.closest(".drop"); if (d && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); d.querySelector(".dzfile").click(); } });
document.addEventListener("change", (e) => { if (e.target.classList && e.target.classList.contains("dzfile")) { const d = e.target.closest(".drop"); handleDrop(d.dataset.kind, e.target.files); e.target.value = ""; } });
["dragenter", "dragover"].forEach((ev) => document.addEventListener(ev, (e) => { const d = e.target.closest && e.target.closest(".drop"); if (d) { e.preventDefault(); d.classList.add("over"); } }));
document.addEventListener("dragleave", (e) => { const d = e.target.closest && e.target.closest(".drop"); if (d && !d.contains(e.relatedTarget)) d.classList.remove("over"); });
document.addEventListener("drop", (e) => { const d = e.target.closest && e.target.closest(".drop"); if (d) { e.preventDefault(); d.classList.remove("over"); handleDrop(d.dataset.kind, e.dataTransfer.files); } });
/* stop a missed drop from navigating the browser away from the page */
["dragover", "drop"].forEach((ev) => window.addEventListener(ev, (e) => { if (!(e.target.closest && e.target.closest(".drop"))) e.preventDefault(); }));

/* ---------- tool registry and tabs ---------- */
const TOOLS = [
  { id: "first", name: "My First Year", isNew: true, bind: firstBind, blurb: "Pay, rent, loans and health costs from your other tools in one monthly budget. Can you afford it?", lead: "This is the question behind every document. Fine Print takes the job offer, lease, school loans and health plan you chose and adds them into one monthly budget, then shows what could improve it.", html: firstHTML, update: firstUpdate },
  { id: "aid", name: "Aid Decoder", blurb: 'Compare award letters by true cost, not headline "aid". Paste your letter to skip the typing.', lead: "Put two award letters side by side. Fine Print separates free money from loans, adds the interest that builds while you are in school, and shows what the monthly payment looks like against a starting salary. Numbers below are example data. Edit anything, or paste your own letter.", html: aidHTML, update: aidUpdate, bind: aidBind },
  { id: "appeal", name: "Aid Appeal", isNew: true, blurb: "Ask your school to reconsider. A complete letter, a document list, and what it could be worth.", lead: "Many students never learn they can ask a school to reconsider their aid. Fill in what changed and Fine Print writes the letter and lists what to attach.", html: appealHTML, update: appealUpdate },
  { id: "bill", name: "Bill Decoder", blurb: "Turn an EOB and a hospital bill into what you actually owe, with a checklist for disputing errors.", lead: "Enter what your insurer's EOB says and what the bill asks for. Fine Print shows what you should actually pay, flags mismatches, and writes the dispute note. Example numbers are filled in. Edit anything.", html: billHTML, update: billUpdate },
  { id: "offer", name: "Offer Decoder", blurb: "Salary, benefits, and equity translated into take-home pay and a negotiation script.", lead: "Compare two job offers by what lands in your account after taxes, benefits and rent, then get a negotiation script with your numbers in it. Example numbers are filled in. Edit anything.", html: offerHTML, update: offerUpdate },
  { id: "lease", name: "Lease Decoder", blurb: "Flags fees, auto-renewals, and deposit traps before you sign.", lead: "Paste your lease and Fine Print highlights auto-renewals, fees, penalties and clauses worth questioning, with what to ask. The calculator shows what the lease will really cost.", html: leaseHTML, update: leaseUpdate, bind: leaseBind },
  { id: "ins", name: "Insurance Decoder", blurb: "Deductible, copay, and out-of-pocket max explained with your own scenarios.", lead: "Enter two health plans and test them against a healthy year, an injury and surgery. The cheaper plan often depends on how your year goes. Example numbers are filled in. Edit anything.", html: insHTML, update: insUpdate },
  { id: "parent", name: "Parent Guide", isNew: true, blurb: "Explain Parent PLUS to your family in English, Spanish, Hindi, Urdu or Tamil, with your real numbers.", lead: "Parents often sign the biggest loan without a clear explanation. This guide uses the numbers from your award letter and explains them in plain language, in the language your family reads best.", html: parentHTML, update: parentUpdate },
  { id: "campus", name: "Campus Edition", blurb: "Commonwealth campus advisors share it with students at orientation.", lead: "Advisors build a ready-to-send handout, teach the letter reader their school's wording, and see which terms students look up.", html: campusHTML, update: campusUpdate },
];
const GROUPS = [
  { id: "dec", name: "Decoders & Appeal", blurb: "Turn a confusing document into plain English and real numbers, then act on it.", ids: ["aid", "appeal", "bill", "offer", "lease", "ins"] },
  { id: "uni", name: "University resources", blurb: "Planning and sharing tools for students, parents and campus advisors.", ids: ["first", "parent", "campus"] },
];
const groupOf = (id) => GROUPS.find((g) => g.ids.includes(id));
function renderTabs() {
  const g = groupOf(cur);
  set("gtabs", GROUPS.map((x) => `<button class="gtab${x === g ? " on" : ""}" role="tab" aria-selected="${x === g}" data-group="${x.id}">${x.name}</button>`).join(""));
  set("ptabs", g.ids.map((id) => { const t = TOOLS.find((y) => y.id === id); return `<button class="pill2${id === cur ? " on" : ""}" data-id="${id}" aria-pressed="${id === cur}">${t.name}${t.isNew ? " <i>new</i>" : ""}</button>`; }).join(""));
}
document.addEventListener("click", (e) => {
  const g = e.target.closest("[data-group]"), p = e.target.closest(".pill2");
  if (g) openTool(GROUPS.find((x) => x.id === g.dataset.group).ids[0], false); else if (p) openTool(p.dataset.id, false);
});
let cur = "first";
const curTool = () => TOOLS.find((x) => x.id === cur);
function openTool(id, scroll) {
  const t = TOOLS.find((x) => x.id === id); cur = id;
  EV.tools[id] = (EV.tools[id] || 0) + 1; saveEv();
  $("#wsTag").textContent = t.isNew ? "Live · New" : "Live"; $("#wsTag").className = "tag live";
  $("#wsTitle").textContent = t.name; $("#wsLead").textContent = t.lead;
  set("workspace", t.html());
  if (t.bind) t.bind();
  t.update();
  renderTabs();
  document.querySelectorAll(".tool").forEach((b) => { const on = b.dataset.id === id; b.classList.toggle("active", on); b.setAttribute("aria-pressed", on); });
  if (scroll) $("#try").scrollIntoView({ behavior: "smooth", block: "start" });
}
$("#tools").innerHTML = GROUPS.map((g) => `<h3 class="grp">${g.name}</h3><p class="fine" style="margin:4px 0 12px">${g.blurb}</p><div class="tools" style="margin-bottom:28px">${g.ids.map((id) => TOOLS.find((x) => x.id === id)).map((t) => `<button class="tool" data-id="${t.id}" aria-pressed="false"><div class="tag ${t.isNew ? "new" : "live"}">${t.isNew ? "New" : "Live"}</div><h3>${t.name}</h3><p>${t.blurb}</p></button>`).join("")}</div>`).join("");
$("#tools").addEventListener("click", (e) => { const b = e.target.closest(".tool"); if (b) openTool(b.dataset.id, true); });
document.addEventListener("click", (e) => { const b = e.target.closest("[data-open]"); if (b) { e.preventDefault(); openTool(b.dataset.open, true); } });

/* one listener keeps D in sync, saves it, and recalculates the open tool */
function onEdit(e) {
  const el = e.target;
  if (!el.id || !(el.id in D)) return;
  D[el.id] = el.type === "checkbox" ? el.checked : el.value;
  save();
  curTool().update();
}
document.addEventListener("input", onEdit);
document.addEventListener("change", onEdit);
$("#resetall").addEventListener("click", () => { D = {}; Object.keys(OPEN).forEach((k) => delete OPEN[k]); save(); TOOLS.forEach((t) => t.html()); openTool(cur, false); });

/* register every tool's defaults once so the tools can read each other before they are opened */
TOOLS.forEach((t) => t.html());
openTool(new URLSearchParams(location.search).get("tool") || "aid", false);

