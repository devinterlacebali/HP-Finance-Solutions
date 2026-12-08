import { CONFIG } from "../config.js";

// Every form posts here. The PHP script holds the Resend API key and emails the lead.
export async function sendLead(payload) {
  try {
    const r = await fetch(CONFIG.leadEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    });
    const j = await r.json().catch(() => ({}));
    return r.ok && j.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}
