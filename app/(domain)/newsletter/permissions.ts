import {
  CpPersonCompetences as C,
  type CpPerson,
} from "@/util/cockpit.generated";

export function canSendNewsletter(person: CpPerson) {
  return person.competences.includes(C.NewsletterSend);
}

export function canEditNewsletter(person: CpPerson) {
  return (
    canSendNewsletter(person) || person.competences.includes(C.WeeklyEditor)
  );
}
