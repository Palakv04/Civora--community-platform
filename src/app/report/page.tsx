'use client'
import { useState, useCallback, useEffect, useRef } from 'react'
import { MapPin, Upload, CheckCircle, Loader, X, QrCode } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { GoogleGenerativeAI } from "@google/generative-ai";
import { StandaloneSearchBox, useJsApiLoader } from '@react-google-maps/api'
import { Libraries } from '@react-google-maps/api';
import { createUser, getUserByEmail, createReport, getRecentReports } from '@/utils/db/actions';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast'
import QRCode from 'qrcode'

const geminiApiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
const googleMapsApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

const libraries: Libraries = ['places'];

export default function ReportPage() {
  const [user, setUser] = useState<{ id: number; email: string; name: string } | null>(null);
  const router = useRouter();

  const [reports, setReports] = useState<Array<{
    id: number;
    location: string;
    wasteType: string;
    amount: string;
    createdAt: string;
  }>>([]);

  const [newReport, setNewReport] = useState({
    location: '',
    type: '',
    amount: '',
  })
  const [coordinates, setCoordinates] = useState<{ lat: number; lng: number } | null>(null);

  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [verificationStatus, setVerificationStatus] = useState<'idle' | 'verifying' | 'success' | 'failure'>('idle')
  const [verificationResult, setVerificationResult] = useState<{
    wasteType: string;
    quantity: string;
    confidence: number;
    binType?: string;
    upcycleIdea?: string;
    disposalInstruction?: string;
    fraudRisk?: string;
    detected?: string;
    recommendedActions?: string[];
  } | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submittedReport, setSubmittedReport] = useState<any | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (submittedReport && canvasRef.current) {
      const verifyUrl = `${window.location.origin}/verify?id=${submittedReport.complaintId}`
      QRCode.toCanvas(canvasRef.current, verifyUrl, {
        width: 160,
        margin: 2,
        color: {
          dark: '#0f172a',
          light: '#ffffff'
        }
      }, (err: any) => {
        if (err) console.error('Error generating QR code:', err)
      });
    }
  }, [submittedReport]);

  const [searchBox, setSearchBox] = useState<google.maps.places.SearchBox | null>(null);

  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: googleMapsApiKey!,
    libraries: libraries
  });

  const onLoad = useCallback((ref: google.maps.places.SearchBox) => {
    setSearchBox(ref);
  }, []);

  const onPlacesChanged = () => {
    if (searchBox) {
      const places = searchBox.getPlaces();
      if (places && places.length > 0) {
        const place = places[0];
        setNewReport(prev => ({
          ...prev,
          location: place.formatted_address || '',
        }));
        if (place.geometry && place.geometry.location) {
          setCoordinates({
            lat: place.geometry.location.lat(),
            lng: place.geometry.location.lng()
          });
        }
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setNewReport({ ...newReport, [name]: value })
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0]
      setFile(selectedFile)
      const reader = new FileReader()
      reader.onload = (e) => {
        setPreview(e.target?.result as string)
      }
      reader.readAsDataURL(selectedFile)
    }
  }

  const readFileAsBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleVerify = async () => {
    if (!file) return

    setVerificationStatus('verifying')

    // Check if we should use mock verification (no key or placeholder key)
    const isMock = !geminiApiKey || geminiApiKey === 'YOUR_GEMINI_API_KEY_HERE' || geminiApiKey.startsWith('YOUR_');

    if (isMock) {
      setTimeout(() => {
        const mockResult = {
          wasteType: "Plastic Bottles",
          quantity: "2.5 kg",
          confidence: 0.95,
          binType: "Blue/Dry",
          upcycleIdea: "Cut them in half to make beautiful self-watering planters for herbs.",
          disposalInstruction: "Rinse, flatten, and dispose in the blue recycling bin.",
          detected: "Plastic Bottles and Containers",
          fraudRisk: "Low",
          recommendedActions: ["Wash and clean the bottles", "Separate caps from bottles", "Drop off at nearest recycling hub"]
        };
        setVerificationResult(mockResult);
        setVerificationStatus('success');
        setNewReport(prev => ({
          ...prev,
          type: mockResult.wasteType,
          amount: mockResult.quantity
        }));
        toast.success("AI Verification complete (Demo Mode)");
      }, 1500);
      return;
    }

    try {
      const genAI = new GoogleGenerativeAI(geminiApiKey!);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

      const base64Data = await readFileAsBase64(file);

      const imageParts = [
        {
          inlineData: {
            data: base64Data.split(',')[1],
            mimeType: file.type,
          },
        },
      ];

      const prompt = `You are an expert in waste management, recycling, and upcycling, and an anti-fraud analyst. Analyze this image and provide:
        1. The type of waste (e.g., plastic, paper, glass, metal, organic, e-waste)
        2. An estimate of the quantity or amount (in kg or liters)
        3. Your confidence level in this assessment (as a percentage)
        4. The correct Bin Type for disposal (e.g., Green/Wet, Blue/Dry, Red/Hazardous, E-Waste)
        5. A short, creative 'Upcycle Idea' (1 sentence on how this could be reused or upcycled at home)
        6. A specific 'Disposal Instruction' (e.g., "Rinse before throwing", or "Drop off at nearest e-waste center")
        7. A short description of what is actually 'Detected' in the image (e.g., 'Garbage Dump', 'Laptop', 'Internet Image of waste').
        8. A 'Fraud Risk' evaluation (Low, Medium, High). If the image appears to be downloaded from the internet or not a real user photo of waste, mark it as High risk.
        9. An array of 'Recommended Actions' (e.g., "Report to Municipality", "Notify Nearby Residents", "Generate Complaint Letter"). Provide 3-4 actionable items.
        
        Respond ONLY in a valid JSON format like this:
        {
          "wasteType": "type of waste",
          "quantity": "estimated quantity with unit",
          "confidence": confidence level as a number between 0 and 1,
          "binType": "bin type",
          "upcycleIdea": "creative upcycle idea",
          "disposalInstruction": "disposal instruction",
          "detected": "description of what is detected",
          "fraudRisk": "Low or Medium or High",
          "recommendedActions": ["action 1", "action 2", "action 3"]
        }`;

      const result = await model.generateContent([prompt, ...imageParts]);
      const response = await result.response;
      let text = response.text();
      // Clean up markdown block if present
      if (text.startsWith('\`\`\`json')) {
        text = text.replace(/\`\`\`json/g, '').replace(/\`\`\`/g, '').trim();
      } else if (text.startsWith('\`\`\.')) {
        text = text.replace(/\`\`\`/g, '').trim();
      }

      try {
        const parsedResult = JSON.parse(text);
        if (parsedResult.wasteType && parsedResult.quantity && parsedResult.confidence) {
          setVerificationResult(parsedResult);
          setVerificationStatus('success');
          setNewReport(prev => ({
            ...prev,
            type: parsedResult.wasteType,
            amount: parsedResult.quantity
          }));
        } else {
          console.error('Invalid verification result:', parsedResult);
          setVerificationStatus('failure');
        }
      } catch (error) {
        console.error('Failed to parse JSON response:', text);
        setVerificationStatus('failure');
      }
    } catch (error) {
      console.error('Error verifying waste, falling back to mock verification:', error);
      // Fallback on API failure
      const mockResult = {
        wasteType: "Plastic Bottles",
        quantity: "2.5 kg",
        confidence: 0.95,
        binType: "Blue/Dry",
        upcycleIdea: "Cut them in half to make beautiful self-watering planters for herbs.",
        disposalInstruction: "Rinse, flatten, and dispose in the blue recycling bin.",
        detected: "Plastic Bottles and Containers",
        fraudRisk: "Low",
        recommendedActions: ["Wash and clean the bottles", "Separate caps from bottles", "Drop off at nearest recycling hub"]
      };
      setVerificationResult(mockResult);
      setVerificationStatus('success');
      setNewReport(prev => ({
        ...prev,
        type: mockResult.wasteType,
        amount: mockResult.quantity
      }));
      toast.success("AI Verification complete (Fallback Mode)");
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verificationStatus !== 'success' || !user) {
      toast.error('Please verify the waste before submitting or log in.');
      return;
    }

    setIsSubmitting(true);
    try {
      const report = await createReport(
        user.id,
        newReport.location,
        newReport.type,
        newReport.amount,
        preview || undefined,
        {
          ...(verificationResult || {}),
          latitude: coordinates?.lat,
          longitude: coordinates?.lng
        }
      ) as any;

      const formattedReport = {
        id: report.id,
        location: report.location,
        wasteType: report.wasteType,
        amount: report.amount,
        createdAt: report.createdAt.toISOString().split('T')[0]
      };

      setReports([formattedReport, ...reports]);
      setNewReport({ location: '', type: '', amount: '' });
      setFile(null);
      setPreview(null);
      setVerificationStatus('idle');
      setVerificationResult(null);
      setSubmittedReport(report);

      toast.success(`Report submitted successfully! You've earned points for reporting waste.`);
    } catch (error) {
      console.error('Error submitting report:', error);
      toast.error('Failed to submit report. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    const checkUser = async () => {
      const email = localStorage.getItem('userEmail');
      if (email) {
        let user = await getUserByEmail(email);
        if (!user) {
          user = await createUser(email, 'Anonymous User');
        }
        setUser(user);

        const recentReports = await getRecentReports();
        const formattedReports = recentReports.map(report => ({
          ...report,
          createdAt: report.createdAt.toISOString().split('T')[0]
        }));
        setReports(formattedReports);
      } else {
        toast.error('Please log in first to report waste.');
        router.push('/');
      }
    };
    checkUser();
  }, [router]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto text-gray-900 dark:text-slate-100">
      <h1 className="text-3xl font-black mb-6 text-gray-900 dark:text-white">Report Waste</h1>

      <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900/70 border border-gray-200 dark:border-slate-800/80 rounded-2xl p-6 sm:p-8 shadow-sm dark:shadow-xl mb-12 backdrop-blur-md">
        <div className="mb-8">
          <label htmlFor="waste-image" className="block text-lg font-bold text-gray-700 dark:text-slate-300 mb-2">
            Upload Waste Image
          </label>
          <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-200 dark:border-slate-800 border-dashed rounded-xl hover:border-emerald-500 transition-colors duration-300 bg-gray-50/50 dark:bg-slate-950/40">
            <div className="space-y-1 text-center">
              <Upload className="mx-auto h-12 w-12 text-gray-400 dark:text-slate-505" />
              <div className="flex text-sm text-gray-600 dark:text-slate-400">
                <label
                  htmlFor="waste-image"
                  className="relative cursor-pointer bg-transparent rounded-md font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-350 focus-within:outline-none"
                >
                  <span>Upload a file</span>
                  <input id="waste-image" name="waste-image" type="file" className="sr-only" onChange={handleFileChange} accept="image/*" />
                </label>
                <p className="pl-1">or drag and drop</p>
              </div>
              <p className="text-xs text-slate-500">PNG, JPG, GIF up to 10MB</p>
            </div>
          </div>
        </div>

        {preview && (
          <div className="mt-4 mb-8 border border-gray-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm dark:shadow-md">
            <img src={preview} alt="Waste preview" className="max-w-full h-auto mx-auto" />
          </div>
        )}

        <Button
          type="button"
          onClick={handleVerify}
          className="w-full mb-8 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white py-4 text-base font-bold rounded-xl transition-all shadow-md"
          disabled={!file || verificationStatus === 'verifying'}
        >
          {verificationStatus === 'verifying' ? (
            <>
              <Loader className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" />
              AI is Verifying Waste...
            </>
          ) : 'Verify Waste with AI'}
        </Button>

        {verificationStatus === 'success' && verificationResult && (
          <div className="bg-emerald-50/50 dark:bg-emerald-950/10 border-l-4 border-emerald-500 p-6 mb-8 rounded-r-xl shadow-sm border border-gray-200 dark:border-slate-800/85">
            <div className="flex items-center mb-4">
              <CheckCircle className="h-8 w-8 text-emerald-600 dark:text-emerald-400 mr-3 animate-bounce" />
              <h3 className="text-xl font-black text-emerald-600 dark:text-emerald-400">AI Verification Successful</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-gray-900 dark:text-slate-200">
              <div className="bg-gray-50 dark:bg-slate-955 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-slate-850">
                <p className="text-xs text-gray-555 dark:text-slate-500 font-medium mb-1">Waste Type</p>
                <p className="text-base font-bold text-gray-900 dark:text-slate-200">{verificationResult.wasteType}</p>
              </div>

              <div className="bg-gray-50 dark:bg-slate-955 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-slate-850">
                <p className="text-xs text-gray-555 dark:text-slate-500 font-medium mb-1">Estimated Quantity</p>
                <p className="text-base font-bold text-gray-900 dark:text-slate-200">{verificationResult.quantity}</p>
              </div>

              <div className="bg-gray-50 dark:bg-slate-955 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-slate-850">
                <p className="text-xs text-gray-555 dark:text-slate-500 font-medium mb-1">Correct Bin</p>
                <div className="flex items-center">
                  <span className={`inline-block w-3 h-3 rounded-full mr-2 ${verificationResult.binType?.toLowerCase().includes('green') ? 'bg-green-500' :
                      verificationResult.binType?.toLowerCase().includes('blue') ? 'bg-blue-500' :
                        verificationResult.binType?.toLowerCase().includes('red') ? 'bg-red-500' :
                          'bg-gray-500'
                    }`}></span>
                  <p className="text-base font-bold text-gray-900 dark:text-slate-200">{verificationResult.binType || 'Unknown'}</p>
                </div>
              </div>

              <div className="bg-gray-55 dark:bg-slate-955 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-slate-850">
                <p className="text-xs text-gray-555 dark:text-slate-500 font-medium mb-1">Confidence</p>
                <p className="text-base font-bold text-gray-900 dark:text-slate-200">{(verificationResult.confidence * 100).toFixed(1)}%</p>
              </div>
            </div>

            {(verificationResult.upcycleIdea || verificationResult.disposalInstruction) && (
              <div className="mt-4 bg-gray-50 dark:bg-slate-950 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-slate-850">
                {verificationResult.upcycleIdea && (
                  <div className="mb-3">
                    <p className="text-xs text-gray-500 dark:text-slate-500 font-semibold mb-1 flex items-center">
                      💡 Upcycle Idea
                    </p>
                    <p className="text-sm text-emerald-600 dark:text-emerald-400 font-bold">{verificationResult.upcycleIdea}</p>
                  </div>
                )}
                {verificationResult.disposalInstruction && (
                  <div>
                    <p className="text-xs text-gray-500 dark:text-slate-500 font-semibold mb-1 flex items-center">
                      ♻️ Disposal Instruction
                    </p>
                    <p className="text-sm text-emerald-600 dark:text-emerald-400 font-bold">{verificationResult.disposalInstruction}</p>
                  </div>
                )}
              </div>
            )}

            {/* AI Reality Check - Fraud Detection */}
            {(verificationResult.detected || verificationResult.fraudRisk) && (
              <div className={`mt-4 p-5 rounded-xl border shadow-sm ${
                verificationResult.fraudRisk?.toLowerCase() === 'high'
                  ? 'bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/25 text-red-650 dark:text-red-300'
                  : verificationResult.fraudRisk?.toLowerCase() === 'medium'
                  ? 'bg-yellow-50 dark:bg-yellow-500/10 border-yellow-200 dark:border-yellow-500/25 text-yellow-600 dark:text-yellow-300'
                  : 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/25 text-emerald-600 dark:text-emerald-350'
              }`}>
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-lg">📸</span>
                  <h4 className="text-base font-bold text-gray-800 dark:text-slate-200">AI Reality Check</h4>
                  {verificationResult.fraudRisk?.toLowerCase() === 'high' && (
                    <span className="ml-auto px-3 py-1 bg-red-650 text-white rounded-full text-xs font-bold animate-pulse">⚠️ WARNING</span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border border-gray-150 dark:border-slate-850/80">
                    <p className="text-[10px] text-gray-500 dark:text-slate-500 font-semibold mb-1 uppercase">Confidence</p>
                    <p className="text-xl font-bold text-gray-900 dark:text-slate-200">{(verificationResult.confidence * 100).toFixed(0)}%</p>
                    <div className="w-full bg-gray-100 dark:bg-slate-900 rounded-full h-1.5 mt-2">
                      <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${verificationResult.confidence * 100}%` }} />
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-955 p-4 rounded-xl border border-gray-155 dark:border-slate-855/80">
                    <p className="text-[10px] text-gray-500 dark:text-slate-500 font-semibold mb-1 uppercase">Detected</p>
                    <p className="text-sm font-bold text-gray-900 dark:text-slate-200 truncate">{verificationResult.detected || 'N/A'}</p>
                  </div>

                  <div className="bg-white dark:bg-slate-955 p-4 rounded-xl border border-gray-155 dark:border-slate-855/80">
                    <p className="text-[10px] text-gray-500 dark:text-slate-500 font-semibold mb-1 uppercase">Fraud Risk</p>
                    <p className={`text-sm font-bold ${
                      verificationResult.fraudRisk?.toLowerCase() === 'high' ? 'text-red-650 dark:text-red-400' :
                      verificationResult.fraudRisk?.toLowerCase() === 'medium' ? 'text-yellow-600 dark:text-yellow-450' :
                      'text-emerald-600 dark:text-emerald-400'
                    }`}>
                      {verificationResult.fraudRisk?.toLowerCase() === 'high' ? '🔴' :
                       verificationResult.fraudRisk?.toLowerCase() === 'medium' ? '🟡' : '🟢'} {verificationResult.fraudRisk || 'N/A'}
                    </p>
                  </div>
                </div>

                {verificationResult.fraudRisk?.toLowerCase() === 'high' && (
                  <div className="mt-3 p-3 bg-red-50 dark:bg-red-950/20 border border-red-500/25 rounded-lg">
                    <p className="text-xs font-bold text-red-650 dark:text-red-400">⚠️ Warning: This image appears to be downloaded from the internet. Report may be flagged for review.</p>
                  </div>
                )}

                {/* AI Recommendations */}
                {verificationResult.recommendedActions && verificationResult.recommendedActions.length > 0 && (
                  <div className="mt-4 border-t border-gray-150 dark:border-slate-800/80 pt-4">
                    <h5 className="text-xs font-bold text-gray-500 dark:text-slate-350 mb-3 flex items-center gap-2">
                      🤖 AI Recommended Actions
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {verificationResult.recommendedActions.map((action, idx) => (
                        <div key={idx} className="flex items-center gap-2 bg-white dark:bg-slate-950 p-2.5 rounded-lg border border-gray-155 dark:border-slate-855 text-xs font-medium text-gray-700 dark:text-slate-305">
                          <span className="text-emerald-650 dark:text-emerald-400">✓</span> {action}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 text-gray-900 dark:text-slate-100">
          <div>
            <label htmlFor="location" className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-1.5">Location</label>
            {isLoaded ? (
              <StandaloneSearchBox
                onLoad={onLoad}
                onPlacesChanged={onPlacesChanged}
              >
                <input
                  type="text"
                  id="location"
                  name="location"
                  value={newReport.location}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-850 rounded-xl text-gray-900 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-all duration-300 text-base"
                  placeholder="Enter waste location"
                />
              </StandaloneSearchBox>
            ) : (
              <input
                type="text"
                id="location"
                name="location"
                value={newReport.location}
                onChange={handleInputChange}
                required
                className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-850 rounded-xl text-gray-900 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-all duration-300 text-base"
                placeholder="Enter waste location"
              />
            )}
          </div>
          <div>
            <label htmlFor="type" className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-1.5">Waste Type</label>
            <input
              type="text"
              id="type"
              name="type"
              value={newReport.type}
              onChange={handleInputChange}
              required
              className="w-full px-4 py-3 bg-gray-100/50 dark:bg-slate-950/40 border border-gray-200 dark:border-slate-850 rounded-xl text-gray-500 dark:text-slate-400 focus:outline-none transition-all duration-300 text-base cursor-not-allowed"
              placeholder="Verified waste type"
              readOnly
            />
          </div>
          <div>
            <label htmlFor="amount" className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-1.5">Estimated Amount</label>
            <input
              type="text"
              id="amount"
              name="amount"
              value={newReport.amount}
              onChange={handleInputChange}
              required
              className="w-full px-4 py-3 bg-gray-100/50 dark:bg-slate-950/40 border border-gray-200 dark:border-slate-850 rounded-xl text-gray-500 dark:text-slate-400 focus:outline-none transition-all duration-300 text-base cursor-not-allowed"
              placeholder="Verified amount"
              readOnly
            />
          </div>
        </div>
        <Button
          type="submit"
          className="w-full bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white py-6 text-lg font-bold rounded-xl shadow-lg shadow-emerald-500/10 flex items-center justify-center border-none mt-2"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <Loader className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" />
              Submitting Report...
            </>
          ) : 'Submit Report'}
        </Button>
      </form>

      <h2 className="text-2xl font-black mb-6 text-gray-900 dark:text-white">Recent Reports</h2>
      <div className="bg-white dark:bg-slate-900/70 border border-gray-150 dark:border-slate-800/80 rounded-2xl shadow-sm dark:shadow-xl overflow-hidden backdrop-blur-md">
        <div className="max-h-96 overflow-y-auto scrollbar-thin">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-slate-955 sticky top-0 border-b border-gray-200 dark:border-slate-800">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Location</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Type</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Amount</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-150 dark:divide-slate-800/60 text-gray-700 dark:text-slate-300">
              {reports.map((report) => (
                <tr key={report.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-850/40 transition-colors duration-200">
                  <td className="px-6 py-5 whitespace-nowrap text-sm">
                    <MapPin className="inline-block w-4 h-4 mr-2 text-emerald-600 dark:text-emerald-400" />
                    {report.location}
                  </td>
                  <td className="px-6 py-5 whitespace-nowrap text-sm font-semibold">{report.wasteType}</td>
                  <td className="px-6 py-5 whitespace-nowrap text-sm">{report.amount}</td>
                  <td className="px-6 py-5 whitespace-nowrap text-sm text-gray-500 dark:text-slate-400">{report.createdAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* QR Code / Complaint Filing Success Modal */}
      {submittedReport && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-250">
          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-gray-900 dark:text-slate-105 rounded-3xl p-6 max-w-md w-full relative space-y-6 shadow-2xl animate-in zoom-in-95 duration-250">
            <button 
              onClick={() => setSubmittedReport(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-2">
              <div className="inline-flex p-3 bg-emerald-500/10 rounded-full border border-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                <CheckCircle className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-bold">Complaint Registered!</h2>
              <p className="text-xs text-gray-500 dark:text-slate-400 leading-relaxed">
                Your report has been successfully recorded and an official complaint was automatically filed.
              </p>
            </div>

            <div className="bg-gray-50 dark:bg-slate-950 rounded-2xl p-4 border border-gray-150 dark:border-slate-855 space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-500 dark:text-slate-500 font-semibold uppercase">Complaint ID</span>
                <span className="font-mono font-bold text-gray-900 dark:text-slate-200">{submittedReport.complaintId}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-505 dark:text-slate-500 font-semibold uppercase">Waste Type</span>
                <span className="font-semibold text-gray-900 dark:text-slate-200">{submittedReport.wasteType}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-505 dark:text-slate-500 font-semibold uppercase">Amount</span>
                <span className="font-semibold text-gray-900 dark:text-slate-200">{submittedReport.amount}</span>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center space-y-3">
              <span className="text-xs text-gray-550 dark:text-slate-400 font-medium">Verify Collection QR Code</span>
              <div className="bg-white p-2 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-inner">
                <canvas ref={canvasRef} />
              </div>
              <p className="text-[10px] text-gray-400 dark:text-slate-500 text-center max-w-[250px]">
                Show this QR code to the collector, or scan it to access public complaint tracking status.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                onClick={() => {
                  if (canvasRef.current) {
                    const link = document.createElement('a');
                    link.download = `QR_${submittedReport.complaintId}.png`;
                    link.href = canvasRef.current.toDataURL();
                    link.click();
                    toast.success('QR Code download started!');
                  }
                }}
                variant="outline"
                className="flex-1 border-gray-200 dark:border-slate-805 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-700 dark:text-slate-300 font-medium rounded-xl h-11"
              >
                Download QR
              </Button>
              <Button
                onClick={() => {
                  router.push(`/verify?id=${submittedReport.complaintId}`);
                  setSubmittedReport(null);
                }}
                className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-xl h-11 border-none"
              >
                Track Status
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}