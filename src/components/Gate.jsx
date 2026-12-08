import { useEffect, useState } from "react";
import { CONSENT_VERSION } from "../config.js";
import { sendLead } from "../lib/leads.js";

const C1 = "I consent to HP Finance Solutions calling me on the phone number above to discuss my report and its services, even if that number is on the Do Not Call Register. I can withdraw this consent at any time by contacting HP Finance Solutions. This consent is needed to receive this report.";
const C2 = "Optional: I would also like emails and text messages from HP Finance Solutions about tax, finance and property. I can unsubscribe at any time.";
export const ACKS = {
  lending: "I understand these figures are general and indicative only. They are not credit assistance, an approval or a quote.",
  depreciation: "I understand this is a rough estimate. It is not a quantity surveyor's depreciation schedule or tax advice.",
  tax: "I understand this is a tentative estimate only, not a lodged return. A final figure needs more information.",
};

export function Notice({ onClose }) {
  useEffect(() => { document.getElementById("nClose")?.focus(); }, []);
  return (
    <div className="gate-back" role="dialog" aria-modal="true" aria-labelledby="nTitle">
      <div className="gate">
        <h2 id="nTitle" style={{ fontSize: "1.3rem" }}>Collection Notice</h2>
        <p><b>Who we are.</b> HP Finance and Mortgage Solutions Pty Ltd, trading as HP Finance Solutions, 13 Sandalwood Street, Heathwood QLD 4110.</p>
        <p><b>What we collect and why.</b> The name, phone, email, postcode and calculator figures you enter. We use them to show your report, to call you about it and to provide the services you ask about. If you tick the optional box, we also send you emails and texts.</p>
        <p><b>Tax file numbers.</b> This website does not collect them. If you ask for a final tax figure, we may ask for your TFN on the call or through a secure channel, only to prepare your return, and giving it is voluntary.</p>
        <p><b>Who sees it.</b> Our team and the service providers that host this website and handle enquiries for us (including our email delivery provider, Resend). We share your details with others only where you agree or the law allows.</p>
        <p><b>Your choices.</b> You can withdraw your consent to calls, emails or texts at any time by contacting us, and you can ask to access or correct your information. If you are unhappy with how we handle it, contact us first, then the Office of the Australian Information Commissioner at oaic.gov.au.</p>
        <button className="btn" type="button" id="nClose" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

// request = { tool, ack, data, done(lead, status) }
export default function Gate({ request, lastLead, onClose }) {
  const prev = lastLead?.details;
  const [f, setF] = useState({
    name: prev?.name || "", phone: prev?.phone || "", email: prev?.email || "", postcode: prev?.postcode || "",
    bestTime: "Any time", web: "",
  });
  const [c, setC] = useState({ c1: false, c2: false, c3: false, c4: false });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(false);
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const tick = k => e => setC({ ...c, [k]: e.target.checked });
  const ackText = ACKS[request.ack];

  useEffect(() => {
    const onKey = e => { if (e.key === "Escape" && !notice) onClose(); };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [notice, onClose]);

  async function submit(e) {
    e.preventDefault();
    if (f.web) return; // honeypot
    const d = { name: f.name.trim(), phone: f.phone.replace(/[\s()-]/g, ""), email: f.email.trim(), postcode: f.postcode.trim(), bestTime: f.bestTime };
    if (d.name.length < 2) return setError("Please enter your full name.");
    if (!/^(?:\+?61|0)[2-478]\d{8}$/.test(d.phone)) return setError("Please enter an Australian phone number, such as 0416 123 456.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) return setError("Please enter a valid email address.");
    if (d.postcode && !/^\d{4}$/.test(d.postcode)) return setError("Postcode should be four digits.");
    if (!c.c1) return setError("To show your report we need your consent to call you. Please tick the first box.");
    if (!c.c3) return setError("Please confirm you have read the Collection Notice.");
    if (!c.c4) return setError("Please tick the box confirming you understand this is an estimate.");
    setError("");
    const lead = {
      type: "report", submittedAt: new Date().toISOString(), tool: request.tool, page: location.href.split("#")[0], details: d,
      consents: {
        callback: { given: true, text: C1, version: CONSENT_VERSION },
        marketing: { given: c.c2, text: C2, version: CONSENT_VERSION },
        collectionNotice: { acknowledged: true, version: CONSENT_VERSION },
        estimateAck: { acknowledged: true, text: ackText },
      },
      inputs: request.data.inputs, resultSummary: request.data.summary,
    };
    setBusy(true);
    const status = await sendLead(lead);
    setBusy(false);
    request.done(lead, status);
  }

  return (
    <>
      <div className="gate-back" role="dialog" aria-modal="true" aria-labelledby="gTitle">
        <form className="gate" onSubmit={submit} noValidate>
          <h2 id="gTitle" style={{ fontSize: "1.4rem" }}>Almost there. Where should we send your report?</h2>
          <p className="note">We use these details to show your report and to call you back about it.</p>
          <label htmlFor="gName">Full name</label><input id="gName" autoFocus autoComplete="name" value={f.name} onChange={set("name")} />
          <div className="cols">
            <div><label htmlFor="gPhone">Phone</label><input id="gPhone" type="tel" autoComplete="tel" value={f.phone} onChange={set("phone")} /></div>
            <div><label htmlFor="gEmail">Email</label><input id="gEmail" type="email" autoComplete="email" value={f.email} onChange={set("email")} /></div>
            <div><label htmlFor="gPost">Postcode</label><input id="gPost" inputMode="numeric" maxLength={4} autoComplete="postal-code" value={f.postcode} onChange={set("postcode")} /></div>
            <div><label htmlFor="gTime">Best time to call</label>
              <select id="gTime" value={f.bestTime} onChange={set("bestTime")}>
                <option>Any time</option><option>Morning (9am to 12pm)</option><option>Afternoon (12pm to 5pm)</option><option>Early evening (5pm to 7pm)</option>
              </select></div>
          </div>
          <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.web} onChange={set("web")} />
          <div className="consent"><label><input type="checkbox" checked={c.c1} onChange={tick("c1")} /><span>{C1}</span></label></div>
          <div className="consent"><label><input type="checkbox" checked={c.c2} onChange={tick("c2")} /><span>{C2}</span></label></div>
          <div className="consent"><label><input type="checkbox" checked={c.c3} onChange={tick("c3")} /><span>I have read the <button type="button" className="linkbtn" onClick={() => setNotice(true)}>Collection Notice</button> and understand how my personal information will be used.</span></label></div>
          <div className="consent"><label><input type="checkbox" checked={c.c4} onChange={tick("c4")} /><span>{ackText}</span></label></div>
          <p className="err" role="alert">{error}</p>
          <button className="btn" type="submit" disabled={busy}>{busy ? "Sending…" : "Show my report"}</button> &nbsp; <button className="linkbtn" type="button" onClick={onClose}>Cancel</button>
        </form>
      </div>
      {notice && <Notice onClose={() => setNotice(false)} />}
    </>
  );
}

export function statusBanner(status, lead) {
  const when = lead.details.bestTime.toLowerCase();
  if (status === "failed") return <div className="warn">We could not send your details to our team just now. Your report is below. Please call us on 0416 451 986 so we can help.</div>;
  return <div className="ok">Thank you, {lead.details.name.split(" ")[0]}. A team member will call you on {lead.details.phone} ({when}).</div>;
}
