import { resolveUserFromServer } from "@/app/(shared)/UserHandler";
import { ShareCoverDialog } from "@/app/resourcen/components/ShareCoverDialog";
import { GalleryView } from "@/app/resourcen/components/GalleryView";
import { Links } from "@/app/(shared)/Links";
import { AppShell } from "@/components/intern/AppShell";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getSharedGallery, SharedGallery, sharePreview } from "./sharedGallery";

type SharedProps = { params: Promise<{ shareId: string }> };

/** For browsers; link-preview bots get `preview/route.ts` instead. */
export async function generateMetadata(props: SharedProps): Promise<Metadata> {
  const gallery = await getSharedGallery((await props.params).shareId);
  // Only people with the link should find the photos, not search engines.
  const robots = { index: false, follow: false };
  if (!gallery) return { title: "Geteilte Fotos | Emmaus", robots };

  const { title, description, image } = sharePreview(gallery);
  return {
    title: `${title} | Emmaus`,
    description,
    robots,
    openGraph: { title, description, images: image },
  };
}

export default async function SharedResourcePage(props: SharedProps) {
  const { shareId } = await props.params;
  const gallery = await getSharedGallery(shareId);
  if (!gallery) notFound();

  return (
    // Opened by people without an account: no sidebar, logo leads home.
    <AppShell
      title="Geteilte Fotos"
      backHref={Links.Hauptseite}
      actions={
        <Suspense>
          <MemberActions shareId={shareId} gallery={gallery} />
        </Suspense>
      }
    >
      <GalleryView
        folderPromise={Promise.resolve(gallery.folder)}
        filesPromise={Promise.resolve(gallery.files)}
        showInfo={true}
        expiration={gallery.expiration}
      />
    </AppShell>
  );
}

/** Only for logged-in members; visitors with the link just see the photos. */
async function MemberActions(props: {
  shareId: string;
  gallery: SharedGallery;
}) {
  if (!(await resolveUserFromServer())) return null;
  return (
    <ShareCoverDialog
      shareId={props.shareId}
      files={props.gallery.files}
      cover={props.gallery.cover}
    />
  );
}
