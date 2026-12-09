import { useReducedMotion } from 'framer-motion'
import {
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { colors, withAlpha } from '@/lib/theme'

const axis = { stroke: colors.haze, fontSize: 13, tickLine: false }
/** Large enough to read across a booth; numeric ticks keep figures of one width. */
const numericTick = { fill: colors.haze, fontSize: 13, fontVariantNumeric: 'tabular-nums' }
const gridProps = { stroke: colors.line, strokeDasharray: '3 3', vertical: false }

/**
 * Recharts ships light-theme defaults that only show up on interaction — a
 * white tooltip body, a light-grey hover cursor, a white ring on the
 * active dot.
 * Every one of them is overridden here rather than per chart, so a new chart
 * cannot reintroduce them by omission.
 */
function ChartTooltip({ cursor }: { cursor: 'line' | false }) {
  return (
    <Tooltip
      cursor={cursor && { stroke: colors.line, strokeWidth: 1 }}
      contentStyle={{
        background: colors.panelRaised,
        border: `1px solid ${colors.line}`,
        borderRadius: 12,
        fontSize: 15,
        color: colors.text,
        boxShadow: `0 8px 24px ${withAlpha(colors.ink, 0.55)}`,
        padding: '6px 10px',
      }}
      wrapperStyle={{ outline: 'none' }}
      labelStyle={{ color: colors.haze, fontSize: 14 }}
      itemStyle={{ color: colors.text, fontSize: 15, padding: 0 }}
      formatter={(value, name) => [`${value ?? ''}`, name]}
    />
  )
}

/**
 * §5 — charts draw in once on mount and stay put afterwards. Recharts replays
 * its animation on every data change by default, which turns a filter tweak
 * into a full redraw; isAnimationActive is bound to first mount only.
 */
export function SkillHistoryLineChart({
  data,
  series,
}: {
  data: Record<string, number | string>[]
  series: { key: string; name: string; color: string }[]
}) {
  const reduced = useReducedMotion()
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -22 }}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="month" {...axis} tick={numericTick} />
        <YAxis {...axis} tick={numericTick} domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} width={40} />
        <ChartTooltip cursor="line" />
        {series.map((s) => (
          <Line
            key={s.key}
            type="monotone"
            dataKey={s.key}
            name={s.name}
            stroke={s.color}
            strokeWidth={2.5}
            dot={{ r: 3, fill: s.color, strokeWidth: 0 }}
            // Recharts rings the active dot in white by default.
            activeDot={{ r: 4, stroke: colors.panel, strokeWidth: 2 }}
            isAnimationActive={!reduced}
            animationDuration={800}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}

/** Skill names are two words at most; one per line, so none is cut off at the card's edge. */
function RadarLabel({ x = 0, y = 0, textAnchor, payload }: RadarLabelProps) {
  const words = String(payload?.value ?? '').split(' ')
  return (
    <text x={x} y={Number(y) - (words.length - 1) * 8} textAnchor={textAnchor} fill={colors.haze} fontSize={14}>
      {words.map((word, i) => (
        <tspan key={word} x={x} dy={i ? 17 : 4}>
          {word}
        </tspan>
      ))}
    </text>
  )
}

interface RadarLabelProps {
  x?: number | string
  y?: number | string
  textAnchor?: 'start' | 'middle' | 'end' | 'inherit'
  payload?: { value?: unknown }
}

export function SkillRadarChart({
  data,
  currentLabel = 'Current level',
  targetLabel = 'Target role',
}: {
  data: { skill: string; level: number; required?: number }[]
  currentLabel?: string
  targetLabel?: string
}) {
  const reduced = useReducedMotion()
  const hasTarget = data.some((d) => d.required !== undefined)
  return (
    <ResponsiveContainer width="100%" height={280}>
      <RadarChart data={data} outerRadius="66%">
        <PolarGrid stroke={colors.line} />
        <PolarAngleAxis dataKey="skill" tick={RadarLabel} />
        <PolarRadiusAxis
          domain={[0, 5]}
          tick={{ ...numericTick, fontSize: 12 }}
          axisLine={false}
        />
        <ChartTooltip cursor={false} />
        {hasTarget ? (
          <Radar
            name={targetLabel}
            dataKey="required"
            stroke={colors.haze}
            strokeDasharray="4 3"
            fill="transparent"
            isAnimationActive={!reduced}
            animationDuration={700}
          />
        ) : null}
        <Radar
          name={currentLabel}
          dataKey="level"
          stroke={colors.sky}
          fill={colors.sky}
          fillOpacity={0.18}
          isAnimationActive={!reduced}
          animationDuration={800}
        />
      </RadarChart>
    </ResponsiveContainer>
  )
}
