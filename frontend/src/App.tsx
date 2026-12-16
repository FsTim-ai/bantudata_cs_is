import { BookOpen, ClipboardCheck, FileText, House, LifeBuoy } from "lucide-react";
import { useEffect } from "react";
import { Link, Route, Routes, useLocation } from "react-router";
import Assistant from "./components/Assistant";
import { Page } from "./components/ui";
import FindingDetail from "./pages/FindingDetail";
import Guide from "./pages/Guide";
import Help from "./pages/Help";
import History from "./pages/History";
import Landing from "./pages/Landing";
import Privacy, { About } from "./pages/Privacy";
import Report from "./pages/Report";
import Results from "./pages/Results";
import Start from "./pages/Start";
import Wizard from "./pages/Wizard";

// [path, label, icon, other paths that belong to this tab]
const TABS = [
  ["/", "Beranda", House, []],
  ["/mulai", "Periksa", ClipboardCheck, ["/periksa", "/hasil"]],
  ["/laporan", "Laporan", FileText, []],
  ["/panduan", "Panduan", BookOpen, []],
  ["/bantuan", "Bantuan", LifeBuoy, ["/asisten", "/privasi", "/tentang", "/riwayat"]],
] as const;

function Tabs({ placement }: { placement: "top" | "bottom" }) {
  const { pathname } = useLocation();
  const bottom = placement === "bottom";
  return (
    <nav
      aria-label={bottom ? "Menu bawah" : "Menu utama"}
      className={
        bottom
          ? "tab-bar safe-bottom fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-surface pt-1 lg:hidden"
          : "hidden gap-1 lg:flex"
      }
    >
      {TABS.map(([to, label, Icon, related]) => {
        const active =
          to === "/" ? pathname === "/" : [to, ...related].some((p) => pathname === p || pathname.startsWith(`${p}/`));
        return (
          <Link
            key={to}
            to={to}
            aria-current={active ? "page" : undefined}
            className={`no-underline transition-colors ${active ? "text-brand" : "text-muted"} ${
              bottom
                ? "flex min-h-13 flex-col items-center justify-center gap-0.5 text-[0.7rem] font-bold"
                : `flex min-h-11 items-center gap-2 rounded-control px-3 text-sm font-bold ${active ? "bg-brand-soft" : "hover:bg-canvas"}`
            }`}
          >
            <span className={bottom ? `rounded-full px-3.5 py-0.5 transition-colors ${active ? "bg-brand-soft" : ""}` : ""}>
              <Icon aria-hidden="true" size={bottom ? 21 : 18} strokeWidth={active ? 2.4 : 2} />
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo?.(0, 0);
  }, [pathname]);
  // The questionnaire has its own bottom actions; a tab bar there would compete with them.
  const focused = pathname === "/periksa";

  return (
    <div className={`flex min-h-dvh flex-col ${focused ? "" : "pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0"}`}>
      <a href="#konten" className="sr-only focus:not-sr-only focus:bg-surface focus:p-3">
        Lewati ke konten
      </a>
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4">
          <Link to="/" className="flex min-h-11 items-center gap-2 text-lg font-extrabold text-ink no-underline">
            <svg aria-hidden="true" viewBox="0 0 32 32" className="size-8">
              <rect width="32" height="32" rx="10" fill="#2864c7" />
              <path d="M10 7h9l5 5v13H10Z" fill="#fff" />
              <path d="m13 18 3 3 5-6" fill="none" stroke="#2864c7" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
            BantuData
          </Link>
          <Tabs placement="top" />
          <span className="text-right text-[0.7rem] leading-tight font-semibold text-muted lg:hidden">
            Bukan aplikasi pemerintah
          </span>
        </div>
      </header>

      <main id="konten" className="flex-1 overflow-x-clip">
        <div key={pathname} className="animate-rise">
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/mulai" element={<Start />} />
            <Route path="/periksa" element={<Wizard />} />
            <Route path="/hasil" element={<Results />} />
            <Route path="/hasil/:code" element={<FindingDetail />} />
            <Route path="/laporan" element={<Report />} />
            <Route path="/panduan" element={<Guide />} />
            <Route path="/bantuan" element={<Help />} />
            <Route path="/asisten" element={<Assistant />} />
            <Route path="/privasi" element={<Privacy />} />
            <Route path="/tentang" element={<About />} />
            <Route path="/riwayat" element={<History />} />
            <Route
              path="*"
              element={
                <Page title="Halaman tidak ditemukan">
                  <Link className="btn-primary" to="/">
                    Kembali ke beranda
                  </Link>
                </Page>
              }
            />
          </Routes>
        </div>
      </main>

      {!focused && (
        <footer className="px-4 py-6 text-center text-xs text-muted">
          BantuData tidak berafiliasi dengan instansi pemerintah mana pun. <Link to="/privasi">Privasi</Link>
        </footer>
      )}
      {!focused && <Tabs placement="bottom" />}
    </div>
  );
}
