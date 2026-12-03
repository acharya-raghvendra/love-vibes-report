import { useEffect, useRef } from "react";
import { useRouterState } from "@tanstack/react-router";

// AiSensy WhatsApp chat widget (number 918700251793), same widgets as talktoguruji.com,
// numerology and career: "aabwwb" = Hindi text, "aabwv4" = English text.
// Only on marketing pages. Never on the input form, preview, success, admin or affiliate pages.
const HINDI_WIDGET = "aabwwb";
const ENGLISH_WIDGET = "aabwv4";
const PAGES = new Set(["/", "/contact", "/privacy", "/refund", "/terms"]);
const WIDGET_SELECTOR = "script#aisensy-wa-widget, script#df-script, #df-btn-cont, style#df-style";

type WidgetWindow = Window & {
  gtag?: (...args: unknown[]) => void;
  fbq?: (...args: unknown[]) => void;
};

export function getAiSensyWidgetId(pathname: string): string | null {
  const path = pathname.toLowerCase().replace(/\/+$/, "") || "/";
  if (path === "/hi" || path.startsWith("/hi/")) {
    const rest = path.slice(3) || "/";
    return PAGES.has(rest) ? HINDI_WIDGET : null;
  }
  return PAGES.has(path) ? ENGLISH_WIDGET : null;
}

function removeWidget() {
  document.querySelectorAll(WIDGET_SELECTOR).forEach((el) => el.remove());
}

export function AiSensyWidget() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const currentPath = useRef(pathname);
  currentPath.current = pathname;
  const widgetId = getAiSensyWidgetId(pathname);

  useEffect(() => {
    removeWidget();
    if (!widgetId) {
      // The vendor script can finish loading after we navigate away; keep excluded pages clean.
      const observer = new MutationObserver(() => {
        if (document.querySelector(WIDGET_SELECTOR)) removeWidget();
      });
      observer.observe(document.body, { childList: true });
      return () => observer.disconnect();
    }
    const script = document.createElement("script");
    script.type = "text/javascript";
    script.src = "https://d3mkw6s8thqya7.cloudfront.net/integration-plugin.js";
    script.id = "aisensy-wa-widget";
    script.setAttribute("widget-id", widgetId);
    document.body.appendChild(script);
    return removeWidget;
  }, [widgetId]);

  // Count "Start chat" clicks in GA4 and Meta.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      if (!event.target.closest('#df-btn-cont [data-df-action="link"]')) return;
      const w = window as WidgetWindow;
      try { w.gtag?.("event", "whatsapp_click", { page_path: currentPath.current }); } catch { /* never block the chat */ }
      try { w.fbq?.("track", "Contact"); } catch { /* never block the chat */ }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
