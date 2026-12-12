"use server";

import { cancelDuty } from "@/domain/liturgy/liturgy-cancel";
import {
  findSignOffDuty,
  SignOffParams,
} from "@/app/liturgische-dienste/abmelden/duty";

export async function signOffFromDuty(params: SignOffParams) {
  const duty = await findSignOffDuty(params);
  if (duty.state === "cancelled") return;
  if (duty.state !== "open") throw Error("Not allowed");
  await cancelDuty(duty.roster, duty.liturgyEvent, duty.person.name);
}
