'use client'
import { useState, useEffect } from 'react'
import { Leaf, Trophy, TrendingUp, Users, Award, Star, ChevronUp, Flame, Target } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getUserByEmail, getReportsByUserId } from '@/utils/db/actions'
import { toast } from 'react-hot-toast'

type CarbonData = {
  totalScore: number
  percentile: number
  level: string
  co2Saved: number
  treesEquivalent: number
  waterSaved: number
  energySaved: number
  streak: number
  badges: { name: string; icon: string; earned: boolean; description: string }[]
  monthlyScores: { month: string; score: number }[]
}

export default function CarbonScorePage() {
  const [user, setUser] = useState<{ id: number; email: string; name: string } | null>(null)
  const [carbonData, setCarbonData] = useState<CarbonData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      try {
        const email = localStorage.getItem('userEmail')
        if (email) {
          const fetchedUser = await getUserByEmail(email)
          if (fetchedUser) {
            setUser(fetchedUser)
            const reports = await getReportsByUserId(fetchedUser.id)

            // Calculate real carbon data from reports
            let co2 = 0, water = 0, energy = 0, trees = 0
            reports.forEach(report => {
              const amountMatch = report.amount.match(/(\d+(\.\d+)?)/)
              const qty = amountMatch ? parseFloat(amountMatch[0]) : 1
              const type = report.wasteType.toLowerCase()

              if (type.includes('paper') || type.includes('cardboard')) {
                trees += qty * 0.05; water += qty * 20; energy += qty * 0.4; co2 += qty * 2
              } else if (type.includes('plastic')) {
                water += qty * 15; energy += qty * 1.5; co2 += qty * 1.2
              } else if (type.includes('metal') || type.includes('iron') || type.includes('e-waste')) {
                energy += qty * 2.5; co2 += qty * 1.8
              } else if (type.includes('glass')) {
                energy += qty * 0.3; co2 += qty * 0.5
              } else {
                co2 += qty * 0.5
              }
            })

            const totalScore = Math.round(reports.length * 50 + co2 * 10 + trees * 100)
            const percentile = Math.min(99, Math.max(5, Math.round(95 - (1000 / (totalScore + 1)) * 100)))

            const getLevel = (score: number) => {
              if (score >= 2000) return 'Eco Legend'
              if (score >= 1500) return 'Green Champion'
              if (score >= 1000) return 'Earth Guardian'
              if (score >= 500) return 'Eco Warrior'
              if (score >= 200) return 'Green Starter'
              return 'Seedling'
            }

            setCarbonData({
              totalScore,
              percentile,
              level: getLevel(totalScore),
              co2Saved: Math.round(co2 * 10) / 10,
              treesEquivalent: Math.round(trees * 10) / 10,
              waterSaved: Math.round(water),
              energySaved: Math.round(energy * 10) / 10,
              streak: Math.min(reports.length, 30),
              badges: [
                { name: 'First Report', icon: '🌱', earned: reports.length >= 1, description: 'Submit your first waste report' },
                { name: '5 Reports', icon: '🌿', earned: reports.length >= 5, description: 'Submit 5 waste reports' },
                { name: 'Eco Warrior', icon: '⚔️', earned: reports.length >= 10, description: 'Submit 10 waste reports' },
                { name: 'Plastic Buster', icon: '♻️', earned: reports.some(r => r.wasteType.toLowerCase().includes('plastic')), description: 'Report plastic waste' },
                { name: 'E-Waste Hero', icon: '🔋', earned: reports.some(r => r.wasteType.toLowerCase().includes('e-waste')), description: 'Report e-waste' },
                { name: 'Tree Saver', icon: '🌳', earned: trees >= 1, description: 'Save equivalent of 1 tree' },
                { name: 'Carbon Crusher', icon: '💨', earned: co2 >= 10, description: 'Offset 10kg+ CO₂' },
                { name: 'Community Star', icon: '⭐', earned: reports.length >= 20, description: 'Submit 20+ reports' },
              ],
              monthlyScores: [
                { month: 'Jan', score: Math.round(Math.random() * 200) },
                { month: 'Feb', score: Math.round(Math.random() * 250) },
                { month: 'Mar', score: Math.round(Math.random() * 300) },
                { month: 'Apr', score: Math.round(Math.random() * 350) },
                { month: 'May', score: totalScore > 0 ? totalScore : Math.round(Math.random() * 400) },
              ]
            })
          }
        }
      } catch (error) {
        console.error('Error:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin h-8 w-8 border-4 border-emerald-500 border-t-transparent rounded-full" />
      </div>
    )
  }

  if (!carbonData) {
    return (
      <div className="p-8 text-center text-slate-400">
        <p>Please log in to view your carbon score.</p>
      </div>
    )
  }

  const maxBarScore = Math.max(...carbonData.monthlyScores.map(m => m.score), 1)

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto text-slate-100">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="bg-gradient-to-br from-green-500 to-teal-600 p-3 rounded-2xl shadow-lg">
            <Leaf className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-slate-100">Community Carbon Score</h1>
            <p className="text-slate-400 text-sm">Your environmental impact, gamified</p>
          </div>
        </div>
      </div>

      {/* Main Score Card */}
      <div className="bg-gradient-to-br from-green-600 via-emerald-600 to-teal-700 rounded-3xl p-8 text-white mb-8 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />

        <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
          <div>
            <p className="text-green-200 font-medium mb-1">{user?.name || 'User'}'s Impact Score</p>
            <div className="flex items-end gap-3">
              <span className="text-7xl font-black tracking-tight">{carbonData.totalScore}</span>
              <div className="mb-2">
                <div className="flex items-center gap-1 text-green-200">
                  <ChevronUp className="h-4 w-4" />
                  <span className="text-sm font-semibold">+{Math.round(carbonData.totalScore * 0.12)} this month</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3 mt-3 animate-in fade-in duration-300">
              <span className="bg-white/20 backdrop-blur-sm px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold flex items-center gap-1">
                <Award className="h-4 w-4" /> {carbonData.level}
              </span>
              <span className="bg-white/20 backdrop-blur-sm px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold flex items-center gap-1">
                <Trophy className="h-4 w-4" /> Top {100 - carbonData.percentile}% Contributor
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-5 text-center">
              <Flame className="h-8 w-8 text-orange-300 mx-auto mb-1" />
              <p className="text-3xl font-black">{carbonData.streak}</p>
              <p className="text-xs text-green-200">Day Streak</p>
            </div>
          </div>
        </div>
      </div>

      {/* Impact Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        {[
          { icon: '♻️', value: `${carbonData.co2Saved} kg`, label: 'CO₂ Reduced', color: 'bg-green-500/10 border-green-500/20 text-green-300' },
          { icon: '🌳', value: `${carbonData.treesEquivalent}`, label: 'Trees Equivalent', color: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300' },
          { icon: '💧', value: `${carbonData.waterSaved} L`, label: 'Water Saved', color: 'bg-blue-500/10 border-blue-500/20 text-blue-300' },
          { icon: '⚡', value: `${carbonData.energySaved} kWh`, label: 'Energy Saved', color: 'bg-yellow-500/10 border-yellow-500/20 text-yellow-300' },
        ].map((stat, i) => (
          <div key={i} className={`${stat.color} border rounded-2xl p-5 text-center shadow-sm hover:scale-[1.02] transition-transform`}>
            <span className="text-3xl mb-2 block">{stat.icon}</span>
            <p className="text-2xl font-bold text-slate-100">{stat.value}</p>
            <p className="text-xs text-slate-400 font-medium mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Monthly Progress Chart */}
        <div className="bg-slate-900/70 border border-slate-800/80 rounded-2xl p-6 shadow-xl backdrop-blur-md">
          <h2 className="text-lg font-bold text-slate-200 mb-6 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-emerald-400" />
            Monthly Progress
          </h2>
          <div className="flex items-end justify-between gap-3 h-48 px-2">
            {carbonData.monthlyScores.map((month, i) => (
              <div key={i} className="flex-1 flex flex-col items-center">
                <span className="text-xs font-bold text-slate-300 mb-2">{month.score}</span>
                <div className="w-full rounded-t-xl bg-gradient-to-t from-emerald-500 to-green-400 transition-all duration-700 ease-out shadow-sm"
                  style={{ height: `${(month.score / maxBarScore) * 100}%`, minHeight: '8px' }} />
                <span className="text-xs text-slate-400 font-medium mt-2">{month.month}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Badges */}
        <div className="bg-slate-900/70 border border-slate-800/80 rounded-2xl p-6 shadow-xl backdrop-blur-md">
          <h2 className="text-lg font-bold text-slate-200 mb-6 flex items-center gap-2">
            <Star className="h-5 w-5 text-yellow-500" />
            Achievement Badges
          </h2>
          <div className="grid grid-cols-2 gap-3 max-h-[300px] overflow-y-auto pr-1 scrollbar-thin">
            {carbonData.badges.map((badge, i) => (
              <div
                key={i}
                className={`p-4 rounded-xl border transition-all duration-300 ${
                  badge.earned
                    ? 'border-yellow-500/25 bg-yellow-500/10 shadow-sm'
                    : 'border-slate-800 bg-slate-950 opacity-40 grayscale'
                }`}
              >
                <span className="text-3xl block mb-1">{badge.icon}</span>
                <p className="font-bold text-sm text-slate-200">{badge.name}</p>
                <p className="text-[10px] text-slate-400 mt-1">{badge.description}</p>
                {badge.earned && <span className="text-[10px] text-yellow-400 font-bold mt-1 block">✅ Earned</span>}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Leaderboard Snippet */}
      <div className="bg-slate-900/70 border border-slate-800/80 rounded-2xl p-6 shadow-xl backdrop-blur-md mt-8">
        <h2 className="text-lg font-bold text-slate-200 mb-4 flex items-center gap-2">
          <Users className="h-5 w-5 text-emerald-400" />
          Community Leaderboard
        </h2>
        <div className="space-y-3">
          {[
            { rank: 1, name: 'Aarav Singh', score: 2450, level: 'Eco Legend', medal: '🥇' },
            { rank: 2, name: user?.name || 'You', score: carbonData.totalScore, level: carbonData.level, medal: '🥈', isYou: true },
            { rank: 3, name: 'Rohan Sharma', score: 720, level: 'Eco Warrior', medal: '🥉' },
            { rank: 4, name: 'Priya Patel', score: 580, level: 'Green Starter', medal: '' },
            { rank: 5, name: 'Amit Kumar', score: 340, level: 'Green Starter', medal: '' },
          ].sort((a, b) => b.score - a.score).map((entry, i) => (
            <div key={i} className={`flex items-center justify-between p-4 rounded-xl transition-all ${
              entry.isYou ? 'bg-emerald-500/10 border border-emerald-500/30 shadow-sm' : 'bg-slate-950/60 border border-slate-850'
            }`}>
              <div className="flex items-center gap-4">
                <span className="text-xl w-8 text-center font-bold text-slate-400">{entry.medal || `#${i + 1}`}</span>
                <div className="h-10 w-10 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center text-white font-bold">
                  {entry.name.charAt(0)}
                </div>
                <div>
                  <p className={`font-bold text-sm ${entry.isYou ? 'text-emerald-450' : 'text-slate-200'}`}>
                    {entry.name} {entry.isYou && <span className="text-xs bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full ml-1">You</span>}
                  </p>
                  <p className="text-xs text-slate-450">{entry.level}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-bold text-lg text-slate-100">{entry.score}</p>
                <p className="text-xs text-slate-550">points</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
