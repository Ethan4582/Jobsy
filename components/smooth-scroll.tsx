"use client";
import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

export function SmoothScroll() {
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lenis: Lenis | undefined;
    const updateLock = () => {
      if (document.querySelector('[role="dialog"]')) lenis?.stop(); else lenis?.start();
    };
    const configure = () => {
      lenis?.destroy(); lenis = undefined;
      if (!preference.matches) lenis = new Lenis({ autoRaf: true, smoothWheel: true, syncTouch: false, allowNestedScroll: "smooth",
        prevent: node => Boolean(node.closest('[role="dialog"], [data-slot="sheet-content"], [data-slot="select-popup"]')) });
      updateLock();
    };
    const observer = new MutationObserver(updateLock);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["role", "data-open"] });
    configure(); preference.addEventListener("change", configure);
    return () => { observer.disconnect(); preference.removeEventListener("change", configure); lenis?.destroy(); };
  }, []);
  return null;
}
