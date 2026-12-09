"use client";

import { ReactNode, useEffect, useState } from "react";
import { createPortal } from "react-dom";

/** Where AppShell's header takes the page title (see AppPageTitle). */
export const PAGE_TITLE_SLOT = "app-page-title";

/** Separator and title after the app name in AppShell's header. */
export function AppHeaderTitle(props: { children: ReactNode }) {
  return (
    <>
      <span className="hidden shrink-0 text-black/30 sm:inline">/</span>
      <span className="min-w-0 truncate font-medium">{props.children}</span>
    </>
  );
}

/**
 * The current page's title, shown in the header of the AppShell around it,
 * so it stays visible while the page scrolls. For pages under a layout that
 * renders the shell (Resourcen, Redaktion, Postfach); a page that renders
 * its own AppShell passes `pageTitle` instead.
 */
export function AppPageTitle(props: { children: ReactNode }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => setSlot(document.getElementById(PAGE_TITLE_SLOT)), []);
  return (
    slot &&
    createPortal(<AppHeaderTitle>{props.children}</AppHeaderTitle>, slot)
  );
}
