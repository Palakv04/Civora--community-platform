/*'use client'
import { useState } from 'react'
import { User, Mail, Phone, MapPin, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'

type UserSettings = {
  name: string
  email: string
  phone: string
  address: string
  notifications: boolean
}

export default function SettingsPage() {
   const [lang, setLang] = useState("English")
  const [settings, setSettings] = useState<UserSettings>({
    name: 'John Doe',
    email: 'john.doe@example.com',
    phone: '+1 234 567 8900',
    address: '123 Eco Street, Green City, 12345',
    notifications: true,
  })

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target
    setSettings(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // Here you would typically send the updated settings to your backend
    console.log('Updated settings:', settings)
    alert('Settings updated successfully!')
  }

  return (
    <div>
      <div className="p-8">
        <h1 className="text-xl font-bold mb-4">⚙️ Settings</h1>
        <label className="block mb-2">Choose Language:</label>
        <select 
          value={lang}
          onChange={(e) => setLang(e.target.value)}
          className="border p-2 rounded"
        >
          <option>English</option>
          <option>हिंदी</option>
          <option>मराठी</option>
          <option>தமிழ்</option>
        </select>

        <div className="mt-6 p-4 bg-white rounded shadow">
          🎙️ <b>Voice Reporting:</b> Say “Report Plastic Waste” → system logs automatically.
        </div>
      </div>
      <div className="p-8 max-w-2xl mx-auto">
        <h1 className="text-3xl font-semibold mb-6 text-gray-800">Account Settings</h1>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
            <div className="relative">
              <input
                type="text"
                id="name"
                name="name"
                value={settings.name}
                onChange={handleInputChange}
                className="pl-10 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-green-500 focus:border-green-500"
              />
              <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            </div>
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
            <div className="relative">
              <input
                type="email"
                id="email"
                name="email"
                value={settings.email}
                onChange={handleInputChange}
                className="pl-10 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-green-500 focus:border-green-500"
              />
              <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            </div>
          </div>

          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
            <div className="relative">
              <input
                type="tel"
                id="phone"
                name="phone"
                value={settings.phone}
                onChange={handleInputChange}
                className="pl-10 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-green-500 focus:border-green-500"
              />
              <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            </div>
          </div>

          <div>
            <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-1">Address</label>
            <div className="relative">
              <input
                type="text"
                id="address"
                name="address"
                value={settings.address}
                onChange={handleInputChange}
                className="pl-10 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-green-500 focus:border-green-500"
              />
              <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            </div>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="notifications"
              name="notifications"
              checked={settings.notifications}
              onChange={handleInputChange}
              className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
            />
            <label htmlFor="notifications" className="ml-2 block text-sm text-gray-700">
              Receive email notifications
            </label>
          </div>

          <Button type="submit" className="w-full bg-green-500 hover:bg-green-600 text-white">
            <Save className="w-4 h-4 mr-2" />
            Save Changes
          </Button>
        </form>
      </div>
    </div>
  )
}*/
'use client'
import { useState } from 'react'
import { User, Mail, Phone, MapPin, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'

type UserSettings = {
  name: string
  email: string
  phone: string
  address: string
  notifications: boolean
}

export default function SettingsPage() {
  const [lang, setLang] = useState("English")
  const [settings, setSettings] = useState<UserSettings>({
    name: 'John Doe',
    email: 'john.doe@example.com',
    phone: '+1 234 567 8900',
    address: '123 Eco Street, Green City, 12345',
    notifications: true,
  })

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target
    setSettings(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    console.log('Updated settings:', settings)
    alert('Settings updated successfully!')
  }

  return (
    <div className="min-h-screen py-8 bg-white text-gray-800">
      {/* Language & Voice Box */}
      <div className="max-w-3xl mx-auto px-4">
        <h1 className="text-2xl font-bold mb-4">⚙️ Settings</h1>
        
        <label className="block mb-2 font-medium">Choose Language:</label>
        <select 
          value={lang}
          onChange={(e) => setLang(e.target.value)}
          className="w-full p-2 border border-gray-300 rounded-md bg-white focus:ring-1 focus:ring-green-400 focus:border-green-400 mb-6"
        >
          <option>English</option>
          <option>हिंदी</option>
          <option>मराठी</option>
          <option>தமிழ்</option>
        </select>

        <div className="p-5 bg-white rounded-xl border border-gray-200">
          🎙️ <b>Voice Reporting:</b> Say “Report Plastic Waste” → system logs automatically.
        </div>
      </div>

      {/* Account Settings Form */}
      <div className="max-w-3xl mx-auto px-4 mt-8 bg-white rounded-xl border border-gray-200 p-8">
        <h1 className="text-3xl font-semibold mb-6">Account Settings</h1>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {[
            { label: 'Full Name', name: 'name', type: 'text', icon: User },
            { label: 'Email Address', name: 'email', type: 'email', icon: Mail },
            { label: 'Phone Number', name: 'phone', type: 'tel', icon: Phone },
            { label: 'Address', name: 'address', type: 'text', icon: MapPin },
          ].map(({ label, name, type, icon: Icon }) => (
            <div key={name}>
              <label htmlFor={name} className="block text-sm font-medium mb-1">{label}</label>
              <div className="relative">
                <input
                  type={type}
                  id={name}
                  name={name}
                  value={settings[name as keyof UserSettings]}
                  onChange={handleInputChange}
                  className="pl-10 w-full px-4 py-2 border border-gray-300 rounded-lg bg-white focus:ring-1 focus:ring-green-400 focus:border-green-400 transition"
                />
                <Icon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
              </div>
            </div>
          ))}

          <div className="flex items-center">
            <input
              type="checkbox"
              id="notifications"
              name="notifications"
              checked={settings.notifications}
              onChange={handleInputChange}
              className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
            />
            <label htmlFor="notifications" className="ml-2 text-sm">
              Receive email notifications
            </label>
          </div>

          <Button type="submit" className="w-full bg-green-500 hover:bg-green-600 text-white flex items-center justify-center transition">
            <Save className="w-4 h-4 mr-2" />
            Save Changes
          </Button>
        </form>
      </div>
    </div>
  )
}
