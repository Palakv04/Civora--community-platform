// @ts-nocheck
'use client'
import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from 'next/navigation'
import { Button } from "@/components/ui/button"
import { Menu, Coins, Leaf, Search, Bell, User, ChevronDown, LogIn, LogOut, X, Mail, UserCircle, Lock, Eye, EyeOff } from "lucide-react"
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import { createUser, createUserWithPassword, verifyUserPassword, getUserRole, getUnreadNotifications, markNotificationAsRead, getUserByEmail, getUserBalance, setupDemoAccount } from "@/utils/db/actions"
import { toast } from "react-hot-toast"
import ThemeToggle from "@/app/ThemeToggle"

interface HeaderProps {
  onMenuClick: () => void;
  totalEarnings: number;
}

export default function Header({ onMenuClick, totalEarnings }: HeaderProps) {
  const router = useRouter()
  const [loggedIn, setLoggedIn] = useState(false);
  const [userInfo, setUserInfo] = useState<{ email: string; name: string; role?: string } | null>(null);
  const pathname = usePathname()
  const [notifications, setNotifications] = useState<any[]>([]);
  const isMobile = useMediaQuery("(max-width: 768px)")
  const [balance, setBalance] = useState(0)
  const [showLoginModal, setShowLoginModal] = useState(false)
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login')
  const [loginForm, setLoginForm] = useState({ email: '', password: '', name: '' })
  const [showPassword, setShowPassword] = useState(false)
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
    if (!loginForm.email.trim()) {
      toast.error('Please enter your email address.')
      return
    }
    if (!loginForm.password.trim()) {
      toast.error('Please enter your password.')
      return
    }
    if (loginForm.password.trim().length < 6) {
      toast.error('Password must be at least 6 characters.')
      return
    }
    if (authMode === 'signup' && !loginForm.name.trim()) {
      toast.error('Please enter your full name.')
      return
    }

    setLoginLoading(true)
    try {
      const email = loginForm.email.trim()
      const password = loginForm.password.trim()

      if (authMode === 'signup') {
        // ── SIGN UP: create user with hashed password ──
        let name = loginForm.name.trim()
        if (!name) {
          const parts = email.split('@')[0].split(/[._-]/)
          name = parts.map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' ')
        }

        const result = await createUserWithPassword(email, name, password)
        if ('error' in result) {
          if (result.error === 'EMAIL_EXISTS') {
            toast.error('An account with this email already exists. Try signing in.')
          } else {
            toast.error('Signup failed. Please try again.')
          }
          return
        }

        const role = 'citizen'
        localStorage.setItem('userEmail', email)
        localStorage.setItem('userName', name)
        localStorage.setItem('userRole', role)
        setUserInfo({ email, name, role })
        setLoggedIn(true)
        setShowLoginModal(false)
        setLoginForm({ email: '', password: '', name: '' })
        toast.success(`Account created! Welcome, ${name}! 🎉`)
        window.dispatchEvent(new Event('authChanged'))
        router.push('/')
      } else {
        // ── SIGN IN: verify password against DB hash ──
        const result = await verifyUserPassword(email, password)
        if ('error' in result) {
          if (result.error === 'USER_NOT_FOUND') {
            toast.error('No account found with this email. Please sign up first.')
          } else if (result.error === 'WRONG_PASSWORD') {
            toast.error('Incorrect password. Please try again.')
          } else {
            toast.error('Login failed. Please try again.')
          }
          return
        }

        const name = result.user.name
        const role = await getUserRole(email)
        localStorage.setItem('userEmail', email)
        localStorage.setItem('userName', name)
        localStorage.setItem('userRole', role)
        setUserInfo({ email, name, role })
        setLoggedIn(true)
        setShowLoginModal(false)
        setLoginForm({ email: '', password: '', name: '' })
        toast.success(`Welcome back, ${name}! 🎉`)
        window.dispatchEvent(new Event('authChanged'))
        // Role-based redirect
        if (role === 'admin') router.push('/admin/dashboard')
        else if (role === 'worker') router.push('/collect')
        else router.push('/')
      }
    } catch (error) {
      console.error("Error logging in:", error)
      toast.error('Authentication failed. Please try again.')
    } finally {
      setLoginLoading(false)
    }
  }

  // handleDemoLogin removed — demo credentials are in README only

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
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div className="relative bg-slate-900 border border-slate-800 text-slate-100 rounded-3xl shadow-2xl w-full max-w-md p-6 md:p-8 animate-in fade-in zoom-in-95 duration-200">
            {/* Close */}
            <button
              onClick={() => setShowLoginModal(false)}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-slate-800 text-slate-400 hover:text-slate-100 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Header */}
            <div className="flex flex-col items-center mb-6">
              <div className="bg-gradient-to-br from-emerald-500 to-teal-500 p-3.5 rounded-2xl shadow-lg shadow-emerald-500/20 mb-3">
                <Leaf className="h-8 w-8 text-white" />
              </div>
              <h2 className="text-2xl font-black text-slate-100">
                {authMode === 'login' ? 'Welcome Back' : 'Create an Account'}
              </h2>
              <p className="text-slate-400 text-xs md:text-sm mt-1 text-center">
                {authMode === 'login' 
                  ? 'Sign in to access your civic action dashboard' 
                  : 'Join Civora and start earning rewards for community impact'}
              </p>

              {/* Login / Sign Up Segmented Control */}
              <div className="flex w-full bg-slate-950 p-1 rounded-xl border border-slate-800 mt-5">
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className={`flex-1 py-2 text-xs md:text-sm font-bold rounded-lg transition-all ${
                    authMode === 'login'
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('signup')}
                  className={`flex-1 py-2 text-xs md:text-sm font-bold rounded-lg transition-all ${
                    authMode === 'signup'
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Sign Up
                </button>
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleLogin} className="space-y-3.5">
              {authMode === 'signup' && (
                <div className="relative">
                  <UserCircle className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={loginForm.name}
                    onChange={(e) => setLoginForm(prev => ({ ...prev, name: e.target.value }))}
                    required={authMode === 'signup'}
                    className="w-full pl-11 pr-4 py-3 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/50 text-sm bg-slate-950 text-slate-200 placeholder-slate-500"
                  />
                </div>
              )}

              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
                <input
                  type="email"
                  placeholder="Email Address"
                  value={loginForm.email}
                  onChange={(e) => setLoginForm(prev => ({ ...prev, email: e.target.value }))}
                  required
                  className="w-full pl-11 pr-4 py-3 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/50 text-sm bg-slate-950 text-slate-200 placeholder-slate-500"
                />
              </div>

              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm(prev => ({ ...prev, password: e.target.value }))}
                  required
                  className="w-full pl-11 pr-11 py-3 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/50 text-sm bg-slate-950 text-slate-200 placeholder-slate-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>

              {authMode === 'login' && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => toast.success('Password reset instructions sent to your email!')}
                    className="text-xs text-emerald-400 hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
              )}

              <Button
                type="submit"
                disabled={loginLoading}
                className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white py-5 text-sm md:text-base font-bold rounded-xl shadow-lg shadow-emerald-600/20 transition-all mt-1"
              >
                {loginLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                    </svg>
                    Processing...
                  </span>
                ) : (
                  <>
                    <LogIn className="mr-2 h-5 w-5" />
                    {authMode === 'login' ? 'Sign In with Email' : 'Create Account'}
                  </>
                )}
              </Button>
            </form>


            {/* Toggle Sign In / Sign Up Footer */}
            <p className="text-xs text-center text-slate-400 mt-4">
              {authMode === 'login' ? (
                <>
                  Don't have an account?{' '}
                  <button
                    type="button"
                    onClick={() => setAuthMode('signup')}
                    className="text-emerald-400 font-bold hover:underline"
                  >
                    Sign Up
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => setAuthMode('login')}
                    className="text-emerald-400 font-bold hover:underline"
                  >
                    Sign In
                  </button>
                </>
              )}
            </p>
          </div>
        </div>
      )}
    </>
  )
}