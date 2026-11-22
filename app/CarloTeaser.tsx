import { formatDay, LIVE_TEXT } from "@/app/carlo/i18n";
import { LIVESTREAM } from "@/app/carlo/livestream";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import Link from "next/link";
import { PiArrowRightBold } from "react-icons/pi";

/** Homepage banner right below the hero that thanks visitors and points to the recording on /carlo. */
export function CarloTeaser() {
  const text = LIVE_TEXT.de;
  return (
    <section
      aria-labelledby="carlo-teaser-heading"
      // 62rem is the content width of <Responsive> below (max-w-5xl minus its px-4).
      className="mx-auto mt-6 grid w-full max-w-[62rem] overflow-hidden rounded-xl border border-black/5 bg-white/70 shadow-sm backdrop-blur-sm md:grid-cols-[14rem_1fr]"
    >
      <Link
        href="/carlo"
        tabIndex={-1}
        aria-hidden
        className="relative h-40 md:h-auto"
      >
        <Image
          src="/carlo/carlo-acutis.jpg"
          alt=""
          fill
          sizes="(min-width: 768px) 14rem, 100vw"
          className="object-cover object-[50%_15%]"
        />
      </Link>

      <div className="flex flex-col items-start gap-2 p-5 lg:px-6">
        <div className="text-emmaus font-semibold">
          {formatDay(LIVESTREAM.start, "de")}
        </div>
        <h2
          id="carlo-teaser-heading"
          className="text-lg font-semibold text-balance"
        >
          <Link href="/carlo" className="hover:underline">
            {text.motto}
          </Link>
        </h2>
        <p className="text-base lg:text-lg">{text.thanksLead}</p>
        <Link href="/carlo" className="mt-1">
          <Button>
            {text.recording} <PiArrowRightBold />
          </Button>
        </Link>
      </div>
    </section>
  );
}
