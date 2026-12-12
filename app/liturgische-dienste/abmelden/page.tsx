import { PageHeading } from "@/components/intern/AppUI";
import { InternShell } from "@/components/intern/InternLayout";
import { roleToString } from "@/domain/service/Service";
import type { Metadata } from "next";
import { Suspense } from "react";
import {
  findSignOffDuty,
  SignOffParams,
} from "@/app/liturgische-dienste/abmelden/duty";
import { SignOffButton } from "@/app/liturgische-dienste/abmelden/SignOffButton";

export const metadata: Metadata = {
  title: "Vom Dienst abmelden | Emmaus",
  robots: { index: false },
};

const MESSAGES = {
  invalid: "Dieser Link ist ungültig.",
  cancelled: "Sie sind von diesem Dienst bereits abgemeldet.",
  past: "Dieser Dienst liegt in der Vergangenheit.",
};

async function SignOff(props: { searchParams: Promise<SignOffParams> }) {
  const { p, t, d } = await props.searchParams;
  const params = { p, t, d };
  const duty = await findSignOffDuty(params);

  if (duty.state !== "open") {
    return (
      <PageHeading
        title="Vom Dienst abmelden"
        description={MESSAGES[duty.state]}
      />
    );
  }

  const start = new Date(duty.event.start.dateTime);
  const tz = { timeZone: "Europe/Vienna" } as const;
  const when = `${start.toLocaleDateString("de-AT", { ...tz, weekday: "long", day: "numeric", month: "long" })}, ${start.toLocaleTimeString("de-AT", { ...tz, hour: "2-digit", minute: "2-digit" })}`;
  return (
    <>
      <PageHeading
        title="Vom Dienst abmelden"
        description="Bitte melden Sie sich rechtzeitig ab, damit wir eine Vertretung finden."
      />
      <div>
        <p className="font-semibold">{duty.event.summary}</p>
        <p className="text-black/60">
          {when} Uhr, {roleToString(duty.roster.position)}
        </p>
      </div>
      <SignOffButton params={params} />
    </>
  );
}

export default function SignOffPage(props: {
  searchParams: Promise<SignOffParams>;
}) {
  return (
    <InternShell>
      <main className="flex grow items-center justify-center px-6 pb-16">
        <div className="flex w-full max-w-sm flex-col gap-8">
          {/* searchParams are request data, which Cache Components only allow inside Suspense. */}
          <Suspense>
            <SignOff searchParams={props.searchParams} />
          </Suspense>
        </div>
      </main>
    </InternShell>
  );
}
