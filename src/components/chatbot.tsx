'use client'

import { useState, useEffect, useRef } from 'react'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { Send, Loader2, Mic, MessageSquare, X } from 'lucide-react'
import toast, { Toaster } from 'react-hot-toast'

// Add type declarations for SpeechRecognition
declare global {
  interface Window {
    SpeechRecognition: any
    webkitSpeechRecognition: any
  }
}

type Message = {
  role: 'user' | 'assistant'
  content: string
}

export default function FloatingWasteChatbot() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: "Hello 👋 मैं Ecobot हूँ! Ask me anything about waste segregation, e-waste, composting, recycling, or government schemes." }
  ])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [error, setError] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const confettiRef = useRef<any>(null)

  // Load canvas-confetti only on client
  useEffect(() => {
    import('canvas-confetti').then((module) => {
      confettiRef.current = module.default
    })
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  const isHindi = (text: string) => /[\u0900-\u097F]/.test(text)

  const handleVoiceInput = () => {
      const SpeechRecognitionConstructor =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
      if (!SpeechRecognitionConstructor) {
        toast.error('Speech recognition is not supported in this browser.')
        return
      }
      const recognition = new SpeechRecognitionConstructor()
      recognition.lang = 'hi-IN'
      recognition.start()
      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript
        setInput(transcript)
        handleSend(transcript)
      }
    }

  const triggerConfetti = () => {
    if (confettiRef.current) {
      confettiRef.current({ particleCount: 50, spread: 70, origin: { y: 0.6 } })
    }
  }

  const handleSend = async (msg?: string) => {
    const messageText = msg ?? input
    if (!messageText.trim() || isLoading) return

    const userMessage: Message = { role: 'user', content: messageText.trim() }
    setMessages(prev => [...prev, userMessage])
    setInput('')

    triggerConfetti()

    const successKeywords = ['plastic', 'wet', 'e-waste', 'compost', 'scheme']
    if (successKeywords.some(k => messageText.toLowerCase().includes(k))) {
      toast.success('🎉 Congratulations! You are learning to manage waste properly!')
      if (confettiRef.current) {
        confettiRef.current({ particleCount: 80, spread: 100, origin: { y: 0.5 } })
      }
    }

    setIsLoading(true)
    setIsTyping(true)
    setError('')

    try {
      const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_AI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY
      const isMock = !API_KEY || API_KEY === 'YOUR_GEMINI_API_KEY_HERE' || API_KEY.startsWith('YOUR_')

      if (isMock) {
        setTimeout(() => {
          let aiText = "Thank you for asking! I'm here to help you learn about waste management. Try asking about plastic, wet waste, e-waste, composting, or government schemes.";
          aiText = generateWasteReply(messageText, aiText);
          const assistantMessage: Message = { role: 'assistant', content: aiText + " (Demo Mode)" }
          setMessages(prev => [...prev, assistantMessage])
          
          const utterance = new SpeechSynthesisUtterance(aiText)
          utterance.lang = isHindi(messageText) ? 'hi-IN' : 'en-US'
          speechSynthesis.speak(utterance)
          
          setIsLoading(false)
          setIsTyping(false)
        }, 1000);
        return;
      }

      const genAI = new GoogleGenerativeAI(API_KEY)
      const model = genAI.getGenerativeModel({ model: "gemini-pro" })

      const prompt = `You are a friendly waste management assistant. Answer clearly about waste segregation, e-waste, composting, recycling, government schemes, and climate tips. Respond in the language of the user input. User asked: "${messageText}"`

      const result = await model.generateContent(prompt)
      let aiText = await result.response.text()

      aiText = generateWasteReply(messageText, aiText)

      const assistantMessage: Message = { role: 'assistant', content: aiText }
      setMessages(prev => [...prev, assistantMessage])

      const utterance = new SpeechSynthesisUtterance(aiText)
      utterance.lang = isHindi(messageText) ? 'hi-IN' : 'en-US'
      speechSynthesis.speak(utterance)
    } catch (err) {
      console.error('Chatbot API error, falling back to local handler:', err)
      let aiText = "Thank you for asking! I'm here to help you learn about waste management. Try asking about plastic, wet waste, e-waste, composting, or government schemes.";
      aiText = generateWasteReply(messageText, aiText);
      const assistantMessage: Message = { role: 'assistant', content: aiText + " (Fallback Mode)" }
      setMessages(prev => [...prev, assistantMessage])
    } finally {
      if (!isMock) {
        setIsLoading(false)
        setIsTyping(false)
      }
    }
  }

  const generateWasteReply = (inputText: string, aiText: string) => {
    const text = inputText.toLowerCase()
    if (/plastic|प्लास्टिक/.test(text)) return isHindi(inputText) ? "प्लास्टिक को 🔵 नीले बिन में डालें।" : "Dispose plastics in the 🔵 Blue Recyclable Bin."
    if (/wet|organic|food|गीला|कचरा/.test(text)) return isHindi(inputText) ? "गीला/ऑर्गेनिक कचरा → 🟢 ग्रीन बिन → घर पर कंपोस्ट करें।" : "Wet waste (food/veg) → 🟢 Green Bin → compostable at home."
    if (/ewaste|battery|mobile|electronics|ई-वेस्ट/.test(text)) return isHindi(inputText) ? "ई-वेस्ट (बैटरी, मोबाइल, इलेक्ट्रॉनिक्स) → अधिकृत ई-वेस्ट केंद्र में जमा करें।" : "E-waste (batteries, mobiles, electronics) → drop at authorized e-waste collection centers."
    if (/compost|कंपोस्ट/.test(text)) return isHindi(inputText) ? "रसोई कचरे को 20–30 दिन में कंपोस्ट करें, मिट्टी और सूक्ष्मजीव का प्रयोग करें।" : "You can compost kitchen waste at home in 20–30 days using a simple bin with soil & microbes."
    if (/scheme|swachh|योजना/.test(text)) return isHindi(inputText) ? "स्वच्छ भारत मिशन योजनाओं के लिए देखें: https://swachhbharatmission.gov.in" : "Check Swachh Bharat Mission schemes here: https://swachhbharatmission.gov.in"
    if (/carbon|climate|environment|कार्बन|जलवायु|पर्यावरण/.test(text)) return isHindi(inputText) ? "सही तरीके से कचरा अलग करने से CO₂ उत्सर्जन कम होता है 🌍!" : "Proper segregation reduces CO₂ emissions 🌍, equivalent to planting trees!"
    return aiText
  }

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <Toaster position="top-right" reverseOrder={false} />

      {/* Toggle Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="rounded-full w-14 h-14 flex items-center justify-center bg-gradient-to-br from-green-400 to-green-600 hover:from-green-500 hover:to-green-700 text-white shadow-lg transform hover:scale-110 transition"
        >
          <MessageSquare className="w-6 h-6" />
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div className="w-80 max-w-xs bg-white rounded-xl shadow-xl flex flex-col overflow-hidden animate-slide-up">
          {/* Header */}
          <div className="flex justify-between items-center p-2 bg-gradient-to-r from-green-400 to-green-600 rounded-t-xl">
            <h2 className="text-white font-semibold text-lg">Shifraa 🤖</h2>
            <button
              onClick={() => setIsOpen(false)}
              className="p-0 text-white hover:bg-green-500 rounded-full"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 p-3 overflow-y-auto h-64 space-y-2">
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`px-3 py-2 rounded-lg max-w-[70%] break-words transform hover:scale-105 transition ${
                  msg.role === 'user' ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-800'
                }`}>
                  {msg.content}
                </div>
              </div>
            ))}
            {isTyping && <div className="italic text-gray-500 text-sm">Shifraa is typing...</div>}
            {error && <div className="text-red-500 text-center">{error}</div>}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Buttons */}
          <div className="flex flex-wrap gap-2 p-2 bg-white border-t">
            {['Plastic', 'Wet Waste', 'E-waste', 'Compost', 'Schemes'].map((item) => (
              <button
                key={item}
                onClick={() => handleSend(item)}
                className="px-3 py-1 bg-green-500 text-white rounded-full hover:bg-green-600 transition"
              >
                {item}
              </button>
            ))}
          </div>

          {/* Input + Voice */}
          <div className="p-3 border-t border-gray-200 flex items-center space-x-2">
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Type or speak your query..."
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
            />
            <button
              onClick={handleVoiceInput}
              className="p-2 rounded-full bg-green-500 hover:bg-green-600 text-white"
            >
              <Mic className="w-5 h-5" />
            </button>
            <button
              onClick={() => handleSend()}
              className="p-2 rounded-full bg-green-600 hover:bg-green-700 text-white shadow-lg"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
