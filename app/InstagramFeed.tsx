import { Button } from "@/components/ui/button";
import { InstagramPost, latestPosts } from "@/domain/instagram/instagram-repo";
import { cacheLife } from "next/dist/server/use-cache/cache-life";
import { cacheTag } from "next/dist/server/use-cache/cache-tag";
import Link from "next/link";
import RelativeTime from "./RelativeTime";

async function fetchCachedInstagramPosts(): Promise<InstagramPost[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("instagram");
  // The homepage must not depend on this: no posts when the collection is
  // not there yet or PocketBase fails.
  return latestPosts(3).catch((error) => {
    console.error("Loading Instagram posts failed", error);
    return [];
  });
}

/** Our three newest Instagram posts, synced by /api/cron/instagram-sync. */
export async function InstagramFeed() {
  const posts = await fetchCachedInstagramPosts();
  if (posts.length === 0) return null;
  return (
    <>
      <div className="mt-32 mb-8 items-end justify-between lg:flex">
        <div className="text-3xl">
          Neues von unserem Instagram-Kanal. <br />
          <div className="font-bold">Schau vorbei!</div>
        </div>
        <Link href="/ig" target="_blank">
          <Button variant="link" className="-mx-4">
            Auf Instagram folgen
          </Button>
        </Link>
      </div>
      <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-6 overflow-x-scroll py-4 lg:mx-0 lg:grid lg:grid-cols-3 lg:overflow-x-visible">
        {posts.map((post) => (
          <div
            key={post.id}
            className="w-full shrink-0 snap-mandatory snap-center px-4 lg:block lg:px-0"
          >
            <a
              href={post.permalink}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-black/5 bg-white/70 shadow-sm backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="relative aspect-square w-full overflow-hidden">
                <div
                  className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
                  style={{ backgroundImage: `url(${post.imageUrl})` }}
                ></div>
              </div>
              <div className="flex grow flex-col items-start gap-2 p-5">
                <div className="line-clamp-3 max-w-full opacity-90">
                  {post.caption}
                </div>
                <div className="text-sm text-gray-500">
                  <RelativeTime date={new Date(post.posted)} />
                </div>
              </div>
            </a>
          </div>
        ))}
      </div>
    </>
  );
}
