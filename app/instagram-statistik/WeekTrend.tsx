"use client";

import { AppCard } from "@/components/intern/AppUI";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface TrendDay {
  label: string;
  reach: number | null;
  views: number | null;
  total_interactions: number | null;
}

const METRICS = [
  { key: "reach", title: "Reichweite" },
  { key: "views", title: "Aufrufe" },
  { key: "total_interactions", title: "Interaktionen" },
] as const;

/** One chart per metric: their scales differ too much to share an axis. */
export function WeekTrend(props: { days: TrendDay[] }) {
  return (
    <div className="grid gap-3 lg:grid-cols-3">
      {METRICS.map((metric) => (
        <AppCard key={metric.key} className="p-4">
          <div className="mb-2 text-sm text-black/60">
            {metric.title} pro Tag
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart
              data={props.days}
              margin={{ top: 8, right: 8, bottom: 0, left: -16 }}
            >
              <CartesianGrid vertical={false} stroke="#e5e5e5" />
              <XAxis
                dataKey="label"
                interval={0}
                padding={{ left: 12, right: 12 }}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#737373", fontSize: 11 }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
                width={48}
                tick={{ fill: "#737373", fontSize: 12 }}
              />
              <Tooltip
                formatter={(value) => [
                  Number(value).toLocaleString("de-AT"),
                  metric.title,
                ]}
                contentStyle={{
                  border: "1px solid #e5e5e5",
                  borderRadius: 6,
                  fontSize: 13,
                }}
              />
              <Line
                type="linear"
                dataKey={metric.key}
                stroke="var(--color-emmaus)"
                strokeWidth={2}
                dot={{ r: 4, strokeWidth: 2, fill: "white" }}
                activeDot={{ r: 5 }}
                connectNulls={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </AppCard>
      ))}
    </div>
  );
}
