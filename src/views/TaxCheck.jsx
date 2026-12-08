import { useState } from "react";
import { CONFIG, CONSENT_VERSION } from "../config.js";
import { lito, m0, num, sg, taxOn } from "../lib/finance.js";
import { sendLead } from "../lib/leads.js";
import { Field, Lock, ReportBox } from "../components/ui.jsx";

function FinalFigure({ lastLead }) {
  const [open, setOpen] = useState(false);
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState("");
  const [state, setState] = useState("idle"); // idle | busy | sent | failed
  const text = `I want a final tax figure. I consent to HP Finance Solutions calling me on ${lastLead.details.phone} to prepare my return, and I understand they may ask for my tax file number on the call or through a secure link. Giving it is voluntary, and I have not entered it on this website.`;

  async function send() {
    if (!ok) return setErr("Please tick the box to confirm.");
    setErr(""); setState("busy");
    const lead = { ...lastLead, tool: "tax-final-figure-request", submittedAt: new Date().toISOString(),
      consents: { ...lastLead.consents, finalFigure: { given: true, text, version: CONSENT_VERSION } } };
    setState(await sendLead(lead));
  }

  return (
    <div className="card" style={{ marginTop: 14 }}>
      <h3>Want a final figure?</h3>
      <p>We can prepare your actual return. For that we would call you and may ask for your tax file number, by phone or a secure link. We never take it on this website.</p>
      <p style={{ marginTop: 12 }}><button className="btn" type="button" onClick={() => setOpen(true)}>Yes, I want a final figure</button></p>
      {open && (
        <div style={{ marginTop: 12 }}>
          {state === "sent" ? <p className="ok">Thank you. We will call you about your final figure. Please keep your tax file number out of emails and messages.</p>
            : state === "failed" ? <p className="warn">We could not send your request. Please call us on {CONFIG.phone}.</p>
            : <>
              <div className="consent"><label><input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)} autoFocus /><span>{text}</span></label></div>
              <p className="err" role="alert">{err}</p>
              <button className="btn" type="button" disabled={state === "busy"} onClick={send}>{state === "busy" ? "Sending…" : "Send my request"}</button>
            </>}
        </div>
      )}
    </div>
  );
}

export default function TaxCheck({ requestReport }) {
  const [s, setS] = useState({ year: "2025-26", res: "yes", sal: "90000", oth: "0", work: "1500", ded: "0", paid: "20000" });
  const [err, setErr] = useState("");
  const [report, setReport] = useState(null);
  const up = k => v => { setS(o => ({ ...o, [k]: v })); setReport(null); };

  function data() {
    const y = s.year;
    if (s.res !== "yes") { setErr("Non-resident and part-year cases use different rules, so we cannot estimate them here. Please book a chat and we will help."); return null; }
    const sal = num(s.sal), oth = sg(s.oth), ded = num(s.work) + num(s.ded), paid = num(s.paid);
    if (sal + oth <= 0) { setErr("Please enter your income."); return null; }
    setErr("");
    const ti = Math.max(0, sal + oth - ded), tax = taxOn(ti, y), off = Math.min(tax, lito(ti)), med = ti * 0.02, owed = tax - off + med, res = paid - owed;
    const content = (
      <>
        <div className="panel" style={{ marginTop: 18 }}>
          <div><p style={{ margin: 0 }}>{res >= 0 ? "Estimated refund" : "Estimated amount to pay"}</p><p className="big">{m0(Math.abs(res))}</p><p className="note">A tentative figure for {y}. Your actual result can differ.</p></div>
          <div className="out"><dl><dt>Taxable income</dt><dd>{m0(ti)}</dd><dt>Income tax</dt><dd>{m0(tax)}</dd><dt>Low income offset</dt><dd>&minus;{m0(off)}</dd><dt>Medicare levy (2%)</dt><dd>{m0(med)}</dd><dt>Tax withheld</dt><dd>{m0(paid)}</dd></dl></div>
        </div>
        <p className="note">Excludes the Medicare levy surcharge and reductions, study loan repayments, other offsets and non-resident rates.</p>
      </>
    );
    return { inputs: { year: y, salary: sal, otherIncome: oth, deductions: ded, taxWithheld: paid }, summary: { taxableIncome: Math.round(ti), estimate: Math.round(res) }, content };
  }

  return (
    <div className="wrap">
      <p><a href="#top">&larr; Home</a></p>
      <h1>Tentative tax return estimate</h1>
      <p className="lead">A quick estimate of your refund or bill for an individual return. <b>Do not enter your tax file number here.</b> We never ask for it on this page.</p>
      <div className="panel">
        <div>
          <Field label="Income year" type="select" value={s.year} onChange={up("year")}><option value="2025-26">2025&ndash;26 (1 Jul 2025 to 30 Jun 2026)</option><option value="2026-27">2026&ndash;27</option></Field>
          <Field label="Australian tax resident for the full year?" type="select" value={s.res} onChange={up("res")}><option value="yes">Yes</option><option value="no">No</option><option value="unsure">Not sure</option></Field>
          <Field label="Salary and wages ($)" value={s.sal} onChange={up("sal")} min="0" />
          <Field label="Other income: interest, dividends, net rent ($)" value={s.oth} onChange={up("oth")} />
        </div>
        <div>
          <Field label="Work-related deductions ($)" value={s.work} onChange={up("work")} min="0" />
          <Field label="Other deductions, e.g. donations ($)" value={s.ded} onChange={up("ded")} min="0" />
          <Field label="Tax already withheld ($)" value={s.paid} onChange={up("paid")} min="0" />
        </div>
      </div>
      <p className="note">Excludes the Medicare levy surcharge and reductions, study loan repayments, other offsets and non-resident rates.</p>
      <p className="err" role="alert">{err}</p>
      <button className="btn" onClick={() => { const d = data(); if (d) requestReport("tax-estimate", "tax", d, r => setReport(r && { ...r, content: <>{r.content}<FinalFigure lastLead={r.lead} /></> })); }}>Get my estimate</button>
      <Lock>Your estimate is shown after a short details step, where you can also ask us to call you.</Lock>
      <ReportBox report={report} />
    </div>
  );
}
