import { Outlet, useLocation } from "react-router-dom";
import { motion, MotionConfig } from "framer-motion";
import TopNav from "./TopNav";
import HorizonBackdrop from "./HorizonBackdrop";

export default function Layout() {
  const location = useLocation();

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen flex flex-col">
        <HorizonBackdrop />
        <TopNav />

        <div className="relative z-10 flex-1 w-full max-w-[1160px] mx-auto px-4 sm:px-6 pt-8 pb-36">
          <motion.main
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.main>

          <footer className="mt-14 pt-6 border-t border-[var(--color-line)]/70 flex flex-wrap justify-between gap-2 text-xs text-[var(--color-muted)]">
            <span>Rede. — Personal career workspace</span>
            <span>Your data stays on this machine. No account, no auto-apply, no inbox scraping.</span>
          </footer>
        </div>
      </div>
    </MotionConfig>
  );
}
