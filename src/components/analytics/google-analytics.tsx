"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import {
  hasUnpersistedDenial,
  hasAnalyticsConsent,
  onConsentChange,
} from "@/lib/analytics/consent";
import { initGtag, disableGtag, pageview } from "@/lib/analytics/gtag";

export function GoogleAnalytics() {
  const pathname = usePathname();
  const hadConsentRef = useRef<boolean>(false);

  useEffect(() => {
    function syncConsent() {
      const wasGranted = hadConsentRef.current;
      hadConsentRef.current = hasAnalyticsConsent();
      if (hadConsentRef.current) {
        initGtag();
        // usePathname excludes the campaign query. Only the sanitizer may
        // forward its allowlisted values. Deduplication stays path-based.
        if (pathname) pageview(pathname + window.location.search);
        return;
      }

      disableGtag();
      // A reload clears an active runtime, but would revive a stale grant
      // if the browser refused both writing and removing the preference.
      if (wasGranted && !hasUnpersistedDenial()) window.location.reload();
    }

    syncConsent();
    return onConsentChange(syncConsent);
  }, [pathname]);

  return null;
}
