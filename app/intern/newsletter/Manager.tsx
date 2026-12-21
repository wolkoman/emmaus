"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Links } from "@/app/(shared)/Links";
import { issuePath } from "./paths";
import { useEffect, useState, useTransition } from "react";
import {
  AppCard,
  AppSegmented,
  PageHeading,
  SectionHeading,
} from "@/components/intern/AppUI";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import type { Issue } from "@/domain/newsletter/catalog";
import ContentEditor from "./ContentEditor";
import { createDraft, change, inspect, overview, sendBatch } from "./actions";

type Data = Awaited<ReturnType<typeof overview>>;
type Detail = Awaited<ReturnType<typeof inspect>>;
const labels = {
  draft: "Entwurf",
  running: "Im Versand",
  done: "Abgeschlossen",
};
const outcomes = {
  waiting: "Ausstehend",
  sending: "In Arbeit",
  accepted: "SMTP angenommen",
  failed: "Fehlgeschlagen",
  unknown: "Unklar",
  skipped: "Übersprungen",
};
function date(value: string) {
  return new Date(value).toLocaleString("de-AT", {
    timeZone: "Europe/Vienna",
    dateStyle: "medium",
    timeStyle: "short",
  });
}
export default function Manager({
  initial,
  selected,
}: {
  initial: Data;
  selected?: string;
}) {
  const [data, setData] = useState(initial);
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  const [name, setName] = useState<string>();
  const [dirty, setDirty] = useState(false);
  const issue = data.issues.find((i) => i.source === selected);
  function refresh(notice = "") {
    start(async () => {
      try {
        setData(await overview());
        setMessage(notice);
      } catch {
        setMessage("Aktualisierung fehlgeschlagen. Bitte Seite neu laden.");
      }
    });
  }
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageHeading
          title={issue?.title || "Newsletter"}
          description={data.active + " aktive Abos"}
        />
        <div className="flex gap-2">
          {!issue && name === undefined && (
            <Button onClick={() => setName("")}>Neue Ausgabe</Button>
          )}
          {issue && (
            <Button
              disabled={pending}
              variant="outline"
              onClick={() => {
                if (
                  !dirty ||
                  window.confirm("Ungespeicherte Änderungen verwerfen?")
                )
                  router.push(Links.Newsletter);
              }}
            >
              Alle Ausgaben
            </Button>
          )}
          <Button
            variant="outline"
            loading={pending}
            onClick={() => {
              if (
                !dirty ||
                window.confirm("Ungespeicherte Änderungen verwerfen?")
              )
                refresh();
            }}
          >
            Aktualisieren
          </Button>
        </div>
      </div>
      {!data.canSend ? (
        <AppCard className="p-4 text-sm">
          Sie können Entwürfe bearbeiten und Vorschauen prüfen. Für Testmails
          und den Versand benötigen Sie die Versandberechtigung.
        </AppCard>
      ) : (
        !data.enabled && (
          <AppCard className="p-4 text-sm">
            Sie haben die Versandberechtigung. Der Versand ist derzeit für alle
            gesperrt, auch für Testmails.
          </AppCard>
        )
      )}
      {name !== undefined && (
        <AppCard className="p-5">
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim() || pending) return;
              start(async () => {
                try {
                  const id = await createDraft(name);
                  setName(undefined);
                  router.push(issuePath(id));
                } catch {
                  setMessage(
                    "Anlegen nicht bestätigt. Bitte zuerst die Übersicht aktualisieren.",
                  );
                }
              });
            }}
          >
            <label className="grow">
              Interner Titel
              <Input
                autoFocus
                required
                maxLength={120}
                placeholder="z. B. Ostern 2027"
                value={name}
                disabled={pending}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <Button type="submit" disabled={!name.trim() || pending}>
              Entwurf anlegen
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => setName(undefined)}
            >
              Abbrechen
            </Button>
          </form>
        </AppCard>
      )}
      {message && <p role="status">{message}</p>}
      {issue ? (
        <Editor
          key={issue.source + issue.revision + issue.state + issue.finished}
          {...{ issue, data, refresh, pending, setDirty }}
        />
      ) : (
        [false, true].map((monthly) => (
          <div key={String(monthly)}>
            <SectionHeading
              title={monthly ? "Monatsblatt" : "Themenausgaben"}
            />
            <AppCard className="divide-y">
              {data.issues
                .filter((i) => i.monthly === monthly)
                .map((i) => (
                  <Link
                    href={issuePath(i.source)}
                    prefetch={false}
                    key={i.source}
                    className="flex w-full flex-wrap items-center justify-between gap-2 px-5 py-4 text-left hover:bg-neutral-50"
                  >
                    <span>
                      <strong>{i.title}</strong>
                      <span className="block text-sm text-neutral-600">
                        {i.subject}
                      </span>
                    </span>
                    <span className="text-sm">
                      {i.legacy ? "Bereits versendet" : labels[i.state]}{" "}
                      {i.finished ? date(i.finished) : "· " + i.count + " Abos"}{" "}
                      ›
                    </span>
                  </Link>
                ))}
              {!data.issues.some((i) => i.monthly === monthly) && (
                <p className="p-4">Noch keine Ausgaben.</p>
              )}
            </AppCard>
          </div>
        ))
      )}
    </>
  );
}
function Editor({
  issue,
  data,
  refresh,
  pending,
  setDirty,
}: {
  issue: Issue;
  data: Data;
  refresh: (message?: string) => void;
  pending: boolean;
  setDirty: (value: boolean) => void;
}) {
  const [title, setTitle] = useState(issue.title);
  const [original, setOriginal] = useState<string>();
  const [edited, setEdited] = useState<string>();
  const content = edited ?? original;
  const [subject, setSubject] = useState(issue.subject);
  const [preview, setPreview] = useState(issue.preview);
  const [to, setTo] = useState(data.email);
  const [mobile, setMobile] = useState(false);
  const [detail, setDetail] = useState<Detail>();
  const [notice, setNotice] = useState("");
  const [loading, start] = useTransition();
  const [error, setError] = useState(false);
  const [confirmSend, setConfirmSend] = useState(false);
  const busy = loading || pending;
  const sendDisabled =
    !data.canSend ||
    !data.enabled ||
    busy ||
    !issue.published ||
    !issue.count ||
    !detail?.fingerprint;
  const editable = issue.state === "draft";
  const dirty =
    subject !== issue.subject ||
    preview !== issue.preview ||
    title !== issue.title ||
    content !== original;
  useEffect(() => {
    setDirty(dirty);
    if (!dirty) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, setDirty]);
  useEffect(() => {
    if (issue.legacy) return;
    let current = true;
    setDetail(undefined);
    setError(false);
    const timer = setTimeout(
      () =>
        inspect(issue.source, preview, edited)
          .then((d) => {
            if (current) {
              setDetail(d);
              if (edited === undefined) setOriginal(d.content);
            }
          })
          .catch(() => {
            if (current) setError(true);
          }),
      250,
    );
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [issue.source, issue.legacy, preview, edited]);
  async function send(id: string) {
    let processed = 0;
    for (;;) {
      setNotice(
        "Versand läuft. Bitte lassen Sie diese Seite geöffnet. Bearbeitet: " +
          processed,
      );
      const batch = await sendBatch(id);
      processed += batch.processed;
      if (!batch.more) break;
    }
    refresh("Versandstatus aktualisiert.");
  }
  function run(action: Parameters<typeof change>[3]) {
    setNotice("");
    start(async () => {
      try {
        const result = await change(
          issue.source,
          issue.revision,
          { title, subject, preview, content },
          action,
        );
        if (typeof result === "string") setNotice(result);
        else if (result) await send(result.id);
        else if (action.op === "test")
          setNotice("Testmail vom Mailserver angenommen.");
        else refresh("Entwurf gespeichert.");
      } catch {
        setNotice(
          "Bitte den Versandstatus vor einem neuen Versuch aktualisieren.",
        );
      }
    });
  }
  if (issue.legacy)
    return (
      <AppCard className="p-5">
        Bereits am {date(issue.finished)} über den bisherigen Verteiler
        versendet. Für diese Ausgabe gibt es keine Statistik.
      </AppCard>
    );
  return (
    <>
      {editable ? (
        <AppCard className="grid gap-4 p-5">
          {issue.monthly ? (
            <p className="text-sm">
              Änderungen betreffen nur diese Mail. Beim Speichern wird der
              Inhalt vom Monatsblatt getrennt.
            </p>
          ) : (
            <label>
              Interner Titel
              <Input
                value={title}
                disabled={busy}
                maxLength={120}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
          )}
          <label>
            Betreff
            <Input
              disabled={busy}
              maxLength={160}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </label>
          <label>
            Vorschautext
            <Input
              disabled={busy}
              maxLength={250}
              value={preview}
              onChange={(e) => setPreview(e.target.value)}
            />
          </label>
          {content !== undefined && (
            <ContentEditor
              {...{ subject, preview, content }}
              disabled={busy}
              onChange={setEdited}
            />
          )}
          {detail?.error && <p role="alert">{detail.error}</p>}
          {notice && <p role="status">{notice}</p>}
          <div>
            <Button
              disabled={busy || !detail?.fingerprint}
              variant="outline"
              onClick={() => run({ op: "save" })}
            >
              Entwurf speichern
            </Button>
          </div>
        </AppCard>
      ) : (
        <AppCard className="p-5">
          <SectionHeading
            title={issue.subject}
            description={
              issue.finished
                ? labels[issue.state] + " · " + date(issue.finished) + " (Wien)"
                : labels[issue.state]
            }
          />
          {data.canSend && issue.state === "running" && (
            <Button
              disabled={busy || !data.enabled}
              onClick={() => {
                if (
                  window.confirm(
                    "Den Versand dieser Ausgabe für die noch offenen Adressen fortsetzen?",
                  )
                ) {
                  start(async () => {
                    try {
                      await send(issue.id);
                    } catch {
                      setNotice("Bitte Versandstatus aktualisieren.");
                    }
                  });
                }
              }}
            >
              Versand fortsetzen
            </Button>
          )}
          <dl className="my-4 flex flex-wrap gap-6">
            {Object.entries(outcomes).map(([key, title]) => (
              <div key={key}>
                <dt className="text-sm">{title}</dt>
                <dd className="text-xl font-semibold">
                  {data.totals.find(
                    (t) => t.campaign === issue.id && t.state === key,
                  )?.total ?? 0}
                </dd>
              </div>
            ))}
            <div>
              <dt className="text-sm">Abmeldungen</dt>
              <dd className="text-xl font-semibold">{issue.optouts}</dd>
            </div>
          </dl>
          <SectionHeading
            title="Linkaufrufe"
            description="Gesamtzahl inklusive Mehrfachaufrufen und möglichen automatischen Prüfungen. Keine Öffnungsmessung."
          />
          {detail?.links.map((l) => (
            <div
              className="flex justify-between gap-3 border-t py-2 text-sm"
              key={l.url}
            >
              <span className="break-all">{l.url}</span>
              <strong>{l.clicks}</strong>
            </div>
          ))}
        </AppCard>
      )}
      {!editable && notice && <p role="status">{notice}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionHeading title="Vorschau" />
        <AppSegmented
          label="Vorschaugröße"
          value={mobile ? "mobile" : "desktop"}
          onChange={(v) => setMobile(v === "mobile")}
          options={[
            { value: "desktop", label: "Desktop" },
            { value: "mobile", label: "Mobil" },
          ]}
        />
      </div>
      {error ? (
        <p role="alert">Vorschau konnte nicht geladen werden.</p>
      ) : detail?.error ? null : detail ? (
        <iframe
          title="Newsletter-Vorschau"
          sandbox=""
          referrerPolicy="no-referrer"
          srcDoc={detail.html
            .replace(/<a\s/gi, '<a tabindex="-1" ')
            .replace(
              /<head>/i,
              "<head><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; img-src https: data:\"><style>a{pointer-events:none}</style>",
            )}
          className="mx-auto h-[65vh] w-full rounded-md border"
          style={{ maxWidth: mobile ? 375 : undefined }}
        />
      ) : (
        <p>Vorschau wird geladen …</p>
      )}
      {editable && data.canSend && (
        <AppCard className="grid gap-4 p-5">
          <SectionHeading title="Versand" />
          <div className="flex flex-wrap items-end gap-3">
            <label className="grow">
              Testadresse
              <Input
                type="email"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </label>
            <Button
              variant="outline"
              disabled={!data.enabled || busy || !detail?.fingerprint || !to}
              onClick={() => {
                if (window.confirm("Testmail an " + to + " senden?"))
                  run({ op: "test", to });
              }}
            >
              Testmail senden
            </Button>
          </div>
          {!issue.published && (
            <p>Diese Ausgabe ist noch nicht veröffentlicht.</p>
          )}
          <Button disabled={sendDisabled} onClick={() => setConfirmSend(true)}>
            Jetzt versenden ({issue.count})
          </Button>
          <AlertDialog open={confirmSend} onOpenChange={setConfirmSend}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Newsletter jetzt versenden?</AlertDialogTitle>
                <AlertDialogDescription className="break-words">
                  „{subject.trim()}“ wird an {issue.count} aktive{" "}
                  {issue.count === 1 ? "Adresse" : "Adressen"} gesendet. Nach
                  dem Start lässt sich die Ausgabe nicht mehr bearbeiten. Bitte
                  lassen Sie die Seite bis zum Abschluss geöffnet.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Abbrechen</AlertDialogCancel>
                <AlertDialogAction
                  disabled={sendDisabled}
                  onClick={() => {
                    if (sendDisabled || !detail) return;
                    setConfirmSend(false);
                    run({
                      op: "send",
                      count: issue.count,
                      fingerprint: detail.fingerprint,
                    });
                  }}
                >
                  Versand bestätigen
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </AppCard>
      )}
    </>
  );
}
