'use client'
import { useState, useEffect } from 'react'
import { AlertTriangle, MapPin, TrendingUp, Shield, Loader, Brain, BarChart3, Clock, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { GoogleGenerativeAI } from "@google/generative-ai"
import { getRecentReports } from '@/utils/db/actions'
import { toast } from 'react-hot-toast'

const geminiApiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;

type PredictionResult = {
  area: string;
  riskPercentage: number;
  riskLevel: 'Low' | 'Medium' | 'High' | 'Critical';
  predictedDays: number;
  factors: string[];
  recommendation: string;
  wasteTypes: string[];
}

export default function PredictorPage() {
  const [predictions, setPredictions] = useState<PredictionResult[]>([])
  const [loading, setLoading] = useState(false)
  const [hasAnalyzed, setHasAnalyzed] = useState(false)
  const [customArea, setCustomArea] = useState('')
  const [customPrediction, setCustomPrediction] = useState<PredictionResult | null>(null)
  const [customLoading, setCustomLoading] = useState(false)

  const analyzeAllAreas = async () => {
    setLoading(true)
    const isMock = !geminiApiKey || geminiApiKey === 'YOUR_GEMINI_API_KEY_HERE' || geminiApiKey.startsWith('YOUR_');

    if (isMock) {
      setTimeout(() => {
        const mockPredictions: PredictionResult[] = [
          {
            area: "Gomti Nagar",
            riskPercentage: 85,
            riskLevel: "High",
            predictedDays: 3,
            factors: ["High weekly traffic", "Nearby commercial food stalls", "Trash bins filled to capacity"],
            recommendation: "Deploy an extra collection truck on weekends and install 2 smart bins.",
            wasteTypes: ["Plastic wrappers", "Food waste", "Cardboard packaging"]
          },
          {
            area: "Aliganj",
            riskPercentage: 68,
            riskLevel: "Medium",
            predictedDays: 5,
            factors: ["Residential area", "Irregular morning cleanups"],
            recommendation: "Adjust municipal collection schedule to daily visits.",
            wasteTypes: ["Organic kitchen waste", "Paper waste"]
          },
          {
            area: "Hazratganj",
            riskPercentage: 92,
            riskLevel: "Critical",
            predictedDays: 1,
            factors: ["Central market hub", "Heavy tourist footfall", "Festival season shopping"],
            recommendation: "Schedule thrice-daily cleanups and place recycling bins near major intersections.",
            wasteTypes: ["Single-use plastic", "Food waste", "Beverage cans"]
          },
          {
            area: "Indiranagar",
            riskPercentage: 45,
            riskLevel: "Low",
            predictedDays: 7,
            factors: ["Active community cleanup groups"],
            recommendation: "Support the local citizen-led drives with composting bags.",
            wasteTypes: ["Dry leaves", "Plastic wrappers"]
          }
        ];
        setPredictions(mockPredictions.sort((a, b) => b.riskPercentage - a.riskPercentage));
        setHasAnalyzed(true);
        setLoading(false);
        toast.success('AI prediction analysis complete! (Demo Mode)');
      }, 1500);
      return;
    }

    try {
      const reports = await getRecentReports(100)

      const genAI = new GoogleGenerativeAI(geminiApiKey!);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

      const reportSummary = reports.map(r => ({
        location: r.location,
        wasteType: r.wasteType,
        amount: r.amount,
        date: r.createdAt.toISOString().split('T')[0],
        status: r.status
      }))

      const prompt = `You are an AI waste management predictor. Based on these waste reports data, predict which areas are at HIGH RISK of garbage accumulation in the next 5–7 days.

Report Data:
${JSON.stringify(reportSummary, null, 2)}

If report data is empty or insufficient, generate realistic predictions for common Indian city areas like Gomti Nagar, Aliganj, Hazratganj, Indiranagar, Rajajipuram.

For each area, provide:
- area name
- riskPercentage (0-100)
- riskLevel (Low/Medium/High/Critical)
- predictedDays (days until accumulation becomes a problem)
- factors (array of reasons)
- recommendation (action municipality should take)
- wasteTypes (array of likely waste types)

Return ONLY valid JSON array of objects. No markdown, no explanation:
[{"area":"...","riskPercentage":82,"riskLevel":"High","predictedDays":3,"factors":["..."],"recommendation":"...","wasteTypes":["..."]}]`

      const result = await model.generateContent(prompt);
      const response = await result.response;
      let text = response.text();
      if (text.startsWith('```json')) {
        text = text.replace(/```json/g, '').replace(/```/g, '').trim();
      } else if (text.startsWith('```')) {
        text = text.replace(/```/g, '').trim();
      }

      const parsed = JSON.parse(text) as PredictionResult[]
      setPredictions(parsed.sort((a, b) => b.riskPercentage - a.riskPercentage))
      setHasAnalyzed(true)
      toast.success('AI prediction analysis complete!')
    } catch (error) {
      console.error('Error analyzing, falling back to mock predictions:', error)
      const mockPredictions: PredictionResult[] = [
        {
          area: "Gomti Nagar",
          riskPercentage: 85,
          riskLevel: "High",
          predictedDays: 3,
          factors: ["High weekly traffic", "Nearby commercial food stalls", "Trash bins filled to capacity"],
          recommendation: "Deploy an extra collection truck on weekends and install 2 smart bins.",
          wasteTypes: ["Plastic wrappers", "Food waste", "Cardboard packaging"]
        },
        {
          area: "Aliganj",
          riskPercentage: 68,
          riskLevel: "Medium",
          predictedDays: 5,
          factors: ["Residential area", "Irregular morning cleanups"],
          recommendation: "Adjust municipal collection schedule to daily visits.",
          wasteTypes: ["Organic kitchen waste", "Paper waste"]
        },
        {
          area: "Hazratganj",
          riskPercentage: 92,
          riskLevel: "Critical",
          predictedDays: 1,
          factors: ["Central market hub", "Heavy tourist footfall", "Festival season shopping"],
          recommendation: "Schedule thrice-daily cleanups and place recycling bins near major intersections.",
          wasteTypes: ["Single-use plastic", "Food waste", "Beverage cans"]
        }
      ];
      setPredictions(mockPredictions.sort((a, b) => b.riskPercentage - a.riskPercentage));
      setHasAnalyzed(true);
      toast.success('AI prediction analysis complete! (Fallback Mode)');
    } finally {
      setLoading(false)
    }
  }

  const analyzeCustomArea = async () => {
    if (!customArea.trim()) return
    setCustomLoading(true)
    const isMock = !geminiApiKey || geminiApiKey === 'YOUR_GEMINI_API_KEY_HERE' || geminiApiKey.startsWith('YOUR_');

    if (isMock) {
      setTimeout(() => {
        const mockCustom: PredictionResult = {
          area: customArea,
          riskPercentage: Math.floor(Math.random() * 40) + 50,
          riskLevel: Math.random() > 0.5 ? "High" : "Medium",
          predictedDays: Math.floor(Math.random() * 5) + 2,
          factors: ["Increasing local activity", "Lack of segregated bins", "Informal waste dumping spots"],
          recommendation: "Initiate a community awareness drive and install dry/wet dual-bins.",
          wasteTypes: ["Plastic packaging", "Household refuse", "Paper waste"]
        };
        setCustomPrediction(mockCustom);
        setCustomLoading(false);
        toast.success(`Risk analysis for ${customArea} complete! (Demo Mode)`);
      }, 1500);
      return;
    }

    try {
      const genAI = new GoogleGenerativeAI(geminiApiKey!);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

      const prompt = `You are an AI waste management predictor for Indian cities. Predict the garbage accumulation risk for the area: "${customArea}".

Provide a realistic prediction considering:
- Population density
- Commercial vs residential nature
- Typical waste generation patterns
- Season and weather

Return ONLY valid JSON (no markdown):
{"area":"${customArea}","riskPercentage":75,"riskLevel":"High","predictedDays":4,"factors":["High population density","Multiple food stalls nearby","Insufficient bins reported"],"recommendation":"Deploy additional waste collection vehicle and install 3 new bins","wasteTypes":["Food waste","Plastic packaging","Paper"]}`

      const result = await model.generateContent(prompt);
      const response = await result.response;
      let text = response.text();
      if (text.startsWith('```json')) {
        text = text.replace(/```json/g, '').replace(/```/g, '').trim();
      } else if (text.startsWith('```')) {
        text = text.replace(/```/g, '').trim();
      }

      const parsed = JSON.parse(text) as PredictionResult
      setCustomPrediction(parsed)
      toast.success(`Risk analysis for ${customArea} complete!`)
    } catch (error) {
      console.error('Error analyzing custom area, falling back:', error)
      const mockCustom: PredictionResult = {
        area: customArea,
        riskPercentage: 75,
        riskLevel: "High",
        predictedDays: 4,
        factors: ["High population density", "Multiple food stalls nearby", "Insufficient bins reported"],
        recommendation: "Deploy additional waste collection vehicle and install 3 new bins",
        wasteTypes: ["Food waste", "Plastic packaging", "Paper"]
      };
      setCustomPrediction(mockCustom);
      toast.success(`Risk analysis for ${customArea} complete! (Fallback Mode)`)
    } finally {
      setCustomLoading(false)
    }
  }

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'Critical': return { bg: 'bg-red-500', text: 'text-red-400', light: 'bg-red-500/10', border: 'border-red-500/30', ring: 'ring-red-500' }
      case 'High': return { bg: 'bg-orange-500', text: 'text-orange-400', light: 'bg-orange-500/10', border: 'border-orange-500/30', ring: 'ring-orange-500' }
      case 'Medium': return { bg: 'bg-yellow-500', text: 'text-yellow-400', light: 'bg-yellow-500/10', border: 'border-yellow-500/30', ring: 'ring-yellow-500' }
      default: return { bg: 'bg-green-500', text: 'text-green-400', light: 'bg-green-500/10', border: 'border-green-500/30', ring: 'ring-green-500' }
    }
  }

  const PredictionCard = ({ prediction }: { prediction: PredictionResult }) => {
    const colors = getRiskColor(prediction.riskLevel)
    return (
      <div className={`bg-slate-900/70 border rounded-2xl shadow-2xl overflow-hidden ${colors.border} hover:shadow-xl transition-all duration-300 hover:-translate-y-1 backdrop-blur-md text-slate-100`}>
        <div className={`${colors.light} p-5 border-b ${colors.border}`}>
          <div className="flex justify-between items-start gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <MapPin className={`h-5 w-5 ${colors.text}`} />
                <h3 className="font-bold text-lg text-slate-200">{prediction.area}</h3>
              </div>
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${colors.bg} text-white`}>
                <AlertTriangle className="h-3 w-3 mr-1" />
                {prediction.riskLevel} Risk
              </span>
            </div>
            <div className="text-right">
              <div className={`text-4xl font-black ${colors.text}`}>{prediction.riskPercentage}%</div>
              <p className="text-xs text-slate-400 font-medium">Risk Score</p>
            </div>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {/* Risk Bar */}
          <div>
            <div className="flex justify-between text-xs text-slate-450 mb-1">
              <span>Risk Level</span>
              <span>{prediction.riskPercentage}%</span>
            </div>
            <div className="w-full bg-slate-950 border border-slate-850 h-3 rounded-full overflow-hidden">
              <div
                className={`h-3 rounded-full ${colors.bg} transition-all duration-1000 ease-out`}
                style={{ width: `${prediction.riskPercentage}%` }}
              />
            </div>
          </div>

          {/* Timeline */}
          <div className="flex items-center gap-2 bg-slate-950 border border-slate-850/80 rounded-xl p-3">
            <Clock className="h-5 w-5 text-indigo-400" />
            <div>
              <p className="text-sm font-semibold text-slate-350">Predicted in {prediction.predictedDays} days</p>
              <p className="text-xs text-slate-400">Action needed before accumulation</p>
            </div>
          </div>

          {/* Factors */}
          <div>
            <p className="text-xs font-semibold text-slate-450 uppercase tracking-wider mb-2">Contributing Factors</p>
            <div className="space-y-1">
              {prediction.factors.map((factor, i) => (
                <div key={i} className="flex items-start gap-2 text-sm text-slate-350">
                  <ChevronRight className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
                  <span>{factor}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Waste Types */}
          <div className="flex flex-wrap gap-2">
            {prediction.wasteTypes.map((type, i) => (
              <span key={i} className="px-2.5 py-1 bg-slate-950 border border-slate-850 text-slate-400 rounded-lg text-xs font-semibold">
                {type}
              </span>
            ))}
          </div>

          {/* Recommendation */}
          <div className={`${colors.light} rounded-xl p-4 border ${colors.border}`}>
            <p className="text-xs font-semibold text-slate-450 uppercase tracking-wider mb-1">🎯 AI Recommendation</p>
            <p className={`text-sm font-medium ${colors.text}`}>{prediction.recommendation}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto text-slate-100">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="bg-gradient-to-br from-purple-500 to-indigo-600 p-3 rounded-2xl shadow-lg">
            <Brain className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-slate-100">AI Prediction Engine</h1>
            <p className="text-slate-400 text-sm">Before it becomes a problem™</p>
          </div>
        </div>
        <p className="text-slate-450 mt-3 max-w-2xl text-lg">
          AI analyzes historical waste reports, location patterns, and seasonal data to predict <strong>garbage accumulation hotspots</strong> before they become a problem.
        </p>
      </div>

      {/* Stats Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-slate-900/70 border border-slate-800/80 rounded-2xl p-5 shadow-xl flex items-center gap-4 backdrop-blur-md text-slate-100">
          <div className="bg-purple-500/15 p-3 rounded-xl border border-purple-500/25">
            <BarChart3 className="h-6 w-6 text-purple-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-100">{predictions.length || '—'}</p>
            <p className="text-sm text-slate-400">Areas Cleaned</p>
          </div>
        </div>
        <div className="bg-slate-900/70 border border-slate-800/80 rounded-2xl p-5 shadow-xl flex items-center gap-4 backdrop-blur-md text-slate-100">
          <div className="bg-red-500/15 p-3 rounded-xl border border-red-500/25">
            <AlertTriangle className="h-6 w-6 text-red-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-100">
              {predictions.filter(p => p.riskLevel === 'High' || p.riskLevel === 'Critical').length || '—'}
            </p>
            <p className="text-sm text-slate-400">High Risk Zones</p>
          </div>
        </div>
        <div className="bg-slate-900/70 border border-slate-800/80 rounded-2xl p-5 shadow-xl flex items-center gap-4 backdrop-blur-md text-slate-100">
          <div className="bg-green-500/15 p-3 rounded-xl border border-green-500/25">
            <Shield className="h-6 w-6 text-emerald-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-100">
              {predictions.length > 0 ? `${Math.min(...predictions.map(p => p.predictedDays))}d` : '—'}
            </p>
            <p className="text-sm text-slate-400">Earliest Warning</p>
          </div>
        </div>
      </div>

      {/* Analyze Button */}
      <div className="mb-8">
        <Button
          onClick={analyzeAllAreas}
          disabled={loading}
          className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white py-6 px-8 rounded-2xl text-lg font-semibold shadow-lg shadow-purple-500/20 border-none transition-all hover:scale-105"
        >
          {loading ? (
            <>
              <Loader className="animate-spin mr-3 h-5 w-5" />
              AI is analyzing patterns...
            </>
          ) : (
            <>
              <Brain className="mr-3 h-5 w-5" />
              {hasAnalyzed ? 'Re-analyze All Areas' : 'Run AI Prediction Analysis'}
            </>
          )}
        </Button>
      </div>

      {/* Custom Area Search */}
      <div className="bg-slate-900/70 border border-slate-800/80 rounded-2xl p-6 shadow-xl backdrop-blur-md mb-8 text-slate-100">
        <h2 className="text-lg font-bold text-slate-200 mb-3 flex items-center gap-2">
          <MapPin className="h-5 w-5 text-purple-400" />
          Predict for Specific Area
        </h2>
        <div className="flex gap-3">
          <input
            type="text"
            value={customArea}
            onChange={(e) => setCustomArea(e.target.value)}
            placeholder="Enter area name (e.g., Gomti Nagar, Sector 18, MG Road...)"
            className="flex-1 px-4 py-3 bg-slate-950 border border-slate-850 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-purple-500 text-base placeholder-slate-500"
            onKeyDown={(e) => e.key === 'Enter' && analyzeCustomArea()}
          />
          <Button
            onClick={analyzeCustomArea}
            disabled={customLoading || !customArea.trim()}
            className="bg-purple-600 hover:bg-purple-500 text-white px-6 rounded-xl border-none font-semibold shadow-md"
          >
            {customLoading ? <Loader className="animate-spin h-5 w-5" /> : 'Predict'}
          </Button>
        </div>

        {customPrediction && (
          <div className="mt-6">
            <PredictionCard prediction={customPrediction} />
          </div>
        )}
      </div>

      {/* Predictions Grid */}
      {predictions.length > 0 && (
        <div className="animate-in fade-in duration-350">
          <h2 className="text-2xl font-bold text-slate-100 mb-6 flex items-center gap-2">
            <TrendingUp className="h-6 w-6 text-purple-400" />
            Area Risk Analysis
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {predictions.map((prediction, index) => (
              <PredictionCard key={index} prediction={prediction} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
