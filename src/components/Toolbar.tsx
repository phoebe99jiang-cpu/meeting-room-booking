import {
  Building2,
  Users,
  Monitor,
  ChevronDown,
  Check,
  Rows3,
  LayoutGrid,
  X,
  type LucideIcon,
} from 'lucide-react'
import { amenities } from '../schedule'
import type { Equipment, RoomFilters, Menu } from '../types'
import { useLanguage } from '../i18n'
import { DatePicker } from './DatePicker'

export const emptyFilters: RoomFilters = { floor: 0, capacity: 0, equipment: '' }
interface FilterProps<T extends string | number> {
  value: T
  options: readonly T[]
  icon: LucideIcon
  label: (v: T) => string
  open: boolean
  onToggle: () => void
  onSelect: (v: T) => void
}
function Filter<T extends string | number>({
  icon: Icon,
  options,
  value,
  label,
  open,
  onToggle,
  onSelect,
}: FilterProps<T>) {
  return (
    <div className="popup-anchor">
      <button className={'control' + (value ? ' chosen' : '')} aria-expanded={open} onClick={onToggle}>
        <Icon />
        <span>{label(value)}</span>
        <ChevronDown className="chev" />
      </button>
      {open && (
        <div className="popup options">
          {options.map((v) => (
            <button key={v} onClick={() => onSelect(v)}>
              {label(v)}
              {value === v && <Check />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
interface Props {
  day: string
  today: string
  menu: Menu
  filters: RoomFilters
  cards: boolean
  onMenu: (menu: Menu) => void
  onDay: (d: string) => void
  onFilters: (f: RoomFilters) => void
  onView: (cards: boolean) => void
}
export function Toolbar({ day, today, menu, filters, cards, onMenu, onDay, onFilters, onView }: Props) {
  const { t, floorLabel } = useLanguage()
  function menuProps(key: keyof RoomFilters) {
    return { open: menu === key, onToggle: () => onMenu(menu === key ? null : key) }
  }
  function choose(next: RoomFilters) {
    onFilters(next)
    onMenu(null)
  }
  const clear = t('Clear filters', '重置筛选')
  const timeline = t('Timeline', '时间表')
  const grid = t('Room cards', '会议室卡片')
  return (
    <div className="toolbar">
      <DatePicker
        day={day}
        today={today}
        open={menu === 'date'}
        onToggle={() => onMenu(menu === 'date' ? null : 'date')}
        choose={onDay}
      />
      <div className="filters">
        {Object.values(filters).some(Boolean) && (
          <button
            className="clear"
            title={clear}
            aria-label={clear}
            onClick={() => choose(emptyFilters)}
          >
            <X />
          </button>
        )}
        <Filter
          {...menuProps('floor')}
          icon={Building2}
          value={filters.floor}
          options={[0, 3, 4, 5]}
          label={(v) => (v ? floorLabel(v) : t('All floors', '全部楼层'))}
          onSelect={(floor) => choose({ ...filters, floor })}
        />
        <Filter
          {...menuProps('capacity')}
          icon={Users}
          value={filters.capacity}
          options={[0, 2, 4, 6, 8, 10, 12]}
          label={(v) => (v ? t(v + '+ seats', v + ' 人以上') : t('Capacity', '容量'))}
          onSelect={(capacity) => choose({ ...filters, capacity })}
        />
        <Filter<Equipment | ''>
          {...menuProps('equipment')}
          icon={Monitor}
          value={filters.equipment}
          options={['', 'screen', 'camera', 'board']}
          label={(v) => (v ? t(...amenities[v]) : t('Equipment', '设备'))}
          onSelect={(equipment) => choose({ ...filters, equipment })}
        />
        <div className="views">
          <button
            title={timeline}
            aria-label={timeline}
            aria-pressed={!cards}
            onClick={() => onView(false)}
          >
            <Rows3 />
          </button>
          <button title={grid} aria-label={grid} aria-pressed={cards} onClick={() => onView(true)}>
            <LayoutGrid />
          </button>
        </div>
      </div>
    </div>
  )
}
