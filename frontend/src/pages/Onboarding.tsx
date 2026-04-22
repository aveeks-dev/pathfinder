import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Compass, ArrowRight, ArrowLeft, CheckCircle2 } from 'lucide-react'
import { authApi } from '../api/client'
import { useAuth } from '../App'

const US_STATES = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
  'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
  'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
  'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
  'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY',
  'DC',
]

const STATE_NAMES: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
  CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia',
  HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
  KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
  MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi',
  MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire',
  NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina',
  ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania',
  RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee',
  TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington',
  WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming', DC: 'Washington, D.C.',
}

const INTERESTS = [
  { label: 'Computer Science', value: 'computer science', emoji: '💻' },
  { label: 'Mathematics', value: 'mathematics', emoji: '📐' },
  { label: 'Biology', value: 'biology', emoji: '🧬' },
  { label: 'Chemistry', value: 'chemistry', emoji: '⚗️' },
  { label: 'Physics', value: 'physics', emoji: '⚛️' },
  { label: 'Engineering', value: 'engineering', emoji: '🔧' },
  { label: 'Medicine/Health', value: 'medicine', emoji: '🏥' },
  { label: 'Environmental Science', value: 'environmental science', emoji: '🌿' },
  { label: 'Social Science', value: 'social science', emoji: '🌍' },
  { label: 'Business', value: 'business', emoji: '📊' },
  { label: 'Art/Design', value: 'art', emoji: '🎨' },
  { label: 'Writing/Literature', value: 'writing', emoji: '✍️' },
  { label: 'Music', value: 'music', emoji: '🎵' },
  { label: 'Psychology', value: 'psychology', emoji: '🧠' },
  { label: 'Law/Government', value: 'law', emoji: '⚖️' },
  { label: 'Economics', value: 'economics', emoji: '📈' },
]

export default function Onboarding() {
  const navigate = useNavigate()
  const { updateUser } = useAuth()

  const [step, setStep] = useState(1)
  const [grade, setGrade] = useState<number | null>(null)
  const [location, setLocation] = useState('')
  const [interests, setInterests] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const totalSteps = 3

  const toggleInterest = (value: string) => {
    if (interests.includes(value)) {
      setInterests(interests.filter((i) => i !== value))
    } else {
      setInterests([...interests, value])
    }
  }

  const handleNext = () => {
    if (step === 1 && !grade) {
      setError('Please select your grade.')
      return
    }
    if (step === 2 && !location) {
      setError('Please select your state.')
      return
    }
    setError('')
    setStep(step + 1)
  }

  const handleBack = () => {
    setError('')
    setStep(step - 1)
  }

  const handleSubmit = async () => {
    if (interests.length === 0) {
      setError('Please select at least one interest.')
      return
    }
    setError('')
    setLoading(true)

    try {
      const updatedUser = await authApi.completeOnboarding({
        location,
        interests,
        grade: grade!,
      })
      updateUser(updatedUser)
      navigate('/dashboard')
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to save. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary to-blue-800 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Logo */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2">
            <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center">
              <Compass size={18} className="text-white" />
            </div>
            <span className="text-white font-bold text-xl">Pathfinder</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-2xl p-8">
          {/* Progress bar */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-gray-500 font-medium">
                Step {step} of {totalSteps}
              </span>
              <span className="text-xs text-primary font-semibold">
                {Math.round((step / totalSteps) * 100)}% complete
              </span>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-accent rounded-full transition-all duration-500 ease-out"
                style={{ width: `${(step / totalSteps) * 100}%` }}
              />
            </div>
            {/* Step indicators */}
            <div className="flex justify-between mt-2">
              {Array.from({ length: totalSteps }, (_, i) => (
                <div
                  key={i}
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                    i + 1 < step
                      ? 'bg-green-500 text-white'
                      : i + 1 === step
                      ? 'bg-accent text-white'
                      : 'bg-gray-200 text-gray-400'
                  }`}
                >
                  {i + 1 < step ? <CheckCircle2 size={14} /> : i + 1}
                </div>
              ))}
            </div>
          </div>

          {/* Step 1: Grade */}
          {step === 1 && (
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-1">
                What grade are you in?
              </h2>
              <p className="text-gray-500 text-sm mb-6">
                We'll tailor opportunities to your current grade level.
              </p>

              <div className="grid grid-cols-2 gap-3">
                {[9, 10, 11, 12].map((g) => (
                  <button
                    key={g}
                    onClick={() => setGrade(g)}
                    className={`py-6 rounded-xl border-2 text-lg font-bold transition-all ${
                      grade === g
                        ? 'border-accent bg-orange-50 text-accent scale-[1.02] shadow-sm'
                        : 'border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    {g}th Grade
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 2: Location */}
          {step === 2 && (
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-1">
                Where are you located?
              </h2>
              <p className="text-gray-500 text-sm mb-6">
                We'll show you local opportunities and national programs available to you.
              </p>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Select your state
                </label>
                <select
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="input-field text-base"
                >
                  <option value="">Choose a state...</option>
                  {US_STATES.map((state) => (
                    <option key={state} value={state}>
                      {STATE_NAMES[state] || state}
                    </option>
                  ))}
                </select>
              </div>

              {location && (
                <div className="mt-4 p-3 bg-blue-50 rounded-lg text-sm text-primary">
                  <span className="font-semibold">Selected:</span>{' '}
                  {STATE_NAMES[location] || location}
                </div>
              )}
            </div>
          )}

          {/* Step 3: Interests */}
          {step === 3 && (
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-1">
                What are your interests?
              </h2>
              <p className="text-gray-500 text-sm mb-4">
                Select all that apply — this helps us personalize your recommendations.
              </p>

              <div className="grid grid-cols-2 gap-2 max-h-80 overflow-y-auto pr-1">
                {INTERESTS.map((interest) => {
                  const selected = interests.includes(interest.value)
                  return (
                    <button
                      key={interest.value}
                      onClick={() => toggleInterest(interest.value)}
                      className={`flex items-center gap-2 p-3 rounded-lg border-2 text-sm font-medium text-left transition-all ${
                        selected
                          ? 'border-accent bg-orange-50 text-accent'
                          : 'border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <span className="text-base">{interest.emoji}</span>
                      <span className="leading-tight">{interest.label}</span>
                      {selected && (
                        <CheckCircle2 size={14} className="ml-auto flex-shrink-0" />
                      )}
                    </button>
                  )
                })}
              </div>

              {interests.length > 0 && (
                <p className="text-xs text-gray-500 mt-2">
                  {interests.length} interest{interests.length > 1 ? 's' : ''} selected
                </p>
              )}
            </div>
          )}

          {/* Error message */}
          {error && (
            <div className="mt-4 text-sm text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
              {error}
            </div>
          )}

          {/* Navigation buttons */}
          <div className="flex gap-3 mt-8">
            {step > 1 && (
              <button
                onClick={handleBack}
                className="flex-1 btn-secondary flex items-center justify-center gap-2"
              >
                <ArrowLeft size={16} />
                Back
              </button>
            )}

            {step < totalSteps ? (
              <button
                onClick={handleNext}
                className="flex-1 btn-primary flex items-center justify-center gap-2"
              >
                Next
                <ArrowRight size={16} />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex-1 btn-primary flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    Get Started
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
