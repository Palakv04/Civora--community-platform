// @ts-nocheck
'use client'
import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from 'next/navigation'
import { Button } from "@/components/ui/button"
import { Menu, Coins, Leaf, Search, Bell, User, ChevronDown, LogIn, LogOut, X, Mail, UserCircle } from "lucide-react"
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import { createUser, getUnreadNotifications, markNotificationAsRead, getUserByEmail, getUserBalance } from "@/utils/db/actions"
import { toast } from "react-hot-toast"
import ThemeToggle from "@/app/ThemeToggle"

interface HeaderProps {
  onMenuClick: () => void;
  totalEarnings: number;
}

export default function Header({ onMenuClick, totalEarnings }: HeaderProps) {
  const [loggedIn, setLoggedIn] = useState(false);
  const [userInfo, setUserInfo] = useState<{ email: string; name: string } | null>(null);
  const pathname = usePathname()
  const [notifications, setNotifications] = useState<any[]>([]);
  const isMobile = useMediaQuery("(max-width: 768px)")
  const [balance, setBalance] = useState(0)
  const [showLoginModal, setShowLoginModal] = useState(false)
  const [loginForm, setLoginForm] = useState({ email: '', name: '' })
  const [loginLoading, setLoginLoading] = useState(false)

  // Restore session from localStorage on mount
  useEffect(() => {
    const savedEmail = localStorage.getItem('userEmail')
    const savedName = localStorage.getItem('userName')
    if (savedEmail && savedName) {
      setUserInfo({ email: savedEmail, name: savedName })
      setLoggedIn(true)
    }

    const handleOpenLogin = () => setShowLoginModal(true);
    window.addEventListener('openLoginModal', handleOpenLogin);
    return () => window.removeEventListener('openLoginModal', handleOpenLogin);
  }, [])

  // Fetch notifications
  useEffect(() => {
    const fetchNotifications = async () => {
      if (userInfo?.email) {
        const user = await getUserByEmail(userInfo.email)
        if (user) {
          const unreadNotifications = await getUnreadNotifications(user.id)
          setNotifications(unreadNotifications)
        }
      }
    }
    fetchNotifications()
    const notificationInterval = setInterval(fetchNotifications, 30000)
    return () => clearInterval(notificationInterval)
  }, [userInfo])

  // Fetch user balance
  useEffect(() => {
    const fetchUserBalance = async () => {
      if (userInfo?.email) {
        const user = await getUserByEmail(userInfo.email)
        if (user) {
          const userBalance = await getUserBalance(user.id)
          setBalance(userBalance)
        }
      }
    }
    fetchUserBalance()
    const handleBalanceUpdate = (event: CustomEvent) => setBalance(event.detail)
    window.addEventListener('balanceUpdated', handleBalanceUpdate as EventListener)
    return () => window.removeEventListener('balanceUpdated', handleBalanceUpdate as EventListener)
  }, [userInfo])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!loginForm.email.trim() || !loginForm.name.trim()) {
      toast.error('Please enter both your name and email.')
      return
    }
    setLoginLoading(true)
    try {
      await createUser(loginForm.email.trim(), loginForm.name.trim())
      localStorage.setItem('userEmail', loginForm.email.trim())
      localStorage.setItem('userName', loginForm.name.trim())
      setUserInfo({ email: loginForm.email.trim(), name: loginForm.name.trim() })
      setLoggedIn(true)
      setShowLoginModal(false)
      setLoginForm({ email: '', name: '' })
      toast.success(`Welcome, ${loginForm.name}! 🎉`)
      window.dispatchEvent(new Event('authChanged'))
    } catch (error) {
      console.error("Error logging in:", error)
      toast.error('Login failed. Please try again.')
    } finally {
      setLoginLoading(false)
    }
  }

  const logout = () => {
    setLoggedIn(false)
    setUserInfo(null)
    setBalance(0)
    setNotifications([])
    localStorage.removeItem('userEmail')
    localStorage.removeItem('userName')
    toast.success('Logged out successfully.')
    window.dispatchEvent(new Event('authChanged'))
  }

  const handleNotificationClick = async (notificationId: number) => {
    await markNotificationAsRead(notificationId)
    setNotifications(prev => prev.filter(n => n.id !== notificationId))
  }

  const avatarLetter = userInfo?.name?.charAt(0)?.toUpperCase() || 'U'

  return (
    <>
      <header className="bg-slate-900/60 backdrop-blur-md border-b border-slate-800/80 sticky top-0 z-50 text-slate-100">
        <div className="flex items-center justify-between px-4 py-2">
          <div className="flex items-center">
            <Button variant="ghost" size="icon" className="mr-2 md:mr-4 text-slate-300 hover:text-slate-100 hover:bg-slate-800/50" onClick={onMenuClick}>
              <Menu className="h-6 w-6" />
            </Button>
            <Link href="/" className="flex items-center">
              <Leaf className="h-6 w-6 md:h-8 md:w-8 text-emerald-400 mr-1 md:mr-2" />
              <div className="flex flex-col">
                <span className="font-bold text-base md:text-lg text-slate-100">Civora</span>
                <span className="text-[8px] md:text-[10px] text-slate-400 -mt-1">AI Powered Community Action Platform</span>
              </div>
            </Link>
          </div>

          {!isMobile && (
            <div className="flex-1 max-w-xl mx-4">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search..."
                  className="w-full px-4 py-2 border border-slate-800 rounded-full bg-slate-950/80 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-500" />
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
            {isMobile && (
              <Button variant="ghost" size="icon" className="text-slate-300">
                <Search className="h-5 w-5" />
              </Button>
            )}

            {/* Theme Toggle */}
            <ThemeToggle />

            {/* Notifications */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="mr-2 relative text-slate-300 hover:text-slate-100">
                  <Bell className="h-5 w-5" />
                  {notifications.length > 0 && (
                    <Badge className="absolute -top-1 -right-1 px-1 min-w-[1.2rem] h-5 bg-red-500 text-white">
                      {notifications.length}
                    </Badge>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64 bg-slate-900 border-slate-800 text-slate-100">
                {notifications.length > 0 ? (
                  notifications.map((notification) => (
                    <DropdownMenuItem
                      key={notification.id}
                      onClick={() => handleNotificationClick(notification.id)}
                      className="hover:bg-slate-800 focus:bg-slate-800 cursor-pointer text-slate-300"
                    >
                      <div className="flex flex-col">
                        <span className="font-medium text-slate-200">{notification.type}</span>
                        <span className="text-xs text-slate-400">{notification.message}</span>
                      </div>
                    </DropdownMenuItem>
                  ))
                ) : (
                  <DropdownMenuItem className="text-slate-400">No new notifications</DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Balance */}
            <div className="mr-2 md:mr-4 flex items-center bg-slate-950 border border-slate-800/80 rounded-full px-2.5 md:px-3 py-1">
              <Coins className="h-4 w-4 md:h-5 md:w-5 mr-1 text-emerald-400" />
              <span className="font-bold text-sm md:text-base text-emerald-400">
                {balance.toFixed(2)}
              </span>
            </div>

            {/* Auth */}
            {!loggedIn ? (
              <Button
                onClick={() => setShowLoginModal(true)}
                className="bg-emerald-600 hover:bg-emerald-500 text-white text-sm md:text-base font-semibold rounded-xl"
              >
                Login
                <LogIn className="ml-1 md:ml-2 h-4 w-4 md:h-5 md:w-5" />
              </Button>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="flex items-center text-slate-300 hover:text-slate-100">
                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white font-bold text-sm mr-1 shadow-sm">
                      {avatarLetter}
                    </div>
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-slate-900 border-slate-800 text-slate-100">
                  <DropdownMenuItem className="font-semibold text-slate-200 focus:bg-slate-800">
                    {userInfo?.name}
                  </DropdownMenuItem>
                  <DropdownMenuItem className="text-xs text-slate-400 cursor-default focus:bg-slate-800">
                    {userInfo?.email}
                  </DropdownMenuItem>
                  <DropdownMenuItem className="text-slate-300 hover:text-slate-100 focus:bg-slate-800">
                    <Link href="/settings" className="w-full">Profile</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={logout} className="text-red-400 focus:text-red-400 focus:bg-slate-800 cursor-pointer">
                    <LogOut className="h-4 w-4 mr-2" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </header>

      {/* Login Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="relative bg-slate-900 border border-slate-800 text-slate-100 rounded-3xl shadow-2xl w-full max-w-md p-8 animate-in fade-in zoom-in-95 duration-200">
            {/* Close */}
            <button
              onClick={() => setShowLoginModal(false)}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-slate-800 text-slate-400 hover:text-slate-100 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Header */}
            <div className="flex flex-col items-center mb-8">
              <div className="bg-gradient-to-br from-emerald-500 to-green-500 p-4 rounded-2xl shadow-lg mb-4">
                <Leaf className="h-8 w-8 text-white" />
              </div>
              <h2 className="text-2xl font-black text-slate-100">Welcome to Civora</h2>
              <p className="text-slate-400 text-sm mt-1 text-center">Enter your details to start making a civic impact</p>
            </div>

            {/* Form */}
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="relative">
                <UserCircle className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Your full name"
                  value={loginForm.name}
                  onChange={(e) => setLoginForm(prev => ({ ...prev, name: e.target.value }))}
                  required
                  className="w-full pl-10 pr-4 py-3 border border-slate-850 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 text-base bg-slate-950 text-slate-200"
                />
              </div>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
                <input
                  type="email"
                  placeholder="Your email address"
                  value={loginForm.email}
                  onChange={(e) => setLoginForm(prev => ({ ...prev, email: e.target.value }))}
                  required
                  className="w-full pl-10 pr-4 py-3 border border-slate-850 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 text-base bg-slate-950 text-slate-200"
                />
              </div>

              <Button
                type="submit"
                disabled={loginLoading}
                className="w-full bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white py-6 text-base font-bold rounded-xl shadow-lg shadow-green-500/20 mt-2"
              >
                {loginLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                    </svg>
                    Signing in...
                  </span>
                ) : (
                  <>
                    <LogIn className="mr-2 h-5 w-5" />
                    Continue with Email
                  </>
                )}
              </Button>
            </form>

            <p className="text-xs text-center text-slate-500 mt-5">
              By continuing, you agree to help build a cleaner, greener community 🌿
            </p>
          </div>
        </div>
      )}
    </>
  )
}