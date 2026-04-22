import React from 'react'
import { SlidersHorizontal, X } from 'lucide-react'

export interface FilterState {
  category: string
  isPaid: boolean | null
  isRemote: boolean | null
  fields: string[]
}

interface FilterSidebarProps {
  filters: FilterState
  onChange: (filters: FilterState) => void
}

const categories = [
  { value: '', label: 'All' },
  { value: 'research', label: 'Research' },
  { value: 'internship', label: 'Internship' },
  { value: 'program', label: 'Program' },
  { value: 'competition', label: 'Competition' },
  { value: 'scholarship', label: 'Scholarship' },
]

const interestOptions = [
  'Computer Science',
  'Mathematics',
  'Biology',
  'Chemistry',
  'Physics',
  'Engineering',
  'Medicine',
  'Environmental Science',
  'Social Science',
  'Business',
  'Art',
  'Writing',
  'Music',
  'Psychology',
  'Law/Government',
  'Economics',
]

// Map display names to API field names
const fieldMap: Record<string, string> = {
  'Computer Science': 'computer science',
  Mathematics: 'mathematics',
  Biology: 'biology',
  Chemistry: 'chemistry',
  Physics: 'physics',
  Engineering: 'engineering',
  Medicine: 'medicine',
  'Environmental Science': 'environmental science',
  'Social Science': 'social science',
  Business: 'business',
  Art: 'art',
  Writing: 'writing',
  Music: 'music',
  Psychology: 'psychology',
  'Law/Government': 'law',
  Economics: 'economics',
}

export default function FilterSidebar({ filters, onChange }: FilterSidebarProps) {
  const update = (partial: Partial<FilterState>) => {
    onChange({ ...filters, ...partial })
  }

  const toggleField = (displayName: string) => {
    const apiField = fieldMap[displayName]
    const current = filters.fields
    if (current.includes(apiField)) {
      update({ fields: current.filter((f) => f !== apiField) })
    } else {
      update({ fields: [...current, apiField] })
    }
  }

  const hasActiveFilters =
    filters.category !== '' ||
    filters.isPaid !== null ||
    filters.isRemote !== null ||
    filters.fields.length > 0

  const clearAll = () => {
    onChange({ category: '', isPaid: null, isRemote: null, fields: [] })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-primary font-semibold">
          <SlidersHorizontal size={16} />
          <span>Filters</span>
        </div>
        {hasActiveFilters && (
          <button
            onClick={clearAll}
            className="text-xs text-gray-500 hover:text-red-500 flex items-center gap-1 transition-colors"
          >
            <X size={12} />
            Clear all
          </button>
        )}
      </div>

      {/* Category */}
      <div>
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
          Category
        </h3>
        <div className="space-y-1">
          {categories.map((cat) => (
            <button
              key={cat.value}
              onClick={() => update({ category: cat.value })}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                filters.category === cat.value
                  ? 'bg-primary text-white font-medium'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Cost */}
      <div>
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
          Cost
        </h3>
        <div className="flex gap-2">
          <button
            onClick={() => update({ isPaid: filters.isPaid === false ? null : false })}
            className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium border transition-colors ${
              filters.isPaid === false
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'border-gray-300 text-gray-600 hover:border-emerald-400'
            }`}
          >
            Free
          </button>
          <button
            onClick={() => update({ isPaid: filters.isPaid === true ? null : true })}
            className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium border transition-colors ${
              filters.isPaid === true
                ? 'bg-orange-500 text-white border-orange-500'
                : 'border-gray-300 text-gray-600 hover:border-orange-400'
            }`}
          >
            Paid
          </button>
        </div>
      </div>

      {/* Format */}
      <div>
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
          Format
        </h3>
        <div className="flex gap-2">
          <button
            onClick={() => update({ isRemote: filters.isRemote === true ? null : true })}
            className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium border transition-colors ${
              filters.isRemote === true
                ? 'bg-teal-600 text-white border-teal-600'
                : 'border-gray-300 text-gray-600 hover:border-teal-400'
            }`}
          >
            Remote
          </button>
          <button
            onClick={() => update({ isRemote: filters.isRemote === false ? null : false })}
            className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium border transition-colors ${
              filters.isRemote === false
                ? 'bg-primary text-white border-primary'
                : 'border-gray-300 text-gray-600 hover:border-primary'
            }`}
          >
            In-Person
          </button>
        </div>
      </div>

      {/* Interest Fields */}
      <div>
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
          Interest Areas
        </h3>
        <div className="space-y-1 max-h-60 overflow-y-auto pr-1">
          {interestOptions.map((interest) => {
            const apiField = fieldMap[interest]
            const isChecked = filters.fields.includes(apiField)
            return (
              <label
                key={interest}
                className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-gray-50 cursor-pointer group"
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggleField(interest)}
                  className="w-3.5 h-3.5 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                />
                <span className="text-sm text-gray-700 group-hover:text-gray-900 select-none">
                  {interest}
                </span>
              </label>
            )
          })}
        </div>
      </div>
    </div>
  )
}
