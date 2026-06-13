/*"use client"

import { useState, useEffect } from "react"
import { Inter } from 'next/font/google'
import "./globals.css"
import Header from "@/components/Header"
import Sidebar from "@/components/Sidebar"
import 'leaflet/dist/leaflet.css'
import { Toaster } from 'react-hot-toast'
import { getAvailableRewards, getUserByEmail } from '@/utils/db/actions'
import Chatbot from "@/components/chatbot"

const inter = Inter({ subsets: ['latin'] })

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [totalEarnings, setTotalEarnings] = useState(0)

  useEffect(() => {
    const fetchTotalEarnings = async () => {
      try {
        const userEmail = localStorage.getItem('userEmail')
        if (userEmail) {
          const user = await getUserByEmail(userEmail)
          console.log('user from layout', user);
          
          if (user) {
            const availableRewards = await getAvailableRewards(user.id) as any
            console.log('availableRewards from layout', availableRewards);
                        setTotalEarnings(availableRewards)
          }
        }
      } catch (error) {
        console.error('Error fetching total earnings:', error)
      }
    }

    fetchTotalEarnings()
  }, [])

  return (
    <html lang="en">
      
      <body className={inter.className}>
        <div className="min-h-screen bg-gray-50 flex flex-col">
          <Header onMenuClick={() => setSidebarOpen(!sidebarOpen)} totalEarnings={totalEarnings} />
          <div className="flex flex-1">
            <Sidebar open={sidebarOpen} />
            <main className="flex-1 p-4 lg:p-8 ml-0 lg:ml-64 transition-all duration-300">
              {children}
            </main>
          </div>
        </div>
        <Toaster />
        <Sidebar open={sidebarOpen} />
<main className="flex-1 p-4 lg:p-8 ml-0 lg:ml-64 transition-all duration-300">
  {children}
</main>

{/* Floating Chatbot 
<Chatbot />

      </body>
    </html>
  )
}*/
"use client";

import { useState, useEffect } from "react"
import { Inter } from 'next/font/google'
import "./globals.css"
import Header from "@/components/Header"
import Sidebar from "@/components/Sidebar"
import 'leaflet/dist/leaflet.css'
import { Toaster } from 'react-hot-toast'
import { getAvailableRewards, getUserByEmail } from '@/utils/db/actions'
import Chatbot from "@/components/chatbot"
import { usePathname } from 'next/navigation'
import { Lock, LogIn } from 'lucide-react'
import { Button } from "@/components/ui/button"

const inter = Inter({ subsets: ['latin'] })

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [totalEarnings, setTotalEarnings] = useState(0)
  const pathname = usePathname()
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  const checkAuth = () => {
    const email = localStorage.getItem('userEmail')
    setIsAuthenticated(!!email)
  }

  useEffect(() => {
    checkAuth()
    window.addEventListener('authChanged', checkAuth)
    window.addEventListener('storage', checkAuth)
    return () => {
      window.removeEventListener('authChanged', checkAuth)
      window.removeEventListener('storage', checkAuth)
    }
  }, [])

  useEffect(() => {
    const fetchTotalEarnings = async () => {
      try {
        const userEmail = localStorage.getItem('userEmail')
        if (userEmail) {
          const user = await getUserByEmail(userEmail)
          if (user) {
            const availableRewards = await getAvailableRewards(user.id) as any
            setTotalEarnings(availableRewards)
          }
        }
      } catch (error) {
        console.error('Error fetching total earnings:', error)
      }
    }

    fetchTotalEarnings()
    window.addEventListener('authChanged', fetchTotalEarnings)
    return () => {
      window.removeEventListener('authChanged', fetchTotalEarnings)
    }
  }, [])

  return (
    <html lang="en">
      <body className={`${inter.className} min-h-screen dark-mesh-bg flex flex-col`}>
        <Header onMenuClick={() => setSidebarOpen(!sidebarOpen)} totalEarnings={totalEarnings} />

        <div className="flex flex-1">
          <Sidebar open={sidebarOpen} />
          <main className="flex-1 p-4 lg:p-8 ml-0 lg:ml-64 transition-all duration-300">
            {pathname !== '/' && !isAuthenticated ? (
              <div className="min-h-[70vh] flex flex-col items-center justify-center p-4">
                <div className="relative bg-slate-900/65 backdrop-blur-md rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-800/80 flex flex-col items-center text-center animate-in fade-in zoom-in-95 duration-200 text-slate-100">
                  <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-2xl mb-6 shadow-md shadow-red-500/5 text-red-400">
                    <Lock className="h-10 w-10" />
                  </div>
                  <h2 className="text-2xl font-black text-slate-100">Access Restricted</h2>
                  <p className="text-slate-400 text-sm mt-2 mb-6">
                    Authentication is required to access this feature. Please log in to report waste, collect waste, claim rewards, or use our AI assistants.
                  </p>
                  <Button 
                    onClick={() => window.dispatchEvent(new Event('openLoginModal'))}
                    className="w-full bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white py-6 rounded-xl font-bold shadow-lg shadow-green-500/20 flex items-center justify-center gap-2"
                  >
                    <LogIn className="h-5 w-5" />
                    Log In Now
                  </Button>
                </div>
              </div>
            ) : (
              children
            )}
          </main>
        </div>

        {/* ✅ Chatbot stays fixed on every page */}
        <Chatbot />
        <Toaster />
      </body>
    </html>
  )
}
