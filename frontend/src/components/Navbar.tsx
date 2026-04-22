import React from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Compass, Bookmark, Bot, LogOut, Menu, X } from 'lucide-react'
import { useAuth } from '../App'
import { useState } from 'react'

interface NavbarProps {
  activeTab?: string
  onTabChange?: (tab: string) => void
}

export default function Navbar({ activeTab, onTabChange }: NavbarProps) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const navItems = [
    { label: 'Discover', tab: 'foryou', icon: <Compass size={16} /> },
    { label: 'Saved', tab: 'saved', icon: <Bookmark size={16} /> },
    { label: 'AI Advisor', tab: 'ai', icon: <Bot size={16} /> },
  ]

  return (
    <nav className="bg-primary shadow-lg sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div
            className="flex items-center gap-2 cursor-pointer"
            onClick={() => navigate('/dashboard')}
          >
            <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center">
              <Compass size={18} className="text-white" />
            </div>
            <span className="text-white font-bold text-xl tracking-tight">
              Pathfinder
            </span>
          </div>

          {/* Desktop nav links */}
          <div className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <button
                key={item.tab}
                onClick={() => onTabChange?.(item.tab)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === item.tab
                    ? 'bg-white/20 text-white'
                    : 'text-blue-100 hover:bg-white/10 hover:text-white'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>

          {/* Right side: user info + logout */}
          <div className="hidden md:flex items-center gap-3">
            {user && (
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center">
                  <span className="text-white text-sm font-bold">
                    {user.full_name.charAt(0).toUpperCase()}
                  </span>
                </div>
                <span className="text-blue-100 text-sm font-medium">
                  {user.full_name.split(' ')[0]}
                </span>
              </div>
            )}
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-blue-200 hover:text-white text-sm transition-colors px-2 py-1"
            >
              <LogOut size={15} />
              <span>Logout</span>
            </button>
          </div>

          {/* Mobile menu button */}
          <button
            className="md:hidden text-white p-1"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-primary border-t border-white/10 px-4 py-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.tab}
              onClick={() => {
                onTabChange?.(item.tab)
                setMobileMenuOpen(false)
              }}
              className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === item.tab
                  ? 'bg-white/20 text-white'
                  : 'text-blue-100 hover:bg-white/10 hover:text-white'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
          <div className="pt-2 border-t border-white/10 flex items-center justify-between">
            {user && (
              <span className="text-blue-100 text-sm">{user.full_name}</span>
            )}
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-blue-200 hover:text-white text-sm"
            >
              <LogOut size={14} />
              Logout
            </button>
          </div>
        </div>
      )}
    </nav>
  )
}
