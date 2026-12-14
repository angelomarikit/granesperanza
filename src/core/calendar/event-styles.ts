import type { CalendarEventColor } from '@/core/calendar/types'
import { cn } from '@/lib/utils'

/** Soft pills (lists, week blocks with border). */
const colorMap: Record<CalendarEventColor, string> = {
  blue: 'bg-[#e8f0fe] text-[#174ea6] border-[#aecbfa]',
  green: 'bg-[#e6f4ea] text-[#137333] border-[#ceead6]',
  teal: 'bg-[#e0f2f1] text-[#00695c] border-[#b2dfdb]',
  olive: 'bg-[#eef0e8] text-[#556442] border-[#d5dbc8]',
  gold: 'bg-[#faf6f0] text-[#7a6240] border-[#e8dcc8]',
  coral: 'bg-[#fce8e6] text-[#c5221f] border-[#f6aea9]',
  slate: 'bg-[#f1f3f4] text-[#3c4043] border-[#dadce0]',
}

/** Solid chips like Google Calendar month view. */
const solidMap: Record<CalendarEventColor, string> = {
  blue: 'bg-[#1a73e8] text-white hover:bg-[#1765cc]',
  green: 'bg-[#33b679] text-white hover:bg-[#2da56c]',
  teal: 'bg-[#039be5] text-white hover:bg-[#038ccc]',
  olive: 'bg-[#7cb342] text-white hover:bg-[#6fa339]',
  gold: 'bg-[#f6bf26] text-[#3c4043] hover:bg-[#e6b020]',
  coral: 'bg-[#e67c73] text-white hover:bg-[#d96e65]',
  slate: 'bg-[#616161] text-white hover:bg-[#545454]',
}

const dotMap: Record<CalendarEventColor, string> = {
  blue: 'bg-[#1a73e8]',
  green: 'bg-[#33b679]',
  teal: 'bg-[#039be5]',
  olive: 'bg-[#7cb342]',
  gold: 'bg-[#f6bf26]',
  coral: 'bg-[#e67c73]',
  slate: 'bg-[#616161]',
}

export function eventPillClass(color: CalendarEventColor = 'blue', className?: string) {
  return cn(
    'block w-full truncate rounded-[4px] border px-1.5 py-0.5 text-left text-[11px] font-medium leading-tight hover:brightness-95',
    colorMap[color],
    className,
  )
}

/** Month grid & all-day lane — filled event bar. */
export function eventChipSolidClass(color: CalendarEventColor = 'blue', className?: string) {
  return cn(
    'block w-full truncate rounded-[4px] px-1.5 py-0.5 text-left text-[10px] font-medium leading-tight sm:text-[11px]',
    solidMap[color],
    className,
  )
}

export function eventColorDotClass(color: CalendarEventColor = 'blue', className?: string) {
  return cn('inline-block h-2 w-2 shrink-0 rounded-full', dotMap[color], className)
}