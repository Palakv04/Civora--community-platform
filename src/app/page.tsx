// @ts-nocheck
'use client'
import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { ArrowRight, Leaf, Recycle, Users, Coins, MapPin, ChevronRight, Store, BookOpen, Heart, Wrench, Search, X, Flame, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Poppins } from 'next/font/google'
import Link from 'next/link'
import { 
  getRecentReports, 
  getAllRewards, 
  getWasteCollectionTasks, 
  getUserByEmail, 
  getCollectedWastesByCollector 
} from '@/utils/db/actions'
import { toast } from 'react-hot-toast'

const IssueMap = dynamic(() => import('@/components/Map'), { ssr: false, loading: () => (
  <div className="h-full w-full flex items-center justify-center bg-slate-950 rounded-2xl text-slate-500 text-sm">Loading map...</div>
) })

const poppins = Poppins({ 
  weight: ['300', '400', '500', '600', '700'],
  subsets: ['latin'],
  display: 'swap',
})

export default function Home() {
  const [showMap, setShowMap] = useState(false);
  const [reports, setReports] = useState<any[]>([]);
  const [impactData, setImpactData] = useState({
    wasteCollected: 0,
    reportsSubmitted: 0,
    tokensEarned: 0,
    co2Offset: 0
  });

  // User challenges stats
  const [reportsCount, setReportsCount] = useState(0)
  const [totalWasteWeight, setTotalWasteWeight] = useState(0)
  const [collectionsCount, setCollectionsCount] = useState(0)

  useEffect(() => {
    async function fetchUserChallenges() {
      const email = localStorage.getItem('userEmail')
      if (email) {
        const user = await getUserByEmail(email)
        if (user) {
          // Fetch reports
          const userReports = await getRecentReports(100)
          const userSpecific = userReports.filter(r => r.userId === user.id)
          setReportsCount(userSpecific.length)
          
          let totalWeight = 0
          userSpecific.forEach(report => {
            const amountMatch = report.amount.match(/(\d+(\.\d+)?)/)
            const qty = amountMatch ? parseFloat(amountMatch[0]) : 1
            totalWeight += qty
          })
          setTotalWasteWeight(totalWeight)

          // Fetch collections
          const collections = await getCollectedWastesByCollector(user.id)
          setCollectionsCount(collections.length)
        }
      }
    }
    fetchUserChallenges()
  }, [])

  useEffect(() => {
    async function fetchImpactData() {
      try {
        const reports = await getRecentReports(100);
        setReports(reports);
        const rewards = await getAllRewards();
        const tasks = await getWasteCollectionTasks(100);

        const wasteCollected = tasks.reduce((total, task) => {
          const match = task.amount.match(/(\d+(\.\d+)?)/);
          const amount = match ? parseFloat(match[0]) : 0;
          return total + amount;
        }, 0);

        setImpactData({
          wasteCollected: Math.round(wasteCollected * 10) / 10,
          reportsSubmitted: reports.length,
          tokensEarned: rewards.reduce((total, reward) => total + (reward.points || 0), 0),
          co2Offset: Math.round((wasteCollected * 0.5) * 10) / 10
        });
      } catch (error) {
        console.error("Error fetching impact data:", error);
      }
    }
    fetchImpactData();
  }, []);

  const quickActions = [
    { icon: MapPin, label: 'Report Issue', color: 'text-rose-400', bg: 'bg-rose-500/10 border-rose-500/20', link: '/report' },
    { icon: Recycle, label: 'Sell Scrap', color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20', link: '/marketplace' },
    { icon: BookOpen, label: 'Books Exchange', color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/20', link: '/marketplace' },
    { icon: Heart, label: 'Donate Items', color: 'text-pink-400', bg: 'bg-pink-500/10 border-pink-500/20', link: '/marketplace' },
    { icon: Wrench, label: 'Find Services', color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/20', link: '/marketplace' },
    { icon: Search, label: 'Lost & Found', color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20', link: '/marketplace' },
  ];

  return (
    <div className={`p-4 sm:p-6 lg:p-8 ${poppins.className} w-full text-slate-100 min-h-screen`}>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column (Main Content) */}
        <div className="col-span-1 lg:col-span-2 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
          
          {/* Hero Banner */}
          <div className="relative bg-gradient-to-br from-slate-900 to-slate-950 rounded-[2.5rem] p-8 sm:p-12 overflow-hidden shadow-2xl border border-slate-800/80 backdrop-blur-md">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl"></div>
            <div className="absolute bottom-0 left-0 -mb-4 -ml-4 w-64 h-64 bg-teal-500/5 rounded-full blur-3xl"></div>
            
            <div className="relative z-10 max-w-lg space-y-6">
              <h1 className="text-4xl sm:text-6xl font-black text-slate-100 leading-[1.1] tracking-tight">
                Let's Build a <br/>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-400">Cleaner Tomorrow</span>
              </h1>
              <p className="text-slate-400 text-lg font-medium leading-relaxed">
                Join thousands of citizens reporting issues, tracking complaints via dynamic QR codes, and resolving hotspots.
              </p>
              <div className="flex flex-wrap gap-4 pt-2">
                <Link href="/report">
                  <Button className="bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white rounded-2xl px-8 py-6 text-lg font-bold shadow-lg shadow-emerald-500/20 transition-all hover:scale-[1.02] active:scale-[0.98]">
                    <MapPin className="mr-2 h-5 w-5" /> Report Issue
                  </Button>
                </Link>
                <Link href="/marketplace">
                  <Button variant="outline" className="bg-slate-950/40 hover:bg-slate-900/60 text-slate-200 border-slate-800 rounded-2xl px-8 py-6 text-lg font-bold shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98]">
                    Marketplace
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="mt-12">
            <div className="flex justify-between items-end mb-6">
              <h2 className="text-2xl font-bold text-slate-100">What do you want to do today?</h2>
              <Link href="/marketplace" className="text-sm font-bold text-emerald-400 hover:text-emerald-350 flex items-center bg-emerald-500/10 border border-emerald-500/20 px-4 py-2 rounded-full transition-colors">
                View All <ChevronRight className="h-4 w-4 ml-1" />
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {quickActions.map((action, idx) => (
                <Link key={idx} href={action.link}>
                  <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 flex flex-col items-center justify-center cursor-pointer shadow-md hover:shadow-xl hover:border-emerald-500/30 hover:-translate-y-2 transition-all duration-300 group">
                    <div className={`${action.bg} ${action.color} p-4 rounded-2xl mb-4 group-hover:scale-110 transition-transform duration-300 border`}>
                      <action.icon className="h-7 w-7" />
                    </div>
                    <span className="text-sm font-bold text-slate-200 text-center">{action.label}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Community Pulse (Near You) */}
          <div className="mt-12 mb-8 bg-slate-900 border border-slate-850 rounded-[2.5rem] p-6 sm:p-8">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
                  Community Pulse <span className="text-xs bg-red-500 text-white px-3 py-1 rounded-full animate-pulse shadow-sm shadow-red-500/30 font-bold">LIVE</span>
                </h2>
                <p className="text-sm text-slate-400 mt-1">Real-time civic updates near you</p>
              </div>
            </div>
            <div className="space-y-4">
              {[
                { type: 'alert', icon: '⚠️', text: 'Pothole reported 300m away', time: '10m ago', bg: 'bg-rose-500/5 border-rose-500/10 text-rose-300', user: 'Rahul', avatar: 'bg-rose-500/20 text-rose-400', adoptable: true },
                { type: 'success', icon: '🗑️', text: 'Garbage dump resolved today', time: '2h ago', bg: 'bg-emerald-500/5 border-emerald-500/10 text-emerald-300', user: 'Municipality', avatar: 'bg-emerald-500/20 text-emerald-400', adoptable: false },
                { type: 'exchange', icon: '📚', text: 'Engineering Mathematics book available', time: '5h ago', bg: 'bg-purple-500/5 border-purple-500/10 text-purple-300', user: 'Sneha', avatar: 'bg-purple-500/20 text-purple-400', adoptable: false },
                { type: 'sos', icon: '🩸', text: 'Blood donor needed nearby', time: '1d ago', bg: 'bg-amber-500/5 border-amber-500/10 text-amber-300', user: 'Hospital', avatar: 'bg-amber-500/20 text-amber-400', adoptable: false },
              ].map((item, i) => (
                <div key={i} className={`rounded-3xl p-5 shadow-sm border ${item.bg} flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition-all hover:shadow-lg hover:-translate-y-1 backdrop-blur-sm group`}>
                  <div className="flex items-center gap-4 w-full sm:w-auto">
                    <div className="relative">
                      <div className="h-12 w-12 rounded-2xl bg-slate-950 border border-slate-800 shadow-sm flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
                        {item.icon}
                      </div>
                      <div className={`absolute -bottom-2 -right-2 h-6 w-6 rounded-full border-2 border-slate-900 flex items-center justify-center text-[10px] font-bold ${item.avatar}`}>
                        {item.user.charAt(0)}
                      </div>
                    </div>
                    <div>
                      <p className="font-bold text-slate-100 text-base">{item.text}</p>
                      <p className="text-xs font-semibold text-slate-400 mt-1">By {item.user} • {item.time}</p>
                    </div>
                  </div>
                  {item.adoptable && (
                    <Button className="bg-gradient-to-r from-emerald-500/20 to-teal-500/20 hover:from-emerald-500/30 hover:to-teal-500/30 border border-emerald-500/30 text-emerald-400 rounded-xl text-sm font-bold w-full sm:w-auto shadow-md transition-all hover:scale-105 px-6 py-5" onClick={() => toast.success('Issue Adopted! Track progress in your dashboard.')}>
                      🤝 Adopt Issue
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Recent Listings (Marketplace Snippet) */}
          <div>
            <div className="flex justify-between items-end mb-4">
              <h2 className="text-xl font-bold text-slate-100">Recent Listings</h2>
              <Link href="/marketplace" className="text-sm font-semibold text-emerald-400 hover:text-emerald-350 flex items-center">
                View All <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {[
                { title: 'Engineering Books', price: '₹300', location: 'Gomti Nagar', time: '2h ago', type: 'Books' },
                { title: 'Newspapers (20kg)', price: '₹180', location: 'Aliganj', time: '1d ago', type: 'Paper' },
                { title: 'Office Chair', price: '₹700', location: 'Indiranagar', time: '2d ago', type: 'Furniture' }
              ].map((item, i) => (
                <div key={i} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md hover:border-slate-700 transition">
                  <div className="bg-slate-950 border border-slate-850 h-32 rounded-xl mb-4 flex items-center justify-center text-slate-500 relative overflow-hidden font-bold">
                    <div className="absolute top-2 right-2 bg-slate-900 border border-slate-800 p-1.5 rounded-full shadow-sm">
                      <Heart className="h-4 w-4 text-slate-400 hover:text-red-500 cursor-pointer transition-colors" />
                    </div>
                    {item.type} Image
                  </div>
                  <h3 className="font-bold text-slate-200 text-sm truncate">{item.title}</h3>
                  <p className="text-emerald-400 font-bold text-lg mb-2">{item.price}</p>
                  <div className="flex justify-between items-center text-xs text-slate-400">
                    <span className="flex items-center"><MapPin className="h-3 w-3 mr-1 text-emerald-400"/> {item.location}</span>
                    <span>{item.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Right Column (Widgets) */}
        <div className="col-span-1 space-y-6">
          
          {/* Issue Hotspots Map Widget */}
          <div className="bg-slate-900 border border-slate-850 rounded-[2rem] p-6 shadow-xl overflow-hidden">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-black text-slate-100 text-lg">🗺️ Issue Hotspots</h3>
              <span className="text-xs bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2.5 py-1 rounded-full font-bold">
                {reports.filter(r => r.status === 'pending').length} Active
              </span>
            </div>
            <div className="h-64 rounded-2xl mb-4 overflow-hidden relative border border-slate-850 shadow-inner z-0">
              <IssueMap height="100%" reports={reports} />
            </div>
            <Button variant="ghost" className="w-full text-emerald-400 font-bold hover:bg-slate-800 rounded-xl" onClick={() => setShowMap(true)}>
              View Full Map <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>

          {/* Top Contributors Widget */}
          <div className="bg-slate-900 border border-slate-850 rounded-[2rem] p-6 shadow-xl">
            <h3 className="font-black text-slate-100 text-lg mb-5">🏆 Top Contributors</h3>
            <div className="space-y-3 mb-5">
              {[
                { name: 'Aarav Singh', pts: '1,250', medal: '🥇', gradient: 'from-yellow-400 to-amber-500' },
                { name: 'Palak Verma', pts: '980', medal: '🥈', gradient: 'from-slate-400 to-slate-500' },
                { name: 'Rohan Sharma', pts: '850', medal: '🥉', gradient: 'from-orange-400 to-orange-500' }
              ].map((user, i) => (
                <div key={i} className="flex justify-between items-center bg-slate-950 border border-slate-850/80 hover:border-slate-800 p-3 rounded-2xl transition group cursor-pointer">
                  <div className="flex items-center gap-3">
                    <span className="text-xl group-hover:scale-110 transition-transform">{user.medal}</span>
                    <div className={`h-9 w-9 rounded-full bg-gradient-to-br ${user.gradient} flex items-center justify-center text-white text-xs font-bold shadow-sm`}>
                      {user.name.charAt(0)}
                    </div>
                    <span className="font-bold text-sm text-slate-200">{user.name}</span>
                  </div>
                  <span className="text-sm font-black text-slate-300">{user.pts} <span className="text-slate-400 font-medium text-xs">pts</span></span>
                </div>
              ))}
            </div>
            <Link href="/leaderboard">
              <Button variant="ghost" className="w-full text-emerald-400 font-bold hover:bg-slate-800 rounded-xl">
                View Leaderboard <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </Link>
          </div>

          {/* Active Challenges Widget */}
          <div className="bg-slate-900 border border-slate-850 rounded-[2rem] p-6 shadow-xl">
            <h3 className="font-black text-slate-100 text-lg mb-4">🏅 Monthly Challenges</h3>
            <div className="space-y-4">
              
              {/* Challenge 1 */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-xs font-semibold">
                  <span className="text-slate-350">📦 Clean 50 kg Waste</span>
                  <span className="text-slate-450">{Math.min(Math.round(totalWasteWeight), 50)}/50 kg</span>
                </div>
                <div className="w-full bg-slate-950 border border-slate-850 h-2 rounded-full overflow-hidden">
                  <div 
                    className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.min((totalWasteWeight / 50) * 100, 100)}%` }}
                  />
                </div>
              </div>

              {/* Challenge 2 */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-xs font-semibold">
                  <span className="text-slate-350">📢 Report 15 Issues</span>
                  <span className="text-slate-450">{Math.min(reportsCount, 15)}/15 reports</span>
                </div>
                <div className="w-full bg-slate-950 border border-slate-850 h-2 rounded-full overflow-hidden">
                  <div 
                    className="bg-green-500 h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.min((reportsCount / 15) * 100, 100)}%` }}
                  />
                </div>
              </div>

              {/* Challenge 3 */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-xs font-semibold">
                  <span className="text-slate-350">🚚 Collect 5 Times</span>
                  <span className="text-slate-450">{Math.min(collectionsCount, 5)}/5 pickups</span>
                </div>
                <div className="w-full bg-slate-950 border border-slate-850 h-2 rounded-full overflow-hidden">
                  <div 
                    className="bg-blue-500 h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.min((collectionsCount / 5) * 100, 100)}%` }}
                  />
                </div>
              </div>

            </div>
            
            <Link href="/rewards">
              <Button variant="ghost" className="w-full text-emerald-400 font-bold hover:bg-slate-800 rounded-xl mt-4">
                View Eco Rewards <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </Link>
          </div>

          {/* Turn Waste Into Wealth Banner */}
          <div className="bg-gradient-to-br from-emerald-600 to-green-600 rounded-[2rem] p-7 shadow-xl shadow-green-500/10 relative overflow-hidden text-white border border-emerald-500/20">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
            <div className="absolute bottom-0 left-0 w-20 h-20 bg-white/10 rounded-full translate-y-1/2 -translate-x-1/2"></div>
            <div className="relative z-10">
              <h3 className="font-black text-xl mb-2 flex items-center">
                Turn Waste into Wealth <Recycle className="h-5 w-5 ml-2" />
              </h3>
              <p className="text-emerald-105 text-sm mb-5 font-medium leading-relaxed">List recyclables and earn money while saving the planet.</p>
              <Link href="/marketplace">
                <Button className="bg-white hover:bg-emerald-50 text-emerald-700 rounded-xl text-sm font-bold w-full shadow-md transition-all hover:scale-[1.02]">
                  Start Listing Now <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </Link>
            </div>
          </div>

        </div>

      </div>

      {/* Full Map Modal */}
      {showMap && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 sm:p-6 lg:p-10">
          <div className="relative bg-slate-900 border border-slate-800 rounded-[2.5rem] shadow-2xl w-full max-w-6xl h-[80vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-8 py-6 border-b border-slate-800">
              <div>
                <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
                  🗺️ Live Issue Hotspots Map
                </h2>
                <p className="text-sm text-slate-400 mt-1">Showing real-time civic issues reported by citizens near you</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowMap(false)}
                className="h-10 w-10 rounded-full hover:bg-slate-800 text-slate-400 hover:text-slate-100 transition-colors"
              >
                <X className="h-6 w-6" />
              </Button>
            </div>

            {/* Modal Body / Map Container */}
            <div className="flex-1 relative bg-slate-950 p-4">
              <div className="w-full h-full rounded-3xl overflow-hidden shadow-inner border border-slate-800 bg-slate-900">
                <IssueMap height="100%" reports={reports} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
