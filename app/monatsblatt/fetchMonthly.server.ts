import {
  fetchMonthlyByName,
  fetchCurrentPublishedMonthly,
  type PublishedMonthly,
} from "@/domain/monthly/monthly-repo";
import { cacheLife, cacheTag } from "next/cache";
import { resolveUserFromServer } from "@/app/(shared)/UserHandler";
import { CpPersonCompetences } from "@/util/cockpit.generated";
export type PrintProps = {
  params: Promise<{ name: string }>;
  searchParams: Promise<{ v?: string }>;
};

// The render worker has no login. Each random read-only key is valid for one
// saved revision and rotates when the issue is approved or edited.
export async function fetchMonthlyForPrint(props: PrintProps) {
  const [{ name }, { v }] = await Promise.all([
    props.params,
    props.searchParams,
  ]);
  const record = await fetchMonthlyByName(decodeURIComponent(name));
  if (!record) return;
  if (v !== undefined) {
    if (!v || v !== record.draftVersion) return;
  } else if (
    !(await resolveUserFromServer())?.competences.includes(
      CpPersonCompetences.WeeklyEditor,
    )
  )
    return;
  return { data: record.data, approved: !!record.approvedAt };
}

// Secondary surfaces can cache briefly. The public Monatsblatt page itself
// reads the last completed publication directly on every request.
export async function fetchPublishedMonthly(): Promise<
  PublishedMonthly | undefined
> {
  "use cache";
  cacheTag("monthly");
  cacheLife({ stale: 0, revalidate: 30, expire: 60 });
  return await fetchCurrentPublishedMonthly();
}
