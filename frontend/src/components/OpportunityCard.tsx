import React, { useState } from 'react'
import {
  Heart,
  ExternalLink,
  MapPin,
  Clock,
  Building2,
  Wifi,
  WifiOff,
  DollarSign,
} from 'lucide-react'
import { Opportunity, opportunitiesApi } from '../api/client'
import { useAuth } from '../App'

interface OpportunityCardProps {
  opportunity: Opportunity
  onSaveToggle?: (id: number, saved: boolean) => void
}

const categoryColors: Record<string, string> = {
  research: 'bg-purple-100 text-purple-700',
  internship: 'bg-blue-100 text-blue-700',
  program: 'bg-green-100 text-green-700',
  competition: 'bg-red-100 text-red-700',
  scholarship: 'bg-yellow-100 text-yellow-700',
}

const categoryLabels: Record<string, string> = {
  research: 'Research',
  internship: 'Internship',
  program: 'Program',
  competition: 'Competition',
  scholarship: 'Scholarship',
}

export default function OpportunityCard({ opportunity, onSaveToggle }: OpportunityCardProps) {
  const { user } = useAuth()
  const [isSaved, setIsSaved] = useState(opportunity.is_saved)
  const [saving, setSaving] = useState(false)

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!user) return

    setSaving(true)
    try {
      const result = await opportunitiesApi.toggleSave(opportunity.id)
      setIsSaved(result.saved)
      onSaveToggle?.(opportunity.id, result.saved)
    } catch (err) {
      console.error('Failed to save opportunity:', err)
    } finally {
      setSaving(false)
    }
  }

  const locationText = () => {
    if (opportunity.states.length === 0) return 'National'
    if (opportunity.states.length <= 3) return opportunity.states.join(', ')
    return `${opportunity.states.slice(0, 2).join(', ')} +${opportunity.states.length - 2} more`
  }

  return (
    <div className="card hover:shadow-md transition-shadow duration-200 flex flex-col">
      {/* Header row */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-gray-900 text-sm leading-tight line-clamp-2 mb-1">
            {opportunity.title}
          </h3>
          <div className="flex items-center gap-1 text-gray-500 text-xs">
            <Building2 size={11} className="flex-shrink-0" />
            <span className="truncate">{opportunity.organization}</span>
          </div>
        </div>

        {/* Save button */}
        {user && (
          <button
            onClick={handleSave}
            disabled={saving}
            className={`flex-shrink-0 p-1.5 rounded-full transition-colors ${
              isSaved
                ? 'text-red-500 hover:text-red-600 bg-red-50'
                : 'text-gray-400 hover:text-red-400 hover:bg-red-50'
            } disabled:opacity-50`}
            title={isSaved ? 'Remove from saved' : 'Save opportunity'}
          >
            <Heart size={16} fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        )}
      </div>

      {/* Badges row */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        <span
          className={`text-xs font-medium px-2 py-0.5 rounded-full ${
            categoryColors[opportunity.category] || 'bg-gray-100 text-gray-600'
          }`}
        >
          {categoryLabels[opportunity.category] || opportunity.category}
        </span>

        <span
          className={`text-xs font-medium px-2 py-0.5 rounded-full flex items-center gap-1 ${
            opportunity.is_remote
              ? 'bg-teal-50 text-teal-700'
              : 'bg-gray-100 text-gray-600'
          }`}
        >
          {opportunity.is_remote ? <Wifi size={10} /> : <WifiOff size={10} />}
          {opportunity.is_remote ? 'Remote' : 'In-Person'}
        </span>

        <span
          className={`text-xs font-medium px-2 py-0.5 rounded-full flex items-center gap-1 ${
            opportunity.is_paid
              ? 'bg-orange-50 text-orange-700'
              : 'bg-emerald-50 text-emerald-700'
          }`}
        >
          <DollarSign size={10} />
          {opportunity.is_paid ? 'Paid' : 'Free'}
        </span>
      </div>

      {/* Description */}
      <p className="text-gray-600 text-xs leading-relaxed line-clamp-3 mb-3 flex-1">
        {opportunity.description}
      </p>

      {/* Fields */}
      {opportunity.fields.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {opportunity.fields.slice(0, 4).map((field) => (
            <span
              key={field}
              className="text-xs bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded capitalize"
            >
              {field}
            </span>
          ))}
          {opportunity.fields.length > 4 && (
            <span className="text-xs text-gray-400">
              +{opportunity.fields.length - 4}
            </span>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-3 border-t border-gray-100 mt-auto">
        <div className="flex items-center gap-3 text-xs text-gray-500">
          <span className="flex items-center gap-1">
            <MapPin size={11} />
            {locationText()}
          </span>
          {opportunity.deadline && (
            <span className="flex items-center gap-1">
              <Clock size={11} />
              {opportunity.deadline}
            </span>
          )}
        </div>

        {opportunity.url && (
          <a
            href={opportunity.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-xs font-semibold text-accent hover:text-orange-600 transition-colors"
            onClick={(e) => e.stopPropagation()}
          >
            Learn More
            <ExternalLink size={11} />
          </a>
        )}
      </div>
    </div>
  )
}
