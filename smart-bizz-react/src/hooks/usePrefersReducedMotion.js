import { useEffect, useState } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

export function useMediaQuery(query) {
  const [matches, setMatches] = useState(
    () => typeof window !== "undefined" && window.matchMedia(query).matches,
  );

  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [query]);

  return matches;
}

export const usePrefersReducedMotion = () => useMediaQuery(QUERY);

/** Phones, tablets and weak devices get lighter effects (see also `html.lite` in index.css). */
export function isLowPowerDevice() {
  if (typeof window === "undefined") return false;
  const nav = navigator;
  const small = window.matchMedia("(max-width: 768px), (pointer: coarse)").matches;
  const fewCores = (nav.hardwareConcurrency ?? 8) <= 4;
  const lowMemory = (nav.deviceMemory ?? 8) <= 4;
  return small || fewCores || lowMemory;
}
