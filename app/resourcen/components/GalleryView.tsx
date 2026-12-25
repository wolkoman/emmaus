import { FileInfo, Folder } from "@/app/(shared)/ResourceAPI";
import { AppPageTitle } from "@/components/intern/AppPageTitle";
import React, { Suspense } from "react";
import { BaseGallery } from "./BaseGallery";
import { RenameFolderDialog } from "./RenameFolderDialog";
import { ShareableGallery } from "./ShareableGallery";

interface GalleryViewProps {
  folderPromise: Promise<Folder>;
  filesPromise: Promise<FileInfo[]>;
  createShareables?: boolean;
  showInfo?: boolean;
  editable?: boolean;
  expiration?: string;
}

export function GalleryView({
  folderPromise,
  filesPromise,
  createShareables = false,
  showInfo = false,
  editable = false,
  expiration,
}: GalleryViewProps) {
  return (
    <div className="mx-auto flex max-w-7xl flex-col px-1 py-3 sm:px-4 sm:py-5">
      <AppPageTitle>
        <span className="flex min-w-0 items-center gap-2">
          <Suspense fallback={<Shadow>Kirchenevent 2025</Shadow>}>
            {folderPromise.then((folder) => (
              <>
                <span className="truncate">{folder.name}</span>
                {editable && <RenameFolderDialog folder={folder} />}
              </>
            ))}
          </Suspense>
        </span>
      </AppPageTitle>

      {createShareables ? (
        <Suspense fallback={<GallerySkeleton />}>
          <ShareableGallery
            folderPromise={folderPromise}
            filesPromise={filesPromise}
            showInfo={showInfo}
          />
        </Suspense>
      ) : (
        <Suspense fallback={<GallerySkeleton />}>
          {Promise.all([folderPromise, filesPromise]).then(
            ([folder, files]) => (
              <BaseGallery
                folder={folder}
                files={files}
                showInfo={showInfo}
                expiration={expiration}
              />
            ),
          )}
        </Suspense>
      )}
    </div>
  );
}

function Shadow(props: { children: React.ReactNode }) {
  return (
    <span className="inline-block animate-pulse rounded-md bg-black/10 text-black/0">
      {props.children}
    </span>
  );
}

function GallerySkeleton() {
  return (
    <div className="mt-8 grid grid-cols-2 gap-1 lg:grid-cols-4">
      {Array.from({ length: 12 }).map((_, i) => (
        <div key={i} className="h-[180px] animate-pulse bg-black/5" />
      ))}
    </div>
  );
}
