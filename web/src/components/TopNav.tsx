import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, ChevronDown } from "lucide-react";

const LEFT_NAV = [
  { path: "/today", label: "Today" },
  { path: "/opportunities", label: "Opportunities" },
  { path: "/applications", label: "Applications" },
  { path: "/tasks", label: "Tasks" },
  { path: "/habits", label: "Habits" },
] as const;

const RIGHT_NAV = [
  { path: "/skills", label: "Skills" },
  { path: "/news", label: "News" },
  { path: "/calendar", label: "Calendar" },
  { path: "/profile", label: "Profile" },
  { path: "/settings", label: "Settings" },
] as const;

const ALL_NAV = [...LEFT_NAV, ...RIGHT_NAV];

function NavPillLink({
  to,
  label,
  active,
  onClick,
}: {
  to: string;
  label: string;
  active: boolean;
  onClick?: () => void;
}) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={`relative px-2.5 py-1.5 rounded-full text-[13px] whitespace-nowrap no-underline transition-colors ${
        active
          ? "text-[var(--color-green)] font-semibold"
          : "text-[var(--color-muted)] hover:text-[var(--color-ink)] font-normal"
      }`}
    >
      {active && (
        <motion.span
          layoutId="nav-active-pill"
          transition={{ type: "spring", stiffness: 420, damping: 34 }}
          className="absolute inset-0 rounded-full bg-[var(--color-green-soft)] -z-10"
        />
      )}
      {label}
    </NavLink>
  );
}

/**
 * Centered-Notch Architectural Top Navigation.
 * Uses [flex-1 border-b] + [200px SVG notch] + [flex-1 border-b]
 * so there is zero seam artifact across any DPI scaling.
 */
export default function TopNav() {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const isRouteActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`);

  const activeLabel =
    ALL_NAV.find((item) => isRouteActive(item.path))?.label ?? "Today";

  return (
    <header className="sticky top-0 z-30 w-full select-none">
      {/* Main architectural bar */}
      <div className="relative flex items-start h-[56px] w-full">
        {/* Left wing */}
        <div className="flex-1 h-[56px] bg-[var(--color-paper)] border-b border-[var(--color-line)] flex items-center justify-end pr-3 xl:pr-6">
          {/* Desktop >= 1200px: all 5 left tabs */}
          <nav
            aria-label="Core workspace"
            className="hidden md:flex items-center gap-1"
          >
            {LEFT_NAV.map((item) => (
              <NavPillLink
                key={item.path}
                to={item.path}
                label={item.label}
                active={isRouteActive(item.path)}
              />
            ))}
          </nav>

          {/* Mobile < 768px: active route indicator on left */}
          <span className="md:hidden mr-auto pl-4 text-xs font-medium text-[var(--color-green)]">
            {activeLabel}
          </span>
        </div>

        {/* Center sculptural notch (200px wide, dips to 68px) */}
        <div className="relative w-[176px] sm:w-[200px] h-[68px] shrink-0 flex items-start justify-center">
          <svg
            viewBox="0 0 200 68"
            className="absolute inset-0 w-full h-full pointer-events-none"
            preserveAspectRatio="none"
          >
            <path
              d="M 0 0 L 200 0 L 200 55.5 C 180 55.5 174 67.5 156 67.5 L 44 67.5 C 26 67.5 20 55.5 0 55.5 Z"
              fill="var(--color-paper)"
            />
            <path
              d="M 0 55.5 C 20 55.5 26 67.5 44 67.5 L 156 67.5 C 174 67.5 180 55.5 200 55.5"
              fill="none"
              stroke="var(--color-line)"
              strokeWidth="1"
            />
          </svg>
          <NavLink
            to="/today"
            title="Rede. — Personal career workspace"
            className="relative z-10 mt-3 inline-flex items-center gap-1.5 no-underline text-[var(--color-ink)] hover:opacity-85 transition-opacity"
          >
            <span className="font-serif text-[25px] leading-none tracking-[-0.02em]">
              Rede.
            </span>
            <span
              className="w-1.5 h-1.5 rounded-full bg-[var(--color-green)] mt-1"
              title="Local · no network"
            />
          </NavLink>
        </div>

        {/* Right wing */}
        <div className="flex-1 h-[56px] bg-[var(--color-paper)] border-b border-[var(--color-line)] flex items-center justify-between pl-3 xl:pl-6 pr-4 xl:pr-8">
          {/* Desktop >= 1280px: all 5 right tabs */}
          <nav
            aria-label="Reference and settings"
            className="hidden xl:flex items-center gap-1"
          >
            {RIGHT_NAV.map((item) => (
              <NavPillLink
                key={item.path}
                to={item.path}
                label={item.label}
                active={isRouteActive(item.path)}
              />
            ))}
          </nav>

          {/* Tablet 768px–1279px: More dropdown for secondary tabs */}
          <div className="hidden md:block xl:hidden relative">
            <button
              type="button"
              onClick={() => setMoreOpen((o) => !o)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[13px] text-[var(--color-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-gray-soft)] cursor-pointer"
            >
              More <ChevronDown className="w-3.5 h-3.5" />
            </button>
            <AnimatePresence>
              {moreOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 4, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  className="absolute left-0 mt-2 w-44 rounded-xl bg-[var(--color-paper)] border border-[var(--color-line)] shadow-lg p-1.5 flex flex-col gap-0.5 z-40"
                >
                  {RIGHT_NAV.map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => setMoreOpen(false)}
                      className={`px-3 py-1.5 rounded-lg text-[13px] no-underline transition-colors ${
                        isRouteActive(item.path)
                          ? "bg-[var(--color-green-soft)] text-[var(--color-green)] font-semibold"
                          : "text-[var(--color-muted)] hover:bg-[var(--color-gray-soft)] hover:text-[var(--color-ink)]"
                      }`}
                    >
                      {item.label}
                    </NavLink>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Local status pill (desktop/tablet) */}
          <span
            className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-[var(--color-gray-soft)] px-2.5 py-1 font-mono text-[11px] text-[var(--color-muted)] ml-auto shrink-0"
            title="Your data stays on this machine. No account, no auto-fetching."
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-horizon-mid)]" />
            Local
          </span>

          {/* Mobile menu trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="md:hidden ml-auto p-1.5 rounded-lg text-[var(--color-ink)] hover:bg-[var(--color-gray-soft)] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile slide-down sheet */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="md:hidden overflow-hidden bg-[var(--color-paper)] border-b border-[var(--color-line)] shadow-md"
          >
            <nav
              aria-label="Mobile navigation"
              className="px-4 py-3 grid grid-cols-2 gap-1.5"
            >
              {ALL_NAV.map((item) => {
                const active = isRouteActive(item.path);
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileOpen(false)}
                    className={`px-3 py-2 rounded-lg text-sm no-underline transition-colors ${
                      active
                        ? "bg-[var(--color-green-soft)] text-[var(--color-green)] font-semibold"
                        : "text-[var(--color-muted)] hover:bg-[var(--color-gray-soft)] hover:text-[var(--color-ink)]"
                    }`}
                  >
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
            <div className="px-4 pb-3 pt-1 border-t border-[var(--color-line)] flex items-center justify-between text-xs text-[var(--color-muted)]">
              <span>Personal career workspace</span>
              <span className="font-mono">Local · no network</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
