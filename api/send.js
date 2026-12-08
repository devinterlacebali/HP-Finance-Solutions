// Vercel serverless function: receives every website lead (enquiry form + report gate)
// and emails it to the practice through Resend. The API key is an environment variable,
// never shipped to the browser.
//   RESEND_API_KEY  (required)  https://resend.com/api-keys
//   RESEND_FROM     (optional)  e.g. "HP Finance Solutions <leads@hpfinancesolutions.com.au>" - must be on a domain verified in Resend
//   LEAD_TO         (optional)  defaults to info@hpfinancesolutions.com.au

const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clean = (v, max = 500) => String(v ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, max);

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "method" });

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM || "HP Finance Solutions <onboarding@resend.dev>";
  const to = process.env.LEAD_TO || "info@hpfinancesolutions.com.au";
  if (!apiKey) return res.status(500).json({ ok: false, error: "not_configured" });

  const lead = typeof req.body === "string" ? safeParse(req.body) : req.body;
  if (!lead || typeof lead !== "object") return res.status(400).json({ ok: false, error: "bad_json" });
  if (JSON.stringify(lead).length > 60000) return res.status(413).json({ ok: false, error: "too_large" });

  const d = lead.details && typeof lead.details === "object" ? lead.details : {};
  const name = clean(d.name, 120), email = clean(d.email, 200), phone = clean(d.phone, 40);
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(422).json({ ok: false, error: "invalid" });

  const type = lead.type === "enquiry" ? "enquiry" : "report";
  const tool = clean(lead.tool, 60);
  const subject = type === "enquiry" ? `Website enquiry: ${clean(d.service || "General", 80)} - ${name}`
    : tool === "tax-final-figure-request" ? `Final tax figure request - ${name}`
    : `Report request (${tool || "calculator"}) - ${name}`;

  const rows = { Name: name, Email: email, Phone: phone };
  [["service", "Service"], ["message", "Message"], ["postcode", "Postcode"], ["bestTime", "Best time to call"]].forEach(([k, label]) => {
    if (d[k]) rows[label] = k === "message" ? String(d[k]).trim().slice(0, 4000) : clean(d[k], 200);
  });
  rows.Source = type === "enquiry" ? "Contact form" : `Calculator: ${tool}`;
  rows.Submitted = clean(lead.submittedAt || new Date().toISOString(), 40);
  rows.Page = clean(lead.page, 200);

  let html = `<div style="font-family:Segoe UI,Arial,sans-serif;color:#273447;max-width:640px"><h2 style="color:#00406e;margin:0 0 12px">${esc(subject)}</h2><table style="border-collapse:collapse;width:100%">`;
  let text = `${subject}\n\n`;
  for (const [label, val] of Object.entries(rows)) {
    html += `<tr><td style="padding:6px 12px 6px 0;color:#56657a;vertical-align:top;white-space:nowrap">${esc(label)}</td><td style="padding:6px 0;font-weight:600;white-space:pre-wrap">${esc(val)}</td></tr>`;
    text += `${label}: ${val}\n`;
  }
  html += "</table>";
  for (const [k, label] of [["inputs", "Calculator inputs"], ["resultSummary", "Result summary"], ["consents", "Consents given"]]) {
    if (lead[k] && typeof lead[k] === "object") {
      const json = JSON.stringify(lead[k], null, 2);
      html += `<h3 style="color:#00406e;margin:18px 0 6px;font-size:15px">${label}</h3><pre style="background:#f4f7fa;padding:10px;border-radius:6px;font-size:12px;white-space:pre-wrap">${esc(json)}</pre>`;
      text += `\n${label}:\n${json}\n`;
    }
  }
  html += "</div>";

  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], reply_to: email, subject, html, text }),
    });
    if (!r.ok) { console.error("Resend failed", r.status, await r.text()); return res.status(502).json({ ok: false, error: "send_failed" }); }
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error("Resend error", e);
    return res.status(502).json({ ok: false, error: "send_failed" });
  }
}

function safeParse(s) { try { return JSON.parse(s); } catch { return null; } }
