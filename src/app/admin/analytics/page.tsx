'use client'
import { useState, useEffect } from 'react'
import { BarChart3, TrendingUp, MapPin, Clock, Users, Leaf, Loader, PieChart, Activity } from 'lucide-react'
import { getRecentReports } from '@/utils/db/actions'

const WARD_DATA = [
  { ward: 'Ward 5 (Hazratganj)', complaints: 22, resolved: 14, avgDays: 2.1, trend: '+12%' },
  { ward: 'Ward 12 (Gomti Nagar)', complaints: 18, resolved: 11, avgDays: 2.8, trend: '+5%' },
  { ward: 'Ward 18 (Aliganj)', complaints: 12, resolved: 9, avgDays: 3.2, trend: '-3%' },
  { ward: 'Ward 25 (Indiranagar)', complaints: 7, resolved: 7, avgDays: 1.9, trend: '-8%' },
  { ward: 'Ward 31 (Rajajipuram)', complaints: 15, resolved: 10, avgDays: 3.5, trend: '+20%' },
]

const CATEGORY_DATA = [
  { label: 'Plastic Waste', count: 28, pct: 37, color: 'bg-blue-500' },
  { label: 'Organic Waste', count: 19, pct: 25, color: 'bg-green-500' },
  { label: 'Mixed Solid Waste', count: 15, pct: 20, color: 'bg-orange-500' },
  { label: 'E-Waste', count: 8, pct: 11, color: 'bg-purple-500' },
  { label: 'Construction Debris', count: 5, pct: 7, color: 'bg-amber-500' },
]

const TREND_DATA = [
  { day: 'Mon', complaints: 8, resolved: 5 },
  { day: 'Tue', complaints: 12, resolved: 9 },
  { day: 'Wed', complaints: 6, resolved: 6 },
  { day: 'Thu', complaints: 15, resolved: 10 },
  { day: 'Fri', complaints: 9, resolved: 7 },
  { day: 'Sat', complaints: 18, resolved: 12 },
  { day: 'Sun', complaints: 7, resolved: 5 },
]

const maxBar = Math.max(...TREND_DATA.map(d => d.complaints))

export default function AdminAnalyticsPage() {
  const [totalComplaints, setTotalComplaints] = useState(74)
  const [loading, setLoading] = useState(false)

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-300">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="bg-gradient-to-br from-violet-500 to-indigo-600 p-3 rounded-2xl shadow-lg"><Activity className="h-7 w-7 text-white" /></div>
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">Civic Analytics Dashboard</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">City-wide complaint intelligence and performance metrics</p>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Complaints', value: 74, delta: '+12 this week', icon: BarChart3, color: 'text-blue-500 bg-blue-500/10 border-blue-500/20' },
          { label: 'Resolved This Month', value: 56, delta: '75% resolution rate', icon: TrendingUp, color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' },
          { label: 'Avg Response Time', value: '2.7d', delta: '↓ 0.3d vs last week', icon: Clock, color: 'text-purple-500 bg-purple-500/10 border-purple-500/20' },
          { label: 'Active Citizens', value: 248, delta: '+34 new this month', icon: Users, color: 'text-amber-500 bg-amber-500/10 border-amber-500/20' },
        ].map((kpi, i) => (
          <div key={i} className={`${kpi.color} border rounded-2xl p-5 shadow-sm`}>
            <kpi.icon className="h-6 w-6 mb-2" />
            <p className="text-2xl font-black text-slate-900 dark:text-slate-100">{kpi.value}</p>
            <p className="text-xs font-medium opacity-80 mt-0.5">{kpi.label}</p>
            <p className="text-[10px] text-slate-500 mt-1">{kpi.delta}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* Weekly Trend Chart */}
        <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-6 shadow-xl backdrop-blur-md">
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-6 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-blue-400" />Weekly Complaint Trend
          </h2>
          <div className="flex items-end justify-between gap-2 h-40 px-2 mb-3">
            {TREND_DATA.map((d, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full flex flex-col items-center gap-0.5">
                  <div className="w-full rounded-t-lg bg-gradient-to-t from-blue-500 to-blue-400 transition-all duration-700" style={{ height: `${(d.complaints / maxBar) * 120}px`, minHeight: 4 }} />
                  <div className="w-full rounded-t-lg bg-gradient-to-t from-emerald-500 to-emerald-400 transition-all duration-700" style={{ height: `${(d.resolved / maxBar) * 80}px`, minHeight: 2, opacity: 0.6 }} />
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-between px-2">
            {TREND_DATA.map((d, i) => <span key={i} className="text-xs text-slate-500 flex-1 text-center">{d.day}</span>)}
          </div>
          <div className="flex gap-4 mt-4">
            <span className="flex items-center gap-1.5 text-xs text-slate-500"><div className="h-2.5 w-2.5 bg-blue-500 rounded-sm" />Reported</span>
            <span className="flex items-center gap-1.5 text-xs text-slate-500"><div className="h-2.5 w-2.5 bg-emerald-500 rounded-sm opacity-60" />Resolved</span>
          </div>
        </div>

        {/* Category Pie */}
        <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-6 shadow-xl backdrop-blur-md">
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-6 flex items-center gap-2">
            <PieChart className="h-5 w-5 text-purple-400" />Waste Categories
          </h2>
          <div className="space-y-3">
            {CATEGORY_DATA.map((cat, i) => (
              <div key={i}>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{cat.label}</span>
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{cat.count} <span className="text-xs text-slate-500">({cat.pct}%)</span></span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                  <div className={`h-2.5 rounded-full ${cat.color} transition-all duration-700`} style={{ width: `${cat.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Ward Comparison Table */}
      <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-6 shadow-xl backdrop-blur-md mb-8">
        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-6 flex items-center gap-2">
          <MapPin className="h-5 w-5 text-red-400" />Ward-wise Comparison
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-slate-500 uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                <th className="text-left py-3 pr-4">Ward</th>
                <th className="text-right py-3 px-4">Total</th>
                <th className="text-right py-3 px-4">Resolved</th>
                <th className="text-right py-3 px-4">Avg Days</th>
                <th className="text-right py-3 px-4">Trend</th>
                <th className="text-left py-3 pl-4">Progress</th>
              </tr>
            </thead>
            <tbody>
              {WARD_DATA.map((w, i) => (
                <tr key={i} className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 pr-4 font-medium text-slate-800 dark:text-slate-200">{w.ward}</td>
                  <td className="py-3 px-4 text-right font-bold text-slate-900 dark:text-slate-100">{w.complaints}</td>
                  <td className="py-3 px-4 text-right text-emerald-600 dark:text-emerald-400 font-semibold">{w.resolved}</td>
                  <td className="py-3 px-4 text-right text-slate-500">{w.avgDays}d</td>
                  <td className={`py-3 px-4 text-right font-bold text-xs ${w.trend.startsWith('+') ? 'text-red-500' : 'text-emerald-500'}`}>{w.trend}</td>
                  <td className="py-3 pl-4 w-32">
                    <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div className="h-2 bg-emerald-500 rounded-full transition-all" style={{ width: `${(w.resolved / w.complaints) * 100}%` }} />
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5">{Math.round((w.resolved / w.complaints) * 100)}% resolved</p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Carbon Impact */}
      <div className="bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border border-emerald-500/25 rounded-2xl p-6">
        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2"><Leaf className="h-5 w-5 text-emerald-500" />Community Environmental Impact</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'CO₂ Reduced', value: '284 kg', icon: '♻️' },
            { label: 'Waste Collected', value: '1.2 Tonnes', icon: '🗑️' },
            { label: 'Trees Equivalent', value: '14', icon: '🌳' },
            { label: 'Points Rewarded', value: '4,820', icon: '🏆' },
          ].map((s, i) => (
            <div key={i} className="bg-white dark:bg-slate-900/50 rounded-xl p-4 text-center border border-emerald-500/15">
              <span className="text-2xl block mb-1">{s.icon}</span>
              <p className="text-xl font-black text-slate-900 dark:text-slate-100">{s.value}</p>
              <p className="text-xs text-slate-500 mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
