import { useMemo } from 'react'

import { HISTORY_MONTHS } from '@/data/employees'
import { skillName } from '@/data/skills'
import type { Employee, SkillId } from '@/data/types'
import { formatDate, useLocale } from '@/lib/i18n'
import { seriesPalette } from '@/lib/theme'

import { SkillHistoryLineChart } from './charts/LazyCharts'

/** How one person's main skills moved over six months, with the lines named underneath. */
export function SkillGrowth({ employee }: { employee: Employee }) {
  const locale = useLocale()
  const { data, series } = useMemo(() => {
    const tracked = Object.keys(employee.skillHistory) as SkillId[]
    return {
      data: HISTORY_MONTHS.map((month) => {
        const row: Record<string, number | string> = { month: formatDate(month, locale) }
        for (const skillId of tracked) {
          const point = employee.skillHistory[skillId]?.find((p) => p.month === month)
          if (point) row[skillId] = point.level
        }
        return row
      }),
      series: tracked.map((skillId, i) => ({
        key: skillId,
        name: skillName(skillId),
        color: seriesPalette[i % seriesPalette.length],
      })),
    }
  }, [employee, locale])

  return (
    <>
      <SkillHistoryLineChart data={data} series={series} />
      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-small">
        {series.map((s) => (
          <li key={s.key} className="flex items-center gap-2">
            <span className="h-1 w-5 rounded-full" style={{ backgroundColor: s.color }} aria-hidden />
            {s.name}
            <span className="num text-haze">{Number(data.at(-1)?.[s.key] ?? 0).toFixed(1)}</span>
          </li>
        ))}
      </ul>
    </>
  )
}
