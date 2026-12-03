import { Link, Outlet } from "react-router-dom";
import { LinkButton, Logo } from "../components/ui";
import { useAuth } from "../context/AuthContext";

export default function PublicLayout() {
  const { session } = useAuth();
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-bg/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Logo />
          <nav aria-label="Site" className="hidden items-center gap-6 text-sm text-muted md:flex">
            <a href="/#features" className="hover:text-ink">Features</a>
            <a href="/#how-it-works" className="hover:text-ink">How it works</a>
            <a href="/#about" className="hover:text-ink">About</a>
          </nav>
          <div className="flex items-center gap-2">
            {session ? (
              <LinkButton to="/app">Open dashboard</LinkButton>
            ) : (
              <>
                <Link to="/login" className="px-3 py-2 text-sm text-muted hover:text-ink">Log in</Link>
                <LinkButton to="/signup">Get started</LinkButton>
              </>
            )}
          </div>
        </div>
      </header>
      <Outlet />
      <footer className="border-t border-white/10 py-8 text-center text-xs text-muted">
        <p>RepairLens gives guidance, not guarantees. For anything involving mains power, gas or batteries, call a qualified technician.</p>
      </footer>
    </div>
  );
}
