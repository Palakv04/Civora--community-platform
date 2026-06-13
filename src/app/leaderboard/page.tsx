'use client'
import { useState, useEffect } from 'react'
import { getAllRewards, getUserByEmail } from '@/utils/db/actions'
import { Loader, Award, User, Trophy, Crown, Heart, Globe, Target } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { getHighestBadge } from '@/utils/badges'

type Reward = {
  id: number
  userId: number
  points: number
  level: number
  createdAt: Date
  userName: string | null
  issuesSolved?: number
  peopleHelped?: number
  environmentalScore?: number
}

export default function LeaderboardPage() {
  const [rewards, setRewards] = useState<Reward[]>([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<{ id: number; email: string; name: string } | null>(null)

  useEffect(() => {
    const fetchRewardsAndUser = async () => {
      setLoading(true)
      try {
        const fetchedRewards = await getAllRewards()
        // Mock data for the new metrics
        const enrichedRewards = fetchedRewards.map((r, i) => ({
          ...r,
          issuesSolved: Math.floor(r.points / 50) + i * 2,
          peopleHelped: Math.floor(r.points / 10) + i * 5,
          environmentalScore: r.points * 2 + i * 15
        }))
        setRewards(enrichedRewards)

        const userEmail = localStorage.getItem('userEmail')
        if (userEmail) {
          const fetchedUser = await getUserByEmail(userEmail)
          if (fetchedUser) setUser(fetchedUser)
        }
      } catch (error) {
        console.error('Error:', error)
        toast.error('Failed to load leaderboard.')
      } finally {
        setLoading(false)
      }
    }
    fetchRewardsAndUser()
  }, [])

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-black text-gray-800 mb-2">Community Impact Rank</h1>
        <p className="text-gray-500">Recognizing our top contributors making real-world difference</p>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <Loader className="animate-spin h-8 w-8 text-green-500" />
        </div>
      ) : (
        <div className="bg-white shadow-xl rounded-3xl overflow-hidden border border-gray-100">
          <div className="bg-gradient-to-r from-green-600 to-teal-600 p-8 text-white relative overflow-hidden">
            <div className="absolute right-0 top-0 opacity-10 transform translate-x-1/4 -translate-y-1/4">
              <Globe className="w-64 h-64" />
            </div>
            <div className="flex flex-col md:flex-row justify-between items-center relative z-10 gap-6">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-white/20 rounded-2xl backdrop-blur-sm">
                  <Trophy className="h-12 w-12 text-yellow-300" />
                </div>
                <div>
                  <h2 className="text-3xl font-bold">Top Changemakers</h2>
                  <p className="text-green-100 font-medium">Ranked by overall community impact</p>
                </div>
              </div>
              {user && (
                <div className="bg-white/10 p-4 rounded-xl backdrop-blur-sm border border-white/20 text-center min-w-[200px]">
                  <p className="text-sm text-green-100 font-medium mb-1">Your Community Rank</p>
                  <p className="text-4xl font-black">
                    #{rewards.findIndex(r => r.userId === user.id) + 1 || '--'}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Rank</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">User</th>
                  <th className="px-6 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">
                    <Target className="w-4 h-4 inline-block mr-1 text-blue-500" /> Issues Solved
                  </th>
                  <th className="px-6 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">
                    <Heart className="w-4 h-4 inline-block mr-1 text-red-500" /> People Helped
                  </th>
                  <th className="px-6 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">
                    <Globe className="w-4 h-4 inline-block mr-1 text-green-500" /> Env. Score
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {rewards.map((reward, index) => (
                  <tr key={reward.id} className={`${user && user.id === reward.userId ? 'bg-green-50/50' : ''} hover:bg-gray-50 transition-colors`}>
                    <td className="px-6 py-5 whitespace-nowrap">
                      <div className="flex justify-center w-8">
                        {index === 0 ? <Crown className="h-7 w-7 text-yellow-500" /> :
                         index === 1 ? <Crown className="h-7 w-7 text-gray-400" /> :
                         index === 2 ? <Crown className="h-7 w-7 text-orange-400" /> :
                         <span className="text-lg font-bold text-gray-500">#{index + 1}</span>}
                      </div>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-green-400 to-teal-500 flex items-center justify-center text-white font-bold shadow-sm">
                          {reward.userName?.charAt(0) || 'U'}
                        </div>
                        <div>
                          <div className="font-bold text-gray-800 text-base flex items-center gap-1.5">
                            {reward.userName || 'Anonymous'}
                            {(() => {
                              const badge = getHighestBadge(Math.floor(reward.points / 10), reward.points);
                              return badge ? (
                                <span 
                                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${badge.color}`}
                                  title={badge.name}
                                >
                                  <span className="mr-1">{badge.icon}</span>
                                  {badge.name.split(' ')[0]}
                                </span>
                              ) : null;
                            })()}
                          </div>
                          <div className="text-xs font-medium text-gray-500">Level {reward.level}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-center">
                      <span className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-blue-50 text-blue-700 font-bold text-sm">
                        {reward.issuesSolved}
                      </span>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-center">
                      <span className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-red-50 text-red-700 font-bold text-sm">
                        {reward.peopleHelped}
                      </span>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-center">
                      <span className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-green-50 text-green-700 font-bold text-sm">
                        {reward.environmentalScore}
                      </span>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1.5 font-black text-gray-800 text-lg">
                        {reward.points.toLocaleString()}
                        <span className="text-xs text-gray-400 font-medium">pts</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}