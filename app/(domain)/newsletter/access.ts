import { pb } from "@/util/pocketbase";
import {
  CpPersonCompetences as C,
  type CpPerson,
} from "@/util/cockpit.generated";

// A login token can predate a grant or revocation. Keep the session identity
// and other roles intact, but always resolve newsletter delivery from PocketBase.
export async function withNewsletterAccess(
  person: CpPerson,
): Promise<CpPerson | undefined> {
  if (!person._id) return;
  const client = await pb();
  const { items } = await client.collection("persons").getList(1, 2, {
    filter: client.filter(
      'cockpit_id = {:id} || (cockpit_id = "" && id = {:id})',
      { id: person._id },
    ),
    fields: "active,competences",
    skipTotal: true,
  });
  const [current] = items;
  if (items.length !== 1 || !current.active) return;
  const competences = new Set(person.competences);
  if (current.competences?.includes(C.NewsletterSend))
    competences.add(C.NewsletterSend);
  else competences.delete(C.NewsletterSend);
  return { ...person, competences: [...competences] };
}
