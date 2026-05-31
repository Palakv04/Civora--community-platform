'use client'
import { useState, useCallback, useEffect } from 'react'
import { MapPin, Upload, CheckCircle, Loader } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { GoogleGenerativeAI } from "@google/generative-ai";
import { StandaloneSearchBox, useJsApiLoader } from '@react-google-maps/api'
import { Libraries } from '@react-google-maps/api';
import { createUser, getUserByEmail, createReport, getRecentReports } from '@/utils/db/actions';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast'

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
      } else if (text.startsWith('\`\`\`')) {
        text = text.replace(/\`\`\`/g, '').trim();
      }

      try {
        const parsedResult = JSON.parse(text);
        if (parsedResult.wasteType && parsedResult.quantity && parsedResult.confidence) {
          setVerificationResult(parsedResult);
          setVerificationStatus('success');
          setNewReport({
            ...newReport,
            type: parsedResult.wasteType,
            amount: parsedResult.quantity
          });
        } else {
          console.error('Invalid verification result:', parsedResult);
          setVerificationStatus('failure');
        }
      } catch (error) {
        console.error('Failed to parse JSON response:', text);
        setVerificationStatus('failure');
      }
    } catch (error) {
      console.error('Error verifying waste:', error);
      setVerificationStatus('failure');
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
        verificationResult ? JSON.stringify(verificationResult) : undefined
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
        router.push('/login');
      }
    };
    checkUser();
  }, [router]);

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-semibold mb-6 text-gray-800">Report waste</h1>

      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-2xl shadow-lg mb-12">
        <div className="mb-8">
          <label htmlFor="waste-image" className="block text-lg font-medium text-gray-700 mb-2">
            Upload Waste Image
          </label>
          <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-xl hover:border-green-500 transition-colors duration-300">
            <div className="space-y-1 text-center">
              <Upload className="mx-auto h-12 w-12 text-gray-400" />
              <div className="flex text-sm text-gray-600">
                <label
                  htmlFor="waste-image"
                  className="relative cursor-pointer bg-white rounded-md font-medium text-green-600 hover:text-green-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-green-500"
                >
                  <span>Upload a file</span>
                  <input id="waste-image" name="waste-image" type="file" className="sr-only" onChange={handleFileChange} accept="image/*" />
                </label>
                <p className="pl-1">or drag and drop</p>
              </div>
              <p className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB</p>
            </div>
          </div>
        </div>

        {preview && (
          <div className="mt-4 mb-8">
            <img src={preview} alt="Waste preview" className="max-w-full h-auto rounded-xl shadow-md" />
          </div>
        )}

        <Button
          type="button"
          onClick={handleVerify}
          className="w-full mb-8 bg-blue-600 hover:bg-blue-700 text-white py-3 text-lg rounded-xl transition-colors duration-300"
          disabled={!file || verificationStatus === 'verifying'}
        >
          {verificationStatus === 'verifying' ? (
            <>
              <Loader className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" />
              Verifying...
            </>
          ) : 'Verify Waste'}
        </Button>

        {verificationStatus === 'success' && verificationResult && (
          <div className="bg-green-50 border-l-4 border-green-400 p-6 mb-8 rounded-r-xl shadow-sm">
            <div className="flex items-center mb-4">
              <CheckCircle className="h-8 w-8 text-green-500 mr-3" />
              <h3 className="text-xl font-bold text-green-800">AI Verification Successful</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-green-800">
              <div className="bg-white p-4 rounded-lg shadow-sm border border-green-100">
                <p className="text-sm text-gray-500 font-medium mb-1">Waste Type</p>
                <p className="text-lg font-semibold">{verificationResult.wasteType}</p>
              </div>

              <div className="bg-white p-4 rounded-lg shadow-sm border border-green-100">
                <p className="text-sm text-gray-500 font-medium mb-1">Estimated Quantity</p>
                <p className="text-lg font-semibold">{verificationResult.quantity}</p>
              </div>

              <div className="bg-white p-4 rounded-lg shadow-sm border border-green-100">
                <p className="text-sm text-gray-500 font-medium mb-1">Correct Bin</p>
                <div className="flex items-center">
                  <span className={`inline-block w-3 h-3 rounded-full mr-2 ${verificationResult.binType?.toLowerCase().includes('green') ? 'bg-green-500' :
                      verificationResult.binType?.toLowerCase().includes('blue') ? 'bg-blue-500' :
                        verificationResult.binType?.toLowerCase().includes('red') ? 'bg-red-500' :
                          'bg-gray-500'
                    }`}></span>
                  <p className="text-lg font-semibold">{verificationResult.binType || 'Unknown'}</p>
                </div>
              </div>

              <div className="bg-white p-4 rounded-lg shadow-sm border border-green-100">
                <p className="text-sm text-gray-500 font-medium mb-1">Confidence</p>
                <p className="text-lg font-semibold">{(verificationResult.confidence * 100).toFixed(1)}%</p>
              </div>
            </div>

            {(verificationResult.upcycleIdea || verificationResult.disposalInstruction) && (
              <div className="mt-4 bg-white p-4 rounded-lg shadow-sm border border-green-100">
                {verificationResult.upcycleIdea && (
                  <div className="mb-3">
                    <p className="text-sm text-gray-500 font-medium mb-1 flex items-center">
                      💡 Upcycle Idea
                    </p>
                    <p className="text-md text-green-700">{verificationResult.upcycleIdea}</p>
                  </div>
                )}
                {verificationResult.disposalInstruction && (
                  <div>
                    <p className="text-sm text-gray-500 font-medium mb-1 flex items-center">
                      ♻️ Disposal Instruction
                    </p>
                    <p className="text-md text-green-700">{verificationResult.disposalInstruction}</p>
                  </div>
                )}
              </div>
            )}

            {/* AI Reality Check - Fraud Detection */}
            {(verificationResult.detected || verificationResult.fraudRisk) && (
              <div className={`mt-4 p-5 rounded-xl border-2 shadow-sm ${
                verificationResult.fraudRisk?.toLowerCase() === 'high'
                  ? 'bg-red-50 border-red-300'
                  : verificationResult.fraudRisk?.toLowerCase() === 'medium'
                  ? 'bg-yellow-50 border-yellow-300'
                  : 'bg-emerald-50 border-emerald-300'
              }`}>
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-xl">📸</span>
                  <h4 className="text-lg font-bold text-gray-800">AI Reality Check</h4>
                  {verificationResult.fraudRisk?.toLowerCase() === 'high' && (
                    <span className="ml-auto px-3 py-1 bg-red-500 text-white rounded-full text-xs font-bold animate-pulse">⚠️ WARNING</span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-white p-4 rounded-lg shadow-sm">
                    <p className="text-xs text-gray-500 font-medium mb-1">Confidence</p>
                    <p className="text-2xl font-bold text-gray-800">{(verificationResult.confidence * 100).toFixed(0)}%</p>
                    <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                      <div className="bg-green-500 h-2 rounded-full" style={{ width: `${verificationResult.confidence * 100}%` }} />
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-lg shadow-sm">
                    <p className="text-xs text-gray-500 font-medium mb-1">Detected</p>
                    <p className="text-lg font-bold text-gray-800">{verificationResult.detected || 'N/A'}</p>
                  </div>

                  <div className="bg-white p-4 rounded-lg shadow-sm">
                    <p className="text-xs text-gray-500 font-medium mb-1">Fraud Risk</p>
                    <p className={`text-lg font-bold ${
                      verificationResult.fraudRisk?.toLowerCase() === 'high' ? 'text-red-600' :
                      verificationResult.fraudRisk?.toLowerCase() === 'medium' ? 'text-yellow-600' :
                      'text-green-600'
                    }`}>
                      {verificationResult.fraudRisk?.toLowerCase() === 'high' ? '🔴' :
                       verificationResult.fraudRisk?.toLowerCase() === 'medium' ? '🟡' : '🟢'} {verificationResult.fraudRisk || 'N/A'}
                    </p>
                  </div>
                </div>

                {verificationResult.fraudRisk?.toLowerCase() === 'high' && (
                  <div className="mt-3 p-3 bg-red-100 rounded-lg border border-red-200">
                    <p className="text-sm font-bold text-red-700">⚠️ Warning: This image appears to be downloaded from the internet or is not an original photo. Report may be flagged for review.</p>
                  </div>
                )}

                {/* AI Action Button & Recommendations */}
                {verificationResult.recommendedActions && verificationResult.recommendedActions.length > 0 && (
                  <div className="mt-4 border-t border-gray-200 pt-4">
                    <h5 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
                      🤖 AI Recommended Actions
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {verificationResult.recommendedActions.map((action, idx) => (
                        <div key={idx} className="flex items-center gap-2 bg-white p-2 rounded border border-gray-200 shadow-sm text-sm font-medium text-gray-700">
                          <span className="text-green-500">✓</span> {action}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
          <div>
            <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-1">Location</label>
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
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 transition-all duration-300"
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
                className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 transition-all duration-300"
                placeholder="Enter waste location"
              />
            )}
          </div>
          <div>
            <label htmlFor="type" className="block text-sm font-medium text-gray-700 mb-1">Waste Type</label>
            <input
              type="text"
              id="type"
              name="type"
              value={newReport.type}
              onChange={handleInputChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 transition-all duration-300 bg-gray-100"
              placeholder="Verified waste type"
              readOnly
            />
          </div>
          <div>
            <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-1">Estimated Amount</label>
            <input
              type="text"
              id="amount"
              name="amount"
              value={newReport.amount}
              onChange={handleInputChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 transition-all duration-300 bg-gray-100"
              placeholder="Verified amount"
              readOnly
            />
          </div>
        </div>
        <Button
          type="submit"
          className="w-full bg-green-600 hover:bg-green-700 text-white py-3 text-lg rounded-xl transition-colors duration-300 flex items-center justify-center"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <Loader className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" />
              Submitting...
            </>
          ) : 'Submit Report'}
        </Button>
      </form>

      <h2 className="text-3xl font-semibold mb-6 text-gray-800">Recent Reports</h2>
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="max-h-96 overflow-y-auto">
          <table className="w-full">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Location</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {reports.map((report) => (
                <tr key={report.id} className="hover:bg-gray-50 transition-colors duration-200">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <MapPin className="inline-block w-4 h-4 mr-2 text-green-500" />
                    {report.location}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{report.wasteType}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{report.amount}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{report.createdAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}