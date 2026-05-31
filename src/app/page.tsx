// @ts-nocheck
'use client'
import { useState, useEffect } from 'react'
import { ArrowRight, Leaf, Recycle, Users, Coins, MapPin, ChevronRight, Store, BookOpen, Heart, Wrench, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Poppins } from 'next/font/google'
import Link from 'next/link'
import { getRecentReports, getAllRewards, getWasteCollectionTasks } from '@/utils/db/actions'
import { toast } from 'react-hot-toast'

const poppins = Poppins({ 
  weight: ['300', '400', '500', '600', '700'],
  subsets: ['latin'],
  display: 'swap',
})

export default function Home() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [impactData, setImpactData] = useState({
    wasteCollected: 0,
    reportsSubmitted: 0,
    tokensEarned: 0,
    co2Offset: 0
  });

  useEffect(() => {
    async function fetchImpactData() {
      try {
        const reports = await getRecentReports(100);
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
    { icon: MapPin, label: 'Report Issue', color: 'text-red-500', bg: 'bg-red-50', link: '/report' },
    { icon: Recycle, label: 'Sell Scrap', color: 'text-green-500', bg: 'bg-green-50', link: '/marketplace' },
    { icon: BookOpen, label: 'Books Exchange', color: 'text-purple-500', bg: 'bg-purple-50', link: '/marketplace' },
    { icon: Heart, label: 'Donate Items', color: 'text-pink-500', bg: 'bg-pink-50', link: '/marketplace' },
    { icon: Wrench, label: 'Find Services', color: 'text-blue-500', bg: 'bg-blue-50', link: '/marketplace' },
    { icon: Search, label: 'Lost & Found', color: 'text-orange-500', bg: 'bg-orange-50', link: '/marketplace' },
  ];

  return (
    <div className={`p-4 sm:p-6 lg:p-8 ${poppins.className} w-full`}>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column (Main Content) */}
        <div className="col-span-1 lg:col-span-2 space-y-8">
          
          {/* Hero Banner */}
          <div className="relative bg-gradient-to-br from-green-50 to-emerald-100 rounded-[2.5rem] p-8 sm:p-12 overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-white/60 backdrop-blur-3xl">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 w-64 h-64 bg-green-300/20 rounded-full blur-3xl"></div>
            <div className="absolute bottom-0 left-0 -mb-4 -ml-4 w-64 h-64 bg-teal-300/20 rounded-full blur-3xl"></div>
            
            <div className="relative z-10 max-w-lg">
              <h1 className="text-4xl sm:text-6xl font-black text-gray-900 mb-6 leading-[1.1] tracking-tight">
                Let's Build a <br/>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-600 to-teal-600">Cleaner Tomorrow</span>
              </h1>
              <p className="text-gray-600 mb-8 text-lg font-medium">
                Join thousands of citizens reporting issues, trading resources, and making our community a better place to live.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link href="/report">
                  <Button className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white rounded-2xl px-8 py-6 text-lg font-bold shadow-lg shadow-green-500/30 transition-all hover:scale-[1.02] active:scale-[0.98]">
                    <MapPin className="mr-2 h-5 w-5" /> Report Issue
                  </Button>
                </Link>
                <Link href="/marketplace">
                  <Button variant="outline" className="bg-white/80 backdrop-blur-sm hover:bg-white text-gray-800 rounded-2xl px-8 py-6 text-lg font-bold border-2 border-white/60 shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98]">
                    Marketplace
                  </Button>
                </Link>
              </div>
            </div>
            
            {/* Illustration Background Graphic (Decorative) */}
            <div className="absolute right-0 bottom-0 opacity-20 pointer-events-none hidden sm:block transform scale-110 translate-x-10 translate-y-10">
              <svg width="400" height="400" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
                <path fill="#059669" d="M44.7,-76.4C58.3,-69.2,70.1,-58.1,79.5,-45.3C88.9,-32.5,95.9,-18,96.3,-3.3C96.7,11.4,90.5,26.4,81.1,38.9C71.7,51.4,59.1,61.4,45.2,69.5C31.3,77.6,16.1,83.8,0.3,83.3C-15.5,82.8,-31,75.6,-44.6,67C-58.2,58.4,-69.9,48.4,-78.3,35.9C-86.7,23.4,-91.8,8.4,-90.4,-6C-89,-20.4,-81.1,-34.2,-71.4,-45.7C-61.7,-57.2,-50.2,-66.4,-37.2,-74.1C-24.2,-81.8,-9.7,-88,3.2,-93.2C16.1,-98.4,31.1,-83.6,44.7,-76.4Z" transform="translate(100 100)"/>
              </svg>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="mt-12">
            <div className="flex justify-between items-end mb-6">
              <h2 className="text-2xl font-bold text-gray-800">What do you want to do today?</h2>
              <Link href="/marketplace" className="text-sm font-bold text-green-600 hover:text-green-700 flex items-center bg-green-50 px-4 py-2 rounded-full transition-colors">
                View All <ChevronRight className="h-4 w-4 ml-1" />
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {quickActions.map((action, idx) => (
                <Link key={idx} href={action.link}>
                  <div className="bg-white rounded-3xl p-5 flex flex-col items-center justify-center cursor-pointer shadow-sm border border-gray-100 hover:shadow-xl hover:shadow-[color:var(--hover-color)] hover:border-transparent hover:-translate-y-2 transition-all duration-300 group" style={{ '--hover-color': action.bg.replace('bg-', 'var(--tw-colors-').replace('-50', '-100)') } as React.CSSProperties}>
                    <div className={`${action.bg} ${action.color} p-4 rounded-2xl mb-4 group-hover:scale-110 transition-transform duration-300`}>
                      <action.icon className="h-7 w-7" />
                    </div>
                    <span className="text-sm font-bold text-gray-700 text-center">{action.label}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Community Pulse (Near You) */}
          <div className="mt-12 mb-8 bg-gradient-to-b from-gray-50 to-white rounded-[2.5rem] p-6 sm:p-8 border border-gray-100">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-2xl font-black text-gray-800 flex items-center gap-2">
                  Community Pulse <span className="text-xs bg-red-500 text-white px-3 py-1 rounded-full animate-pulse shadow-sm shadow-red-500/30">LIVE</span>
                </h2>
                <p className="text-sm text-gray-500 mt-1">Real-time civic updates near you</p>
              </div>
            </div>
            <div className="space-y-4">
              {[
                { type: 'alert', icon: '⚠️', text: 'Pothole reported 300m away', time: '10m ago', bg: 'bg-red-50/80 border-red-100', user: 'Rahul', avatar: 'bg-red-200 text-red-700', adoptable: true },
                { type: 'success', icon: '🗑️', text: 'Garbage dump resolved today', time: '2h ago', bg: 'bg-green-50/80 border-green-100', user: 'Municipality', avatar: 'bg-green-200 text-green-700', adoptable: false },
                { type: 'exchange', icon: '📚', text: 'Engineering Mathematics book available', time: '5h ago', bg: 'bg-purple-50/80 border-purple-100', user: 'Sneha', avatar: 'bg-purple-200 text-purple-700', adoptable: false },
                { type: 'sos', icon: '🩸', text: 'Blood donor needed nearby', time: '1d ago', bg: 'bg-orange-50/80 border-orange-100', user: 'Hospital', avatar: 'bg-orange-200 text-orange-700', adoptable: false },
              ].map((item, i) => (
                <div key={i} className={`rounded-3xl p-5 shadow-sm border ${item.bg} flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition-all hover:shadow-lg hover:-translate-y-1 backdrop-blur-sm group`}>
                  <div className="flex items-center gap-4 w-full sm:w-auto">
                    <div className="relative">
                      <div className="h-12 w-12 rounded-2xl bg-white shadow-sm flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
                        {item.icon}
                      </div>
                      <div className={`absolute -bottom-2 -right-2 h-6 w-6 rounded-full border-2 border-white flex items-center justify-center text-[10px] font-bold ${item.avatar}`}>
                        {item.user.charAt(0)}
                      </div>
                    </div>
                    <div>
                      <p className="font-bold text-gray-800 text-base">{item.text}</p>
                      <p className="text-xs font-semibold text-gray-500 mt-1">By {item.user} • {item.time}</p>
                    </div>
                  </div>
                  {item.adoptable && (
                    <Button className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white rounded-xl text-sm font-bold w-full sm:w-auto shadow-md transition-all hover:scale-105 px-6 py-5" onClick={() => toast.success('Issue Adopted! Track progress in your dashboard.')}>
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
              <h2 className="text-xl font-bold text-gray-800">Recent Listings</h2>
              <Link href="/marketplace" className="text-sm font-semibold text-green-600 hover:text-green-700 flex items-center">
                View All <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {[
                { title: 'Engineering Books', price: '₹300', location: 'Gomti Nagar', time: '2h ago', type: 'Books' },
                { title: 'Newspapers (20kg)', price: '₹180', location: 'Aliganj', time: '1d ago', type: 'Paper' },
                { title: 'Office Chair', price: '₹700', location: 'Indiranagar', time: '2d ago', type: 'Furniture' }
              ].map((item, i) => (
                <div key={i} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                  <div className="bg-gray-100 h-32 rounded-xl mb-4 flex items-center justify-center text-gray-400 relative overflow-hidden">
                    <div className="absolute top-2 right-2 bg-white/80 p-1.5 rounded-full shadow-sm backdrop-blur-sm">
                      <Heart className="h-4 w-4 text-gray-400 hover:text-red-500 cursor-pointer transition-colors" />
                    </div>
                    {item.type} Image
                  </div>
                  <h3 className="font-bold text-gray-800 text-sm truncate">{item.title}</h3>
                  <p className="text-green-600 font-bold text-lg mb-2">{item.price}</p>
                  <div className="flex justify-between items-center text-xs text-gray-500">
                    <span className="flex items-center"><MapPin className="h-3 w-3 mr-1"/> {item.location}</span>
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
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-800 text-lg">Issue Hotspots</h3>
            </div>
            <div className="bg-gray-100 h-40 rounded-2xl mb-4 flex items-center justify-center text-gray-400 overflow-hidden relative">
              {/* Dummy Map Heatmap Graphic */}
              <div className="absolute inset-0 opacity-30 bg-green-200" style={{ backgroundImage: 'radial-gradient(circle at 50% 50%, red 0%, yellow 20%, transparent 50%)' }}></div>
              <MapPin className="h-8 w-8 text-red-500 z-10" />
            </div>
            <Button variant="ghost" className="w-full text-green-600 font-semibold hover:bg-green-50">
              View Full Map <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>

          {/* Top Contributors Widget */}
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
            <h3 className="font-bold text-gray-800 text-lg mb-4">Top Contributors</h3>
            <div className="space-y-4 mb-4">
              {[
                { name: 'Aarav Singh', pts: '1250 pts', medal: '🥇' },
                { name: 'Palak Verma', pts: '980 pts', medal: '🥈' },
                { name: 'Rohan Sharma', pts: '850 pts', medal: '🥉' }
              ].map((user, i) => (
                <div key={i} className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{user.medal}</span>
                    <div className="h-8 w-8 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-600">
                      {user.name.charAt(0)}
                    </div>
                    <span className="font-medium text-sm text-gray-800">{user.name}</span>
                  </div>
                  <span className="text-sm font-bold text-gray-600">{user.pts}</span>
                </div>
              ))}
            </div>
            <Link href="/leaderboard">
              <Button variant="ghost" className="w-full text-green-600 font-semibold hover:bg-green-50">
                View Leaderboard <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </Link>
          </div>

          {/* Turn Waste Into Wealth Banner */}
          <div className="bg-[#E8F5E9] rounded-3xl p-6 shadow-sm border border-green-200 relative overflow-hidden">
            <div className="relative z-10">
              <h3 className="font-bold text-green-800 text-lg mb-2 flex items-center">
                Turn Waste into Wealth <Recycle className="h-5 w-5 ml-2" />
              </h3>
              <p className="text-green-700 text-sm mb-4">List your recyclables and earn money while helping the planet.</p>
              <Link href="/marketplace">
                <Button className="bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm w-full">
                  Start Listing Now <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </Link>
            </div>
          </div>

        </div>

      </div>
    </div>
  )
}
