import { useMemo, useState } from "react";
import { ArrowRight, Banknote, BookOpen, Briefcase, Building2, Calculator, CalendarClock, Calendar, ClipboardList, FileText, Landmark, Mail, MapPin, Phone, RefreshCw, Rocket, Scale, Send, Smartphone, TrendingUp, Users, Wallet } from "lucide-react";
import { CONFIG, LENDING } from "../config.js";
import { fmt, incomeTax, isoDate, money, num, pmt } from "../lib/finance.js";
import { sendLead } from "../lib/leads.js";
import { Field } from "../components/ui.jsx";

const SERVICES = [
  ["Individual tax returns", "Salary, investments, rental property and sole trader income.", ["Individuals", "Investors"]],
  ["Business tax returns", "Sole traders, partnerships, trusts and companies.", ["Businesses"]],
  ["BAS, IAS and GST", "GST registration, activity statements and reconciliations.", ["Businesses"]],
  ["Bookkeeping", "Monthly bookkeeping, bank reconciliation and management reports.", ["Businesses"]],
  ["Payroll and super", "Pay runs, Single Touch Payroll and Payday Super support.", ["Businesses"]],
  ["Financial statements", "Year-end statements and reporting you can read.", ["Businesses"]],
  ["Company set-up", "Company registration and annual ASIC review support.", ["Startups", "Businesses"]],
  ["Software set-up and training", "Xero, MYOB or QuickBooks set up and explained.", ["Startups", "Businesses"]],
  ["Tax planning", "Plan ahead of 30 June, with deductions and record keeping.", ["Individuals", "Investors", "Businesses"]],
];
if (LENDING) SERVICES.push(["Home and business lending", "Home, refinance, investment, construction, vehicle and business loans.", ["Individuals", "Investors", "Businesses"]]);

const CHECKS = {
  "Individual tax return": ["Income statements", "Bank interest and dividend statements", "Work-related expense receipts", "Private health insurance statement", "Donation receipts", "Rental property income and expenses (if any)"],
  "BAS and GST": ["Sales records for the quarter", "Purchase invoices", "Bank and card statements", "Payroll summary", "Previous activity statement"],
  "Business tax return": ["Profit and loss and balance sheet", "Bank and loan statements", "Asset purchases and disposals", "Stocktake", "Payroll and super records"],
  "Company set-up": ["Preferred company name", "Director and shareholder details", "Registered office and business address", "Business activity description"],
};

const SERVICE_ICONS = {
  "Individual tax returns": FileText, "Business tax returns": Briefcase, "BAS, IAS and GST": Calculator, "Bookkeeping": BookOpen,
  "Payroll and super": Users, "Financial statements": TrendingUp, "Company set-up": Rocket, "Software set-up and training": ClipboardList,
  "Tax planning": Calendar, "Home and business lending": Landmark,
};
const Ico = ({ as: I, size = 22 }) => <span className="ico"><I size={size} strokeWidth={2} aria-hidden="true" /></span>;

const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

// Recurring dates roll forward every year, so the table never goes stale
const RULES = [[1, 28, "BAS: October to December quarter"], [3, 28, "BAS: January to March quarter"], [6, 28, "BAS: April to June quarter"], [9, 28, "BAS: July to September quarter"], [9, 31, "Individual tax return (self-lodgers)"]];
function keyDates() {
  const now = today(), dates = [];
  for (let y = now.getFullYear(); y <= now.getFullYear() + 1; y++) RULES.forEach(([mo, day, label]) => {
    const d = new Date(y, mo, day); while (!(d.getDay() % 6)) d.setDate(d.getDate() + 1);
    if (d >= now) dates.push({ d, label, left: Math.round((d - now) / 864e5) });
  });
  return dates.sort((a, b) => a.d - b.d);
}

export default function Home() {
  const dates = useMemo(keyDates, []);
  const bas = dates.find(x => x.label.startsWith("BAS"));
  return (
    <>
      <div className="hero"><div className="wrap">
        <div>
          <h1>Clear numbers. Confident decisions.</h1>
          <p>Tax, BAS, bookkeeping, payroll and company services for individuals, families and small businesses. Based in Heathwood, Brisbane.</p>
          <p><a className="btn" href="#contact">Book a chat <ArrowRight size={18} className="inl" aria-hidden="true" /></a> &nbsp; <a className="btn ghost" href="#tools">Try the calculators</a></p>
          <p style={{ fontSize: ".9rem" }}>Registered Tax Agent 25999461</p>
        </div>
        <aside className="next" aria-live="polite"><span><CalendarClock size={18} className="inl" aria-hidden="true" /> Next BAS due date</span><b>{bas.left === 0 ? "Today" : bas.left + (bas.left === 1 ? " day" : " days")}</b><span>{fmt(bas.d)} · {bas.label.replace("BAS: ", "")}</span></aside>
      </div></div>

      <section style={{ padding: "44px 0 0" }}><div className="wrap"><div className="grid">
        <a className="card tile" href="#rates"><Ico as={Scale} /><h3>Compare big-four rates</h3><p>Repayments side by side for CBA, Westpac, NAB and ANZ.</p></a>
        <a className="card tile" href="#borrowing"><Ico as={Wallet} /><h3>Borrowing capacity</h3><p>See an indicative amount you could borrow with each bank.</p></a>
        <a className="card tile" href="#refinance"><Ico as={RefreshCw} /><h3>Refinance check</h3><p>What you could save by switching, and when it pays off.</p></a>
        <a className="card tile" href="#depreciation"><Ico as={Building2} /><h3>Property depreciation</h3><p>Estimate deductions on an investment property.</p></a>
        <a className="card tile" href="#tax-check"><Ico as={Banknote} /><h3>Tax return estimate</h3><p>A tentative refund or bill. No tax file number needed.</p></a>
      </div></div></section>

      <Services />
      <Calculators />

      <section id="dates"><div className="wrap">
        <h2>Upcoming key dates</h2>
        <p className="lead">Standard quarterly BAS and self-lodger dates. Agent lodgment programs and online concessions can give later dates.</p>
        <table><thead><tr><th>Due</th><th>Obligation</th><th>Days left</th></tr></thead>
          <tbody>{dates.slice(0, 5).map(x => <tr key={x.label + x.d}><td>{fmt(x.d)}</td><td>{x.label}</td><td>{x.left}</td></tr>)}</tbody></table>
        <p className="note">Weekend dates move to the next Monday. Public holidays are not included. Confirm on <a href="https://www.ato.gov.au/businesses-and-organisations/preparing-lodging-and-paying/business-activity-statements-bas/due-dates-for-lodging-and-paying-your-bas" target="_blank" rel="noopener">the ATO website</a>.</p>
      </div></section>

      <Checklist />

      <section id="about"><div className="wrap two">
        <div>
          <h2>About us</h2>
          <p>HP Finance Solutions is the trading name of HP Finance and Mortgage Solutions Pty Ltd, a registered tax agent practice in Heathwood, Queensland.</p>
          <p>We keep things plain: what you need to provide, what we will do, what it costs and when it is due, all agreed before we start.</p>
          <h3>How we work</h3>
          <ol><li><b>Chat.</b> Tell us what you need.</li><li><b>Scope.</b> You receive a written scope and fee.</li><li><b>Prepare.</b> We prepare and you review.</li><li><b>Lodge.</b> We lodge once you approve.</li></ol>
        </div>
        <div className="card">
          <h3>Your protection</h3>
          <p>We are registered with the Tax Practitioners Board (TPB), registration number 25999461. You can check any tax practitioner on the <a href="https://www.tpb.gov.au/" target="_blank" rel="noopener">TPB Register</a>.</p>
          <p style={{ marginTop: 12 }}>If something is not right, please tell us first. If it remains unresolved, you can lodge a complaint with the TPB through its website.</p>
        </div>
      </div></section>

      <Contact />
    </>
  );
}

function Services() {
  const [f, setF] = useState("All");
  return (
    <section id="services"><div className="wrap">
      <h2>How we can help</h2>
      <p className="lead">Pick what describes you and see the services that fit.</p>
      <div className="chips">
        {["All", "Individuals", "Investors", "Startups", "Businesses"].map(k => <button key={k} className="chip" aria-pressed={f === k} onClick={() => setF(k)}>{k}</button>)}
      </div>
      <div className="grid">
        {SERVICES.filter(s => f === "All" || s[2].includes(f)).map(s => <article key={s[0]} className="card"><Ico as={SERVICE_ICONS[s[0]] || FileText} /><h3>{s[0]}</h3><p>{s[1]}</p></article>)}
      </div>
    </div></section>
  );
}

function Calculators() {
  const [tab, setTab] = useState("tax");
  const [v, setV] = useState({ income: "90000", amt: "1100", mode: "inc", earn: "2500", payday: isoDate(new Date()), loan: "500000", rate: "6", years: "30" });
  const up = k => x => setV(o => ({ ...o, [k]: x }));

  const income = num(v.income), tax = incomeTax(income);
  // Low incomes pay a reduced or nil levy, which this estimate does not model
  const med = income * 0.02, net = income - tax - med;
  const a = num(v.amt), ex = v.mode === "inc" ? a / 1.1 : a;
  let superBy = "Choose a payday";
  if (v.payday) { const d = new Date(v.payday + "T00:00:00"); let n = 0; while (n < 7) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) n++; } superBy = fmt(d); }
  const P = num(v.loan), m = Math.max(1, num(v.years)) * 12, pay = pmt(P, num(v.rate), m / 12);

  return (
    <section id="tools" className="alt"><div className="wrap">
      <h2>Quick calculators</h2>
      <p className="lead">Estimates for planning only. Your own circumstances can change the result.</p>
      <div className="chips">
        {[["tax", "Income tax"], ["gst", "GST"], ["super", "Payday super"], ["loan", "Loan repayment"]].map(([k, l]) => <button key={k} className="chip" aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}
      </div>

      <div className="panel" hidden={tab !== "tax"}>
        <div><Field label="Taxable income, 2026–27 ($)" value={v.income} onChange={up("income")} min="0" />
          <p className="note">Australian resident rates with a flat 2% Medicare levy. Excludes tax offsets (including the low income tax offset), levy reductions or surcharge, and study loan repayments. Source: ATO resident rates.</p></div>
        <div className="out"><dl><dt>Income tax</dt><dd>{money(tax)}</dd><dt>Medicare levy</dt><dd>{money(med)}</dd><dt>Total</dt><dd>{money(tax + med)}</dd><dt>Take-home per year</dt><dd>{money(net)}</dd><dt>Per fortnight</dt><dd>{money(net / 26)}</dd></dl></div>
      </div>

      <div className="panel" hidden={tab !== "gst"}>
        <div><Field label="Amount ($)" value={v.amt} onChange={up("amt")} min="0" />
          <Field label="The amount is" type="select" value={v.mode} onChange={up("mode")}><option value="inc">GST inclusive</option><option value="ex">GST exclusive</option></Field>
          <p className="note">GST at 10%. Some supplies are GST-free or input taxed.</p></div>
        <div className="out"><dl><dt>Excluding GST</dt><dd>{money(ex)}</dd><dt>GST</dt><dd>{money(ex * 0.1)}</dd><dt>Including GST</dt><dd>{money(ex * 1.1)}</dd></dl></div>
      </div>

      <div className="panel" hidden={tab !== "super"}>
        <div><Field label="Qualifying earnings this pay ($)" value={v.earn} onChange={up("earn")} min="0" />
          <Field label="Payday" type="date" value={v.payday} onChange={up("payday")} />
          <p className="note">12% super guarantee. From 1 July 2026, contributions must reach the fund within 7 business days after payday. This tool skips weekends but not public holidays, and some exceptions apply.</p></div>
        <div className="out"><dl><dt>Super to pay</dt><dd>{money(num(v.earn) * 0.12)}</dd><dt>Fund must receive by</dt><dd>{superBy}</dd></dl></div>
      </div>

      <div className="panel" hidden={tab !== "loan"}>
        <div><Field label="Loan amount ($)" value={v.loan} onChange={up("loan")} min="0" />
          <Field label="Interest rate (% a year, your own figure)" value={v.rate} onChange={up("rate")} min="0" step="0.01" />
          <Field label="Term (years)" value={v.years} onChange={up("years")} min="1" max="40" />
          <p className="note">Principal and interest, monthly, rate held constant, no fees. This is general arithmetic, not a loan offer, quote or credit advice.</p></div>
        <div className="out"><dl><dt>Monthly repayment</dt><dd>{money(pay)}</dd><dt>Total repaid</dt><dd>{money(pay * m)}</dd><dt>Total interest</dt><dd>{money(pay * m - P)}</dd></dl></div>
      </div>
    </div></section>
  );
}

function Checklist() {
  const [type, setType] = useState(Object.keys(CHECKS)[0]);
  const [done, setDone] = useState({});
  const items = CHECKS[type];
  const n = items.filter(i => done[type + i]).length;
  return (
    <section id="checklist" className="alt"><div className="wrap">
      <h2>Get ready for your appointment</h2>
      <p className="lead">Choose a service and tick items off as you gather them.</p>
      <Field label="Service" type="select" value={type} onChange={setType} style={{ maxWidth: 360 }}>{Object.keys(CHECKS).map(k => <option key={k}>{k}</option>)}</Field>
      <div className="card check">
        {items.map(i => <label key={i}><input type="checkbox" checked={!!done[type + i]} onChange={e => setDone({ ...done, [type + i]: e.target.checked })} />{i}</label>)}
      </div>
      <p className="note">{n} of {items.length} ready</p>
    </div></section>
  );
}

function Contact() {
  const [f, setF] = useState({ name: "", email: "", phone: "", service: SERVICES[0][0], message: "", agree: false, web: "" });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const set = k => e => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  async function submit(e) {
    e.preventDefault();
    if (f.web) return; // honeypot
    setBusy(true); setMsg("Sending…");
    const status = await sendLead({
      type: "enquiry", submittedAt: new Date().toISOString(), page: location.href.split("#")[0],
      details: { name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), service: f.service, message: f.message.trim() },
      consents: { contact: { given: true, text: "I agree HP Finance Solutions may use these details to respond to my enquiry." } },
    });
    setBusy(false);
    if (status === "sent") {
      setF({ name: "", email: "", phone: "", service: SERVICES[0][0], message: "", agree: false, web: "" });
      setMsg("Thank you. We will be in touch shortly.");
    } else setMsg(`That did not send. Please call ${CONFIG.phone} or email ${CONFIG.email}.`);
  }

  return (
    <section id="contact" className="alt"><div className="wrap two">
      <div>
        <h2>Let's talk</h2>
        <ul className="contact-list">
          <li><Smartphone size={18} aria-hidden="true" /><span>Mobile: <a href="tel:+61416451986">0416 451 986</a></span></li>
          <li><Phone size={18} aria-hidden="true" /><span>Phone: <a href="tel:+61732798872">07 3279 8872</a></span></li>
          <li><Mail size={18} aria-hidden="true" /><span>Email: <a href={`mailto:${CONFIG.email}`}>{CONFIG.email}</a></span></li>
          <li><MapPin size={18} aria-hidden="true" /><span>13 Sandalwood Street, Heathwood QLD 4110<br /><span className="note">By appointment. Phone and video meetings available.</span></span></li>
        </ul>
      </div>
      <form className="card" onSubmit={submit}>
        <label htmlFor="fn">Name</label><input id="fn" required autoComplete="name" value={f.name} onChange={set("name")} />
        <label htmlFor="fe">Email</label><input id="fe" type="email" required autoComplete="email" value={f.email} onChange={set("email")} />
        <label htmlFor="fp">Phone</label><input id="fp" type="tel" autoComplete="tel" value={f.phone} onChange={set("phone")} />
        <label htmlFor="fs">I need help with</label>
        <select id="fs" value={f.service} onChange={set("service")}>{SERVICES.map(s => <option key={s[0]}>{s[0]}</option>)}<option>Something else</option></select>
        <label htmlFor="fm">Message</label><textarea id="fm" rows={4} value={f.message} onChange={set("message")} />
        <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.web} onChange={set("web")} />
        <label style={{ display: "flex", gap: 10, fontWeight: 400 }}><input type="checkbox" required checked={f.agree} onChange={set("agree")} style={{ width: "auto", marginTop: 5 }} /><span>I agree HP Finance Solutions may use these details to respond to my enquiry.</span></label>
        <p className="note">Please do not send tax file numbers, bank details or ID documents through this form.</p>
        <button className="btn" type="submit" disabled={busy}><Send size={17} className="inl" aria-hidden="true" /> Send enquiry</button>
        <p role="status">{msg}</p>
      </form>
    </div></section>
  );
}
