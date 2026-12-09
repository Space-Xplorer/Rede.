import { NavLink, Outlet, useLocation } from "react-router-dom";
import { motion } from "framer-motion";

const NAV = [
  ["today", "Today"],
  ["opportunities", "Opportunities"],
  ["applications", "Applications"],
  ["tasks", "Tasks"],
  ["habits", "Habits"],
  ["skills", "Skills"],
  ["news", "News"],
  ["calendar", "Calendar"],
  ["profile", "Profile"],
  ["settings", "Settings"],
] as const;

export default function Layout() {
  const location = useLocation();
  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      <div className="max-w-[1080px] mx-auto px-5 pb-16 pt-5">
        {/* Header */}
        <header className="flex justify-between items-end gap-4 pb-4 border-b border-[var(--color-line)]">
          <NavLink to="/today" className="no-underline text-[var(--color-ink)]">
            <span className="font-serif text-[2rem] leading-none tracking-tight block">
              Rede.
            </span>
            <span className="text-[var(--color-muted)] text-sm">
              Personal career workspace
            </span>
          </NavLink>
          <span className="text-xs text-[var(--color-muted)] border border-[var(--color-line)] rounded-full px-3 py-0.5 bg-[var(--color-paper)]">
            Local · no network
          </span>
        </header>

        {/* Nav */}
        <nav
          className="flex gap-4 overflow-x-auto py-3 mb-5 scrollbar-none"
          aria-label="Primary"
        >
          {NAV.map(([path, label]) => (
            <NavLink
              key={path}
              to={`/${path}`}
              className={({ isActive }) =>
                `text-sm whitespace-nowrap pb-0.5 no-underline transition-colors ${
                  isActive
                    ? "text-[var(--color-ink)] underline underline-offset-4"
                    : "text-[var(--color-muted)] hover:text-[var(--color-ink)]"
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Page content — animated on route change */}
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
        >
          <Outlet />
        </motion.main>

        <footer className="mt-10 text-xs text-[var(--color-muted)]">
          Your data, on this machine. No account, no server, no network calls.
        </footer>
      </div>
    </div>
  );
}
