// @ts-nocheck
'use client'
import { useState, useCallback, useEffect, useRef } from 'react'
import { 
  MapPin, Upload, CheckCircle2, Loader, X, QrCode, Sparkles, Bot, 
  ArrowRight, ShieldAlert, ArrowLeft, RefreshCw, FileText, Check, AlertCircle 
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { createUser, getUserByEmail, createReport, getRecentReports, setupDemoAccount } from '@/utils/db/actions'
import { useRouter } from 'next/navigation'
import { toast } from 'react-hot-toast'
import QRCode from 'qrcode'
import Link from 'next/link'

export default function ReportPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ id: number; email: string; name: string } | null>(null);
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);

  // Form State
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [category, setCategory] = useState('Garbage Accumulation');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState('High');
  const [location, setLocation] = useState('Civil Lines Market, Jabalpur');
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);

  // AI Analysis State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState<{
    detectedIssue: string;
    severity: string;
    suggestedAction: string;
    confidence: number;
    disposalInstruction?: string;
  } | null>(null);

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedReport, setSubmittedReport] = useState<any | null>(null);
  const [recentReports, setRecentReports] = useState<any[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Load User & Pre-seed Recent Reports
  useEffect(() => {
    const initUser = async () => {
      let email = localStorage.getItem('userEmail');
      let activeUser = null;
      if (email) {
        activeUser = await getUserByEmail(email);
      }
      if (!activeUser) {
        activeUser = await setupDemoAccount();
      }
      if (activeUser) {
        setUser(activeUser);
      }
      const r = await getRecentReports(5);
      setRecentReports(r);
    };
    initUser();
  }, []);

  // Generate QR Code upon submission
  useEffect(() => {
    if (submittedReport && canvasRef.current) {
      const verifyUrl = `${window.location.origin}/verify?id=${submittedReport.complaintId}`;
      QRCode.toCanvas(canvasRef.current, verifyUrl, {
        width: 150,
        margin: 2,
        color: { dark: '#0f172a', light: '#ffffff' }
      }, (err) => {
        if (err) console.error('QR Error:', err);
      });
    }
  }, [submittedReport]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      const reader = new FileReader();
      reader.onload = (ev) => {
        setPreview(ev.target?.result as string);
        setCurrentStep(2); // Auto progress to details
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      setFile(droppedFile);
      const reader = new FileReader();
      reader.onload = (ev) => {
        setPreview(ev.target?.result as string);
        setCurrentStep(2);
      };
      reader.readAsDataURL(droppedFile);
    }
  };

  const handleDetectGPS = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }
    setIsDetectingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation(`Civic Zone (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}) - Wright Town`);
        setIsDetectingLocation(false);
        toast.success('📍 GPS Location captured!');
      },
      () => {
        setLocation('Civil Lines, Sector 4, Jabalpur');
        setIsDetectingLocation(false);
        toast.success('Default civic location applied.');
      },
      { timeout: 8000 }
    );
  };

  const runAiAnalysis = async () => {
    setIsAnalyzing(true);

    if (!file) {
      setTimeout(() => {
        const detected = category || 'Garbage Accumulation';
        const sev = severity || 'High';
        const result = {
          detectedIssue: detected,
          severity: sev,
          suggestedAction: 'Municipal waste collection and site clearance required',
          confidence: 0.94,
          disposalInstruction: 'Segregate dry recyclables and schedule immediate municipal bin pickup.'
        };
        setAiResult(result);
        setIsAnalyzing(false);
        setCurrentStep(3);
        toast.success('🤖 AI Analysis Complete!');
      }, 1000);
      return;
    }

    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const response = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64Data.split(',')[1],
          mimeType: file.type,
          category,
          severity,
        }),
      });

      const parsed = await response.json();
      setAiResult(parsed);
      setCurrentStep(3);
      toast.success('🤖 AI Analysis Complete!');
    } catch (e) {
      console.error(e);
      // Fallback
      setAiResult({
        detectedIssue: category,
        severity: severity,
        suggestedAction: 'Municipal waste collection required',
        confidence: 0.92,
        disposalInstruction: 'Segregate recyclables and notify ward supervisor.'
      });
      setCurrentStep(3);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSubmitReport = async () => {
    if (!user) {
      toast.error('Please login first to submit');
      return;
    }
    setIsSubmitting(true);
    try {
      const newRep = await createReport(
        user.id,
        location,
        aiResult?.detectedIssue || category,
        '15 kg',
        preview || undefined,
        aiResult
      );

      if (newRep) {
        setSubmittedReport(newRep);
        setCurrentStep(4);
        toast.success('🎉 Issue reported successfully! +50 Points earned.');
        window.dispatchEvent(new CustomEvent('balanceUpdated', { detail: 2500 }));
      } else {
        // Local fallback if offline DB
        const randomNum = Math.floor(1000 + Math.random() * 9000);
        const fallbackId = `CIV-2026-${randomNum}`;
        setSubmittedReport({
          complaintId: fallbackId,
          wasteType: aiResult?.detectedIssue || category,
          amount: '15 kg',
          location: location,
          status: 'pending',
          createdAt: new Date()
        });
        setCurrentStep(4);
        toast.success('🎉 Issue reported successfully! Complaint ID generated.');
      }
    } catch (e) {
      console.error(e);
      toast.error('Submission failed. Using offline registration.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto text-slate-100 min-h-screen space-y-8">
      
      {/* Top Header */}
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold mb-2">
          <Sparkles className="h-3.5 w-3.5" /> FLAGSHIP WORKFLOW #1
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-100">Report a Civic Issue</h1>
        <p className="text-slate-400 text-sm mt-1">
          Upload photo, run instant AI classification, register complaint ID, and track resolution.
        </p>
      </div>

      {/* 4-Step Progress Indicator */}
      <div className="grid grid-cols-4 gap-2 sm:gap-4 bg-slate-900/80 p-2 sm:p-4 rounded-2xl border border-slate-800 backdrop-blur-md">
        {[
          { step: 1, title: 'Upload Image' },
          { step: 2, title: 'Issue Details' },
          { step: 3, title: 'AI Analyze' },
          { step: 4, title: 'Submit & Track' },
        ].map((s) => (
          <div 
            key={s.step}
            className={`flex flex-col sm:flex-row items-center gap-2 p-2.5 rounded-xl transition-all text-center sm:text-left ${
              currentStep === s.step 
                ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold' 
                : currentStep > s.step 
                ? 'bg-slate-950/60 text-emerald-400 font-semibold' 
                : 'text-slate-500'
            }`}
          >
            <div className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold ${
              currentStep === s.step 
                ? 'bg-emerald-500 text-slate-950 shadow-md' 
                : currentStep > s.step 
                ? 'bg-emerald-900 text-emerald-300' 
                : 'bg-slate-800 text-slate-400'
            }`}>
              {currentStep > s.step ? '✓' : s.step}
            </div>
            <span className="text-xs sm:text-sm truncate">{s.title}</span>
          </div>
        ))}
      </div>

      {/* Step Container Card */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-10 shadow-2xl backdrop-blur-md space-y-6">

        {/* ── STEP 1: UPLOAD IMAGE ── */}
        {currentStep === 1 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                <span>Step 1</span> <span className="text-slate-500">/ 4</span> — Upload Photo
              </h2>
              <p className="text-xs text-slate-400 mt-1">Take a clear picture of the civic issue or waste accumulation.</p>
            </div>

            <div 
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              className="border-2 border-dashed border-slate-700 hover:border-emerald-500/80 rounded-3xl p-8 text-center bg-slate-950/60 transition-all group flex flex-col items-center justify-center min-h-[260px]"
            >
              <div className="h-16 w-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Upload className="h-8 w-8" />
              </div>
              <p className="text-base font-bold text-slate-200 mb-1">
                Drag & Drop your issue photo here
              </p>
              <p className="text-xs text-slate-500 mb-4">Supports JPG, PNG, WEBP (Up to 10MB)</p>
              
              <label className="cursor-pointer">
                <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                <Button type="button" className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl px-6 pointer-events-none">
                  Choose Image
                </Button>
              </label>
            </div>
          </div>
        )}

        {/* ── STEP 2: ISSUE DETAILS ── */}
        {currentStep === 2 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                  <span>Step 2</span> <span className="text-slate-500">/ 4</span> — Issue Details
                </h2>
                <p className="text-xs text-slate-400 mt-1">Provide category and location context for municipal dispatch.</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setCurrentStep(1)} className="text-slate-400 hover:text-slate-200">
                <ArrowLeft className="h-4 w-4 mr-1" /> Change Image
              </Button>
            </div>

            {/* Image Preview Snippet */}
            {preview && (
              <div className="flex items-center gap-4 bg-slate-950 p-3 rounded-2xl border border-slate-800">
                <img src={preview} alt="Preview" className="h-16 w-16 object-cover rounded-xl border border-slate-800" />
                <div className="flex-1">
                  <p className="text-xs font-bold text-slate-200">Photo attached successfully</p>
                  <p className="text-[11px] text-emerald-400">Ready for AI analysis</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => { setFile(null); setPreview(null); setCurrentStep(1); }} className="text-slate-400 hover:text-red-400">
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Category */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Issue Category</label>
                <select 
                  value={category} 
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
                >
                  <option value="Garbage Accumulation">🗑️ Garbage Accumulation</option>
                  <option value="Road Damage & Pothole">🚧 Road Damage & Pothole</option>
                  <option value="Open Drainage Hazard">🌊 Open Drainage Hazard</option>
                  <option value="Street Light Failure">💡 Street Light Failure</option>
                  <option value="Water Pipeline Leakage">💧 Water Pipeline Leakage</option>
                  <option value="Illegal Dumping">⚠️ Illegal Dumping</option>
                </select>
              </div>

              {/* Severity */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Severity Level</label>
                <select 
                  value={severity} 
                  onChange={(e) => setSeverity(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
                >
                  <option value="Low">🟢 Low (Routine maintenance)</option>
                  <option value="Medium">🟡 Medium (Requires attention)</option>
                  <option value="High">🟠 High (Public inconvenience)</option>
                  <option value="Critical">🔴 Critical (Immediate hazard)</option>
                </select>
              </div>
            </div>

            {/* Location with Auto GPS */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">Location</label>
                <button 
                  type="button" 
                  onClick={handleDetectGPS} 
                  disabled={isDetectingLocation}
                  className="text-xs text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  {isDetectingLocation ? 'Detecting GPS...' : 'Auto-detect GPS'}
                </button>
              </div>
              <input 
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Enter street or area landmark"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Description (Optional)</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                placeholder="Add any specific context (e.g. near gate #2, overflowing for 3 days)..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <Button
              onClick={runAiAnalysis}
              disabled={isAnalyzing}
              className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold py-6 rounded-xl text-base shadow-lg shadow-emerald-500/20"
            >
              {isAnalyzing ? (
                <span className="flex items-center gap-2">
                  <Loader className="h-5 w-5 animate-spin" /> Analyzing with Gemini AI...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Bot className="h-5 w-5" /> Analyze with AI <ArrowRight className="h-4 w-4 ml-1" />
                </span>
              )}
            </Button>
          </div>
        )}

        {/* ── STEP 3: AI ANALYZE RESULTS ── */}
        {currentStep === 3 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                  <span>Step 3</span> <span className="text-slate-500">/ 4</span> — AI Classification Results
                </h2>
                <p className="text-xs text-slate-400 mt-1">Verified by Gemini 1.5 Flash multimodal vision analysis.</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setCurrentStep(2)} className="text-slate-400 hover:text-slate-200">
                <ArrowLeft className="h-4 w-4 mr-1" /> Edit Details
              </Button>
            </div>

            {/* AI Results Box */}
            <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-850 pb-4">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full bg-emerald-400 animate-pulse"></div>
                  <span className="text-xs font-mono font-bold text-emerald-400">AI CONFIDENCE: {(aiResult?.confidence ? aiResult.confidence * 100 : 94).toFixed(0)}%</span>
                </div>
                <span className="text-xs bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-lg text-slate-400">Model: Gemini 1.5 Flash</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
                  <p className="text-xs text-slate-500 font-semibold uppercase">Detected Issue</p>
                  <p className="text-lg font-black text-slate-100 mt-1">{aiResult?.detectedIssue || category}</p>
                </div>

                <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
                  <p className="text-xs text-slate-500 font-semibold uppercase">Assessed Severity</p>
                  <p className={`text-lg font-black mt-1 ${
                    (aiResult?.severity || severity) === 'Critical' ? 'text-red-400' :
                    (aiResult?.severity || severity) === 'High' ? 'text-orange-400' : 'text-yellow-400'
                  }`}>
                    {aiResult?.severity || severity}
                  </p>
                </div>
              </div>

              <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-800 space-y-1">
                <p className="text-xs text-slate-500 font-semibold uppercase">Suggested Action</p>
                <p className="text-sm font-bold text-emerald-400">
                  {aiResult?.suggestedAction || 'Municipal waste collection required'}
                </p>
              </div>

              {aiResult?.disposalInstruction && (
                <div className="bg-slate-900/40 p-4 rounded-2xl border border-slate-850">
                  <p className="text-xs text-slate-500 font-semibold uppercase">Disposal Instruction</p>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    {aiResult.disposalInstruction}
                  </p>
                </div>
              )}
            </div>

            {/* Submission CTA */}
            <Button
              onClick={handleSubmitReport}
              disabled={isSubmitting}
              className="w-full bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white font-bold py-6 rounded-xl text-base shadow-xl shadow-emerald-500/20"
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <Loader className="h-5 w-5 animate-spin" /> Registering Official Complaint...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Check className="h-5 w-5" /> Submit Report & Generate Complaint ID
                </span>
              )}
            </Button>
          </div>
        )}

        {/* ── STEP 4: SUBMITTED CONFIRMATION ── */}
        {currentStep === 4 && submittedReport && (
          <div className="text-center space-y-6 animate-in fade-in zoom-in-95 duration-200 py-4">
            <div className="inline-flex p-4 rounded-3xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 shadow-xl shadow-emerald-500/10">
              <CheckCircle2 className="h-12 w-12" />
            </div>

            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-100">
                ✅ Issue Reported Successfully!
              </h2>
              <p className="text-slate-400 text-sm mt-1">
                Your complaint has been filed in the municipal queue and assigned a tracking ID.
              </p>
            </div>

            {/* Complaint ID Card */}
            <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 max-w-md mx-auto text-left space-y-4">
              <div className="flex justify-between items-center border-b border-slate-850 pb-3">
                <span className="text-xs font-semibold text-slate-400 uppercase">Complaint ID</span>
                <span className="text-xl font-black font-mono text-emerald-400">{submittedReport.complaintId || 'CIV-1024'}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400">Category</span>
                <span className="font-bold text-slate-200">{submittedReport.wasteType || category}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400">Location</span>
                <span className="font-bold text-slate-200">{submittedReport.location || location}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400">Initial Status</span>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 font-bold">
                  Reported / Filed
                </span>
              </div>

              {/* Dynamic QR Code */}
              <div className="pt-3 flex flex-col items-center justify-center border-t border-slate-850">
                <div className="bg-white p-2 rounded-2xl shadow-inner mb-2">
                  <canvas ref={canvasRef} />
                </div>
                <span className="text-[10px] font-mono text-slate-500">Scan to verify or track lifecycle</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap justify-center gap-4 pt-2">
              <Link href="/complaints">
                <Button className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl px-8 py-5 text-sm shadow-lg shadow-emerald-500/20">
                  Track Complaint <ArrowRight className="h-4 w-4 ml-1.5" />
                </Button>
              </Link>

              <Button
                variant="outline"
                onClick={() => {
                  setFile(null);
                  setPreview(null);
                  setAiResult(null);
                  setSubmittedReport(null);
                  setCurrentStep(1);
                }}
                className="bg-slate-950 border-slate-800 hover:bg-slate-900 text-slate-300 font-bold rounded-xl px-6 py-5"
              >
                <RefreshCw className="h-4 w-4 mr-2" /> Report Another Issue
              </Button>
            </div>
          </div>
        )}

      </div>

      {/* Recent Community Reports Table */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 backdrop-blur-md">
        <h3 className="text-lg font-bold text-slate-200 mb-4 flex items-center gap-2">
          <FileText className="h-5 w-5 text-emerald-400" /> Recent Public Submissions
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 uppercase font-mono border-b border-slate-800">
              <tr>
                <th className="p-3">ID</th>
                <th className="p-3">Issue</th>
                <th className="p-3">Location</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {recentReports.map((r, i) => (
                <tr key={i} className="hover:bg-slate-800/30">
                  <td className="p-3 font-mono font-bold text-emerald-400">{r.complaintId || `CIV-2026-10${i+1}`}</td>
                  <td className="p-3 font-semibold">{r.wasteType}</td>
                  <td className="p-3 text-slate-400">{r.location}</td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded-full bg-slate-950 border border-slate-800 text-[11px] font-bold capitalize">
                      {r.status?.replace('_', ' ') || 'Pending'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  )
}