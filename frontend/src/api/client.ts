import axios from 'axios'

const BASE_URL = 'http://localhost:8000'

export const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Add auth token to every request
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('pathfinder_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Types
export interface User {
  id: number
  email: string
  full_name: string
  location: string | null
  interests: string[]
  grade: number | null
  onboarding_complete: boolean
}

export interface Opportunity {
  id: number
  title: string
  description: string
  organization: string
  category: string
  is_paid: boolean
  is_remote: boolean
  states: string[]
  url: string | null
  deadline: string | null
  age_min: number | null
  age_max: number | null
  fields: string[]
  is_saved: boolean
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

// Auth APIs
export const authApi = {
  register: async (data: { email: string; password: string; full_name: string }) => {
    const res = await apiClient.post('/auth/register', data)
    return res.data as { access_token: string; token_type: string }
  },
  login: async (data: { email: string; password: string }) => {
    const res = await apiClient.post('/auth/login', data)
    return res.data as { access_token: string; token_type: string }
  },
  getMe: async () => {
    const res = await apiClient.get('/auth/me')
    return res.data as User
  },
  completeOnboarding: async (data: {
    location: string
    interests: string[]
    grade: number
  }) => {
    const res = await apiClient.put('/auth/onboarding', data)
    return res.data as User
  },
}

// Opportunities APIs
export const opportunitiesApi = {
  list: async (params?: {
    category?: string
    is_paid?: boolean
    is_remote?: boolean
    field?: string
    state?: string
    search?: string
    skip?: number
    limit?: number
  }) => {
    const res = await apiClient.get('/opportunities', { params })
    return res.data as Opportunity[]
  },
  getById: async (id: number) => {
    const res = await apiClient.get(`/opportunities/${id}`)
    return res.data as Opportunity
  },
  toggleSave: async (id: number) => {
    const res = await apiClient.post(`/opportunities/${id}/save`)
    return res.data as { saved: boolean; message: string }
  },
  getSaved: async () => {
    const res = await apiClient.get('/opportunities/saved')
    return res.data as Opportunity[]
  },
}

// AI APIs
export const aiApi = {
  recommend: async (data: {
    message: string
    conversation_history: ChatMessage[]
  }) => {
    const res = await apiClient.post('/ai/recommend', data)
    return res.data as { response: string }
  },
  dailyPicks: async () => {
    const res = await apiClient.get('/ai/daily-picks')
    return res.data as Opportunity[]
  },
}
