import { ChevronDown } from 'lucide-react'

import type { Employee } from '@/data/types'
import { useName, useT } from '@/lib/i18n'

/** Shared scoped picker for the screens that operate on one person at a time. */
export function EmployeePicker({
  employees,
  value,
  onChange,
  label,
}: {
  employees: Employee[]
  value: string
  onChange: (id: string) => void
  label?: string
}) {
  const t = useT()
  const name = useName()
  if (employees.length <= 1) return null
  return (
    <label className="flex max-w-full min-w-0 flex-wrap items-center gap-2 text-small">
      <span className="text-haze">{label ?? t('employees.pick')}</span>
      <span className="relative inline-flex max-w-full min-w-0">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        // 16px on phones so iOS does not zoom into the field.
        className="focus-ring max-w-full min-w-0 appearance-none min-h-11 rounded-full border border-line-strong bg-panel py-2 pr-10 pl-5 text-small font-semibold text-ellipsis outline-none transition-colors duration-150 hover:bg-panel-raised"
      >
        {employees.map((employee) => (
          <option key={employee.id} value={employee.id} className="bg-panel">
            {name(employee)} · {employee.title}
          </option>
        ))}
      </select>
      <ChevronDown size={16} aria-hidden className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-haze" />
      </span>
    </label>
  )
}
