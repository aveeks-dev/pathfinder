import React, { useState, useEffect, useRef, useCallback } from 'react'
import {
  Search,
  Sparkles,
  Bot,
  BookOpen,
  Trophy,
  Briefcase,
  Bookmark,
  ChevronRight,
  Send,
  RefreshCw,
  GraduationCap,
  MapPin,
  User,
} from 'lucide-react'
import { useAuth } from '../App'
import Navbar from '../components/Navbar'
import OpportunityCard from '../components/OpportunityCard'
import FilterSidebar, { FilterState } from '../components/FilterSidebar'
import { opportunitiesApi, aiApi, Opportunity, ChatMessage } from '../api/client'

// Simple markdown renderer for AI responses
function renderMarkdown(text: string): React.ReactNode {
  const lines = text.split('\n')
  const elements: React.ReactNode[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    if (line.startsWith('### ')) {
      elements.push(<h3 key={i} className="font-bold text-primary text-base mt-3 mb-1">{line.slice(4)}</h3>)
    } else if (line.startsWith('## ')) {
      elements.push(<h2 key={i} className="font-bold text-primary text-lg mt-4 mb-1">{line.slice(3)}</h2>)
    } else if (line.startsWith('# ')) {
      elements.push(<h1 key={i} className="font-bold text-primary text-xl mt-4 mb-2">{line.slice(2)}</h1>)
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      const listItems: string[] = []
      while (i < lines.length && (lines[i].startsWith('- ') || lines[i].startsWith('* '))) {
        listItems.push(lines[i].slice(2))
        i++
      }
      elements.push(
        <ul key={i} className="list-disc list-inside space-y-1 mb-2 text-gray-700">
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInlineMarkdown(item)}</li>
          ))}
        </ul>
      )
      continue
    } else if (line.match(/^\d+\. /)) {
      const listItems: string[] = []
      while (i < lines.length && lines[i].match(/^\d+\. /)) {
        listItems.push(lines[i].replace(/^\d+\. /, ''))
        i++
      }
      elements.push(
        <ol key={i} className="list-decimal list-inside space-y-1 mb-2 text-gray-700">
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInlineMarkdown(item)}</li>
          ))}
        </ol>
      )
      continue
    } else if (line.trim() === '') {
      elements.push(<div key={i} className="h-2" />)
    } else {
      elements.push(
        <p key={i} className="text-gray-700 leading-relaxed mb-1">
          {renderInlineMarkdown(line)}
        </p>
      )
    }
    i++
  }

  return <>{elements}</>
}

function renderInlineMarkdown(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[([^\]]+)\]\(([^)]+)\))/)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="font-semibold text-gray-900">{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={i}>{part.slice(1, -1)}</em>
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={i} className="bg-gray-100 px-1 py-0.5 rounded text-sm font-mono">{part.slice(1, -1)}</code>
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (linkMatch) {
      return <a key={i} href={linkMatch[2]} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">{linkMatch[1]}</a>
    }
    return part
  })
}

const TABS = [
  { id: 'foryou', label: 'For You', icon: <Sparkles size={15} /> },
  { id: 'research', label: 'Research', icon: <BookOpen size={15} /> },
  { id: 'programs', label: 'Programs', icon: <GraduationCap size={15} /> },
  { id: 'competitions', label: 'Competitions', icon: <Trophy size={15} /> },
  { id: 'internships', label: 'Internships', icon: <Briefcase size={15} /> },
  { id: 'saved', label: 'Saved', icon: <Bookmark size={15} /> },
  { id: 'ai', label: 'AI Advisor', icon: <Bot size={15} /> },
]

const TAB_CATEGORY_MAP: Record<string, string> = {
  research: 'research',
  programs: 'program',
  competitions: 'competition',
  internships: 'internship',
}

export default function Dashboard() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState('foryou')
  const [filters, setFilters] = useState<FilterState>({
    category: '',
    isPaid: null,
    isRemote: null,
    fields: [],
  })
  const [searchQuery, setSearchQuery] = useState('')
  const [opportunities, setOpportunities] = useState<Opportunity[]>([])
  const [savedOpportunities, setSavedOpportunities] = useState<Opportunity[]>([])
  const [dailyPicks, setDailyPicks] = useState<Opportunity[]>([])
  const [loadingOpps, setLoadingOpps] = useState(false)
  const [loadingPicks, setLoadingPicks] = useState(false)
  const [loadingSaved, setLoadingSaved] = useState(false)
  const [picksError, setPicksError] = useState('')

  // Chat state
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)
  const chatInputRef = useRef<HTMLInputElement>(null)

  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Fetch daily picks
  useEffect(() => {
    if (activeTab === 'foryou') {
      setLoadingPicks(true)
      setPicksError('')
      aiApi
        .dailyPicks()
        .then(setDailyPicks)
        .catch(() => {
          setPicksError('Could not load personalized picks. Make sure your GROQ_API_KEY is configured.')
        })
        .finally(() => setLoadingPicks(false))
    }
  }, [activeTab === 'foryou'])

  // Fetch opportunities based on tab + filters
  const fetchOpportunities = useCallback(async () => {
    setLoadingOpps(true)
    try {
      const params: Record<string, any> = {
        limit: 50,
      }

      // Tab-based category override
      if (TAB_CATEGORY_MAP[activeTab]) {
        params.category = TAB_CATEGORY_MAP[activeTab]
      } else if (filters.category) {
        params.category = filters.category
      }

      if (filters.isPaid !== null) params.is_paid = filters.isPaid
      if (filters.isRemote !== null) params.is_remote = filters.isRemote
      if (filters.fields.length === 1) params.field = filters.fields[0]
      if (user?.location) params.state = user.location
      if (searchQuery.trim()) params.search = searchQuery.trim()

      const data = await opportunitiesApi.list(params)

      // Client-side multi-field filter
      let filtered = data
      if (filters.fields.length > 1) {
        filtered = data.filter((o) =>
          filters.fields.some((f) => o.fields.includes(f))
        )
      }

      setOpportunities(filtered)
    } catch (err) {
      console.error('Failed to fetch opportunities:', err)
    } finally {
      setLoadingOpps(false)
    }
  }, [activeTab, filters, searchQuery, user?.location])

  useEffect(() => {
    if (!['saved', 'ai', 'foryou'].includes(activeTab)) {
      fetchOpportunities()
    } else if (activeTab === 'foryou') {
      fetchOpportunities()
    }
  }, [activeTab, filters, user?.location])

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!['saved', 'ai'].includes(activeTab)) {
        fetchOpportunities()
      }
    }, 400)
    return () => clearTimeout(timer)
  }, [searchQuery])

  // Fetch saved
  useEffect(() => {
    if (activeTab === 'saved') {
      setLoadingSaved(true)
      opportunitiesApi
        .getSaved()
        .then(setSavedOpportunities)
        .catch(console.error)
        .finally(() => setLoadingSaved(false))
    }
  }, [activeTab])

  // Initial AI greeting
  useEffect(() => {
    if (activeTab === 'ai' && chatHistory.length === 0 && user) {
      const gradeStr = user.grade ? `${user.grade}th grade` : 'high school'
      const interestStr =
        user.interests.length > 0
          ? user.interests.slice(0, 3).join(', ')
          : 'various fields'
      const greeting = `Hi ${user.full_name.split(' ')[0]}! 👋 I'm your Pathfinder AI Advisor. I'm here to help you discover the best opportunities for college applications.

I can see you're a **${gradeStr} student** from **${user.location || 'the US'}** interested in **${interestStr}**.

Here are some things I can help you with:
- Find research programs, internships, and competitions that match your interests
- Suggest what activities are best for your grade level
- Answer questions about college applications and timelines
- Help you build a strong extracurricular profile

What would you like to explore today?`

      setChatHistory([{ role: 'assistant', content: greeting }])
    }
  }, [activeTab])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatHistory, chatLoading])

  const sendMessage = async () => {
    const msg = chatInput.trim()
    if (!msg || chatLoading) return

    setChatInput('')
    const newHistory: ChatMessage[] = [...chatHistory, { role: 'user', content: msg }]
    setChatHistory(newHistory)
    setChatLoading(true)

    try {
      // Don't send the greeting as history (it's synthetic)
      const historyToSend = newHistory.filter((_, i) => !(i === 0 && newHistory[0].role === 'assistant')).slice(0, -1)
      const result = await aiApi.recommend({
        message: msg,
        conversation_history: historyToSend,
      })
      setChatHistory([...newHistory, { role: 'assistant', content: result.response }])
    } catch (err: any) {
      const errMsg =
        err?.response?.data?.detail ||
        'Sorry, I encountered an error. Please check that the GROQ_API_KEY is configured in backend/.env and try again.'
      setChatHistory([...newHistory, { role: 'assistant', content: errMsg }])
    } finally {
      setChatLoading(false)
      setTimeout(() => chatInputRef.current?.focus(), 100)
    }
  }

  const handleSaveToggle = (id: number, saved: boolean) => {
    setOpportunities((prev) =>
      prev.map((o) => (o.id === id ? { ...o, is_saved: saved } : o))
    )
    setDailyPicks((prev) =>
      prev.map((o) => (o.id === id ? { ...o, is_saved: saved } : o))
    )
    if (!saved) {
      setSavedOpportunities((prev) => prev.filter((o) => o.id !== id))
    }
  }

  const gradeLabel = user?.grade ? `${user.grade}th Grade` : 'High School'

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar activeTab={activeTab} onTabChange={setActiveTab} />

      <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex gap-6">
          {/* Left Sidebar */}
          <aside className="hidden lg:flex flex-col w-64 flex-shrink-0 space-y-4">
            {/* User profile */}
            <div className="card">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-bold">
                    {user?.full_name.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900 text-sm truncate">
                    {user?.full_name}
                  </p>
                  <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs text-gray-600">
                  <GraduationCap size={13} className="text-primary" />
                  <span>{gradeLabel}</span>
                </div>
                {user?.location && (
                  <div className="flex items-center gap-2 text-xs text-gray-600">
                    <MapPin size={13} className="text-primary" />
                    <span>{user.location}</span>
                  </div>
                )}
                {user?.interests && user.interests.length > 0 && (
                  <div className="flex items-start gap-2 text-xs text-gray-600">
                    <User size={13} className="text-primary mt-0.5 flex-shrink-0" />
                    <span className="capitalize leading-relaxed">
                      {user.interests.slice(0, 3).join(', ')}
                      {user.interests.length > 3 && ` +${user.interests.length - 3}`}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Filters */}
            <div className="card flex-1">
              <FilterSidebar filters={filters} onChange={setFilters} />
            </div>
          </aside>

          {/* Main content */}
          <main className="flex-1 min-w-0">
            {/* Tab bar */}
            <div className="flex gap-1 mb-5 overflow-x-auto pb-1 -mx-1 px-1">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors flex-shrink-0 ${
                    activeTab === tab.id
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-gray-600 hover:bg-gray-200 hover:text-gray-900'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>

            {/* FOR YOU TAB */}
            {activeTab === 'foryou' && (
              <div className="space-y-6">
                {/* Search */}
                <div className="relative">
                  <Search
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search opportunities by name, description..."
                    className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                  />
                </div>

                {/* Daily Picks Section */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <Sparkles size={18} className="text-accent" />
                    <h2 className="text-lg font-bold text-gray-900">
                      Personalized For You
                    </h2>
                    <span className="text-xs bg-accent text-white px-2 py-0.5 rounded-full font-medium ml-1">
                      AI Picks
                    </span>
                  </div>

                  {loadingPicks ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                      {Array.from({ length: 3 }).map((_, i) => (
                        <div
                          key={i}
                          className="h-52 bg-white rounded-xl border border-gray-100 animate-pulse"
                        />
                      ))}
                    </div>
                  ) : picksError ? (
                    <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 p-4 rounded-xl text-sm">
                      {picksError}
                    </div>
                  ) : dailyPicks.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                      {dailyPicks.map((opp) => (
                        <OpportunityCard
                          key={opp.id}
                          opportunity={opp}
                          onSaveToggle={handleSaveToggle}
                        />
                      ))}
                    </div>
                  ) : null}
                </div>

                {/* All Opportunities */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-lg font-bold text-gray-900">
                      All Opportunities
                    </h2>
                    <span className="text-sm text-gray-500">
                      {opportunities.length} found
                    </span>
                  </div>

                  {loadingOpps ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <div
                          key={i}
                          className="h-52 bg-white rounded-xl border border-gray-100 animate-pulse"
                        />
                      ))}
                    </div>
                  ) : opportunities.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                      <Search size={40} className="mx-auto mb-3 text-gray-300" />
                      <p className="font-medium">No opportunities found</p>
                      <p className="text-sm mt-1">Try adjusting your filters or search query</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                      {opportunities.map((opp) => (
                        <OpportunityCard
                          key={opp.id}
                          opportunity={opp}
                          onSaveToggle={handleSaveToggle}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* CATEGORY TABS */}
            {['research', 'programs', 'competitions', 'internships'].includes(activeTab) && (
              <div className="space-y-4">
                {/* Search */}
                <div className="relative">
                  <Search
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Search ${activeTab}...`}
                    className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-gray-900 capitalize">
                    {activeTab}
                  </h2>
                  <span className="text-sm text-gray-500">
                    {opportunities.length} found
                  </span>
                </div>

                {loadingOpps ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div
                        key={i}
                        className="h-52 bg-white rounded-xl border border-gray-100 animate-pulse"
                      />
                    ))}
                  </div>
                ) : opportunities.length === 0 ? (
                  <div className="text-center py-12 text-gray-500">
                    <p className="font-medium">No {activeTab} found</p>
                    <p className="text-sm mt-1">Try adjusting your filters</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                    {opportunities.map((opp) => (
                      <OpportunityCard
                        key={opp.id}
                        opportunity={opp}
                        onSaveToggle={handleSaveToggle}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* SAVED TAB */}
            {activeTab === 'saved' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-gray-900">
                    Saved Opportunities
                  </h2>
                  <span className="text-sm text-gray-500">
                    {savedOpportunities.length} saved
                  </span>
                </div>

                {loadingSaved ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div
                        key={i}
                        className="h-52 bg-white rounded-xl border border-gray-100 animate-pulse"
                      />
                    ))}
                  </div>
                ) : savedOpportunities.length === 0 ? (
                  <div className="text-center py-16 text-gray-500">
                    <Bookmark size={48} className="mx-auto mb-3 text-gray-300" />
                    <p className="font-medium text-gray-700">No saved opportunities yet</p>
                    <p className="text-sm mt-1">
                      Click the heart icon on any opportunity to save it here
                    </p>
                    <button
                      onClick={() => setActiveTab('foryou')}
                      className="mt-4 btn-primary flex items-center gap-1 mx-auto"
                    >
                      Discover Opportunities
                      <ChevronRight size={14} />
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                    {savedOpportunities.map((opp) => (
                      <OpportunityCard
                        key={opp.id}
                        opportunity={opp}
                        onSaveToggle={handleSaveToggle}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* AI ADVISOR TAB */}
            {activeTab === 'ai' && (
              <div className="flex flex-col h-[calc(100vh-200px)] min-h-[500px]">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                    <Bot size={18} className="text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">AI Advisor</h2>
                    <p className="text-xs text-gray-500">
                      Powered by Llama 3.3 70B via Groq
                    </p>
                  </div>
                  <button
                    onClick={() => setChatHistory([])}
                    className="ml-auto text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1 p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                    title="Clear chat"
                  >
                    <RefreshCw size={13} />
                    Clear
                  </button>
                </div>

                {/* Chat messages */}
                <div className="flex-1 overflow-y-auto space-y-4 pr-1 pb-2">
                  {chatHistory.map((msg, i) => (
                    <div
                      key={i}
                      className={`chat-message flex ${
                        msg.role === 'user' ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      {msg.role === 'assistant' && (
                        <div className="w-7 h-7 bg-primary rounded-full flex items-center justify-center flex-shrink-0 mr-2 mt-1">
                          <Bot size={14} className="text-white" />
                        </div>
                      )}
                      <div
                        className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                          msg.role === 'user'
                            ? 'bg-primary text-white rounded-tr-sm'
                            : 'bg-white border border-gray-100 shadow-sm rounded-tl-sm'
                        }`}
                      >
                        {msg.role === 'user' ? (
                          <p className="text-sm">{msg.content}</p>
                        ) : (
                          <div className="text-sm">{renderMarkdown(msg.content)}</div>
                        )}
                      </div>
                    </div>
                  ))}

                  {/* Typing indicator */}
                  {chatLoading && (
                    <div className="chat-message flex justify-start">
                      <div className="w-7 h-7 bg-primary rounded-full flex items-center justify-center flex-shrink-0 mr-2 mt-1">
                        <Bot size={14} className="text-white" />
                      </div>
                      <div className="bg-white border border-gray-100 shadow-sm rounded-2xl rounded-tl-sm px-4 py-3">
                        <div className="flex items-center gap-1">
                          <span className="typing-dot w-2 h-2 bg-gray-400 rounded-full" />
                          <span className="typing-dot w-2 h-2 bg-gray-400 rounded-full" />
                          <span className="typing-dot w-2 h-2 bg-gray-400 rounded-full" />
                        </div>
                      </div>
                    </div>
                  )}

                  <div ref={chatEndRef} />
                </div>

                {/* Suggested prompts */}
                {chatHistory.length <= 1 && (
                  <div className="flex flex-wrap gap-2 py-2">
                    {[
                      'Find research programs for me',
                      `Best programs for ${user?.grade ? `${user.grade}th graders` : 'high schoolers'}`,
                      'Free opportunities in my state',
                      'How to strengthen my application',
                    ].map((prompt) => (
                      <button
                        key={prompt}
                        onClick={() => {
                          setChatInput(prompt)
                          setTimeout(() => chatInputRef.current?.focus(), 50)
                        }}
                        className="text-xs bg-blue-50 text-primary border border-blue-100 px-3 py-1.5 rounded-full hover:bg-blue-100 transition-colors"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                )}

                {/* Input */}
                <div className="flex gap-2 pt-3 border-t border-gray-100">
                  <input
                    ref={chatInputRef}
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                    placeholder="Ask me about opportunities, college apps, activities..."
                    className="flex-1 border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                    disabled={chatLoading}
                  />
                  <button
                    onClick={sendMessage}
                    disabled={!chatInput.trim() || chatLoading}
                    className="w-10 h-10 bg-primary hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl flex items-center justify-center flex-shrink-0 transition-colors"
                  >
                    <Send size={16} className="text-white" />
                  </button>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}
