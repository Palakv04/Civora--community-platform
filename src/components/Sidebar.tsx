import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from 'next/navigation'
import { Button } from "@/components/ui/button"
import { MapPin, Trash, Coins, Medal, Settings, Home, Store, Brain, AlertTriangle, BookOpen, Bot, Leaf } from "lucide-react"
import { getUserByEmail, getUserBalance } from "@/utils/db/actions"

const sidebarItems = [
  { href: "/", icon: Home, label: "Home" },
  { href: "/assistant", icon: Bot, label: "AI Assistant" },
  { href: "/predictor", icon: Brain, label: "AI Predictor" },
  { href: "/sos", icon: AlertTriangle, label: "SOS Button" },
  { href: "/carbon-score", icon: Leaf, label: "Carbon Score" },
  { href: "/exchange", icon: BookOpen, label: "Student Hub" },
  { href: "/report", icon: MapPin, label: "Report Waste" },
  { href: "/collect", icon: Trash, label: "Collect Waste" },
  { href: "/marketplace", icon: Store, label: "Marketplace" },
  { href: "/rewards", icon: Coins, label: "Rewards" },
  { href: "/leaderboard", icon: Medal, label: "Leaderboard" },
]

interface SidebarProps {
  open: boolean
}

export default function Sidebar({ open }: SidebarProps) {
  const pathname = usePathname()
  const [userInfo, setUserInfo] = useState<{ email: string; name: string } | null>(null)
  const [balance, setBalance] = useState(0)

  const checkAuth = async () => {
    const email = localStorage.getItem('userEmail')
    const name = localStorage.getItem('userName')
    if (email && name) {
      setUserInfo({ email, name })
      try {
        const user = await getUserByEmail(email)
        if (user) {
          const userBalance = await getUserBalance(user.id)
          setBalance(userBalance)
        }
      } catch (error) {
        console.error("Error loading user profile in sidebar:", error)
      }
    } else {
      setUserInfo(null)
      setBalance(0)
    }
  }

  useEffect(() => {
    checkAuth()
    window.addEventListener('authChanged', checkAuth)
    const handleBalanceUpdate = (event: CustomEvent) => setBalance(event.detail)
    window.addEventListener('balanceUpdated', handleBalanceUpdate as EventListener)
    return () => {
      window.removeEventListener('authChanged', checkAuth)
      window.removeEventListener('balanceUpdated', handleBalanceUpdate as EventListener)
    }
  }, [])

  return (
    <aside className={`bg-slate-900/60 backdrop-blur-md border-r pt-20 border-slate-800/80 text-slate-100 w-64 fixed inset-y-0 left-0 z-30 transform transition-transform duration-300 ease-in-out ${open ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 flex flex-col justify-between`}>
      
      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto pt-4 px-4 space-y-1.5 scrollbar-thin scrollbar-thumb-slate-800">
        {sidebarItems.map((item) => (
          <Link key={item.href} href={item.href} passHref>
            <Button 
              variant={pathname === item.href ? "secondary" : "ghost"}
              className={`w-full justify-start py-2.5 rounded-xl transition-all duration-200 ${
                pathname === item.href 
                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 font-bold shadow-lg shadow-emerald-500/5" 
                  : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/50"
              }`} 
            >
              <item.icon className="mr-3 h-5 w-5" />
              <span className="text-base">{item.label}</span>
            </Button>
          </Link>
        ))}
      </nav>

      {/* Profile Card & Info Widget */}
      <div className="p-4 border-t border-slate-800/80 bg-slate-950/20 space-y-4">
        
        {/* Settings button */}
        <Link href="/settings" passHref>
          <Button 
            variant={pathname === "/settings" ? "secondary" : "outline"}
            className={`w-full py-2.5 rounded-xl transition-all duration-200 ${
              pathname === "/settings"
                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 font-bold"
                : "text-slate-400 border-slate-800 hover:bg-slate-800/50 hover:text-slate-100"
            }`} 
          >
            <Settings className="mr-3 h-5 w-5" />
            <span className="text-base">Settings</span>
          </Button>
        </Link>

        {/* User profile */}
        {userInfo && (
          <div className="flex items-center gap-3 px-1 py-1.5">
            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white font-bold shadow-md shadow-emerald-500/10 shrink-0">
              {userInfo.name.charAt(0).toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <div className="font-bold text-slate-100 text-sm truncate">{userInfo.name}</div>
              <div className="text-xs text-slate-400 truncate">{userInfo.email}</div>
            </div>
          </div>
        )}

        {/* Token Balance Widget */}
        {userInfo && (
          <div className="bg-slate-950/80 border border-slate-800/80 rounded-2xl p-3.5 flex items-center justify-between text-xs hover:border-emerald-500/35 transition duration-200">
            <div className="flex items-center gap-2">
              <Coins className="w-4 h-4 text-emerald-400" />
              <span className="font-semibold text-slate-400">Civora Tokens</span>
            </div>
            <span className="font-black text-emerald-400 text-sm">{balance}</span>
          </div>
        )}
      </div>

    </aside>
  )
}