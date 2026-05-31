'use client'
import { useState } from 'react'
import { Bot, Send, Loader, Copy, Mail, Twitter, FileText, ChevronRight, Zap, MapPin, Building2, AlertCircle, CheckCircle2, Phone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { GoogleGenerativeAI } from "@google/generative-ai"
import { toast } from 'react-hot-toast'

const geminiApiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;

type AssistantResponse = {
  category: string
  severity: string
  authority: string
  authorityContact: string
  complaintLetter: string
  emailDraft: string
  tweetDraft: string
  suggestedActions: string[]
  estimatedResolutionTime: string
  relatedDepartments: string[]
}

export default function AssistantPage() {
  const [userInput, setUserInput] = useState('')
  const [response, setResponse] = useState<AssistantResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState<'input' | 'result'>('input')

  const sampleIssues = [
    "Mere area me street light 2 hafte se kharab hai",
    "Gomti Nagar me road pe bahut bada pothole hai, accident ho sakta hai",
    "Colony me garbage collector 5 din se nahi aaya",
    "Park me nali overflow ho rahi hai, badbu aa rahi hai",
    "School ke paas footpath tuta hua hai, bachche gir jaate hain",
    "Water supply subah 6 baje se nahi aa rahi",
  ]

  const handleAnalyze = async () => {
    if (!userInput.trim()) {
      toast.error('Please describe your issue')
      return
    }

    setLoading(true)
    try {
      const genAI = new GoogleGenerativeAI(geminiApiKey!);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

      const prompt = `You are an AI-powered civic complaint assistant for Indian cities. A citizen has reported the following issue:

"${userInput}"

Analyze this issue and generate a complete action plan. Return ONLY valid JSON (no markdown, no explanation):

{
  "category": "Category of issue (e.g., Street Lighting, Road Maintenance, Waste Management, Water Supply, Drainage, Public Safety)",
  "severity": "Low/Medium/High/Critical",
  "authority": "Name of responsible government authority/department (Indian context, e.g., Lucknow Municipal Corporation, PWD, Jal Nigam)",
  "authorityContact": "Phone number or email of authority (use realistic Indian helpline numbers)",
  "complaintLetter": "Write a formal complaint letter in English (4-5 sentences, professional tone, include reference to the issue location and urgency)",
  "emailDraft": "Write a ready-to-send email with Subject line and body (professional, include urgency level)",
  "tweetDraft": "Write a Twitter/X post tagging relevant authorities (@handle format), include hashtags, keep under 280 characters",
  "suggestedActions": ["Action 1", "Action 2", "Action 3", "Action 4"],
  "estimatedResolutionTime": "Expected resolution timeframe (e.g., 3-5 working days)",
  "relatedDepartments": ["Department 1", "Department 2"]
}`

      const result = await model.generateContent(prompt);
      const responseText = await result.response.text();
      let text = responseText;
      if (text.startsWith('\`\`\`json')) {
        text = text.replace(/\`\`\`json/g, '').replace(/\`\`\`/g, '').trim();
      } else if (text.startsWith('\`\`\`')) {
        text = text.replace(/\`\`\`/g, '').trim();
      }

      const parsed = JSON.parse(text) as AssistantResponse
      setResponse(parsed)
      setStep('result')
      toast.success('AI has generated your complete action plan!')
    } catch (error) {
      console.error('Error:', error)
      toast.error('Failed to analyze. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text)
    toast.success(`${label} copied to clipboard!`)
  }

  const getSeverityColor = (severity: string) => {
    switch (severity?.toLowerCase()) {
      case 'critical': return 'bg-red-100 text-red-700 border-red-200'
      case 'high': return 'bg-orange-100 text-orange-700 border-orange-200'
      case 'medium': return 'bg-yellow-100 text-yellow-700 border-yellow-200'
      default: return 'bg-green-100 text-green-700 border-green-200'
    }
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="bg-gradient-to-br from-blue-600 to-cyan-500 p-3 rounded-2xl shadow-lg">
            <Bot className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-800">AI Community Assistant</h1>
            <p className="text-gray-500 text-sm">Describe your issue → Get instant action</p>
          </div>
        </div>
        <p className="text-gray-600 mt-3 max-w-2xl text-lg">
          Simply describe a civic issue in <strong>Hindi or English</strong>. AI will automatically detect the category, identify the authority, generate a complaint, and draft emails & tweets.
        </p>
      </div>

      {step === 'input' && (
        <div className="space-y-6">
          {/* Input Box */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Zap className="h-5 w-5 text-blue-500" />
              Describe Your Issue
            </h2>
            <textarea
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              placeholder="e.g., Mere area me street light 2 hafte se kharab hai..."
              className="w-full px-5 py-4 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none h-36 text-lg"
            />
            <Button
              onClick={handleAnalyze}
              disabled={loading || !userInput.trim()}
              className="w-full mt-4 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white py-6 rounded-xl text-lg font-semibold shadow-lg transition-all hover:scale-[1.01]"
            >
              {loading ? (
                <>
                  <Loader className="animate-spin mr-3 h-5 w-5" />
                  AI is analyzing your issue...
                </>
              ) : (
                <>
                  <Bot className="mr-3 h-5 w-5" />
                  Generate Action Plan
                </>
              )}
            </Button>
          </div>

          {/* Sample Issues */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4">Try these examples</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {sampleIssues.map((issue, i) => (
                <button
                  key={i}
                  onClick={() => setUserInput(issue)}
                  className="text-left p-4 rounded-xl border border-gray-100 hover:border-blue-200 hover:bg-blue-50 transition-all text-sm text-gray-600 hover:text-blue-700 flex items-start gap-2"
                >
                  <ChevronRight className="h-4 w-4 shrink-0 mt-0.5 text-blue-400" />
                  {issue}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {step === 'result' && response && (
        <div className="space-y-6">
          {/* Back Button */}
          <Button
            variant="ghost"
            onClick={() => { setStep('input'); setResponse(null); }}
            className="text-gray-500 hover:text-gray-700"
          >
            ← Report Another Issue
          </Button>

          {/* Issue Summary */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex flex-wrap gap-3 items-center mb-4">
              <span className={`px-4 py-1.5 rounded-full text-sm font-bold border ${getSeverityColor(response.severity)}`}>
                {response.severity} Severity
              </span>
              <span className="px-4 py-1.5 rounded-full text-sm font-bold bg-blue-100 text-blue-700 border border-blue-200">
                {response.category}
              </span>
            </div>
            <div className="bg-gray-50 rounded-xl p-4 mb-4">
              <p className="text-sm text-gray-500 font-medium mb-1">Your Issue:</p>
              <p className="text-gray-800 font-medium">&ldquo;{userInput}&rdquo;</p>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              Estimated Resolution: <strong className="text-gray-700">{response.estimatedResolutionTime}</strong>
            </div>
          </div>

          {/* Authority Info */}
          <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-2xl p-6 border border-blue-100">
            <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Building2 className="h-5 w-5 text-blue-600" />
              Responsible Authority
            </h2>
            <div className="flex flex-col sm:flex-row justify-between gap-4">
              <div>
                <p className="text-xl font-bold text-blue-800">{response.authority}</p>
                <p className="text-sm text-gray-600 mt-1 flex items-center gap-1">
                  <Phone className="h-3 w-3" /> {response.authorityContact}
                </p>
                <div className="flex flex-wrap gap-2 mt-3">
                  {response.relatedDepartments.map((dept, i) => (
                    <span key={i} className="px-3 py-1 bg-white rounded-lg text-xs font-medium text-gray-600 border border-gray-200">{dept}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Suggested Actions */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Zap className="h-5 w-5 text-yellow-500" />
              Suggested Actions
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {response.suggestedActions.map((action, i) => (
                <div key={i} className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl">
                  <div className="bg-blue-100 text-blue-600 rounded-lg p-1.5 text-xs font-bold shrink-0">
                    {i + 1}
                  </div>
                  <p className="text-sm text-gray-700">{action}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Complaint Letter */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <FileText className="h-5 w-5 text-green-500" />
                Formal Complaint Letter
              </h2>
              <Button variant="ghost" size="sm" onClick={() => copyToClipboard(response.complaintLetter, 'Complaint letter')}>
                <Copy className="h-4 w-4 mr-1" /> Copy
              </Button>
            </div>
            <div className="bg-gray-50 rounded-xl p-5 font-mono text-sm text-gray-700 whitespace-pre-wrap leading-relaxed border border-gray-200">
              {response.complaintLetter}
            </div>
          </div>

          {/* Email Draft */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <Mail className="h-5 w-5 text-red-500" />
                Email Draft (Ready to Send)
              </h2>
              <Button variant="ghost" size="sm" onClick={() => copyToClipboard(response.emailDraft, 'Email draft')}>
                <Copy className="h-4 w-4 mr-1" /> Copy
              </Button>
            </div>
            <div className="bg-gray-50 rounded-xl p-5 text-sm text-gray-700 whitespace-pre-wrap leading-relaxed border border-gray-200">
              {response.emailDraft}
            </div>
          </div>

          {/* Tweet Draft */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <Twitter className="h-5 w-5 text-blue-400" />
                Tweet Draft (Ready to Post)
              </h2>
              <Button variant="ghost" size="sm" onClick={() => copyToClipboard(response.tweetDraft, 'Tweet')}>
                <Copy className="h-4 w-4 mr-1" /> Copy
              </Button>
            </div>
            <div className="bg-blue-50 rounded-xl p-5 text-sm text-gray-800 border border-blue-100">
              <p>{response.tweetDraft}</p>
              <p className="text-xs text-gray-400 mt-2">{response.tweetDraft.length}/280 characters</p>
            </div>
            <a
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(response.tweetDraft)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-3"
            >
              <Button className="bg-blue-400 hover:bg-blue-500 text-white rounded-xl">
                <Twitter className="h-4 w-4 mr-2" /> Post on X (Twitter)
              </Button>
            </a>
          </div>
        </div>
      )}
    </div>
  )
}
