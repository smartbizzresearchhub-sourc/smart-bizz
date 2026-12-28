import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { site } from "./config/site";
import { isLowPowerDevice } from "./hooks/usePrefersReducedMotion";
import "./index.css";

document.documentElement.classList.toggle("lite", isLowPowerDevice());

// Use the logo as the browser-tab icon.
document.getElementById("favicon")?.setAttribute("href", site.logo);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);

// Firebase (analytics) is not needed to show the page, so load it once the browser is idle.
const loadFirebase = () =>
  import("./firebase").catch((err) => console.warn("[Smart Bizz] Firebase failed to load:", err));
window.addEventListener("load", () => {
  if ("requestIdleCallback" in window) requestIdleCallback(loadFirebase, { timeout: 4000 });
  else setTimeout(loadFirebase, 2000);
});
