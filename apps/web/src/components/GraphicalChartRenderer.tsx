import type { ChartSpecV1 } from '@plotlume/contracts';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { chartAnimationActive } from './chartPresentation';

const palette = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
  'var(--chart-6)',
  'var(--chart-7)',
  'var(--chart-8)',
];

function colorAt(index: number): string {
  return palette[index % palette.length] ?? 'var(--chart-1)';
}

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <strong>{String(label ?? payload[0]?.payload?.name ?? '')}</strong>
      {payload.map((item: any) => (
        <span key={String(item.dataKey ?? item.name)}>
          <i style={{ background: String(item.color ?? item.fill) }} />
          {item.name}: {String(item.value)}
        </span>
      ))}
    </div>
  );
}

function Axes({ spec }: { spec: Extract<ChartSpecV1, { xKey: string }> }) {
  return (
    <>
      <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="3 3" />
      <XAxis
        dataKey={spec.xKey}
        axisLine={{ stroke: 'var(--chart-axis)' }}
        tickLine={false}
        tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
        minTickGap={24}
      />
      <YAxis
        axisLine={false}
        tickLine={false}
        tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
        width={38}
        domain={[spec.axis?.y?.min ?? 'auto', spec.axis?.y?.max ?? 'auto']}
      />
      <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'var(--border-strong)' }} />
      {spec.legend?.show ? (
        <Legend verticalAlign={spec.legend.position === 'top' ? 'top' : 'bottom'} />
      ) : null}
    </>
  );
}

export default function GraphicalChartRenderer({ spec }: { spec: ChartSpecV1 }) {
  const data = spec.data as Array<Record<string, string | number | null>>;
  const common = { width: '100%', height: '100%' } as const;

  if (spec.type === 'line') {
    return (
      <ResponsiveContainer {...common}>
        <LineChart data={data} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
          <Axes spec={spec} />
          {spec.series.map((series, index) => (
            <Line
              key={series.key}
              type="monotone"
              dataKey={series.key}
              name={series.label}
              stroke={series.color ?? colorAt(index)}
              strokeWidth={2}
              dot={{ r: 3, strokeWidth: 2, fill: 'var(--card)' }}
              activeDot={{ r: 4 }}
              isAnimationActive={chartAnimationActive}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    );
  }

  if (spec.type === 'area') {
    return (
      <ResponsiveContainer {...common}>
        <AreaChart data={data} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
          <defs>
            {spec.series.map((series, index) => (
              <linearGradient
                key={series.key}
                id={`area-${series.key}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={series.color ?? colorAt(index)} stopOpacity={0.22} />
                <stop offset="100%" stopColor={series.color ?? colorAt(index)} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <Axes spec={spec} />
          {spec.series.map((series, index) => (
            <Area
              key={series.key}
              type="monotone"
              dataKey={series.key}
              name={series.label}
              stroke={series.color ?? colorAt(index)}
              fill={`url(#area-${series.key})`}
              strokeWidth={2}
              dot={{ r: 3, strokeWidth: 2, fill: 'var(--card)' }}
              isAnimationActive={chartAnimationActive}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    );
  }

  if (spec.type === 'bar' || spec.type === 'stacked-bar') {
    return (
      <ResponsiveContainer {...common}>
        <BarChart data={data} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
          <Axes spec={spec} />
          {spec.series.map((series, index) => {
            const stackProps =
              spec.type === 'stacked-bar' ? { stackId: series.stackId ?? 'stack' } : {};
            return (
              <Bar
                key={series.key}
                dataKey={series.key}
                name={series.label}
                {...stackProps}
                fill={series.color ?? colorAt(index)}
                radius={spec.type === 'bar' ? [3, 3, 0, 0] : 0}
                isAnimationActive={chartAnimationActive}
              />
            );
          })}
        </BarChart>
      </ResponsiveContainer>
    );
  }

  if (spec.type === 'pie' || spec.type === 'donut') {
    return (
      <ResponsiveContainer {...common}>
        <PieChart>
          <Pie
            data={data}
            dataKey={spec.valueKey}
            nameKey={spec.categoryKey}
            innerRadius={spec.type === 'donut' ? '54%' : 0}
            outerRadius="78%"
            paddingAngle={2}
            isAnimationActive={chartAnimationActive}
          >
            {data.map((_, index) => (
              <Cell key={index} fill={colorAt(index)} />
            ))}
          </Pie>
          <Tooltip content={<ChartTooltip />} />
          {spec.legend?.show ? <Legend /> : null}
        </PieChart>
      </ResponsiveContainer>
    );
  }

  if (spec.type === 'scatter') {
    const firstSeries = spec.series[0];
    if (!firstSeries) return null;
    return (
      <ResponsiveContainer {...common}>
        <ScatterChart margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
          <XAxis
            type="number"
            dataKey={spec.xKey}
            tickLine={false}
            axisLine={{ stroke: 'var(--chart-axis)' }}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
          />
          <YAxis
            type="number"
            dataKey={firstSeries.key}
            tickLine={false}
            width={38}
            axisLine={{ stroke: 'var(--chart-axis)' }}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
          />
          <Tooltip content={<ChartTooltip />} />
          <Scatter
            name={firstSeries.label}
            data={data}
            fill={colorAt(0)}
            isAnimationActive={chartAnimationActive}
          />
        </ScatterChart>
      </ResponsiveContainer>
    );
  }

  return null;
}
