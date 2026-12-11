import { useEffect, useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { animate } from "animejs";

/**
 * 4-layer atmospheric mountain/leaf-hills horizon anchored to the bottom.
 * Combines Framer Motion scroll parallax with an experimental Anime.js
 * gentle breathing drift (both disabled when prefers-reduced-motion is set).
 */
export default function HorizonBackdrop() {
  const { scrollY } = useScroll();
  const yFarMist = useTransform(scrollY, [0, 700], [0, 4]);
  const yFarLeaf = useTransform(scrollY, [0, 700], [0, 8]);
  const yMidLeaf = useTransform(scrollY, [0, 700], [0, 12]);
  const yNearLeaf = useTransform(scrollY, [0, 700], [0, 16]);

  const mistRef = useRef<SVGPathElement>(null);
  const farRef = useRef<SVGPathElement>(null);
  const midRef = useRef<SVGPathElement>(null);
  const nearRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const anims = [
      mistRef.current &&
        animate(mistRef.current, {
          translateY: [0, -5],
          duration: 9000,
          alternate: true,
          loop: true,
          ease: "inOutSine",
        }),
      farRef.current &&
        animate(farRef.current, {
          translateY: [0, 4],
          duration: 11000,
          alternate: true,
          loop: true,
          ease: "inOutSine",
        }),
      midRef.current &&
        animate(midRef.current, {
          translateY: [0, -3],
          duration: 8500,
          alternate: true,
          loop: true,
          ease: "inOutSine",
        }),
      nearRef.current &&
        animate(nearRef.current, {
          translateY: [0, 2],
          duration: 10000,
          alternate: true,
          loop: true,
          ease: "inOutSine",
        }),
    ];

    return () => {
      anims.forEach((a) => a && a.pause());
    };
  }, []);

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

        <motion.g style={{ y: yFarMist }}>
          <path
            ref={mistRef}
            d="M 0 130 C 180 85 340 145 540 105 C 740 65 920 135 1120 90 C 1280 55 1380 95 1440 110 L 1440 260 L 0 260 Z"
            fill="url(#horizon-mist)"
          />
        </motion.g>
        <motion.g style={{ y: yFarLeaf }}>
          <path
            ref={farRef}
            d="M 0 165 C 220 110 420 175 660 125 C 880 78 1060 155 1260 115 C 1360 95 1410 120 1440 132 L 1440 260 L 0 260 Z"
            fill="url(#horizon-far)"
          />
        </motion.g>
        <motion.g style={{ y: yMidLeaf }}>
          <path
            ref={midRef}
            d="M 0 195 C 160 155 360 205 580 160 C 780 120 980 188 1190 148 C 1310 126 1390 150 1440 165 L 1440 260 L 0 260 Z"
            fill="url(#horizon-mid)"
          />
        </motion.g>
        <motion.g style={{ y: yNearLeaf }}>
          <path
            ref={nearRef}
            d="M 0 220 C 240 185 480 228 740 192 C 980 158 1180 212 1440 178 L 1440 260 L 0 260 Z"
            fill="url(#horizon-near)"
          />
        </motion.g>
      </svg>
    </div>
  );
}
