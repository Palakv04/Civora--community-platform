import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenerativeAI } from '@google/generative-ai'

export async function POST(req: NextRequest) {
  try {
    const { imageBase64, mimeType, category, severity } = await req.json()
    const apiKey = process.env.GEMINI_API_KEY
    const isMock = !apiKey || apiKey.startsWith('YOUR_')

    if (isMock || !imageBase64) {
      return NextResponse.json({
        detectedIssue: category || 'Garbage Accumulation',
        severity: severity || 'High',
        suggestedAction: 'Municipal waste collection and site clearance required',
        confidence: 0.94,
        disposalInstruction: 'Segregate dry recyclables and schedule immediate municipal bin pickup.',
        fallback: true,
      })
    }

    const genAI = new GoogleGenerativeAI(apiKey)
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })

    const prompt = `Analyze this civic issue photo. Output ONLY valid JSON with no markdown:
{
  "detectedIssue": "Garbage Accumulation" or "Pothole" or "Drainage Blockage" or "Water Leakage" or "Broken Road" or "Street Light Issue" or "Illegal Dumping" or "Other",
  "severity": "Low" or "Medium" or "High" or "Critical",
  "suggestedAction": "Brief municipal action required (1 sentence)",
  "confidence": 0.95,
  "disposalInstruction": "Specific disposal or remediation instructions (1-2 sentences)"
}`

    const result = await model.generateContent([
      prompt,
      { inlineData: { data: imageBase64, mimeType: mimeType || 'image/jpeg' } },
    ])

    const text = result.response.text().replace(/```json/g, '').replace(/```/g, '').trim()

    let parsed
    try {
      parsed = JSON.parse(text)
    } catch {
      return NextResponse.json({
        detectedIssue: category || 'Garbage Accumulation',
        severity: severity || 'High',
        suggestedAction: 'Municipal waste collection required',
        confidence: 0.88,
        disposalInstruction: 'Contact ward sanitation supervisor for immediate clearance.',
        fallback: true,
      })
    }

    const allowedSeverities = ['Low', 'Medium', 'High', 'Critical']
    if (!allowedSeverities.includes(parsed.severity)) parsed.severity = 'Medium'

    return NextResponse.json(parsed)
  } catch (error) {
    console.error('[/api/ai/analyze] Error:', error)
    return NextResponse.json({
      detectedIssue: 'Garbage Accumulation',
      severity: 'High',
      suggestedAction: 'Municipal waste collection required',
      confidence: 0.88,
      disposalInstruction: 'Contact ward sanitation supervisor for immediate clearance.',
      fallback: true,
    })
  }
}
