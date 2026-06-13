'use client'
import { useState } from 'react'
import { Bot, Send, Loader, Copy, Mail, Twitter, FileText, ChevronRight, Zap, MapPin, Building2, AlertCircle, CheckCircle2, Phone, ArrowLeft } from 'lucide-react'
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
    const isMock = !geminiApiKey || geminiApiKey === 'YOUR_GEMINI_API_KEY_HERE' || geminiApiKey.startsWith('YOUR_');

    if (isMock) {
      setTimeout(() => {
        let category = "Street Lighting";
        let authority = "Lucknow Municipal Corporation";
        const inputLower = userInput.toLowerCase();
        if (inputLower.includes('road') || inputLower.includes('pothole') || inputLower.includes('sadak')) {
          category = "Road Maintenance";
          authority = "Public Works Department (PWD)";
        } else if (inputLower.includes('garbage') || inputLower.includes('kachra') || inputLower.includes('waste') || inputLower.includes('dustbin')) {
          category = "Waste Management";
          authority = "Lucknow Municipal Corporation (Solid Waste Dept)";
        } else if (inputLower.includes('water') || inputLower.includes('pani') || inputLower.includes('supply')) {
          category = "Water Supply";
          authority = "Jal Nigam / Jal Sansthan";
        } else if (inputLower.includes('drain') || inputLower.includes('nali') || inputLower.includes('overflow')) {
          category = "Drainage";
          authority = "Lucknow Municipal Corporation (Drainage Dept)";
        }

        const mockResponse: AssistantResponse = {
          category,
          severity: "High",
          authority,
          authorityContact: "1800-180-3012 (Grievance Cell)",
          complaintLetter: `To,\nThe Commissioner,\n${authority},\nLucknow, Uttar Pradesh.\n\nSubject: Urgent complaint regarding ${category.toLowerCase()} issues in our locality.\n\nRespected Sir/Madam,\n\nI am writing on behalf of the residents of our area to bring to your urgent attention the issue of: "${userInput}". This issue has been persisting for several days and is causing immense inconvenience, health hazards, and safety risks to all commuters and residents, especially children and the elderly.\n\nWe request you to kindly direct the concerned team to inspect the location and resolve the issue on high priority.\n\nThanking you,\nConcerned Citizen`,
          emailDraft: `Subject: Urgent Attention Required - ${category} Grievance at Lucknow\n\nRespected Sir/Madam,\n\nI wish to report a critical issue regarding ${category.toLowerCase()} in our neighborhood.\n\nDescription of the Issue: "${userInput}"\n\nThis is creating safety hazards and daily disturbance. We request your immediate intervention.\n\nBest Regards,\nConcerned Resident`,
          tweetDraft: `Urgent! Requesting @nagarnigamlko to look into critical ${category.toLowerCase()} issues: "${userInput.slice(0, 100)}...". Residents are facing severe issues daily. Please resolve! #CleanLucknow #CivicGrievance`,
          suggestedActions: [
            "Log this complaint on the official Swachhata / Municipal mobile app",
            "Get a signed letter from 5-10 residents and submit it to the local ward Corporator",
            "Follow up on Twitter tagging the municipal commissioner & local administrative heads",
            "Organize a community drive to temporarily mark/barricade any safety hazards"
          ],
          estimatedResolutionTime: "3-5 working days",
          relatedDepartments: ["Public Grievance Cell", "Maintenance Division", "Area Inspector office"]
        };
        
        setResponse(mockResponse);
        setStep('result');
        setLoading(false);
        toast.success('AI has generated your complete action plan! (Demo Mode)');
      }, 1500);
      return;
    }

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
      if (text.startsWith('```json')) {
        text = text.replace(/```json/g, '').replace(/```/g, '').trim();
      } else if (text.startsWith('```')) {
        text = text.replace(/```/g, '').trim();
      }

      const parsed = JSON.parse(text) as AssistantResponse
      setResponse(parsed)
      setStep('result')
      toast.success('AI has generated your complete action plan!')
    } catch (error) {
      console.error('Error in AI analysis, falling back to mock plan:', error)
      let category = "Street Lighting";
      let authority = "Lucknow Municipal Corporation";
      const inputLower = userInput.toLowerCase();
      if (inputLower.includes('sadak') || inputLower.includes('road')) {
        category = "Road Maintenance";
        authority = "PWD";
      }
      const mockResponse: AssistantResponse = {
        category,
        severity: "High",
        authority,
        authorityContact: "1800-180-3012",
        complaintLetter: `Dear Commissioner,\nI am writing to file a complaint regarding the issue: "${userInput}". This needs immediate resolution.`,
        emailDraft: `Subject: Complaint regarding issue\n\nRespected Sir,\nI want to report the issue: "${userInput}".`,
        tweetDraft: `Please resolve this issue: "${userInput.slice(0, 100)}..." @nagarnigamlko`,
        suggestedActions: ["File an online grievance", "Follow up with authority"],
        estimatedResolutionTime: "4-5 working days",
        relatedDepartments: ["Public Works"]
      };
      setResponse(mockResponse);
      setStep('result');
      toast.success('AI has generated your complete action plan! (Fallback Mode)')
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
      case 'critical': return 'bg-red-500/15 text-red-400 border-red-500/30'
      case 'high': return 'bg-orange-500/15 text-orange-400 border-orange-500/30'
      case 'medium': return 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30'
      default: return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
    }
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto text-slate-100 animate-in fade-in slide-in-from-bottom-4 duration-300">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="bg-gradient-to-br from-blue-500 to-cyan-500 p-3 rounded-2xl shadow-lg shadow-blue-500/20">
            <Bot className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-slate-100">AI Community Assistant</h1>
            <p className="text-slate-400 text-sm">Describe your issue → Get instant action</p>
          </div>
        </div>
        <p className="text-slate-400 mt-3 max-w-2xl text-lg">
          Simply describe a civic issue in <strong className="text-slate-200">Hindi or English</strong>. AI will automatically detect the category, identify the authority, generate a complaint, and draft emails & tweets.
        </p>
      </div>

      {step === 'input' && (
        <div className="space-y-6">
          {/* Input Box */}
          <div className="bg-slate-900/70 backdrop-blur-md rounded-2xl p-6 shadow-xl border border-slate-800/80">
            <h2 className="text-lg font-bold text-slate-100 mb-4 flex items-center gap-2">
              <Zap className="h-5 w-5 text-blue-400" />
              Describe Your Issue
            </h2>
            <textarea
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              placeholder="e.g., Mere area me street light 2 hafte se kharab hai..."
              className="w-full px-5 py-4 bg-slate-950/80 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 resize-none h-36 text-lg text-slate-100 placeholder-slate-500 transition-all"
            />
            <Button
              onClick={handleAnalyze}
              disabled={loading || !userInput.trim()}
              className="w-full mt-4 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white py-6 rounded-xl text-lg font-semibold shadow-lg shadow-blue-500/20 transition-all hover:scale-[1.01] hover:shadow-blue-500/30"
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
          <div className="bg-slate-900/70 backdrop-blur-md rounded-2xl p-6 shadow-xl border border-slate-800/80">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Try these examples</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {sampleIssues.map((issue, i) => (
                <button
                  key={i}
                  onClick={() => setUserInput(issue)}
                  className="text-left p-4 rounded-xl border border-slate-800 bg-slate-950/50 hover:border-blue-500/40 hover:bg-blue-500/5 transition-all text-sm text-slate-400 hover:text-blue-300 flex items-start gap-2 group"
                >
                  <ChevronRight className="h-4 w-4 shrink-0 mt-0.5 text-blue-500/50 group-hover:text-blue-400 transition-colors" />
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
            className="text-slate-400 hover:text-slate-100 hover:bg-slate-800/50"
          >
            <ArrowLeft className="h-4 w-4 mr-2" /> Report Another Issue
          </Button>

          {/* Issue Summary */}
          <div className="bg-slate-900/70 backdrop-blur-md rounded-2xl p-6 shadow-xl border border-slate-800/80">
            <div className="flex flex-wrap gap-3 items-center mb-4">
              <span className={`px-4 py-1.5 rounded-full text-sm font-bold border ${getSeverityColor(response.severity)}`}>
                {response.severity} Severity
              </span>
              <span className="px-4 py-1.5 rounded-full text-sm font-bold bg-blue-500/15 text-blue-400 border border-blue-500/30">
                {response.category}
              </span>
            </div>
            <div className="bg-slate-950/80 rounded-xl p-4 mb-4 border border-slate-800/50">
              <p className="text-sm text-slate-500 font-medium mb-1">Your Issue:</p>
              <p className="text-slate-200 font-medium">&ldquo;{userInput}&rdquo;</p>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              Estimated Resolution: <strong className="text-slate-200">{response.estimatedResolutionTime}</strong>
            </div>
          </div>

          {/* Authority Info */}
          <div className="bg-gradient-to-r from-blue-500/10 to-cyan-500/10 rounded-2xl p-6 border border-blue-500/20 backdrop-blur-md">
            <h2 className="text-lg font-bold text-slate-100 mb-4 flex items-center gap-2">
              <Building2 className="h-5 w-5 text-blue-400" />
              Responsible Authority
            </h2>
            <div className="flex flex-col sm:flex-row justify-between gap-4">
              <div>
                <p className="text-xl font-bold text-blue-300">{response.authority}</p>
                <p className="text-sm text-slate-400 mt-1 flex items-center gap-1">
                  <Phone className="h-3 w-3" /> {response.authorityContact}
                </p>
                <div className="flex flex-wrap gap-2 mt-3">
                  {response.relatedDepartments.map((dept, i) => (
                    <span key={i} className="px-3 py-1 bg-slate-950/80 rounded-lg text-xs font-medium text-slate-400 border border-slate-800">{dept}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Suggested Actions */}
          <div className="bg-slate-900/70 backdrop-blur-md rounded-2xl p-6 shadow-xl border border-slate-800/80">
            <h2 className="text-lg font-bold text-slate-100 mb-4 flex items-center gap-2">
              <Zap className="h-5 w-5 text-yellow-400" />
              Suggested Actions
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {response.suggestedActions.map((action, i) => (
                <div key={i} className="flex items-start gap-3 p-4 bg-slate-950/60 rounded-xl border border-slate-800/50">
                  <div className="bg-blue-500/15 text-blue-400 rounded-lg p-1.5 text-xs font-bold shrink-0 border border-blue-500/20">
                    {i + 1}
                  </div>
                  <p className="text-sm text-slate-300">{action}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Complaint Letter */}
          <div className="bg-slate-900/70 backdrop-blur-md rounded-2xl p-6 shadow-xl border border-slate-800/80">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                <FileText className="h-5 w-5 text-emerald-400" />
                Formal Complaint Letter
              </h2>
              <Button variant="ghost" size="sm" onClick={() => copyToClipboard(response.complaintLetter, 'Complaint letter')} className="text-slate-400 hover:text-slate-100 hover:bg-slate-800/50">
                <Copy className="h-4 w-4 mr-1" /> Copy
              </Button>
            </div>
            <div className="bg-slate-950/80 rounded-xl p-5 font-mono text-sm text-slate-300 whitespace-pre-wrap leading-relaxed border border-slate-800/50">
              {response.complaintLetter}
            </div>
          </div>

          {/* Email Draft */}
          <div className="bg-slate-900/70 backdrop-blur-md rounded-2xl p-6 shadow-xl border border-slate-800/80">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                <Mail className="h-5 w-5 text-red-400" />
                Email Draft (Ready to Send)
              </h2>
              <Button variant="ghost" size="sm" onClick={() => copyToClipboard(response.emailDraft, 'Email draft')} className="text-slate-400 hover:text-slate-100 hover:bg-slate-800/50">
                <Copy className="h-4 w-4 mr-1" /> Copy
              </Button>
            </div>
            <div className="bg-slate-950/80 rounded-xl p-5 text-sm text-slate-300 whitespace-pre-wrap leading-relaxed border border-slate-800/50">
              {response.emailDraft}
            </div>
          </div>

          {/* Tweet Draft */}
          <div className="bg-slate-900/70 backdrop-blur-md rounded-2xl p-6 shadow-xl border border-slate-800/80">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                <Twitter className="h-5 w-5 text-blue-400" />
                Tweet Draft (Ready to Post)
              </h2>
              <Button variant="ghost" size="sm" onClick={() => copyToClipboard(response.tweetDraft, 'Tweet')} className="text-slate-400 hover:text-slate-100 hover:bg-slate-800/50">
                <Copy className="h-4 w-4 mr-1" /> Copy
              </Button>
            </div>
            <div className="bg-blue-500/10 rounded-xl p-5 text-sm text-slate-200 border border-blue-500/20">
              <p>{response.tweetDraft}</p>
              <p className="text-xs text-slate-500 mt-2">{response.tweetDraft.length}/280 characters</p>
            </div>
            <a
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(response.tweetDraft)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-3"
            >
              <Button className="bg-blue-500 hover:bg-blue-400 text-white rounded-xl shadow-lg shadow-blue-500/20">
                <Twitter className="h-4 w-4 mr-2" /> Post on X (Twitter)
              </Button>
            </a>
          </div>
        </div>
      )}
    </div>
  )
}
