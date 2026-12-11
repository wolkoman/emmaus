import { Links } from "@/app/(shared)/Links";
import { resolveUserFromServer } from "@/app/(shared)/UserHandler";
import {
  listAccountDays,
  listLatestPostInsights,
  listStoriesSince,
  MediaPreview,
  mediaPreviews,
} from "@/domain/instagram/instagram-repo";
import {
  AppTable,
  AppTableHeader,
  AppTableRow,
} from "@/components/intern/AppTable";
import {
  AppCard,
  ContentLoading,
  SectionHeading,
} from "@/components/intern/AppUI";
import { InternPage } from "@/components/intern/InternLayout";
import { ReachDot, ReachDots } from "./ReachDots";
import { TrendDay, WeekTrend } from "./WeekTrend";
import { CpPersonCompetences } from "@/util/cockpit.generated";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ReactNode, Suspense } from "react";

export const metadata: Metadata = {
  title: "Instagram | Emmaus",
};

export default function InstagramStatistikPage() {
  return (
    <InternPage
      title="Instagram"
      description="Zahlen von @pfarreemmaus, täglich aus Instagram übernommen."
      backHref={Links.Intern}
    >
      <Suspense fallback={<ContentLoading />}>
        <Summary />
      </Suspense>
    </InternPage>
  );
}

const DAY = 24 * 60 * 60 * 1000;
/** Posts are snapshotted up to this age, see insights.ts. */
const DOT_DAYS = 60;

const parseTime = (iso: string) => new Date(iso.replace(" ", "T")).getTime();

const number = (value: number) => value.toLocaleString("de-AT");

const dateTime = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Date(iso.replace(" ", "T")).toLocaleString("de-AT", {
    timeZone: "Europe/Vienna",
    ...options,
  });

const shortDate = (iso: string) =>
  dateTime(iso, { day: "2-digit", month: "2-digit" });

const PRODUCT_TYPES: Record<string, string> = {
  REELS: "Reel",
  FEED: "Beitrag",
};

const DAY_COLUMNS = "grid grid-cols-[1fr_6rem_6rem_6rem_6rem] gap-3";
const POST_COLUMNS = "grid grid-cols-[4rem_5rem_1fr_1fr_1fr_1fr_1fr_1fr] gap-3";
const STORY_COLUMNS = "grid grid-cols-[1fr_6rem_6rem_6rem_6rem] gap-3";

async function Summary() {
  const person = await resolveUserFromServer();
  if (!person) redirect(Links.LoginRedirect(Links.InstagramStatistik));
  if (
    !person.admin &&
    !person.competences.includes(CpPersonCompetences.Instagram)
  ) {
    notFound();
  }

  const now = Date.now();
  const [days, posts, storiesInWindow, previews] = await Promise.all([
    listAccountDays(14),
    listLatestPostInsights(),
    listStoriesSince(new Date(now - DOT_DAYS * DAY)),
    mediaPreviews().catch(() => new Map<string, MediaPreview>()),
  ]);
  const stories = storiesInWindow.filter(
    (story) => parseTime(story.posted) >= now - 7 * DAY,
  );
  const dots: ReachDot[] = [
    ...posts.map((post) => ({
      time: parseTime(post.posted),
      reach: post.reach,
      permalink: post.permalink,
      ...previews.get(post.ig_id),
      type:
        post.product_type === "REELS" ? ("REELS" as const) : ("FEED" as const),
    })),
    ...storiesInWindow.map((story) => ({
      time: parseTime(story.posted),
      reach: story.reach,
      permalink: story.permalink,
      ...previews.get(story.ig_id),
      type: "STORY" as const,
    })),
  ];
  const byDay = new Map(days.map((day) => [day.day, day]));
  const week = lastSevenDays().map((day) => ({ day, stored: byDay.get(day) }));
  const sum = (key: "reach" | "views" | "total_interactions") =>
    week.reduce((total, { stored }) => total + (stored?.[key] ?? 0), 0);
  const trend: TrendDay[] = week.map(({ day, stored }) => ({
    label: dateTime(`${day}T12:00:00Z`, { day: "2-digit", month: "2-digit" }),
    reach: stored?.reach ?? null,
    views: stored?.views ?? null,
    total_interactions: stored?.total_interactions ?? null,
  }));
  const followers = days.find((day) => day.followers > 0)?.followers;

  if (days.length === 0 && posts.length === 0) {
    return (
      <AppCard className="p-5 text-black/60">
        Noch keine Zahlen gespeichert.
      </AppCard>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Figure label="Follower" value={followers} />
        <Figure label="Reichweite, 7 Tage" value={sum("reach")} />
        <Figure label="Aufrufe, 7 Tage" value={sum("views")} />
        <Figure
          label="Interaktionen, 7 Tage"
          value={sum("total_interactions")}
        />
      </div>

      <section>
        <SectionHeading
          title="Verlauf, 7 Tage"
          description="Tage ohne gespeicherte Zahlen bleiben leer."
        />
        <WeekTrend days={trend} />
      </section>

      {dots.length > 0 && (
        <section>
          <SectionHeading
            title={`Reichweite pro Beitrag, ${DOT_DAYS} Tage`}
            description="Beiträge und Reels mit ihrer bisherigen Reichweite, jüngere wachsen noch. Stories mit der Reichweite vor dem Ablaufen."
          />
          <ReachDots dots={dots} days={DOT_DAYS} />
        </section>
      )}

      <section>
        <SectionHeading
          title="Tage"
          description="Reichweite ist die Zahl der erreichten Konten an diesem Tag."
        />
        <AppTable>
          <AppTableHeader className={DAY_COLUMNS}>
            <div>Tag</div>
            <Right>Follower</Right>
            <Right>Reichweite</Right>
            <Right>Aufrufe</Right>
            <Right>Interaktionen</Right>
          </AppTableHeader>
          {days.map((day) => (
            <AppTableRow key={day.day} className={DAY_COLUMNS}>
              <div>
                {dateTime(`${day.day}T12:00:00Z`, {
                  weekday: "short",
                  day: "2-digit",
                  month: "2-digit",
                })}
              </div>
              <Right>{day.followers > 0 ? number(day.followers) : ""}</Right>
              <Right>{number(day.reach)}</Right>
              <Right>{number(day.views)}</Right>
              <Right>{number(day.total_interactions)}</Right>
            </AppTableRow>
          ))}
        </AppTable>
      </section>

      {posts.length > 0 && (
        <section>
          <SectionHeading
            title="Beiträge"
            description={`Gesamtzahlen der Beiträge der letzten 60 Tage, Stand ${shortDate(`${posts[0].day}T12:00:00Z`)}`}
          />
          <AppTable className="overflow-x-auto">
            <div className="min-w-2xl">
              <AppTableHeader className={POST_COLUMNS}>
                <div>Datum</div>
                <div>Art</div>
                <Right>Reichweite</Right>
                <Right>Aufrufe</Right>
                <Right>Likes</Right>
                <Right>Kommentare</Right>
                <Right>Gespeichert</Right>
                <Right>Geteilt</Right>
              </AppTableHeader>
              {posts.map((post) => (
                <AppTableRow key={post.ig_id} className={POST_COLUMNS}>
                  <a
                    href={post.permalink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emmaus hover:underline"
                  >
                    {shortDate(post.posted)}
                  </a>
                  <div>
                    {PRODUCT_TYPES[post.product_type] ?? post.product_type}
                  </div>
                  <Right>{number(post.reach)}</Right>
                  <Right>{number(post.views)}</Right>
                  <Right>{number(post.likes)}</Right>
                  <Right>{number(post.comments)}</Right>
                  <Right>{number(post.saved)}</Right>
                  <Right>{number(post.shares)}</Right>
                </AppTableRow>
              ))}
            </div>
          </AppTable>
        </section>
      )}

      {stories.length > 0 && (
        <section>
          <SectionHeading
            title="Stories"
            description="Stories der letzten 7 Tage, mit den letzten Zahlen vor dem Ablaufen."
          />
          <AppTable>
            <AppTableHeader className={STORY_COLUMNS}>
              <div>Veröffentlicht</div>
              <Right>Reichweite</Right>
              <Right>Aufrufe</Right>
              <Right>Interaktionen</Right>
              <Right>Antworten</Right>
            </AppTableHeader>
            {stories.map((story) => (
              <AppTableRow key={story.ig_id} className={STORY_COLUMNS}>
                <div>
                  {dateTime(story.posted, {
                    weekday: "short",
                    day: "2-digit",
                    month: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
                <Right>{number(story.reach)}</Right>
                <Right>{number(story.views)}</Right>
                <Right>{number(story.total_interactions)}</Right>
                <Right>{number(story.replies)}</Right>
              </AppTableRow>
            ))}
          </AppTable>
        </section>
      )}
    </div>
  );
}

/** The seven Vienna days up to yesterday, oldest first. */
function lastSevenDays() {
  const today = new Date().toLocaleDateString("sv-SE", {
    timeZone: "Europe/Vienna",
  });
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${today}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() - 7 + index);
    return date.toISOString().slice(0, 10);
  });
}

function Figure(props: { label: string; value: number | undefined }) {
  return (
    <AppCard className="p-4">
      <div className="text-sm text-black/60">{props.label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">
        {props.value === undefined ? "keine" : number(props.value)}
      </div>
    </AppCard>
  );
}

function Right(props: { children: ReactNode }) {
  return <div className="text-right tabular-nums">{props.children}</div>;
}
