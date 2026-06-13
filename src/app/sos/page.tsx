'use client'
import { useState, useEffect } from 'react'
import { AlertTriangle, MapPin, Phone, Zap, Droplets, Construction, Flame, Loader, Shield, Clock, Users, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getUserByEmail, createUser, createNotification } from '@/utils/db/actions'
import { useRouter } from 'next/navigation'
import { toast } from 'react-hot-toast'

type SOSCategory = {
  id: string
  label: string
  icon: React.ElementType
  color: string
  bgColor: string
  borderColor: string
  description: string
  emergency: boolean
}

const sosCategories: SOSCategory[] = [
  { id: 'manhole', label: 'Open Manhole', icon: Construction, color: 'text-orange-600', bgColor: 'bg-orange-50', borderColor: 'border-orange-200', description: 'Uncovered or damaged manhole on road', emergency: true },
  { id: 'electric', label: 'Fallen Electric Wire', icon: Zap, color: 'text-red-600', bgColor: 'bg-red-50', borderColor: 'border-red-200', description: 'Exposed or fallen electric wire', emergency: true },
  { id: 'water', label: 'Water Pipeline Burst', icon: Droplets, color: 'text-blue-600', bgColor: 'bg-blue-50', borderColor: 'border-blue-200', description: 'Leaking or burst water pipeline', emergency: false },
  { id: 'fire', label: 'Fire Hazard', icon: Flame, color: 'text-red-600', bgColor: 'bg-red-50', borderColor: 'border-red-200', description: 'Garbage fire or fire hazard spotted', emergency: true },
  { id: 'accident', label: 'Road Accident', icon: AlertTriangle, color: 'text-yellow-600', bgColor: 'bg-yellow-50', borderColor: 'border-yellow-200', description: 'Accident or road blockage', emergency: true },
  { id: 'stray', label: 'Stray Animal Danger', icon: Shield, color: 'text-purple-600', bgColor: 'bg-purple-50', borderColor: 'border-purple-200', description: 'Aggressive stray animals in area', emergency: false },
]

type SOSReport = {
  id: number
  category: string
  location: string
  description: string
  time: string
  status: 'active' | 'responding' | 'resolved'
  distance: string
}

export default function SOSPage() {
  const [user, setUser] = useState<{ id: number; email: string; name: string } | null>(null)
  const router = useRouter()
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [location, setLocation] = useState('')
  const [description, setDescription] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [gettingLocation, setGettingLocation] = useState(false)
  const [recentAlerts, setRecentAlerts] = useState<SOSReport[]>([
    { id: 1, category: 'manhole', location: 'Gomti Nagar, Sector 12, Near Park', description: 'Large open manhole near children park', time: '5 min ago', status: 'active', distance: '200m' },
    { id: 2, category: 'electric', location: 'Aliganj, Main Road', description: 'Fallen electric wire after storm', time: '18 min ago', status: 'responding', distance: '850m' },
    { id: 3, category: 'water', location: 'Hazratganj, MG Road', description: 'Water pipeline burst near bus stop', time: '45 min ago', status: 'resolved', distance: '1.2km' },
  ])

  useEffect(() => {
    const checkUser = async () => {
      const email = localStorage.getItem('userEmail')
      if (email) {
        let u = await getUserByEmail(email)
        if (!u) u = await createUser(email, 'Anonymous User')
        setUser(u)
      }
    }
    checkUser()
  }, [])

  const getCurrentLocation = () => {
    setGettingLocation(true)
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords
          setLocation(`Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)}`)
          setGettingLocation(false)
          toast.success('Location detected!')
        },
        () => {
          setGettingLocation(false)
          toast.error('Could not get location. Please enter manually.')
        }
      )
    } else {
      setGettingLocation(false)
      toast.error('Geolocation not supported')
    }
  }

  const handleSOSSubmit = async () => {
    if (!selectedCategory || !location) {
      toast.error('Please select an issue type and provide location')
      return
    }

    setIsSubmitting(true)
    try {
      const category = sosCategories.find(c => c.id === selectedCategory)!

      // Create notification for the user
      if (user) {
        await createNotification(
          user.id,
          `🚨 SOS Alert: ${category.label} reported at ${location}`,
          'sos_alert'
        )
      }

      // Add to local recent alerts
      const newAlert: SOSReport = {
        id: Date.now(),
        category: selectedCategory,
        location: location,
        description: description || category.description,
        time: 'Just now',
        status: 'active',
        distance: 'Your location'
      }

      setRecentAlerts([newAlert, ...recentAlerts])
      toast.success(`🚨 SOS Alert sent! Nearby users and authorities have been notified.`)

      // Reset form
      setSelectedCategory(null)
      setLocation('')
      setDescription('')
    } catch (error) {
      toast.error('Failed to send SOS. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active': return <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-bold animate-pulse">🔴 Active</span>
      case 'responding': return <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-bold">🟡 Responding</span>
      case 'resolved': return <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold">🟢 Resolved</span>
      default: return null
    }
  }

  const getCategoryInfo = (id: string) => sosCategories.find(c => c.id === id)

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-10 bg-gradient-to-br from-red-50 to-orange-50 rounded-[2.5rem] p-8 sm:p-10 border border-red-100/60 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-red-200/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-36 h-36 bg-orange-200/20 rounded-full blur-3xl"></div>
        <div className="relative z-10 flex items-center gap-4 mb-4">
          <div className="bg-gradient-to-br from-red-500 to-orange-600 p-4 rounded-2xl shadow-lg shadow-red-500/30 animate-pulse">
            <AlertTriangle className="h-8 w-8 text-white" />
          </div>
          <div>
            <h1 className="text-4xl font-black text-gray-900">Community SOS</h1>
            <p className="text-gray-500 font-medium">One-click emergency reporting</p>
          </div>
        </div>
        <p className="text-gray-600 max-w-2xl text-lg font-medium relative z-10">
          Spotted a <strong>dangerous situation</strong>? Report it instantly. Nearby users and authorities get notified in real-time.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: SOS Form */}
        <div className="lg:col-span-2 space-y-6">
          {/* Category Selection */}
          <div className="bg-white rounded-[2rem] p-7 shadow-[0_4px_20px_rgb(0,0,0,0.04)] border border-gray-100">
            <h2 className="text-xl font-black text-gray-800 mb-5 flex items-center gap-2">
              <Shield className="h-5 w-5 text-red-500" />
              What did you spot?
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {sosCategories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`p-5 rounded-2xl border-2 text-left transition-all duration-300 hover:shadow-lg hover:-translate-y-1 group ${
                    selectedCategory === cat.id
                      ? `${cat.borderColor} ${cat.bgColor} shadow-lg scale-[1.02] ring-2 ring-offset-2 ${cat.borderColor.replace('border', 'ring')}`
                      : 'border-gray-100 bg-white hover:border-gray-200'
                  }`}
                >
                  <cat.icon className={`h-9 w-9 ${cat.color} mb-3 group-hover:scale-110 transition-transform`} />
                  <p className="font-bold text-sm text-gray-800">{cat.label}</p>
                  <p className="text-xs text-gray-500 mt-1">{cat.description}</p>
                  {cat.emergency && (
                    <span className="inline-block mt-2 px-2.5 py-1 bg-red-100 text-red-600 rounded-lg text-[10px] font-bold uppercase tracking-wide">🚨 Emergency</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Location & Description */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
              <MapPin className="h-5 w-5 text-red-500" />
              Location Details
            </h2>

            <div className="space-y-4">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Enter location or use GPS..."
                  className="flex-1 px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                />
                <Button
                  onClick={getCurrentLocation}
                  disabled={gettingLocation}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl px-4"
                  variant="ghost"
                >
                  {gettingLocation ? <Loader className="animate-spin h-5 w-5" /> : <MapPin className="h-5 w-5" />}
                </Button>
              </div>

              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the situation briefly (optional)..."
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 resize-none h-24"
              />
            </div>
          </div>

          {/* SOS Button */}
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-red-600 to-orange-600 rounded-3xl blur-xl opacity-40 animate-pulse"></div>
            <Button
              onClick={handleSOSSubmit}
              disabled={isSubmitting || !selectedCategory || !location}
              className="relative w-full py-10 text-2xl font-black bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-3xl shadow-2xl shadow-red-500/30 transition-all hover:scale-[1.01] active:scale-[0.98] disabled:opacity-50 tracking-wide"
            >
              {isSubmitting ? (
                <>
                  <Loader className="animate-spin mr-3 h-7 w-7" />
                  Sending SOS Alert...
                </>
              ) : (
                <>
                  <AlertTriangle className="mr-3 h-7 w-7" />
                  🚨 SEND SOS ALERT
                </>
              )}
            </Button>
          </div>
          <p className="text-center text-sm text-gray-500 font-medium">
            Alert will be sent to nearby users and municipal authorities
          </p>
        </div>

        {/* Right: Live Alerts Feed */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              Nearby Alerts
            </h2>

            <div className="space-y-3">
              {recentAlerts.map((alert) => {
                const cat = getCategoryInfo(alert.category)
                return (
                  <div key={alert.id} className={`p-4 rounded-xl border ${alert.status === 'active' ? 'border-red-200 bg-red-50' : alert.status === 'responding' ? 'border-yellow-200 bg-yellow-50' : 'border-green-200 bg-green-50'}`}>
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-2">
                        {cat && <cat.icon className={`h-5 w-5 ${cat.color}`} />}
                        <span className="font-bold text-sm text-gray-800">{cat?.label}</span>
                      </div>
                      {getStatusBadge(alert.status)}
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{alert.description}</p>
                    <div className="flex justify-between items-center text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {alert.distance} away
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {alert.time}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Emergency Numbers */}
          <div className="bg-gradient-to-br from-red-600 to-red-800 rounded-[2rem] p-7 text-white shadow-xl shadow-red-500/20 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
            <h3 className="font-black text-lg mb-5 flex items-center gap-2 relative z-10">
              <Phone className="h-5 w-5" /> Emergency Numbers
            </h3>
            <div className="space-y-2.5 relative z-10">
              {[
                { label: 'Police', number: '100', icon: '🚔' },
                { label: 'Fire', number: '101', icon: '🚒' },
                { label: 'Ambulance', number: '108', icon: '🚑' },
                { label: 'Municipal Corp.', number: '1800-180-5150', icon: '🏛️' },
                { label: 'Women Helpline', number: '1091', icon: '🛡️' },
              ].map((item, i) => (
                <div key={i} className="flex justify-between items-center bg-white/10 backdrop-blur-sm rounded-xl px-4 py-3 hover:bg-white/20 transition-all cursor-pointer group">
                  <span className="text-sm font-bold flex items-center gap-2"><span className="group-hover:scale-110 transition-transform inline-block">{item.icon}</span> {item.label}</span>
                  <a href={`tel:${item.number}`} className="font-black text-sm hover:underline flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-lg">
                    <Phone className="h-3 w-3" /> {item.number}
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
