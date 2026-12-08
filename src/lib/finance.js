export const num = v => Math.max(0, parseFloat(v) || 0);
export const sg = v => parseFloat(v) || 0;
export const money = n => n.toLocaleString("en-AU", { style: "currency", currency: "AUD" });
export const m0 = n => n.toLocaleString("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 });
export const fmt = d => d.toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
export const isoDate = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");

export function incomeTax(i) {
  if (i <= 18200) return 0;
  if (i <= 45000) return (i - 18200) * 0.15;
  if (i <= 135000) return 4020 + (i - 45000) * 0.30;
  if (i <= 190000) return 31020 + (i - 135000) * 0.37;
  return 51370 + (i - 190000) * 0.45;
}

export const pmt = (P, rate, yrs) => { const r = rate / 1200, n = yrs * 12; return r ? P * r / (1 - Math.pow(1 + r, -n)) : P / n; };

export const ASSUME = { buffer: 3.0, cardRate: 0.038, termYears: 30, floorSingle: 2600, floorCouple: 3700, perDependant: 600 };

export const DEFAULT_RATES = { asAt: "2026-12-02", cash: 4.85, feed: false, banks: [
  { id: "cba", name: "Commonwealth Bank", rate: 6.59, maxLvr: 60 },
  { id: "wbc", name: "Westpac", rate: 6.49, maxLvr: 70 },
  { id: "nab", name: "NAB", rate: 6.54, maxLvr: 60 },
  { id: "anz", name: "ANZ", rate: 6.89, maxLvr: 60 },
] };

const TAXT = {
  "2025-26": [[0, 0, 0], [18200, .16, 0], [45000, .30, 4288], [135000, .37, 31288], [190000, .45, 51638]],
  "2026-27": [[0, 0, 0], [18200, .15, 0], [45000, .30, 4020], [135000, .37, 31020], [190000, .45, 51370]],
};
export function taxOn(i, y) { let k = TAXT[y][0]; for (const b of TAXT[y]) if (i > b[0]) k = b; return k[2] + (i - k[0]) * k[1]; }
export function lito(i) { return i <= 37500 ? 700 : i <= 45000 ? 700 - (i - 37500) * 0.05 : i <= 66667 ? 325 - (i - 45000) * 0.015 : 0; }
export const netTax = (i, y) => i <= 0 ? 0 : Math.max(0, taxOn(i, y) - lito(i)) + i * 0.02;
export const marginal = (i, y) => (i > 190000 ? .45 : i > 135000 ? .37 : i > 45000 ? .30 : i > 18200 ? (y === "2025-26" ? .16 : .15) : 0) + 0.02;
