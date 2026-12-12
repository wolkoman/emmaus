"use client";
import { getLiturgyCalendarUrl } from "@/app/liturgische-dienste/(liturgy-roster-store)/calendar";
import { isLiturgyUser } from "@/app/liturgische-dienste/(liturgy-roster-store)/permission-util";
import { AppCard } from "@/components/intern/AppUI";
import { Button } from "@/components/ui/button";
import { useUserStore } from "@/store/UserStore";
import { useEffect, useState } from "react";
import { PiCalendarPlusBold, PiCheckBold, PiCopyBold } from "react-icons/pi";

/** Personal calendar feed of one's own duties, for one's own calendar app. */
export function CalendarSubscription() {
  const person = useUserStore((state) => state.person);
  const servant = isLiturgyUser(person);
  const [url, setUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (servant) getLiturgyCalendarUrl().then(setUrl, () => setUrl(null));
  }, [servant]);

  if (!servant || !url) return null;

  async function copy() {
    await navigator.clipboard.writeText(url!);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <AppCard className="flex flex-wrap items-center justify-between gap-4 p-4">
      <div>
        <p className="font-semibold">Kalender abonnieren</p>
        <p className="text-sm text-black/60">
          Ihre Dienste im eigenen Kalender, mit Link zum Abmelden.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          nativeButton={false}
          render={<a href={url.replace(/^https:/, "webcal:")} />}
        >
          <PiCalendarPlusBold />
          Abonnieren
        </Button>
        <Button variant="outline" onClick={copy}>
          {copied ? <PiCheckBold /> : <PiCopyBold />}
          {copied ? "Kopiert" : "Adresse kopieren"}
        </Button>
      </div>
    </AppCard>
  );
}
