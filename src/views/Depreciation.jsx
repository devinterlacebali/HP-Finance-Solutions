import { useState } from "react";
import { isoDate, m0, marginal, num } from "../lib/finance.js";
import { Field, Lock, ReportBox } from "../components/ui.jsx";

export default function Depreciation({ requestReport }) {
  const [s, setS] = useState({ settle: isoDate(new Date()), cost: "350000", post87: "yes", isNew: "new", plant: "0", share: "100", inc: "100000" });
  const [err, setErr] = useState("");
  const [report, setReport] = useState(null);
  const up = k => v => { setS(o => ({ ...o, [k]: v })); setReport(null); };

  function data() {
    const cost = num(s.cost), plant = num(s.plant), share = Math.min(100, Math.max(1, num(s.share))) / 100, inc = num(s.inc), post = s.post87, isNew = s.isNew === "new";
    if (!s.settle) { setErr("Please choose your settlement date."); return null; }
    if (cost <= 0 && plant <= 0) { setErr("Please enter a building cost or a plant and equipment value."); return null; }
    setErr("");
    const d = new Date(s.settle + "T00:00:00"), fyEnd = new Date(d.getMonth() >= 6 ? d.getFullYear() + 1 : d.getFullYear(), 5, 30);
    const firstDays = Math.round((fyEnd - d) / 864e5) + 1, mr = marginal(inc, "2026-27");
    let open = isNew ? plant : 0; const rows = []; let tot = 0;
    for (let k = 0; k < 5; k++) {
      const f = k === 0 ? Math.min(365, firstDays) / 365 : 1;
      const cw = post === "no" ? 0 : cost * 0.025 * f * share;
      const pe = open * 0.2 * f, pes = pe * share; open -= pe;
      rows.push({ fy: `${fyEnd.getFullYear() - 1 + k}-${String(fyEnd.getFullYear() % 100 + k).padStart(2, "0")}`, cw, pe: pes, t: cw + pes }); tot += cw + pes;
    }
    const notes = [];
    if (post === "no") notes.push("Capital works deductions generally need construction after 15 September 1987, so none are included.");
    if (post === "unsure") notes.push("Capital works are included on the assumption the building qualifies. Please confirm the construction date.");
    if (!isNew) notes.push("Second-hand plant and equipment in a residential rental can generally not be claimed from 1 July 2017, so none is included. Exceptions exist.");
    const content = (
      <>
        <div className="panel" style={{ marginTop: 18 }}>
          <div><p style={{ margin: 0 }}>Estimated deductions, first five years</p><p className="big">{m0(tot)}</p><p className="note">Worth roughly {m0(tot * mr)} in tax at a {(mr * 100).toFixed(0)}% marginal rate including Medicare.</p></div>
          <div className="out"><dl><dt>Capital works rate</dt><dd>2.5% a year</dd><dt>Your share</dt><dd>{(share * 100).toFixed(0)}%</dd><dt>First-year days</dt><dd>{Math.min(365, firstDays)}</dd></dl></div>
        </div>
        <div className="tw"><table>
          <thead><tr><th>Financial year</th><th className="n">Capital works</th><th className="n">Plant and equipment</th><th className="n">Total</th></tr></thead>
          <tbody>{rows.map(r => <tr key={r.fy}><td>{r.fy}</td><td className="n">{m0(r.cw)}</td><td className="n">{m0(r.pe)}</td><td className="n">{m0(r.t)}</td></tr>)}</tbody>
        </table></div>
        {notes.map(n => <p key={n} className="warn">{n}</p>)}
        <p className="note">An estimate for planning. A quantity surveyor's schedule is what supports your claim, and the right amount depends on the actual building, items and your use of the property.</p>
      </>
    );
    return { inputs: { settlement: s.settle, buildingCost: cost, builtAfter1987: post, plantCondition: isNew ? "new" : "second-hand", plantValue: plant, ownershipPct: share * 100, taxableIncome: inc }, summary: { fiveYearDeductions: Math.round(tot) }, content };
  }

  return (
    <div className="wrap">
      <p><a href="#top">&larr; Home</a></p>
      <h1>Investment property depreciation estimator</h1>
      <p className="lead">A rough five-year estimate of capital works and plant and equipment deductions. A quantity surveyor's schedule is what supports a claim.</p>
      <div className="panel">
        <div>
          <Field label="Settlement date" type="date" value={s.settle} onChange={up("settle")} />
          <Field label="Building construction cost ($)" value={s.cost} onChange={up("cost")} min="0" />
          <Field label="Built or extended after 15 September 1987?" type="select" value={s.post87} onChange={up("post87")}><option value="yes">Yes</option><option value="unsure">Not sure</option><option value="no">No</option></Field>
        </div>
        <div>
          <Field label="Plant and equipment (carpets, appliances, blinds)" type="select" value={s.isNew} onChange={up("isNew")}><option value="new">Brand new when first installed</option><option value="old">Second-hand or established</option></Field>
          <Field label="Value of new plant and equipment ($)" value={s.plant} onChange={up("plant")} min="0" />
          <div className="cols">
            <div><Field label="Your ownership (%)" value={s.share} onChange={up("share")} min="1" max="100" /></div>
            <div><Field label="Your taxable income ($)" value={s.inc} onChange={up("inc")} min="0" /></div>
          </div>
        </div>
      </div>
      <p className="note">Assumes the property is rented from settlement. Capital works at 2.5% a year; plant and equipment at an assumed 10-year effective life, diminishing value.</p>
      <p className="err" role="alert">{err}</p>
      <button className="btn" onClick={() => { const d = data(); if (d) requestReport("depreciation", "depreciation", d, setReport); }}>Get my depreciation report</button>
      <Lock>Your report is shown after a short details step, where you can also ask us to call you.</Lock>
      <ReportBox report={report} />
    </div>
  );
}
