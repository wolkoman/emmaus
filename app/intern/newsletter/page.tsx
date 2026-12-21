import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Links } from "@/app/(shared)/Links";
import { resolveUserFromServer } from "@/app/(shared)/UserHandler";
import {
  canEditNewsletter,
  canSendNewsletter,
} from "@/domain/newsletter/permissions";
import { InternPage } from "@/components/intern/InternLayout";
import { ContentLoading } from "@/components/intern/AppUI";
import { catalog } from "@/domain/newsletter/catalog";
import Manager from "./Manager";

export const metadata = { title: "Newsletter | Emmaus" };
type Params = { searchParams: Promise<{ ausgabe?: string }> };
export default function Page(props: Params) {
  return (
    <InternPage title="Newsletter" backHref={Links.Intern}>
      <Suspense fallback={<ContentLoading />}>
        <Content {...props} />
      </Suspense>
    </InternPage>
  );
}
async function Content({ searchParams }: Params) {
  const person = await resolveUserFromServer();
  if (!person) redirect(Links.LoginRedirect(Links.Newsletter));
  if (!canEditNewsletter(person)) redirect(Links.Intern);
  const data = await catalog();
  const { ausgabe } = await searchParams;
  return (
    <Manager
      initial={{
        ...data,
        canSend: canSendNewsletter(person),
        email: person.email || "",
      }}
      selected={
        data.issues.find((i) => i.monthly && i.title === ausgabe)?.source
      }
    />
  );
}
