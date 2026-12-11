"use client";

import { AppCard } from "@/components/intern/AppUI";
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface ReachDot {
  /** Epoch milliseconds of publishing. */
  time: number;
  reach: number;
  type: "FEED" | "REELS" | "STORY";
  permalink: string;
  caption?: string;
  imageUrl?: string;
}

/** Validated categorical slots 1-3 (dataviz palette), plus a shape each. */
const TYPES = [
  { type: "FEED", label: "Beitrag", color: "#257de0", shape: "circle" },
  { type: "REELS", label: "Reel", color: "#f47230", shape: "square" },
  { type: "STORY", label: "Story", color: "#00b894", shape: "triangle" },
] as const;

const DAY = 24 * 60 * 60 * 1000;

const date = (time: number) =>
  new Date(time).toLocaleDateString("de-AT", {
    timeZone: "Europe/Vienna",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

const month = (time: number) =>
  new Date(time).toLocaleDateString("de-AT", {
    timeZone: "UTC",
    month: "short",
    year: "2-digit",
  });

/** 1-3-10 steps covering every value, for the log scale. */
function logTicks(values: number[]) {
  const steps = [1, 3];
  const ticks: number[] = [];
  const max = Math.max(10, ...values);
  const min = Math.min(max, ...values);
  for (let power = 1; ; power *= 10) {
    for (const step of steps) {
      const tick = step * power;
      if (tick * 3 > min || ticks.length > 0) ticks.push(tick);
      if (tick >= max) return ticks;
    }
  }
}

/** The first day of every month after start, as UTC midnight. */
function monthStarts(start: number, end: number) {
  const ticks: number[] = [];
  const cursor = new Date(start);
  cursor.setUTCDate(1);
  cursor.setUTCHours(0, 0, 0, 0);
  cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  while (cursor.getTime() <= end) {
    ticks.push(cursor.getTime());
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  return ticks;
}

export function ReachDots(props: { dots: ReachDot[]; days: number }) {
  const end = Date.now();
  const start = end - props.days * DAY;
  const ticks = monthStarts(start, end);
  // A log scale has no 0; items without reach are left out.
  const dots = props.dots.filter((dot) => dot.reach > 0);
  const yTicks = logTicks(dots.map((dot) => dot.reach));
  const types = TYPES.filter((type) =>
    dots.some((dot) => dot.type === type.type),
  );

  return (
    <AppCard className="p-4">
      <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-black/70">
        {types.map((type) => (
          <span key={type.type} className="flex items-center gap-1.5">
            <svg width="10" height="10" aria-hidden>
              {type.shape === "circle" && (
                <circle cx="5" cy="5" r="4.5" fill={type.color} />
              )}
              {type.shape === "square" && (
                <rect width="9" height="9" x="0.5" y="0.5" fill={type.color} />
              )}
              {type.shape === "triangle" && (
                <polygon points="5,0.5 9.5,9.5 0.5,9.5" fill={type.color} />
              )}
            </svg>
            {type.label}
          </span>
        ))}
      </div>
      <ResponsiveContainer width="100%" height={280}>
        <ScatterChart margin={{ top: 8, right: 16, bottom: 0, left: -8 }}>
          <CartesianGrid vertical={false} stroke="#e5e5e5" />
          <XAxis
            type="number"
            dataKey="time"
            domain={[start, end]}
            ticks={ticks}
            tickFormatter={month}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#737373", fontSize: 12 }}
          />
          <YAxis
            type="number"
            dataKey="reach"
            scale="log"
            domain={[yTicks[0], yTicks[yTicks.length - 1]]}
            ticks={yTicks}
            tickFormatter={(value: number) => value.toLocaleString("de-AT")}
            tickLine={false}
            axisLine={false}
            width={56}
            tick={{ fill: "#737373", fontSize: 12 }}
          />
          <Tooltip
            cursor={false}
            content={({ active, payload }) => {
              const dot = payload?.[0]?.payload as ReachDot | undefined;
              if (!active || !dot) return null;
              const type = TYPES.find((t) => t.type === dot.type);
              return (
                <div className="w-60 rounded-md border border-neutral-200 bg-white p-2 text-sm shadow-sm">
                  {dot.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={dot.imageUrl}
                      alt=""
                      className="mb-2 aspect-square w-full rounded object-cover"
                    />
                  )}
                  <div className="text-black/60">
                    {type?.label}, {date(dot.time)}
                  </div>
                  <div className="font-medium">
                    Reichweite {dot.reach.toLocaleString("de-AT")}
                  </div>
                  {dot.caption && (
                    <p className="mt-1 line-clamp-3 text-black/70">
                      {dot.caption}
                    </p>
                  )}
                </div>
              );
            }}
          />
          {types.map((type) => (
            <Scatter
              key={type.type}
              name={type.label}
              data={dots.filter((dot) => dot.type === type.type)}
              shape={(point: { cx?: number; cy?: number }) => (
                <Marker
                  shape={type.shape}
                  color={type.color}
                  x={point.cx ?? 0}
                  y={point.cy ?? 0}
                />
              )}
              isAnimationActive={false}
            />
          ))}
        </ScatterChart>
      </ResponsiveContainer>
    </AppCard>
  );
}

/** 10px marker with a white ring, so overlapping dots stay apart. */
function Marker(props: {
  shape: (typeof TYPES)[number]["shape"];
  color: string;
  x: number;
  y: number;
}) {
  const ring = { fill: props.color, stroke: "white", strokeWidth: 1.5 };
  const { x, y } = props;
  if (props.shape === "square") {
    return <rect x={x - 5} y={y - 5} width={10} height={10} {...ring} />;
  }
  if (props.shape === "triangle") {
    return (
      <polygon
        points={`${x},${y - 6} ${x + 6},${y + 5} ${x - 6},${y + 5}`}
        {...ring}
      />
    );
  }
  return <circle cx={x} cy={y} r={5} {...ring} />;
}
