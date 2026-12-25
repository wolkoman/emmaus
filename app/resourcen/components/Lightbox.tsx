"use client";

import { apiUrl, FileInfo } from "@/app/(shared)/ResourceAPI";
import { ChevronLeft, ChevronRight, ExternalLink, X } from "lucide-react";
import {
  animate,
  motion,
  PanInfo,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";

interface LightboxProps {
  files: FileInfo[];
  initialIndex: number;
  onClose: () => void;
}

const SLIDE_SPRING = { type: "spring", duration: 0.45, bounce: 0 } as const;

/**
 * Full-screen photo viewer. The photos sit side by side on a track that slides
 * to `position`, an unbounded step count from the opened photo, so going from
 * the last photo to the first keeps sliding in the same direction.
 */
export function Lightbox({ files, initialIndex, onClose }: LightboxProps) {
  const [position, setPosition] = useState(0);
  // File indexes whose full resolution has loaded (or failed for good).
  const [settled, setSettled] = useState<ReadonlySet<number>>(new Set());
  const overlayRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const reducedMotion = useReducedMotion();
  const zoomed = usePinchZoomed();

  const hasMultiple = files.length > 1;
  const indexAt = (p: number) =>
    (((initialIndex + p) % files.length) + files.length) % files.length;
  const index = indexAt(position);
  const file = files[index];

  const step = useCallback(
    (delta: number) => {
      if (hasMultiple) setPosition((p) => p + delta);
    },
    [hasMultiple],
  );

  const slideToPosition = useCallback(() => {
    const target = -position * (overlayRef.current?.clientWidth ?? 0);
    if (reducedMotion) x.set(target);
    else animate(x, target, SLIDE_SPRING);
  }, [position, reducedMotion, x]);

  useEffect(slideToPosition, [slideToPosition]);

  useEffect(() => {
    const onResize = () => {
      x.stop();
      x.set(-position * (overlayRef.current?.clientWidth ?? 0));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [position, x]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, step]);

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    overlayRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus({ preventScroll: true });
    };
  }, []);

  const handleDragEnd = (_: unknown, { offset, velocity }: PanInfo) => {
    if (Math.abs(offset.x) > 80 || Math.abs(velocity.x) > 400) {
      step((velocity.x || offset.x) < 0 ? 1 : -1);
    } else {
      slideToPosition();
    }
  };

  return (
    <motion.div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label="Fotoansicht"
      tabIndex={-1}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 overflow-hidden bg-black/95 outline-none select-none"
    >
      <motion.div
        style={{ x }}
        drag={hasMultiple && !zoomed ? "x" : false}
        dragMomentum={false}
        onDragEnd={handleDragEnd}
        onTap={(e) => {
          if (e.target instanceof HTMLImageElement) {
            // Pressing stops a running slide; let it finish.
            slideToPosition();
          } else {
            onClose();
          }
        }}
        tabIndex={-1}
        // Overrides Motion's own touch-action, which would block pinch zoom.
        className={`absolute inset-0 outline-none ${
          zoomed ? "touch-auto!" : "[touch-action:pan-y_pinch-zoom]!"
        }`}
      >
        {/* Two to each side, so fast clicking doesn't slide past gaps. */}
        {(hasMultiple ? [-2, -1, 0, 1, 2] : [0]).map((offset) => {
          const slidePosition = position + offset;
          const fileIndex = indexAt(slidePosition);
          return (
            <div
              key={slidePosition}
              aria-hidden={offset !== 0}
              className="absolute inset-y-0 flex w-full items-center justify-center"
              style={{ left: `${slidePosition * 100}%` }}
            >
              <LightboxPhoto
                file={files[fileIndex]}
                isCurrent={offset === 0}
                isSettled={settled.has(fileIndex)}
                // Neighbours wait, so they don't slow down the visible photo.
                loadFull={
                  offset === 0 ||
                  settled.has(fileIndex) ||
                  (Math.abs(offset) === 1 && settled.has(index))
                }
                onSettled={() =>
                  setSettled((prev) => new Set(prev).add(fileIndex))
                }
              />
            </div>
          );
        })}
      </motion.div>

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-4">
        <span className="text-sm text-white/70" aria-live="polite">
          {index + 1} / {files.length}
        </span>
        <div className="pointer-events-auto flex items-center gap-1">
          <a
            href={`${apiUrl}/${file.fullUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-10 w-10 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Original öffnen"
          >
            <ExternalLink className="h-5 w-5" />
          </a>
          <button
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Schließen"
          >
            <X className="h-6 w-6" />
          </button>
        </div>
      </div>

      {hasMultiple && (
        <>
          <button
            onClick={() => step(-1)}
            className="absolute top-1/2 left-2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-black/30 text-white/90 transition-colors hover:bg-black/60 hover:text-white lg:left-6"
            aria-label="Vorheriges Foto"
          >
            <ChevronLeft className="h-8 w-8" />
          </button>
          <button
            onClick={() => step(1)}
            className="absolute top-1/2 right-2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-black/30 text-white/90 transition-colors hover:bg-black/60 hover:text-white lg:right-6"
            aria-label="Nächstes Foto"
          >
            <ChevronRight className="h-8 w-8" />
          </button>
        </>
      )}
    </motion.div>
  );
}

/** The thumbnail at full size, with the full resolution fading in on top. */
function LightboxPhoto(props: {
  file: FileInfo;
  isCurrent: boolean;
  isSettled: boolean;
  loadFull: boolean;
  onSettled: () => void;
}) {
  const { file } = props;
  const [size, setSize] = useState(
    file.width && file.height
      ? { width: file.width, height: file.height, known: true }
      : { width: 3, height: 2, known: false },
  );
  const [fullVisible, setFullVisible] = useState(props.isSettled);
  const ratio = size.width / size.height;

  return (
    <div
      className="relative overflow-hidden"
      style={{
        aspectRatio: ratio,
        width: `min(92vw, ${88 * ratio}dvh${size.known ? `, ${size.width}px` : ""})`,
      }}
    >
      <img
        src={`${apiUrl}/${file.thumbUrl}`}
        alt=""
        draggable={false}
        onLoad={({ currentTarget: img }) => {
          // Only the proportions: the thumbnail's own size says nothing.
          if (!size.known) {
            setSize({
              width: img.naturalWidth,
              height: img.naturalHeight,
              known: false,
            });
          }
        }}
        className="absolute inset-0 h-full w-full object-contain"
      />
      {props.loadFull && (
        <img
          src={`${apiUrl}/${file.fullUrl}`}
          alt={file.filename}
          draggable={false}
          onLoad={({ currentTarget: img }) => {
            setSize({
              width: img.naturalWidth,
              height: img.naturalHeight,
              known: true,
            });
            setFullVisible(true);
            props.onSettled();
          }}
          onError={props.onSettled}
          className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-300 ${
            fullVisible ? "opacity-100" : "opacity-0"
          }`}
        />
      )}
      {props.isCurrent && !props.isSettled && (
        // Delayed, so photos that are there at once don't flash a bar.
        <motion.div
          role="progressbar"
          aria-label="Foto wird geladen"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.3 }}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 overflow-hidden bg-white/20"
        >
          <motion.div
            className="h-full w-1/4 bg-white/80"
            animate={{ x: ["-100%", "400%"] }}
            transition={{ duration: 1.4, ease: "easeInOut", repeat: Infinity }}
          />
        </motion.div>
      )}
    </div>
  );
}

/** While the page is pinch-zoomed, a finger pans the photo, not the track. */
function usePinchZoomed() {
  const [zoomed, setZoomed] = useState(false);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => setZoomed(viewport.scale > 1.01);
    update();
    viewport.addEventListener("resize", update);
    return () => viewport.removeEventListener("resize", update);
  }, []);
  return zoomed;
}
