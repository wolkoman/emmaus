import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { withNewsletterAccess } from "@/domain/newsletter/access";
import { Links } from "@/app/(shared)/Links";
import { resolveUserFromServer } from "@/app/(shared)/UserHandler";
import {
  canEditNewsletter,
  canSendNewsletter,
} from "@/domain/newsletter/permissions";
import { InternPage } from "@/components/intern/InternLayout";
import { ContentLoading } from "@/components/intern/AppUI";
import { catalog } from "@/domain/newsletter/catalog";
import { issuePath, issueSlug } from "./paths";
import Manager from "./Manager";

type Params = {
  searchParams?: Promise<{ ausgabe?: string }>;
  params?: Promise<{ ausgabe: string }>;
};
export default function NewsletterPage(props: Params) {
  return (
    <InternPage title="Newsletter" backHref={Links.Intern}>
      <Suspense fallback={<ContentLoading />}>
        <Content {...props} />
      </Suspense>
    </InternPage>
  );
}
async function Content({ searchParams, params }: Params) {
  const slug = (await params)?.ausgabe;
  const path = slug
    ? Links.Newsletter + "/" + encodeURIComponent(slug)
    : Links.Newsletter;
  const session = await resolveUserFromServer();
  const person = session && (await withNewsletterAccess(session));
  if (!person) redirect(Links.LoginRedirect(path));
  if (!canEditNewsletter(person)) redirect(Links.Intern);
  const data = await catalog();
  const oldName = (await searchParams)?.ausgabe;
  const legacy = data.issues.find((i) => i.monthly && i.title === oldName);
  if (legacy) redirect(issuePath(legacy.source));
  const selected = slug
    ? data.issues.find((i) => issueSlug(i.source) === slug)
    : undefined;
  if (slug && !selected) notFound();
  return (
    <Manager
      initial={{
        ...data,
        canSend: canSendNewsletter(person),
        email: person.email || "",
      }}
      selected={selected?.source}
    />
  );
}
