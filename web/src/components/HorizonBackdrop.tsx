import { motion, useScroll, useTransform } from "framer-motion";

/**
 * 4-layer atmospheric mountain/leaf-hills horizon anchored to the bottom.
 * Uses GPU-only translate3d via useScroll + useTransform, and automatically
 * disables parallax when <MotionConfig reducedMotion="user"> detects reduced motion.
 */
export default function HorizonBackdrop() {
  const { scrollY } = useScroll();
  const yFarMist = useTransform(scrollY, [0, 700], [0, 4]);
  const yFarLeaf = useTransform(scrollY, [0, 700], [0, 8]);
  const yMidLeaf = useTransform(scrollY, [0, 700], [0, 12]);
  const yNearLeaf = useTransform(scrollY, [0, 700], [0, 16]);

  return (
    <div
      className="fixed inset-x-0 bottom-0 h-52 sm:h-60 pointer-events-none z-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1440 240"
        preserveAspectRatio="none"
        className="w-full h-full block"
      >
        <defs>
          <linearGradient id="horizon-mist" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#CFE6FB" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#EAF4FD" stopOpacity="0.92" />
          </linearGradient>
          <linearGradient id="horizon-far" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#B8D8B0" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#D9ECFC" stopOpacity="0.72" />
          </linearGradient>
          <linearGradient id="horizon-mid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#A6BA57" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#7DA34E" stopOpacity="0.58" />
          </linearGradient>
          <linearGradient id="horizon-near" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7DA34E" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#355919" stopOpacity="0.52" />
          </linearGradient>
        </defs>

        <motion.path
          style={{ y: yFarMist }}
          d="M 0 130 C 180 85 340 145 540 105 C 740 65 920 135 1120 90 C 1280 55 1380 95 1440 110 L 1440 260 L 0 260 Z"
          fill="url(#horizon-mist)"
        />
        <motion.path
          style={{ y: yFarLeaf }}
          d="M 0 165 C 220 110 420 175 660 125 C 880 78 1060 155 1260 115 C 1360 95 1410 120 1440 132 L 1440 260 L 0 260 Z"
          fill="url(#horizon-far)"
        />
        <motion.path
          style={{ y: yMidLeaf }}
          d="M 0 195 C 160 155 360 205 580 160 C 780 120 980 188 1190 148 C 1310 126 1390 150 1440 165 L 1440 260 L 0 260 Z"
          fill="url(#horizon-mid)"
        />
        <motion.path
          style={{ y: yNearLeaf }}
          d="M 0 220 C 240 185 480 228 740 192 C 980 158 1180 212 1440 178 L 1440 260 L 0 260 Z"
          fill="url(#horizon-near)"
        />
      </svg>
    </div>
  );
}
