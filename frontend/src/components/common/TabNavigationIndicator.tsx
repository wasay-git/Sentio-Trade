"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const SPINNER_FAVICON =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="12" fill="none" stroke="#334155" stroke-width="3.5"/>
      <path d="M16 4 A 12 12 0 0 1 28 16" fill="none" stroke="#6366f1" stroke-width="3.5" stroke-linecap="round">
        <animateTransform attributeName="transform" type="rotate" from="0 16 16" to="360 16 16" dur="0.7s" repeatCount="indefinite"/>
      </path>
    </svg>`
  );

export function TabNavigationIndicator() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const defaultIconHref = useRef<string | null>(null);

  // Helper to get or create the icon link element
  const getIconElement = () => {
    let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    return link;
  };

  const startSpinner = () => {
    try {
      const link = getIconElement();
      if (!defaultIconHref.current && link.href && !link.href.startsWith("data:")) {
        defaultIconHref.current = link.href;
      }
      link.type = "image/svg+xml";
      link.href = SPINNER_FAVICON;
    } catch {
      // Ignore if document is unavailable
    }
  };

  const stopSpinner = () => {
    try {
      const link = getIconElement();
      const original = defaultIconHref.current || "/icon.png";
      link.type = "image/png";
      link.href = original;
    } catch {
      // Ignore
    }
  };

  // When pathname or search params change, route navigation finished: restore original icon
  useEffect(() => {
    const timer = setTimeout(() => {
      stopSpinner();
    }, 200);

    return () => clearTimeout(timer);
  }, [pathname, searchParams]);

  // Intercept all internal anchor clicks and beforeunload
  useEffect(() => {
    // Record original favicon on mount
    const initialLink = document.querySelector("link[rel~='icon']") as HTMLLinkElement | null;
    if (initialLink && initialLink.href && !initialLink.href.startsWith("data:")) {
      defaultIconHref.current = initialLink.href;
    } else {
      defaultIconHref.current = "/icon.png";
    }

    const handleClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement)?.closest("a");
      if (!target) return;

      const href = target.getAttribute("href");
      const targetAttr = target.getAttribute("target");

      // Only handle internal links without new tab
      if (
        href &&
        !href.startsWith("#") &&
        !href.startsWith("mailto:") &&
        !href.startsWith("tel:") &&
        (!targetAttr || targetAttr === "_self")
      ) {
        // If it's a relative URL or same origin URL
        if (href.startsWith("/") || href.startsWith(window.location.origin)) {
          // Check if navigating to a different path
          const currentUrl = window.location.pathname + window.location.search;
          if (href !== currentUrl) {
            startSpinner();
          }
        }
      }
    };

    const handleBeforeUnload = () => {
      startSpinner();
    };

    document.addEventListener("click", handleClick, { capture: true });
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      document.removeEventListener("click", handleClick, { capture: true });
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  return null;
}
