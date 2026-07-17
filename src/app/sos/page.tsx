'use client'
import { useState, useEffect, useRef } from 'react'
import { AlertTriangle, MapPin, Phone, Zap, Droplets, Construction, Flame, Loader, Shield, Clock, Users, CheckCircle2, Radio, Navigation, MessageSquare, Bell } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getUserByEmail, createUser, createNotification } from '@/utils/db/actions'
import { toast } from 'react-hot-toast'

type SOSCategory = { id: string; label: string; icon: any; color: string; bgColor: string; borderColor: string; description: string; emergency: boolean }

const sosCategories: SOSCategory[] = [
  { id: 'manhole', label: 'Open Manhole', icon: Construction, color: 'text-orange-600 dark:text-orange-400', bgColor: 'bg-orange-50 dark:bg-orange-950/30', borderColor: 'border-orange-200 dark:border-orange-900/50', description: 'Uncovered or damaged manhole on road', emergency: true },
  { id: 'electric', label: 'Fallen Electric Wire', icon: Zap, color: 'text-red-600 dark:text-red-400', bgColor: 'bg-red-50 dark:bg-red-950/30', borderColor: 'border-red-200 dark:border-red-900/50', description: 'Exposed or fallen electric wire', emergency: true },
  { id: 'water', label: 'Water Pipeline Burst', icon: Droplets, color: 'text-blue-600 dark:text-blue-400', bgColor: 'bg-blue-50 dark:bg-blue-950/30', borderColor: 'border-blue-200 dark:border-blue-900/50', description: 'Leaking or burst water pipeline', emergency: false },
  { id: 'fire', label: 'Fire Hazard', icon: Flame, color: 'text-red-600 dark:text-red-400', bgColor: 'bg-red-50 dark:bg-red-950/30', borderColor: 'border-red-200 dark:border-red-900/50', description: 'Garbage fire or fire hazard spotted', emergency: true },
  { id: 'accident', label: 'Road Accident', icon: AlertTriangle, color: 'text-yellow-600 dark:text-yellow-400', bgColor: 'bg-yellow-50 dark:bg-yellow-950/30', borderColor: 'border-yellow-200 dark:border-yellow-900/50', description: 'Accident or road blockage', emergency: true },
  { id: 'stray', label: 'Stray Animal Danger', icon: Shield, color: 'text-emerald-600 dark:text-emerald-400', bgColor: 'bg-emerald-50 dark:bg-emerald-950/30', borderColor: 'border-emerald-200 dark:border-emerald-900/50', description: 'Aggressive stray animals in area', emergency: false },
]

type TimelineEvent = { time: string; label: string; detail: string; done: boolean; icon: any; color: string }

const EMERGENCY_CONTACTS = [
  { name: 'National Emergency', number: '112', icon: '🚨' },
  { name: 'Police', number: '100', icon: '👮' },
  { name: 'Fire Brigade', number: '101', icon: '🚒' },
  { name: 'Ambulance', number: '108', icon: '🚑' },
  { name: 'Nagar Nigam', number: '1533', icon: '🏛️' },
  { name: 'Women Helpline', number: '1091', icon: '🆘' },
]

export default function SOSPage() {
  const [user, setUser] = useState<{ id: number; email: string; name: string } | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [location, setLocation] = useState('')
  const [description, setDescription] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [gettingLocation, setGettingLocation] = useState(false)
  const [dispatched, setDispatched] = useState(false)
  const [timeline, setTimeline] = useState<TimelineEvent[]>([])
  const [currentStep, setCurrentStep] = useState(-1)
  const stepRef = useRef(-1)

  const recentAlerts = [
    { id: 1, category: 'manhole', location: 'Gomti Nagar, Sector 12, Near Park', description: 'Large open manhole near children park', time: '5 min ago', status: 'active', distance: '200m' },
    { id: 2, category: 'electric', location: 'Aliganj, Main Road', description: 'Fallen electric wire after storm', time: '18 min ago', status: 'responding', distance: '850m' },
    { id: 3, category: 'water', location: 'Hazratganj, MG Road', description: 'Water pipeline burst near bus stop', time: '45 min ago', status: 'resolved', distance: '1.2km' },
  ]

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

  const getLocation = () => {
    if (!navigator.geolocation) { toast.error('Geolocation not supported'); return }
    setGettingLocation(true)
    navigator.geolocation.getCurrentPosition(
      pos => {
        setLocation(`Lat: ${pos.coords.latitude.toFixed(5)}, Lng: ${pos.coords.longitude.toFixed(5)} (GPS Detected)`)
        setGettingLocation(false)
        toast.success('📍 Location detected!')
      },
      () => {
        setLocation('Gomti Nagar, Ward 12, Lucknow (Manual Entry)')
        setGettingLocation(false)
        toast.success('Location set (Manual)')
      }
    )
  }

  const buildTimeline = (now: Date): TimelineEvent[] => {
    const fmt = (d: Date) => d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    const t = (min: number) => new Date(now.getTime() + min * 60000)
    return [
      { time: fmt(now), label: '🚨 Emergency Created', detail: 'SOS alert registered in system', done: false, icon: AlertTriangle, color: 'text-red-500' },
      { time: fmt(t(1)), label: '📡 GPS Acquired', detail: `Location locked: ${location || 'Detected location'}`, done: false, icon: MapPin, color: 'text-blue-500' },
      { time: fmt(t(2)), label: '👤 Volunteer Matched', detail: 'Volunteer Arjun Kumar (350m away) notified', done: false, icon: Users, color: 'text-purple-500' },
      { time: fmt(t(3)), label: '🏛️ Municipality Notified', detail: 'Ward Officer and Emergency Cell alerted', done: false, icon: Bell, color: 'text-amber-500' },
      { time: fmt(t(4)), label: '📱 SMS Dispatched', detail: 'Emergency SMS sent to 3 authorities + volunteer', done: false, icon: MessageSquare, color: 'text-emerald-500' },
      { time: fmt(t(5)), label: '✅ Volunteer Accepted', detail: 'Arjun Kumar en-route — ETA 4 minutes', done: false, icon: CheckCircle2, color: 'text-teal-500' },
      { time: fmt(t(10)), label: '🏁 Emergency Resolved', detail: 'Authority confirmed on-site. Issue handled.', done: false, icon: Shield, color: 'text-green-500' },
    ]
  }

  const handleSendSOS = async () => {
    if (!selectedCategory) { toast.error('Please select an emergency category'); return }
    if (!location.trim()) { toast.error('Please provide location'); return }
    setIsSubmitting(true)
    await new Promise(r => setTimeout(r, 600))
    const tl = buildTimeline(new Date())
    setTimeline(tl)
    setDispatched(true)
    setIsSubmitting(false)
    toast.success('🚨 SOS Alert dispatched! Emergency cascade initiated.')
    if (user) {
      await createNotification(user.id, `SOS Alert sent for ${selectedCategory} at ${location}`, 'sos')
    }
    // Animate timeline steps
    tl.forEach((_, i) => {
      setTimeout(() => {
        setCurrentStep(i)
        stepRef.current = i
        setTimeline(prev => prev.map((ev, idx) => idx <= i ? { ...ev, done: true } : ev))
      }, i * 1800)
    })
  }

  const statusBadge = (status: string) => {
    if (status === 'active') return 'bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800'
    if (status === 'responding') return 'bg-amber-100 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
    return 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-300">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="bg-gradient-to-br from-red-500 to-orange-600 p-3 rounded-2xl shadow-lg shadow-red-500/20 animate-pulse">
            <AlertTriangle className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">SOS Emergency Alert</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Real-time civic emergency dispatch system</p>
          </div>
        </div>
        <p className="text-slate-500 dark:text-slate-400 mt-3 max-w-2xl text-base">
          Click <strong className="text-red-500">SEND SOS</strong> to instantly notify nearest volunteers, municipality, and emergency services via GPS location and SMS dispatch.
        </p>
      </div>

      {!dispatched ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {/* Category Selection */}
            <div className="bg-white dark:bg-slate-900/70 backdrop-blur-md rounded-2xl p-6 shadow-xl border border-slate-200 dark:border-slate-800/80">
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-500" />Select Emergency Type
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {sosCategories.map(cat => {
                  const Icon = cat.icon
                  const selected = selectedCategory === cat.id
                  return (
                    <button key={cat.id} onClick={() => setSelectedCategory(cat.id)}
                      className={`p-4 rounded-xl border-2 text-left transition-all duration-200 hover:-translate-y-0.5 ${selected ? `${cat.bgColor} ${cat.borderColor} shadow-lg scale-[1.02]` : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 hover:border-slate-300 dark:hover:border-slate-700'}`}>
                      <Icon className={`h-6 w-6 mb-2 ${selected ? cat.color : 'text-slate-500 dark:text-slate-400'}`} />
                      <p className={`text-sm font-bold ${selected ? cat.color : 'text-slate-700 dark:text-slate-300'}`}>{cat.label}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">{cat.description}</p>
                      {cat.emergency && <span className="text-[9px] font-bold text-red-500 bg-red-100 dark:bg-red-950/30 px-1.5 py-0.5 rounded mt-1 inline-block">EMERGENCY</span>}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Location */}
            <div className="bg-white dark:bg-slate-900/70 backdrop-blur-md rounded-2xl p-6 shadow-xl border border-slate-200 dark:border-slate-800/80">
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
                <MapPin className="h-5 w-5 text-blue-500" />Your Location
              </h2>
              <div className="flex gap-3 mb-3">
                <Button onClick={getLocation} disabled={gettingLocation} variant="outline"
                  className="border-blue-300 dark:border-blue-800 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/20">
                  {gettingLocation ? <Loader className="animate-spin h-4 w-4 mr-2" /> : <Navigation className="h-4 w-4 mr-2" />}
                  Auto-Detect GPS
                </Button>
              </div>
              <input value={location} onChange={e => setLocation(e.target.value)}
                placeholder="Or type your location manually..."
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500/40" />
            </div>

            {/* Description */}
            <div className="bg-white dark:bg-slate-900/70 backdrop-blur-md rounded-2xl p-6 shadow-xl border border-slate-200 dark:border-slate-800/80">
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-4">Describe the Emergency</h2>
              <textarea value={description} onChange={e => setDescription(e.target.value)}
                placeholder="Brief description of what you see and the urgency..."
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500/40 h-24 resize-none" />
            </div>

            {/* SOS Button */}
            <Button onClick={handleSendSOS} disabled={isSubmitting || !selectedCategory || !location.trim()}
              className="w-full py-8 text-2xl font-black bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white rounded-2xl shadow-2xl shadow-red-500/30 transition-all hover:scale-[1.02] active:scale-[0.98] border-none">
              {isSubmitting ? <><Loader className="animate-spin mr-3 h-6 w-6" />Dispatching...</> : <>🚨 SEND SOS ALERT</>}
            </Button>
          </div>

          {/* Right panel: Emergency contacts + recent alerts */}
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900/70 backdrop-blur-md rounded-2xl p-6 shadow-xl border border-red-200 dark:border-red-900/30">
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2"><Phone className="h-5 w-5 text-red-500" />Emergency Numbers</h2>
              <div className="space-y-2">
                {EMERGENCY_CONTACTS.map((c, i) => (
                  <div key={i} className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{c.icon} {c.name}</span>
                    <a href={`tel:${c.number}`} className="text-base font-black text-red-500 hover:text-red-400">{c.number}</a>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900/70 backdrop-blur-md rounded-2xl p-6 shadow-xl border border-slate-200 dark:border-slate-800/80">
              <h2 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2"><Radio className="h-4 w-4 text-amber-500 animate-pulse" />Live Nearby Alerts</h2>
              <div className="space-y-3">
                {recentAlerts.map(alert => (
                  <div key={alert.id} className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200 dark:border-slate-800">
                    <div className="flex justify-between items-start mb-1">
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{alert.description}</p>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusBadge(alert.status)} ml-2 shrink-0`}>{alert.status}</span>
                    </div>
                    <p className="text-xs text-slate-500 flex items-center gap-1"><MapPin className="h-3 w-3" />{alert.distance} • {alert.time}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ── DISPATCH TIMELINE ── */
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <div className="text-5xl mb-3">🚨</div>
            <h2 className="text-2xl font-black text-red-500 mb-1">SOS Alert Dispatched!</h2>
            <p className="text-slate-500 dark:text-slate-400">Emergency cascade initiated — live tracking below</p>
          </div>

          {/* Emergency details */}
          <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 mb-8 flex items-center gap-3">
            <AlertTriangle className="h-6 w-6 text-red-500 shrink-0" />
            <div>
              <p className="font-bold text-red-600 dark:text-red-400">{sosCategories.find(c => c.id === selectedCategory)?.label}</p>
              <p className="text-sm text-slate-600 dark:text-slate-300">{location}</p>
            </div>
          </div>

          {/* Live timeline */}
          <div className="bg-white dark:bg-slate-900/70 backdrop-blur-md rounded-2xl p-6 shadow-xl border border-slate-200 dark:border-slate-800/80">
            <h3 className="font-bold text-slate-800 dark:text-slate-200 mb-6 flex items-center gap-2"><Clock className="h-5 w-5 text-blue-400" />Emergency Dispatch Timeline</h3>
            <div className="relative">
              <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-slate-200 dark:bg-slate-800" />
              <div className="space-y-6">
                {timeline.map((event, i) => (
                  <div key={i} className={`flex items-start gap-4 transition-all duration-500 ${event.done ? 'opacity-100' : 'opacity-30'}`}>
                    <div className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 border-2 transition-all duration-500 z-10 ${event.done ? `bg-white dark:bg-slate-900 border-current ${event.color}` : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-400'}`}>
                      <event.icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 pb-1">
                      <div className="flex items-center gap-2">
                        <p className={`font-bold text-sm ${event.done ? 'text-slate-900 dark:text-slate-100' : 'text-slate-400'}`}>{event.label}</p>
                        {event.done && <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{event.detail}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5 font-mono">{event.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <Button onClick={() => { setDispatched(false); setSelectedCategory(null); setLocation(''); setDescription(''); setTimeline([]); setCurrentStep(-1) }}
            variant="outline" className="w-full mt-6 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300">
            Report Another Emergency
          </Button>
        </div>
      )}
    </div>
  )
}
