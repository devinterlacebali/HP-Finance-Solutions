import { useEffect, useState } from "react";
import { CONFIG } from "../config.js";
import { ASSUME, DEFAULT_RATES, m0, netTax, num, pmt, sg } from "../lib/finance.js";
import { Field, Lock, ReportBox } from "../components/ui.jsx";

export default function Rates({ tab, setTab, requestReport }) {
  const [rates, setRates] = useState(DEFAULT_RATES);
  const [adj, setAdj] = useState("0");
  const eff = b => b.rate + sg(adj);

  useEffect(() => {
    if (!CONFIG.ratesFeed) return;
    fetch(CONFIG.ratesFeed, { cache: "no-store" }).then(r => r.json()).then(j => {
      if (j && j.asAt && Array.isArray(j.banks) && j.banks.length === 4) setRates({ ...j, feed: true });
    }).catch(() => { /* keep the built-in rates */ });
  }, []);

  const age = Math.round((new Date() - new Date(rates.asAt)) / 864e5);
  const asAtLong = new Date(rates.asAt).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="wrap">
      <p><a href="#top">&larr; Home</a></p>
      <h1>Compare big-four bank rates</h1>
      <p className="lead">Commonwealth Bank, Westpac, NAB and ANZ side by side. General information to help you plan, not credit assistance.</p>
      <div className="warn">
        {rates.feed
          ? <><b>Live rate feed.</b> Rates as at {rates.asAt}. RBA cash rate {rates.cash}%.</>
          : <><b>Rates as at {asAtLong}</b>, with the RBA cash rate at {rates.cash}%. These are each bank's lowest advertised variable owner-occupier rate, which usually needs a 30% to 40% deposit. Reports differ by bank (ANZ appears between 6.75% and 6.89%), so use the box below to add a margin for your situation and confirm with the bank.{age > 7 && <> <b>These figures are over a week old.</b></>}</>}
      </div>
      <div className="cols" style={{ maxWidth: 420 }}>
        <div><Field label="My rate would be higher by (% points)" value={adj} onChange={setAdj} step="0.05" min="0" /></div>
      </div>
      <div className="chips" role="tablist">
        {[["cmp", "Compare repayments"], ["cap", "Borrowing capacity"], ["refi", "Refinance check"]].map(([k, l]) =>
          <button key={k} className="chip" aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      <div className="rpanel" hidden={tab !== "cmp"}><Compare rates={rates} eff={eff} /></div>
      <div className="rpanel" hidden={tab !== "cap"}><Capacity rates={rates} eff={eff} adj={adj} requestReport={requestReport} /></div>
      <div className="rpanel" hidden={tab !== "refi"}><Refi rates={rates} eff={eff} adj={adj} requestReport={requestReport} /></div>
    </div>
  );
}

function Compare({ rates, eff }) {
  const [amt, setAmt] = useState("600000");
  const [yrs, setYrs] = useState("30");
  const P = num(amt), y = Math.max(1, num(yrs));
  const rows = rates.banks.map(b => { const r = eff(b), p = pmt(P, r, y); return { b, r, p, ti: p * y * 12 - P }; });
  const lo = Math.min(...rows.map(x => x.p)), hi = Math.max(...rows.map(x => x.p));
  return (
    <>
      <div className="panel">
        <div>
          <Field label="Loan amount ($)" value={amt} onChange={setAmt} min="0" />
          <Field label="Term (years)" value={yrs} onChange={setYrs} min="1" max="40" />
          <p className="note">Principal and interest, rate held constant, no fees.</p>
        </div>
        <div className="out"><p style={{ margin: 0 }}>Difference between the cheapest and dearest bank</p><p className="big">{m0(hi - lo)}</p><p className="note" style={{ margin: 0 }}>per month on this loan</p></div>
      </div>
      <div className="tw"><table>
        <thead><tr><th>Bank</th><th className="n">Rate</th><th className="n">Monthly</th><th className="n">Total interest</th><th>vs cheapest</th></tr></thead>
        <tbody>{rows.map(x => (
          <tr key={x.b.id} className={x.p === lo ? "best" : ""}>
            <td>{x.b.name}</td><td className="n">{x.r.toFixed(2)}%</td><td className="n">{m0(x.p)}</td><td className="n">{m0(x.ti)}</td>
            <td><div className="bar" style={{ width: `${hi === lo ? 40 : 40 + 60 * (x.p - lo) / (hi - lo)}%` }} />{x.p === lo ? "Cheapest" : `+${m0(x.p - lo)}/mth`}</td>
          </tr>))}</tbody>
      </table></div>
    </>
  );
}

function Capacity({ rates, eff, adj, requestReport }) {
  const [s, setS] = useState({ apps: "1", deps: "0", inc1: "110000", inc2: "0", other: "0", exp: "3000", debt: "0", cards: "0", dep: "100000" });
  const [err, setErr] = useState("");
  const [report, setReport] = useState(null);
  const up = k => v => { setS(o => ({ ...o, [k]: v })); setReport(null); };

  function data() {
    const two = s.apps === "2", deps = Math.round(num(s.deps));
    const i1 = num(s.inc1), i2 = two ? num(s.inc2) : 0, oth = num(s.other);
    if (i1 <= 0) { setErr("Please enter your income."); return null; }
    setErr("");
    const floor = (two ? ASSUME.floorCouple : ASSUME.floorSingle) + deps * ASSUME.perDependant;
    const exp = Math.max(num(s.exp), floor), debts = num(s.debt), cards = num(s.cards) * ASSUME.cardRate, dep = num(s.dep);
    const net = ((i1 - netTax(i1, "2026-27")) + (i2 ? i2 - netTax(i2, "2026-27") : 0) + oth * 0.8) / 12;
    const surplus = net - exp - debts - cards, gross = i1 + i2 + oth;
    const rows = rates.banks.map(b => {
      const r = eff(b), a = (r + ASSUME.buffer) / 1200, n = ASSUME.termYears * 12;
      const loan = surplus > 0 ? Math.floor(surplus * (1 - Math.pow(1 + a, -n)) / a / 1000) * 1000 : 0;
      return { b, r, loan, rep: loan ? pmt(loan, r, ASSUME.termYears) : 0, price: loan + dep };
    });
    const best = rows.reduce((x, y) => y.loan > x.loan ? y : x);
    const content = (
      <>
        <div className="panel" style={{ marginTop: 18 }}>
          <div><p style={{ margin: 0 }}>Highest indicative borrowing</p><p className="big">{m0(best.loan)}</p><p className="note">{best.b.name} at {best.r.toFixed(2)}%. With your deposit that is a property price of about {m0(best.price)}.</p></div>
          <div className="out"><dl><dt>Net income a month</dt><dd>{m0(net)}</dd><dt>Living costs used</dt><dd>{m0(exp)}</dd><dt>Debts and cards</dt><dd>{m0(debts + cards)}</dd><dt>Left to service a loan</dt><dd>{m0(Math.max(0, surplus))}</dd></dl></div>
        </div>
        <div className="tw"><table>
          <thead><tr><th>Bank</th><th className="n">Rate</th><th className="n">Tested at</th><th className="n">Indicative loan</th><th className="n">Repayment</th></tr></thead>
          <tbody>{rows.map(x => <tr key={x.b.id} className={x === best ? "best" : ""}><td>{x.b.name}</td><td className="n">{x.r.toFixed(2)}%</td><td className="n">{(x.r + ASSUME.buffer).toFixed(2)}%</td><td className="n">{m0(x.loan)}</td><td className="n">{m0(x.rep)}</td></tr>)}</tbody>
        </table></div>
        <p className="note">Method: income after tax and Medicare, less living costs, debts and {(ASSUME.cardRate * 100).toFixed(1)}% of card limits, tested at the rate plus {ASSUME.buffer} points over {ASSUME.termYears} years. Living costs use the higher of your figure and an illustrative minimum. Other income counts at 80%. Each lender applies its own policy, so the real amount can be higher or lower.{gross && best.loan > 6 * gross ? <> <b>This is above 6 times your income, which many lenders restrict.</b></> : null}</p>
      </>
    );
    return { inputs: { applicants: two ? 2 : 1, dependants: deps, income1: i1, income2: i2, otherIncome: oth, livingMonthly: num(s.exp), debtsMonthly: debts, cardLimits: num(s.cards), deposit: dep, rateAdjust: sg(adj) }, summary: { bestBank: best.b.name, indicativeLoan: best.loan }, content };
  }

  return (
    <>
      <div className="panel">
        <div>
          <div className="cols">
            <div><Field label="Applicants" type="select" value={s.apps} onChange={up("apps")}><option value="1">1</option><option value="2">2</option></Field></div>
            <div><Field label="Dependants" value={s.deps} onChange={up("deps")} min="0" /></div>
          </div>
          <Field label="Applicant 1 gross income, a year ($)" value={s.inc1} onChange={up("inc1")} min="0" />
          {s.apps === "2" && <Field label="Applicant 2 gross income, a year ($)" value={s.inc2} onChange={up("inc2")} min="0" />}
          <Field label="Other income, a year, e.g. rent ($)" value={s.other} onChange={up("other")} min="0" />
        </div>
        <div>
          <Field label="Living expenses, a month ($)" value={s.exp} onChange={up("exp")} min="0" />
          <Field label="Loan and HELP repayments, a month ($)" value={s.debt} onChange={up("debt")} min="0" />
          <Field label="Total credit card limits ($)" value={s.cards} onChange={up("cards")} min="0" />
          <Field label="Deposit available ($)" value={s.dep} onChange={up("dep")} min="0" />
        </div>
      </div>
      <p className="note">Assumes a {ASSUME.buffer}-point serviceability buffer and illustrative minimum living costs of ${ASSUME.floorSingle.toLocaleString("en-AU")} a month for one applicant, ${ASSUME.floorCouple.toLocaleString("en-AU")} for two, plus ${ASSUME.perDependant} for each dependant. Lenders set their own.</p>
      <p className="err" role="alert">{err}</p>
      <button className="btn" onClick={() => { const d = data(); if (d) requestReport("borrowing-capacity", "lending", d, setReport); }}>Get my borrowing report</button>
      <Lock>Your report is shown after a short details step, where you can also ask us to call you.</Lock>
      <ReportBox report={report} />
    </>
  );
}

function Refi({ rates, eff, adj, requestReport }) {
  const [s, setS] = useState({ bal: "500000", rate: "7.1", yrs: "25", val: "0", cost: "0", cash: "0" });
  const [err, setErr] = useState("");
  const [report, setReport] = useState(null);
  const up = k => v => { setS(o => ({ ...o, [k]: v })); setReport(null); };

  function data() {
    const bal = num(s.bal), cur = num(s.rate), yrs = Math.round(num(s.yrs)), val = num(s.val), cost = num(s.cost), cash = num(s.cash);
    if (bal <= 0 || cur <= 0 || yrs < 1) { setErr("Please enter your balance, current rate and years remaining."); return null; }
    setErr("");
    const old = pmt(bal, cur, yrs), lvr = val ? bal / val * 100 : 0;
    const rows = rates.banks.map(b => {
      const r = eff(b), p = pmt(bal, r, yrs), save = old - p, net = save * yrs * 12 - cost + cash;
      const be = save > 0 ? Math.max(0, Math.ceil((cost - cash) / save)) : null;
      return { b, r, p, save, net, be, ok: !val || lvr <= b.maxLvr };
    });
    const elig = rows.filter(x => x.ok && x.save > 0), best = elig.length ? elig.reduce((x, y) => y.save > x.save ? y : x) : null;
    const head = best
      ? <><p style={{ margin: 0 }}>Best indicative saving</p><p className="big">{m0(best.save)} a month</p><p className="note">{best.b.name} at {best.r.toFixed(2)}%. About {m0(best.net)} over the remaining term after costs and cashback{best.be !== null ? `, breaking even in ${best.be === 0 ? "the first month" : best.be + " months"}` : ""}.</p></>
      : <><p style={{ margin: 0 }}>Indicative result</p><p className="big">No saving shown</p><p className="note">{rows.some(x => x.save > 0) ? "The banks with a lower rate need a lower loan-to-value ratio than yours." : "None of the advertised rates beat your current rate."}</p></>;
    const content = (
      <>
        <div className="panel" style={{ marginTop: 18 }}><div>{head}</div><div className="out"><dl><dt>Your repayment now</dt><dd>{m0(old)}</dd><dt>Loan-to-value</dt><dd>{val ? lvr.toFixed(0) + "%" : "Not entered"}</dd></dl></div></div>
        <div className="tw"><table>
          <thead><tr><th>Bank</th><th className="n">Rate</th><th className="n">New repayment</th><th className="n">Saving a month</th><th className="n">Net over term</th><th>Needs LVR of</th></tr></thead>
          <tbody>{rows.map(x => <tr key={x.b.id} className={x === best ? "best" : ""}><td>{x.b.name}</td><td className="n">{x.r.toFixed(2)}%</td><td className="n">{m0(x.p)}</td><td className="n">{x.save >= 0 ? m0(x.save) : "\u2212" + m0(-x.save)}</td><td className="n">{m0(x.net)}</td><td>{x.b.maxLvr}% or less{x.ok ? "" : " (not met)"}</td></tr>)}</tbody>
        </table></div>
        <p className="note">A guide only. It keeps your current term and assumes no fee changes beyond the switching costs you entered. Advertised rates are not an approved offer, and a bank may reassess your finances. We can explain your options on the call.</p>
      </>
    );
    return { inputs: { balance: bal, currentRate: cur, yearsRemaining: yrs, propertyValue: val, switchingCosts: cost, cashback: cash, rateAdjust: sg(adj) }, summary: { bestBank: best ? best.b.name : "none", savingMonthly: best ? Math.round(best.save) : 0 }, content };
  }

  return (
    <>
      <div className="panel">
        <div>
          <Field label="Current loan balance ($)" value={s.bal} onChange={up("bal")} min="0" />
          <Field label="Current interest rate (% a year)" value={s.rate} onChange={up("rate")} step="0.01" min="0" />
          <Field label="Years remaining" value={s.yrs} onChange={up("yrs")} min="1" max="40" />
        </div>
        <div>
          <Field label="Property value ($, optional)" value={s.val} onChange={up("val")} min="0" />
          <Field label="Switching costs ($)" value={s.cost} onChange={up("cost")} min="0" />
          <Field label="Cashback you have been offered ($)" value={s.cash} onChange={up("cash")} min="0" />
        </div>
      </div>
      <p className="note">We show each bank's advertised rate as a guide. A real offer depends on the bank's assessment of you and your property.</p>
      <p className="err" role="alert">{err}</p>
      <button className="btn" onClick={() => { const d = data(); if (d) requestReport("refinance-check", "lending", d, setReport); }}>Get my refinance report</button>
      <Lock>Your report is shown after a short details step, where you can also ask us to call you.</Lock>
      <ReportBox report={report} />
    </>
  );
}
