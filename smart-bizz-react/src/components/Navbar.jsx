import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { ArrowRight, Menu, X } from "lucide-react";
import { navItems, site } from "../config/site";

const DESKTOP = "(min-width: 1280px)"; // Tailwind `xl`, where the full link bar appears
const EASE = [0.22, 1, 0.36, 1];

// The panel swings open like a door hinged on the right edge, then its rows flip in one by one.
const panelMotion = {
  closed: { rotateY: -88, opacity: 0.4, transition: { duration: 0.3, ease: [0.5, 0, 0.75, 0] } },
  open: {
    rotateY: 0,
    opacity: 1,
    transition: { duration: 0.6, ease: EASE, delayChildren: 0.15, staggerChildren: 0.05 },
  },
};
const rowMotion = {
  closed: { rotateX: -80, y: 18, opacity: 0 },
  open: { rotateX: 0, y: 0, opacity: 1, transition: { duration: 0.5, ease: EASE } },
};

function Brand({ onClick }) {
  return (
    <Link
      to="/"
      onClick={onClick}
      className="brand-3d flex min-w-0 items-center gap-3 rounded-full"
      aria-label={`${site.name} — home`}
    >
      <img src={site.logo} alt="" className="brand-3d-logo h-10 w-10 shrink-0 object-contain" />
      <span className="whitespace-nowrap font-serif text-lg font-semibold leading-none">
        Smart Bizz <span className="text-gold-dark max-[359px]:block">Research Hub</span>
      </span>
    </Link>
  );
}

/** Slide-in menu for phones and tablets. */
function MobileMenu({ onClose }) {
  const panelRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    const opener = document.activeElement;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });

    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab") return;
      // Keep keyboard focus inside the open menu.
      const items = panelRef.current?.querySelectorAll("a[href], button");
      if (!items?.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const inside = panelRef.current.contains(document.activeElement);
      if (e.shiftKey && (!inside || document.activeElement === first)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (!inside || document.activeElement === last)) {
        e.preventDefault();
        first.focus();
      }
    };
    // The menu is hidden on wide screens, so close it if the window grows.
    const wide = window.matchMedia(DESKTOP);
    const onWide = () => wide.matches && onClose();

    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
      document.body.style.overflow = "";
      opener?.focus?.({ preventScroll: true });
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[70] xl:hidden">
      <motion.div
        aria-hidden
        onClick={onClose}
        className="absolute inset-0 bg-white/50"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
      />
      <motion.div
        ref={panelRef}
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        className="absolute inset-y-0 right-0 flex w-full flex-col bg-paper shadow-2xl sm:max-w-sm"
        style={{ transformPerspective: 1400, transformOrigin: "100% 50%" }}
        variants={panelMotion}
        initial="closed"
        animate="open"
        exit="closed"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <Brand onClick={onClose} />
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 transition-colors hover:border-gold hover:text-gold-dark"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <nav aria-label="Mobile" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4">
          <ul className="space-y-1">
            {navItems.map((item) => (
              <motion.li
                key={item.id}
                variants={rowMotion}
                style={{ transformPerspective: 700, transformOrigin: "50% 0%" }}
              >
                <NavLink
                  to={item.path}
                  end
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex min-h-[3.25rem] items-center rounded-2xl px-4 font-serif text-2xl font-medium transition-colors ${
                      isActive ? "bg-blush text-gold-dark" : "text-white hover:bg-navy-950 active:bg-navy-950"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              </motion.li>
            ))}
          </ul>
        </nav>

        <div className="shrink-0 border-t border-white/10 px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Link
            to="/contact"
            onClick={onClose}
            className="btn-3d flex min-h-[3rem] items-center justify-center gap-2 rounded-full bg-gold-dark px-6 text-sm font-semibold text-paper"
          >
            Let's Collaborate
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </motion.div>
    </div>
  );
}

export default function Navbar() {
  const { scrollY } = useScroll();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useRef(() => setMenuOpen(false)).current;

  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 40));

  // Close the mobile menu whenever the page changes.
  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <>
      <motion.header
        initial={{ rotateX: -75, y: -30, opacity: 0 }}
        animate={{ rotateX: 0, y: 0, opacity: 1 }}
        transition={{ duration: 0.9, delay: 0.2, ease: EASE }}
        style={{ transformPerspective: 900, transformOrigin: "50% 0%" }}
        className="fixed inset-x-0 top-0 z-50 px-4 pt-4 sm:px-6"
      >
        <nav
          aria-label="Primary"
          className={`mx-auto flex max-w-7xl items-center justify-between gap-4 rounded-full border py-2 pl-4 pr-2 transition-[background-color,border-color,box-shadow] duration-300 ${
            scrolled
              ? "border-white/10 bg-paper shadow-[0_14px_40px_-22px_rgba(20,41,74,.45)]"
              : "border-white/[0.06] bg-paper/70"
          }`}
        >
          <Brand />

          <ul className="hidden items-center gap-1 xl:flex">
            {navItems.map((item) => (
              <li key={item.id}>
                <NavLink
                  to={item.path}
                  end
                  className={({ isActive }) =>
                    `relative flex h-11 items-center whitespace-nowrap rounded-full px-4 text-[0.9rem] font-semibold transition-colors ${
                      isActive ? "text-gold-dark" : "roll-3d text-white/80"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.span
                          layoutId="nav-pill"
                          className="absolute inset-0 rounded-full bg-blush"
                          transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        />
                      )}
                      {isActive ? (
                        <span className="relative">{item.label}</span>
                      ) : (
                        // Two faces of a block: hovering rolls the gold one to the front.
                        <span className="roll-3d-block">
                          <span className="roll-3d-front">{item.label}</span>
                          <span className="roll-3d-under text-gold-dark" aria-hidden>
                            {item.label}
                          </span>
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/contact"
              className="btn-3d hidden h-10 items-center whitespace-nowrap rounded-full bg-gold-dark px-6 text-[0.9rem] font-semibold text-paper md:inline-flex"
            >
              Let's Collaborate
            </Link>
            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-paper transition-colors hover:border-gold hover:text-gold-dark xl:hidden"
              aria-label="Open menu"
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen(true)}
            >
              <Menu className="h-5 w-5" aria-hidden />
            </button>
          </div>
        </nav>
      </motion.header>

      <AnimatePresence>{menuOpen && <MobileMenu key="menu" onClose={closeMenu} />}</AnimatePresence>
    </>
  );
}
