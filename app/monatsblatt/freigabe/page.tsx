import { InternPage } from "@/components/intern/InternLayout";
import Review from "./Review";

export const metadata = {
  title: "Monatsblatt freigeben | Emmaus",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default function Page() {
  return (
    <InternPage title="Monatsblatt" backHref="/">
      <Review />
    </InternPage>
  );
}
