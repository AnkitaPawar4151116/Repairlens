import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Bot,
  Calculator,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  ScanLine,
  Smartphone,
  User,
  X,
} from "lucide-react";
import { useState } from "react";
import { NavLink, Navigate, Outlet, useLocation } from "react-router-dom";
import { Logo, Spinner } from "../components/ui";
import { useAuth } from "../context/AuthContext";

const NAV = [
  { to: "/app", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/app/diagnose", label: "Diagnose", icon: ScanLine },
  { to: "/app/devices", label: "My Devices", icon: Smartphone },
  { to: "/app/assistant", label: "Assistant", icon: Bot },
  { to: "/app/costs", label: "Cost & Decision", icon: Calculator },
  { to: "/app/quotations", label: "Quotations", icon: FileText },
  { to: "/app/records", label: "Repairs & Reminders", icon: History },
  { to: "/app/profile", label: "Profile", icon: User },
];

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
              isActive ? "bg-primary/15 text-primary" : "text-muted hover:bg-white/5 hover:text-ink"
            }`
          }
        >
          <Icon className="h-4 w-4" aria-hidden /> {label}
        </NavLink>
      ))}
    </nav>
  );
}

export default function AppLayout() {
  const { session, loading, signOut, displayName } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const reduce = useReducedMotion();

  if (loading) return <Spinner label="Loading your workspace" />;
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  return (
    <div className="min-h-screen lg:flex">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between border-r border-white/10 bg-surface/60 p-4 backdrop-blur lg:flex">
        <div>
          <Logo className="mb-6 px-2" />
          <NavList />
        </div>
        <div className="border-t border-white/10 pt-3">
          <p className="truncate px-3 pb-2 text-xs text-muted">Signed in as {displayName}</p>
          <button
            onClick={signOut}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted transition hover:bg-white/5 hover:text-ink"
          >
            <LogOut className="h-4 w-4" aria-hidden /> Log out
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-bg/80 px-4 py-3 backdrop-blur lg:hidden">
          <Logo />
          <button onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-lg p-2 text-muted hover:bg-white/5">
            <Menu className="h-5 w-5" />
          </button>
        </header>

        <AnimatePresence>
          {open && (
            <motion.div className="fixed inset-0 z-40 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <button aria-label="Close menu" className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
              <motion.div
                className="absolute right-0 top-0 flex h-full w-72 flex-col justify-between bg-surface p-4"
                initial={reduce ? false : { x: 40 }}
                animate={{ x: 0 }}
              >
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <Logo />
                    <button onClick={() => setOpen(false)} aria-label="Close menu" className="rounded-lg p-2 text-muted hover:bg-white/5">
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  <NavList onNavigate={() => setOpen(false)} />
                </div>
                <button onClick={signOut} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted hover:bg-white/5">
                  <LogOut className="h-4 w-4" aria-hidden /> Log out
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
