export const CONFIG = {
  ratesFeed: "",          // optional JSON feed URL for live bank rates
  leadEndpoint: "/api/send", // server script that sends every lead through Resend
  phone: "0416 451 986",
  email: "info@hpfinancesolutions.com.au",
  creditRepNumber: "",    // lending services stay hidden until this is filled in
  creditLicensee: "",     // e.g. "Licensee Name, Australian Credit Licence 000000"
};
export const LENDING = !!(CONFIG.creditRepNumber && CONFIG.creditLicensee);
export const CONSENT_VERSION = "2026-12-02 v1";
