"use client";
import { useCallback, useEffect, useRef } from "react";
import Script from "next/script";
type Turnstile = { render(container: HTMLElement, options: { sitekey: string; action: string; theme: string }): string; remove(id: string): void; reset(id: string): void };
const api = () => (window as Window & { turnstile?: Turnstile }).turnstile;
export function FeedbackChallenge({ resetKey }: { resetKey?: unknown }) {
  const sitekey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const container = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const render = useCallback(() => {
    if (container.current && sitekey && widget.current === null && api()) widget.current = api()!.render(container.current, { sitekey, action: "feedback", theme: document.documentElement.classList.contains("dark") ? "dark" : "light" });
  }, [sitekey]);
  useEffect(() => () => { if (widget.current !== null) { api()?.remove(widget.current); widget.current = null; } }, []);
  useEffect(() => { if (widget.current !== null) api()?.reset(widget.current); }, [resetKey]);
  if (process.env.NODE_ENV !== "production") return null;
  if (!sitekey) return <p role="alert">Feedback is temporarily unavailable.</p>;
  return <><Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onReady={render} /><div ref={container} /></>;
}
