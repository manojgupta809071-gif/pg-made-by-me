import { type NextRequest, NextResponse } from 'next/server'
import {
  extractRecommendedProperties,
  generateDeterministicReply,
  getDatabaseContext,
  queryGemini,
} from '@/lib/ai/gemini-service'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { message, history = [] } = body

    if (!message || typeof message !== 'string' || !message.trim()) {
      return NextResponse.json(
        { success: false, error: 'A valid question or message is required.' },
        { status: 400 },
      )
    }

    const trimmedQuery = message.trim()

    // 1. Fetch real published properties and colleges from MongoDB via Prisma
    const { properties, colleges } = await getDatabaseContext()

    if (!properties || properties.length === 0) {
      return NextResponse.json({
        success: true,
        reply: "I couldn't find any published student accommodations in the database right now. Please check back shortly or explore our colleges on the homepage.",
        properties: [],
        isAiGenerated: false,
      })
    }

    const apiKey = process.env.GEMINI_API_KEY

    let rawReply = ''
    let isAiGenerated = false
    let matchedIds: string[] = []
    let comparisonData: any = undefined

    // 2. Query Google Gemini if API Key is configured
    if (apiKey && apiKey.trim() && apiKey !== 'YOUR_GEMINI_API_KEY_HERE') {
      try {
        rawReply = await queryGemini(trimmedQuery, history, properties, colleges, apiKey.trim())
        isAiGenerated = true
      } catch (geminiError) {
        console.warn('Gemini API call failed, falling back to intelligent database search engine:', geminiError)
      }
    }

    // 3. Fallback to smart deterministic parser if Gemini is unset or failed
    if (!rawReply) {
      const fallbackResult = generateDeterministicReply(trimmedQuery, properties, colleges)
      rawReply = fallbackResult.reply
      matchedIds = fallbackResult.matchedPropertyIds
      comparisonData = fallbackResult.comparison
    }

    // 4. Extract [PROPERTY:id] tags and prepare interactive property cards
    const { cleanedText, properties: recommendedProps } = extractRecommendedProperties(
      rawReply,
      properties,
      matchedIds,
    )

    return NextResponse.json({
      success: true,
      reply: cleanedText,
      properties: recommendedProps,
      comparison: comparisonData,
      isAiGenerated,
    })
  } catch (error: any) {
    console.error('AI Chat API Error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'An unexpected error occurred while processing your request.',
      },
      { status: 500 },
    )
  }
}
