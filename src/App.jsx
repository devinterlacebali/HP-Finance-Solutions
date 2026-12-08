import { useCallback, useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import logo from "./assets/logo.png";
import { CONFIG, LENDING } from "./config.js";
import Gate, { statusBanner } from "./components/Gate.jsx";
import Home from "./views/Home.jsx";
import Rates from "./views/Rates.jsx";
import Depreciation from "./views/Depreciation.jsx";
import TaxCheck from "./views/TaxCheck.jsx";

const ROUTES = { rates: ["rates", "cmp"], borrowing: ["rates", "cap"], refinance: ["rates", "refi"], depreciation: ["depreciation"], "tax-check": ["tax-check"] };

export default function App() {
  const [hash, setHash] = useState(location.hash.slice(1));
  const [menu, setMenu] = useState(false);
  const [rtab, setRtab] = useState("cmp");
  const [gate, setGate] = useState(null);
  const [lastLead, setLastLead] = useState(null);

  useEffect(() => {
    const on = () => setHash(location.hash.slice(1));
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);

  const route = ROUTES[hash];
  const view = route ? route[0] : "home";
  useEffect(() => {
    if (route) { if (route[1]) setRtab(route[1]); window.scrollTo(0, 0); }
    else if (hash) document.getElementById(hash)?.scrollIntoView();
  }, [hash]); // eslint-disable-line react-hooks/exhaustive-deps

  const requestReport = useCallback((tool, ack, data, setReport) => {
    setGate({
      tool, ack, data,
      done: (lead, status) => {
        setLastLead(lead); setGate(null);
        setReport({ banner: statusBanner(status, lead), content: data.content, lead });
      },
    });
  }, []);

  return (
    <>
      <header><div className="wrap">
        <a className="logo" href="#top" aria-label="HP Finance Solutions home"><img src={logo} alt="HP Finance Solutions" /></a>
        <button id="menu" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X size={22} /> : <Menu size={22} />}</button>
        <nav id="nav" className={menu ? "open" : ""} onClick={e => { if (e.target.tagName === "A") setMenu(false); }}>
          <a href="#services">Services</a><a href="#rates">Compare rates</a><a href="#depreciation">Depreciation</a><a href="#tax-check">Tax estimate</a><a href="#dates">Key dates</a><a href="#about">About</a><a className="btn" href="#contact">Book a chat</a>
        </nav>
      </div></header>

      <main id="top">
        <div hidden={view !== "home"}><Home /></div>
        <div className="view" hidden={view !== "rates"}><Rates tab={rtab} setTab={setRtab} requestReport={requestReport} /></div>
        <div className="view" hidden={view !== "depreciation"}><Depreciation requestReport={requestReport} /></div>
        <div className="view" hidden={view !== "tax-check"}><TaxCheck requestReport={requestReport} /></div>
      </main>

      {gate && <Gate request={gate} lastLead={lastLead} onClose={() => setGate(null)} />}

      <footer><div className="wrap">
        <h3>HP Finance Solutions</h3>
        <p>HP Finance and Mortgage Solutions Pty Ltd &middot; ABN 51 623 704 487 &middot; Registered Tax Agent 25999461{LENDING && ` · Credit Representative ${CONFIG.creditRepNumber} of ${CONFIG.creditLicensee}`}</p>
        <p><b>General information only.</b> Content and calculators on this website do not take your objectives, financial situation or needs into account. Seek advice for your circumstances before acting. Rate comparisons, borrowing and refinance reports are indicative and are not credit assistance, an approval or a quote.</p>
        <p><b>Privacy.</b> We collect the details you give us only to respond to you and to provide services you ask for. Contact us to access or correct your information.</p>
        <p>&copy; {new Date().getFullYear()} HP Finance and Mortgage Solutions Pty Ltd</p>
      </div></footer>
    </>
  );
}
