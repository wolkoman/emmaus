import NewsletterPage from "../NewsletterPage";
export const metadata = { title: "Newsletterausgabe | Emmaus" };
export default function Page({
  params,
}: {
  params: Promise<{ ausgabe: string }>;
}) {
  return <NewsletterPage params={params} />;
}
