"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type ChartDatum = {
  date: string;
  commits: number;
};

type ActivityChartProps = {
  data: ChartDatum[];
};

const formatDay = (value: string) =>
  new Date(value).toLocaleDateString("en-US", {
    weekday: "short",
  });

export default function ActivityChart({ data }: ActivityChartProps) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" />
          <XAxis
            dataKey="date"
            tickFormatter={formatDay}
            stroke="var(--muted)"
            tickLine={false}
            axisLine={false}
            fontSize={12}
          />
          <YAxis
            stroke="var(--muted)"
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            fontSize={12}
            width={24}
          />
          <Tooltip
            cursor={{ fill: "var(--accent-soft)" }}
            contentStyle={{
              background: "var(--bg-elevated)",
              border: "1px solid var(--border)",
              borderRadius: "12px",
              boxShadow: "var(--shadow)",
            }}
            labelStyle={{ color: "var(--muted)" }}
            formatter={(value) => [`${value}`, "Commits"]}
            labelFormatter={(label) =>
              new Date(label).toLocaleDateString("en-US", {
                weekday: "long",
                month: "short",
                day: "numeric",
              })
            }
          />
          <Bar
            dataKey="commits"
            fill="var(--chart-1)"
            radius={[8, 8, 8, 8]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
