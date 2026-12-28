import { useState } from "react";
import Parallax from "./Parallax";
import { isLowPowerDevice } from "../hooks/usePrefersReducedMotion";

const causticTexture = `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='600' height='600'>
    <filter id='c' x='0' y='0'>
      <feTurbulence type='turbulence' baseFrequency='0.011 0.016' numOctaves='2' seed='7' stitchTiles='stitch'/>
      <feColorMatrix type='matrix' values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -2.6 -2.6 -2.6 0 2.05'/>
      <feGaussianBlur stdDeviation='1.2'/>
    </filter>
    <rect width='100%' height='100%' filter='url(#c)'/>
  </svg>`)}")`;

/** One soft light ray. The blur is baked into the image, so animating it costs nothing. */
const rayTexture = `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 900' preserveAspectRatio='none'>
    <defs>
      <linearGradient id='r' x1='0' y1='0' x2='0' y2='1'>
        <stop offset='0' stop-color='#fff' stop-opacity='.75'/>
        <stop offset='.7' stop-color='#fff' stop-opacity='.08'/>
        <stop offset='1' stop-color='#fff' stop-opacity='0'/>
      </linearGradient>
      <filter id='b' x='-20%' width='140%'><feGaussianBlur stdDeviation='14'/></filter>
    </defs>
    <polygon points='205,-40 295,-40 300,920 50,920' fill='url(#r)' filter='url(#b)'/>
  </svg>`)}")`;

// [left %, width %, animation delay]
const rays = [
  [3, 18, 0],
  [17, 28, -7.5],
  [38, 22, -3.6],
  [49, 32, -10.8],
  [70, 20, -1.8],
];

const bands = [
  { top: "28%", dur: 34, op: 0.55, delay: 0 },
  { top: "55%", dur: 42, op: 0.45, delay: -12 },
  { top: "80%", dur: 50, op: 0.4, delay: -24 },
];

const surfacePath = (n) => {
  const y = 90 - n * 20;
  let d = `M0 ${y} Q100 ${55 - n * 20} 200 ${y}`;
  for (let x = 400; x <= 3200; x += 200) d += ` T${x} ${y}`;
  return `${d} V0 H0 Z`;
};

const rand = (min, max) => min + Math.random() * (max - min);

const makeBubbles = (count) =>
  Array.from({ length: count }, () => {
    const size = rand(4, 13);
    const duration = rand(28, 60);
    return {
      left: `${rand(0, 100)}%`,
      width: size,
      height: size,
      "--sway": `${rand(6, 18)}px`,
      animationDuration: `${duration}s`,
      animationDelay: `${-rand(0, duration)}s`,
    };
  });

/** Rising bubbles, animated by the browser's compositor (no per-frame JavaScript). */
function Bubbles() {
  const [bubbles] = useState(() => makeBubbles(isLowPowerDevice() ? 8 : 18));
  return bubbles.map((style, i) => <span key={i} className="ocean-bubble" style={style} />);
}

/** Fixed underwater backdrop behind the whole site. */
export default function OceanBackground() {
  const [lite] = useState(isLowPowerDevice);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden [contain:strict] [will-change:transform]">
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#F4FBFE_0%,#E3F4FB_30%,#D0EBF7_65%,#BFE2F2_100%)]" />
      {/* Water gets deeper towards the bottom of the page (a fixed tint on phones) */}
      <Parallax
        className={`absolute inset-0 bg-[linear-gradient(180deg,rgba(176,218,238,0)_0%,rgba(150,203,230,.55)_100%)] ${lite ? "opacity-25" : ""}`}
        opacity={[0, 0.55]}
      />
      <div className="absolute -top-[30vh] left-1/2 h-[80vh] w-[140vw] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(ellipse,rgba(255,255,255,.9),rgba(255,255,255,0)_65%)]" />

      {/* Light rays */}
      {rays.map(([left, width, delay]) => (
        <div
          key={left}
          className="ocean-ray absolute inset-y-0 origin-top bg-no-repeat"
          style={{
            left: `${left}%`,
            width: `${width}%`,
            animationDelay: `${delay}s`,
            backgroundImage: rayTexture,
            backgroundSize: "100% 100%",
          }}
        />
      ))}

      {/* Caustics */}
      <div
        className="ocean-caustic absolute -inset-[20%] opacity-[0.26]"
        style={{ backgroundImage: causticTexture, backgroundSize: "600px 600px" }}
      />
      {!lite && (
        <div
          className="ocean-caustic-2 absolute -inset-[20%] opacity-[0.16]"
          style={{ backgroundImage: causticTexture, backgroundSize: "820px 820px" }}
        />
      )}

      {/* Water surface */}
      <div className="absolute inset-x-0 top-0 h-[18vh] overflow-hidden opacity-70">
        {[0, 1].map((n) => (
          <svg
            key={n}
            viewBox="0 0 3200 160"
            preserveAspectRatio="none"
            className="ocean-surface absolute top-0 h-full w-[200%]"
            style={{
              animationDuration: `${26 + n * 14}s`,
              animationDirection: n ? "reverse" : "normal",
            }}
          >
            <path d={surfacePath(n)} fill="#FFFFFF" opacity={0.45 - n * 0.15} />
          </svg>
        ))}
      </div>

      {/* Drifting light bands */}
      {bands.map((band, i) => (
        <div
          key={i}
          className="ocean-band absolute left-0 h-[22vh] w-[200%]"
          style={{
            top: band.top,
            animationDuration: `${band.dur}s`,
            animationDelay: `${band.delay}s`,
            opacity: band.op,
          }}
        >
          <svg viewBox="0 0 3200 200" preserveAspectRatio="none" className="h-full w-full">
            <defs>
              <linearGradient id={`band${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
                <stop offset=".5" stopColor="#FFFFFF" stopOpacity=".55" />
                <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M0 100 C400 40 800 160 1200 100 S2000 40 2400 100 S2900 150 3200 100 V200 H0 Z"
              fill={`url(#band${i})`}
            />
          </svg>
        </div>
      ))}

      <Bubbles />
    </div>
  );
}
