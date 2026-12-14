import { APPOINTMENT_LEGEND } from '@/core/calendar/appointment-status'
import { eventColorDotClass } from '@/core/calendar/event-styles'

export function CalendarStatusLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-[8px] border border-[#dadce0] bg-[#f8f9fa] px-4 py-3 text-xs text-[#5f6368]">
      <span className="font-semibold uppercase tracking-wide text-[#70757a]">Legend</span>
      {APPOINTMENT_LEGEND.map((item) => (
        <span key={item.status} className="inline-flex items-center gap-1.5">
          <span className={eventColorDotClass(item.color)} aria-hidden />
          {item.label}
        </span>
      ))}
      <span className="inline-flex items-center gap-1.5">
        <span className={eventColorDotClass('slate')} aria-hidden />
        Completed
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className={eventColorDotClass('coral')} aria-hidden />
        Cancelled
      </span>
    </div>
  )
}