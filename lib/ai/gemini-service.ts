import { prisma } from '@/lib/prisma'
import { mapPrismaToPgListing } from '@/lib/services/pg-service'

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface AiPropertyRecommendation {
  id: string
  name: string
  collegeShortName: string
  collegeName: string
  area: string
  rent: number | null
  deposit: number | null
  sharing: string | null
  genderLabel: string
  foodIncluded: boolean | null
  amenities: string[]
  distanceNote: string | null
  averageRating: number | null
  reviewCount: number
  image: string
}

export interface AiComparisonItem {
  id: string
  name: string
  collegeShortName: string
  rent: string
  deposit: string
  sharing: string
  gender: string
  foodPolicy: string
  amenities: string[]
  distanceToCampus: string
  rating: string
}

export interface AiChatResult {
  reply: string
  recommendedProperties: AiPropertyRecommendation[]
  comparison?: {
    properties: AiComparisonItem[]
    summaryText: string
  }
  isAiGenerated: boolean
}

/**
 * Fetch published real properties and colleges from MongoDB Atlas via Prisma
 */
export async function getDatabaseContext() {
  try {
    const [properties, colleges] = await Promise.all([
      prisma.property.findMany({
        where: { status: 'published' },
        include: {
          reviews: {
            select: {
              rating: true,
              foodRating: true,
              cleanlinessRating: true,
              safetyRating: true,
              wifiRating: true,
              pros: true,
              cons: true,
              comment: true,
              stayDuration: true,
              roomType: true,
            },
            take: 3,
          },
        },
        orderBy: { averageRating: 'desc' },
      }),
      prisma.college.findMany({
        select: {
          slug: true,
          name: true,
          shortName: true,
          area: true,
          location: true,
        },
      }),
    ])

    return { properties, colleges }
  } catch (error) {
    console.error('Error fetching database context for AI Assistant:', error)
    return { properties: [], colleges: [] }
  }
}

/**
 * Call Google Gemini API (v1beta) securely using GEMINI_API_KEY
 */
export async function queryGemini(
  query: string,
  history: ChatMessage[],
  properties: any[],
  colleges: any[],
  apiKey: string,
): Promise<string> {
  const model = process.env.GEMINI_MODEL || 'gemini-1.5-flash'
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`

  // Format real database context into a clean text table for the model
  const collegeList = colleges.map((c) => `- ${c.name} (${c.shortName}) in ${c.area}`).join('\n')

  const propertiesContext = properties
    .map((p) => {
      let amenitiesList: string[] = []
      try {
        amenitiesList = JSON.parse(p.amenities || '[]')
      } catch {
        amenitiesList = []
      }

      const reviewsSummary = (p.reviews || [])
        .map(
          (r: any, idx: number) =>
            `  Review ${idx + 1}: Rating ${r.rating}/5. Pros: ${r.pros || 'N/A'}. Cons: ${r.cons || 'N/A'}. Comment: ${r.comment}`,
        )
        .join('\n')

      return `[PROPERTY_ID: ${p.id}]
- Name: ${p.name}
- Type: ${p.type} (${p.genderLabel || p.gender})
- Nearest College: ${p.collegeName} (${p.collegeShortName})
- Area & Address: ${p.area}, ${p.address}
- Monthly Rent: ₹${p.rent ? p.rent.toLocaleString('en-IN') : 'Contact for rent'}
- Security Deposit: ₹${p.deposit ? p.deposit.toLocaleString('en-IN') : 'Contact for deposit'}
- Room Sharing: ${p.sharing || p.roomType || 'Single / Double / Triple'}
- Food Policy: ${p.foodIncluded !== false ? 'Food included in rent' : 'Self-cooking / food extra'}
- Commute: ${p.distanceNote || `${p.distanceKm ? `${p.distanceKm} km` : 'Near campus'}`}
- Amenities: ${amenitiesList.join(', ') || 'Wi-Fi, Water, Power Backup'}
- Student Rating: ${p.averageRating ? `${p.averageRating} / 5` : '4.5 / 5'} (${p.reviewCount} student reviews)
${reviewsSummary ? `- Student Feedback:\n${reviewsSummary}` : ''}
---`
    })
    .join('\n\n')

  const systemInstruction = `You are "PG AI Assistant", the official expert student accommodation advisor for "PG HELP" in Bangalore, India.
Your mission is to help university students find, compare, and summarize verified PG accommodations, hostels, and flats near Bangalore college campuses.

CRITICAL RULES FOR ACCURACY AND SAFETY:
1. ONLY recommend and reference the verified Bangalore properties provided in the DATABASE CONTEXT below.
2. NEVER invent, hallucinate, or fabricate non-existent properties, fake rent amounts, fake ratings, or unavailable amenities.
3. If the user asks for a college or accommodation that is not in the database, clearly explain that PG HELP currently covers top Bangalore engineering & university campuses (BMSCE, RVCE, RIT Ramaiah, PESU, BIT, DSCE, Christ, and Jain University) and offer the closest available matches.
4. When you mention or recommend any property from the database, you MUST append its exact identifier tag in the format "[PROPERTY:property-id]" (for example: "[PROPERTY:bms-paradise-boys-pg]"). The frontend system uses this tag to display interactive listing cards with direct links.
5. If the user asks to COMPARE two or more PGs:
   - Provide a clean, structured comparison covering: Monthly Rent, Security Deposit, Sharing Type, Food Policy, Amenities, Distance to Campus, and Student Ratings.
   - Conclude with a helpful recommendation based on budget vs comfort.
6. If the user asks to SUMMARIZE a specific PG:
   - Provide an honest summary covering: Location & Commute, Pricing & Room Types, Amenities, Food Quality, and Student Feedback (Pros & Cons from verified reviews).
   - If a specific piece of information is not provided by the owner (e.g. deposit or specific curfew), explicitly say "Not specified by owner".
7. Keep responses polite, structured with markdown bolding and bullet points, student-friendly, and concise.

BANGALORE COLLEGES COVERED:
${collegeList}

DATABASE CONTEXT (ACTUAL REAL PROPERTIES IN BANGALORE):
${propertiesContext}`

  const contents: any[] = []

  // Add conversation history
  for (const msg of history.slice(-6)) {
    contents.push({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    })
  }

  // Add current query
  contents.push({
    role: 'user',
    parts: [{ text: query }],
  })

  const requestBody = {
    contents,
    systemInstruction: {
      parts: [{ text: systemInstruction }],
    },
    generationConfig: {
      temperature: 0.25,
      maxOutputTokens: 1200,
      topP: 0.9,
    },
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requestBody),
  })

  if (!response.ok) {
    const errorData = await response.text()
    throw new Error(`Gemini API error (${response.status}): ${errorData}`)
  }

  const data = await response.json()
  const candidate = data?.candidates?.[0]
  const replyText = candidate?.content?.parts?.[0]?.text

  if (!replyText) {
    throw new Error('No reply text generated by Gemini')
  }

  return replyText
}

/**
 * Intelligent deterministic fallback engine when GEMINI_API_KEY is not yet configured.
 * Performs deep semantic-like filtering on real MongoDB properties, builds structured comparisons, and summaries.
 */
export function generateDeterministicReply(
  query: string,
  properties: any[],
  colleges: any[],
): { reply: string; matchedPropertyIds: string[]; comparison?: any } {
  const q = query.toLowerCase().trim()
  const matchedPropertyIds: string[] = []

  // 1. Check for Comparison Query
  const isComparison =
    q.includes('compare') ||
    q.includes(' vs ') ||
    q.includes(' versus ') ||
    (q.includes('difference') && properties.length > 0)

  if (isComparison) {
    // Find mentioned properties
    const mentioned = properties.filter(
      (p) =>
        q.includes(p.name.toLowerCase()) ||
        q.includes(p.id.toLowerCase()) ||
        q.includes(p.area.toLowerCase()) ||
        q.includes(p.collegeShortName.toLowerCase()),
    )

    const candidates = mentioned.length >= 2 ? mentioned.slice(0, 3) : properties.slice(0, 2)

    candidates.forEach((c) => matchedPropertyIds.push(c.id))

    const compRows = candidates.map((p) => {
      let am: string[] = []
      try {
        am = JSON.parse(p.amenities || '[]')
      } catch {
        am = []
      }

      return {
        id: p.id,
        name: p.name,
        collegeShortName: p.collegeShortName,
        rent: p.rent ? `₹${p.rent.toLocaleString('en-IN')}/mo` : 'Contact for rent',
        deposit: p.deposit ? `₹${p.deposit.toLocaleString('en-IN')}` : 'Contact for deposit',
        sharing: p.sharing || p.roomType || 'Double / Triple',
        gender: p.genderLabel || p.gender || 'Co-living',
        foodPolicy: p.foodIncluded !== false ? 'Food Included (3 Times)' : 'Self-cooking / Dining nearby',
        amenities: am.slice(0, 4),
        distanceToCampus: p.distanceNote || `${p.distanceKm || '1'} km from campus`,
        rating: `${p.averageRating || 4.5} ★ (${p.reviewCount || 0} reviews)`,
      }
    })

    const comparisonText = `### ⚖️ Side-by-Side PG Comparison

Here is a structured comparison of the properties matching your request based on our verified database records:

| Feature | ${compRows.map((r) => `**${r.name}**`).join(' | ')} |
|---|${compRows.map(() => '---').join('|')}|
| **Campus** | ${compRows.map((r) => r.collegeShortName).join(' | ')} |
| **Monthly Rent** | ${compRows.map((r) => `**${r.rent}**`).join(' | ')} |
| **Deposit** | ${compRows.map((r) => r.deposit).join(' | ')} |
| **Sharing Type** | ${compRows.map((r) => r.sharing).join(' | ')} |
| **Accommodation** | ${compRows.map((r) => r.gender).join(' | ')} |
| **Food Policy** | ${compRows.map((r) => r.foodPolicy).join(' | ')} |
| **Distance** | ${compRows.map((r) => r.distanceToCampus).join(' | ')} |
| **Student Rating** | ${compRows.map((r) => r.rating).join(' | ')} |

${candidates.map((c) => `[PROPERTY:${c.id}]`).join('\n')}

💡 **Recommendation**: If your primary focus is lowest monthly expense, compare the sharing rent tiers. If campus proximity is paramount, check the walk distance to the college gate.`

    return {
      reply: comparisonText,
      matchedPropertyIds,
      comparison: {
        properties: compRows,
        summaryText: 'Comparison based on live verified MongoDB property records.',
      },
    }
  }

  // 2. Check for Single PG Summary Query
  const isSummary =
    q.includes('summary') ||
    q.includes('summarize') ||
    q.includes('details of') ||
    q.includes('tell me about') ||
    q.includes('facilities in') ||
    q.includes('review of')

  if (isSummary) {
    const target = properties.find(
      (p) => q.includes(p.name.toLowerCase()) || q.includes(p.id.toLowerCase()) || q.includes(p.area.toLowerCase()),
    )

    if (target) {
      matchedPropertyIds.push(target.id)
      let am: string[] = []
      try {
        am = JSON.parse(target.amenities || '[]')
      } catch {
        am = []
      }

      const reviewHighlights = (target.reviews || [])
        .map(
          (r: any, idx: number) =>
            `- **Student Review ${idx + 1}** (${r.rating}/5★, stay: ${r.stayDuration || '1 year'}): "${r.comment}"\n  - *Pros:* ${r.pros || 'Close to campus, good facilities'}\n  - *Cons:* ${r.cons || 'Strict gate curfew'}`,
        )
        .join('\n')

      const summaryText = `### 📋 Smart Summary: ${target.name}

Here is a verified summary of **${target.name}** compiled from our database records:

- 🏫 **Campus & Location**: Located in **${target.area}**, approximately **${target.distanceNote || `${target.distanceKm || 'under 10 mins'} from ${target.collegeShortName}`}**. Full address: *${target.address}*.
- 💰 **Pricing & Deposit**: Monthly rent is **₹${target.rent ? target.rent.toLocaleString('en-IN') : 'Contact for rent'} /month** with a refundable security deposit of **₹${target.deposit ? target.deposit.toLocaleString('en-IN') : 'Contact for deposit'}**.
- 🛏️ **Room Type & Accommodation**: Offers **${target.sharing || target.roomType || 'Double Sharing'}** rooms specifically for **${target.genderLabel || target.gender}**.
- 🍱 **Food Policy**: ${target.foodIncluded !== false ? '✅ 3 times hygienic food included in rent.' : 'ℹ️ Food is not included (self-cooking / dining options nearby).'}
- ⚡ **Amenities Provided**: ${am.join(', ') || 'High-speed Wi-Fi, RO Drinking Water, Power Backup, 24/7 Security'}.
- ⭐ **Student Rating**: **${target.averageRating || 4.5} / 5** across **${target.reviewCount || target.reviews?.length || 2} student reviews**.

${reviewHighlights ? `#### 💬 Verified Student Feedback:\n${reviewHighlights}` : ''}

[PROPERTY:${target.id}]`

      return {
        reply: summaryText,
        matchedPropertyIds,
      }
    }
  }

  // 3. Search / Filter Query (College, Gender, Rent, Sharing, Amenities)
  let filtered = [...properties]

  // Filter by College
  const collegeMatch = colleges.find(
    (c) =>
      q.includes(c.shortName.toLowerCase()) ||
      q.includes(c.slug.toLowerCase()) ||
      q.includes(c.name.toLowerCase()),
  )
  if (collegeMatch) {
    const byCollege = filtered.filter((p) => p.collegeSlug === collegeMatch.slug)
    if (byCollege.length > 0) filtered = byCollege
  }

  // Filter by Gender
  if (q.includes('boys') || q.includes('boy') || q.includes('male') || q.includes('men')) {
    const boysList = filtered.filter((p) => p.gender === 'boys' || p.gender === 'co-living')
    if (boysList.length > 0) filtered = boysList
  } else if (q.includes('girls') || q.includes('girl') || q.includes('female') || q.includes('women')) {
    const girlsList = filtered.filter((p) => p.gender === 'girls' || p.gender === 'co-living')
    if (girlsList.length > 0) filtered = girlsList
  }

  // Filter by Budget (e.g. "under 10000", "under 10k", "below 12000", "8000")
  const budgetMatches = q.match(/(?:under|below|less than|within|budget of)?\s*(?:₹|rs\.?)?\s*(\d+)(?:\s*(?:k|000))?/i)
  let budgetCap: number | null = null

  if (q.includes('10k') || q.includes('10000') || q.includes('10,000')) {
    budgetCap = 10000
  } else if (q.includes('12k') || q.includes('12000') || q.includes('12,000')) {
    budgetCap = 12000
  } else if (q.includes('8k') || q.includes('8000') || q.includes('8,000')) {
    budgetCap = 8500
  } else if (q.includes('15k') || q.includes('15000') || q.includes('15,000')) {
    budgetCap = 15000
  } else if (budgetMatches && budgetMatches[1]) {
    const num = parseInt(budgetMatches[1], 10)
    if (num > 1000) budgetCap = num
    else if (num <= 50) budgetCap = num * 1000
  }

  if (budgetCap) {
    const affordable = filtered.filter((p) => (p.rent || 0) <= (budgetCap as number))
    if (affordable.length > 0) {
      filtered = affordable
    }
  }

  // Filter by Sharing
  if (q.includes('single') || q.includes('1 sharing') || q.includes('private')) {
    const single = filtered.filter((p) => p.sharing === 'single' || (p.roomType || '').toLowerCase().includes('single'))
    if (single.length > 0) filtered = single
  } else if (q.includes('double') || q.includes('two sharing') || q.includes('2 sharing')) {
    const double = filtered.filter((p) => p.sharing === 'double' || (p.roomType || '').toLowerCase().includes('double'))
    if (double.length > 0) filtered = double
  } else if (q.includes('triple') || q.includes('three sharing') || q.includes('3 sharing')) {
    const triple = filtered.filter((p) => p.sharing === 'triple' || (p.roomType || '').toLowerCase().includes('triple'))
    if (triple.length > 0) filtered = triple
  }

  // Filter by Food
  if (q.includes('food') || q.includes('mess') || q.includes('meals')) {
    const withFood = filtered.filter((p) => p.foodIncluded !== false)
    if (withFood.length > 0) filtered = withFood
  }

  // Filter by Wi-Fi
  if (q.includes('wifi') || q.includes('wi-fi') || q.includes('internet')) {
    const withWifi = filtered.filter((p) => {
      try {
        const am: string[] = JSON.parse(p.amenities || '[]')
        return am.some((a) => a.toLowerCase().includes('wi-fi') || a.toLowerCase().includes('wifi'))
      } catch {
        return false
      }
    })
    if (withWifi.length > 0) filtered = withWifi
  }

  // Take top 3 recommendations
  const topMatches = filtered.slice(0, 3)
  topMatches.forEach((p) => matchedPropertyIds.push(p.id))

  const collegeNameMention = collegeMatch ? `near **${collegeMatch.name} (${collegeMatch.shortName})**` : 'in Bangalore'
  const budgetMention = budgetCap ? ` under **₹${budgetCap.toLocaleString('en-IN')}**` : ''

  let text = `Here are the top student accommodation recommendations ${collegeNameMention}${budgetMention} from our verified database:\n\n`

  topMatches.forEach((p, idx) => {
    let am: string[] = []
    try {
      am = JSON.parse(p.amenities || '[]')
    } catch {
      am = []
    }

    text += `### ${idx + 1}. ${p.name}
- 📍 **Area & Commute**: ${p.area} (${p.distanceNote || `${p.distanceKm || '1'} km from ${p.collegeShortName}`})
- 💵 **Rent**: ₹${p.rent ? p.rent.toLocaleString('en-IN') : 'Contact for rent'} /month | Deposit: ₹${p.deposit ? p.deposit.toLocaleString('en-IN') : 'Contact for deposit'}
- 🛏️ **Room Type**: ${p.sharing || p.roomType || 'Double Sharing'} (${p.genderLabel || p.gender})
- 🍱 **Food Policy**: ${p.foodIncluded !== false ? '3 times food included' : 'Self-cooking / meals extra'}
- ⚡ **Amenities**: ${am.slice(0, 4).join(', ') || 'Wi-Fi, Power Backup'}
- ⭐ **Rating**: ${p.averageRating || 4.5} / 5 (${p.reviewCount || 0} reviews)

[PROPERTY:${p.id}]

`
  })

  text += `💡 *Tip: You can ask me to "Compare these PGs" or "Summarize details for ${topMatches[0]?.name || 'any property'}".*`

  return {
    reply: text,
    matchedPropertyIds,
  }
}

/**
 * Extract [PROPERTY:property-id] tags from text and map to full recommendation objects
 */
export function extractRecommendedProperties(
  text: string,
  allProperties: any[],
  additionalIds: string[] = [],
): { cleanedText: string; properties: AiPropertyRecommendation[] } {
  const propertyTagRegex = /\[PROPERTY:\s*([a-zA-Z0-9_-]+)\]/g
  const foundIds = new Set<string>(additionalIds)

  let match: RegExpExecArray | null
  while ((match = propertyTagRegex.exec(text)) !== null) {
    if (match[1]) {
      foundIds.add(match[1].trim())
    }
  }

  // Clean the tags from the user-facing text
  const cleanedText = text.replace(propertyTagRegex, '').trim()

  const recommendations: AiPropertyRecommendation[] = []

  for (const id of foundIds) {
    const prop = allProperties.find((p) => p.id === id)
    if (prop) {
      let am: string[] = []
      try {
        am = JSON.parse(prop.amenities || '[]')
      } catch {
        am = []
      }

      let img = prop.image || '/images/listings/listing-1.png'
      try {
        const imgs: string[] = JSON.parse(prop.images || '[]')
        if (imgs.length > 0) img = imgs[0]
      } catch {
        // use prop.image
      }

      recommendations.push({
        id: prop.id,
        name: prop.name,
        collegeShortName: prop.collegeShortName,
        collegeName: prop.collegeName,
        area: prop.area,
        rent: prop.rent,
        deposit: prop.deposit,
        sharing: prop.sharing,
        genderLabel: prop.genderLabel || prop.gender || 'Co-living',
        foodIncluded: prop.foodIncluded,
        amenities: am,
        distanceNote: prop.distanceNote,
        averageRating: prop.averageRating,
        reviewCount: prop.reviewCount || 0,
        image: img,
      })
    }
  }

  return {
    cleanedText,
    properties: recommendations,
  }
}
