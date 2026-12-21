import NewsletterPage from "./NewsletterPage";
export const metadata = { title: "Newsletter | Emmaus" };
export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ ausgabe?: string }>;
}) {
  return <NewsletterPage searchParams={searchParams} />;
}
