"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { unsubscribe } from "./actions";

export default function Unsubscribe() {
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  function update() {
    start(async () => {
      const key = window.location.hash.slice(1);
      try {
        if (!(await unsubscribe(key))) {
          setMessage(
            "Bitte öffnen Sie den persönlichen Link aus Ihrem Newsletter.",
          );
          return;
        }
        setDone(true);
        window.history.replaceState(null, "", window.location.pathname);
      } catch {
        setMessage(
          "Änderung gerade nicht möglich. Bitte versuchen Sie es erneut.",
        );
      }
    });
  }
  return (
    <main className="mx-auto max-w-lg px-5 py-20">
      <h1 className="mb-4 text-3xl font-semibold">Newsletter abmelden</h1>
      <p className="mb-6">Pfarre Emmaus am Wienerberg</p>
      {done ? (
        <p role="status">Sie sind vom Newsletter abgemeldet.</p>
      ) : (
        <>
          <p className="mb-4">Möchten Sie den Newsletter abbestellen?</p>
          <Button disabled={pending} onClick={update}>
            Jetzt abmelden
          </Button>

          <p role="status">{message}</p>
        </>
      )}
    </main>
  );
}
