import { withNewsletterAccess } from "@/domain/newsletter/access";
import { Links } from "@/app/(shared)/Links";
import { resolveUserFromServer } from "@/app/(shared)/UserHandler";
import { Loading } from "@/components/Loading";
import { AppHeaderLink } from "@/components/intern/AppShell";
import {
  APP_CARD_LINK,
  AppCard,
  PageHeading,
  SectionHeading,
} from "@/components/intern/AppUI";
import { InternPage } from "@/components/intern/InternLayout";
import { cn } from "@/util/utils";
import { formatDate } from "@/app/(shared)/Localization";
import { MonthlyData } from "@/app/monatsblatt/editor/store";
import { fetchPublishedMonthly } from "@/app/monatsblatt/fetchMonthly.server";
import {
  LETTER_PORTRAIT,
  LETTER_TITLE,
  sanitizeLetterHtml,
} from "@/app/monatsblatt/letter";
import { internAreas } from "@/components/nav/intern-areas";
import { DynamicPiIcon } from "@/components/nav/NavigationItem";
import { CpPerson } from "@/util/cockpit.generated";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PiArrowRight, PiGlobe, PiHandWaving } from "react-icons/pi";

export const metadata: Metadata = {
  title: "Mein Bereich | Emmaus",
};

export default function MeinBereichPage() {
  return (
    <InternPage
      title="Mein Bereich"
      backHref={Links.Hauptseite}
      actions={
        <>
          <AppHeaderLink href={Links.Hauptseite} icon={<PiGlobe />}>
            Zur Website
          </AppHeaderLink>
          <AppHeaderLink href={Links.Logout} icon={<PiHandWaving />}>
            Abmelden
          </AppHeaderLink>
        </>
      }
    >
      <Suspense fallback={<Loading />}>
        <InternHome />
      </Suspense>
    </InternPage>
  );
}

async function InternHome() {
  const session = await resolveUserFromServer();
  const person = session && (await withNewsletterAccess(session));
  if (!person) redirect(Links.LoginRedirect(Links.Intern));

  const name = firstName(person);
  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        title={`Grüß Gott${name ? `, ${name}` : ""}!`}
        description="Schön, dass Sie da sind. Wohin möchten Sie heute?"
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {internAreas(person).map((area) => (
          <Link
            key={area.href}
            href={area.href}
            className={cn(
              APP_CARD_LINK,
              "group focus-visible:ring-emmaus flex items-start gap-4 p-5 focus-visible:ring-2 focus-visible:outline-none",
            )}
          >
            <div className="bg-emmaus/10 text-emmaus grid size-11 shrink-0 place-items-center rounded-full">
              <DynamicPiIcon name={area.icon} className="text-2xl" />
            </div>
            <div className="flex grow flex-col">
              <div className="flex items-center justify-between gap-2 font-semibold">
                {area.title}
                <PiArrowRight className="text-emmaus opacity-0 transition group-hover:opacity-100" />
              </div>
              <div className="text-sm text-gray-600">{area.slogan}</div>
            </div>
          </Link>
        ))}
      </div>

      <Suspense fallback={null}>
        <PastorLetter />
      </Suspense>
    </div>
  );
}

/** The letter of the current published Monatsblatt; nothing without one. */
async function PastorLetter() {
  const issue = await fetchPublishedMonthly();
  const letter = (issue?.data as MonthlyData | undefined)?.letter;
  if (!issue || !letter?.text.trim()) return null;

  return (
    <section>
      <SectionHeading
        title={LETTER_TITLE}
        description={`Aus dem Monatsblatt ${formatDate(`${issue.month}-01`, { month: "long", year: "numeric" })}`}
      />
      <AppCard className="flex flex-col gap-4 p-5 sm:flex-row sm:gap-6 sm:p-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={LETTER_PORTRAIT}
          alt=""
          className="size-14 shrink-0 rounded-full object-cover sm:size-20"
        />
        <div className="flex max-w-prose flex-col gap-4">
          <div
            className="[&_p+p]:mt-3"
            dangerouslySetInnerHTML={{
              __html: sanitizeLetterHtml(letter.text),
            }}
          />
          <Link
            href={Links.Monatsblatt}
            className="text-emmaus inline-flex items-center gap-1 self-start text-sm font-semibold hover:underline"
          >
            Zum Monatsblatt <PiArrowRight />
          </Link>
        </div>
      </AppCard>
    </section>
  );
}

/** Admins log in with their email, which isn't a name worth greeting. */
function firstName(person: CpPerson): string | undefined {
  if (!person.name || person.name.includes("@")) return undefined;
  return person.name.trim().split(/\s+/)[0];
}
