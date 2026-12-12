"use client";

import { signOffFromDuty } from "@/app/liturgische-dienste/abmelden/actions";
import { SignOffParams } from "@/app/liturgische-dienste/abmelden/duty";
import { FormMessage } from "@/components/intern/PasswordField";
import { Button } from "@/components/ui/button";
import { useState } from "react";

export function SignOffButton(props: { params: SignOffParams }) {
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">(
    "idle",
  );

  async function signOff() {
    setState("loading");
    await signOffFromDuty(props.params)
      .then(() => setState("done"))
      .catch(() => setState("error"));
  }

  if (state === "done") {
    return (
      <FormMessage ok>
        Sie sind abgemeldet. Danke, dass Sie Bescheid geben, wir kümmern uns um
        eine Vertretung.
      </FormMessage>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {state === "error" && (
        <FormMessage ok={false}>
          Das hat leider nicht geklappt. Bitte versuchen Sie es später erneut.
        </FormMessage>
      )}
      <Button
        className="h-10"
        loading={state === "loading"}
        disabled={state === "loading"}
        onClick={signOff}
      >
        Vom Dienst abmelden
      </Button>
    </div>
  );
}
