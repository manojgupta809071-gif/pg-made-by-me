import { ArrowLeft, Compass, Info, MapPin } from 'lucide-react'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { InteractiveMap } from '@/components/maps/interactive-map'
import { CollegeSwitcher } from '@/components/results/college-switcher'
import { ResultsView } from '@/components/results/results-view'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { colleges, getCollege } from '@/lib/colleges'
import type { PropertyType } from '@/lib/data/pg-listings'
import { prisma } from '@/lib/prisma'
import { getListingsByCollege } from '@/lib/services/pg-service'

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ type?: string; budget?: string }>
}

export function generateStaticParams() {
  return colleges.map((c) => ({ slug: c.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const college = getCollege(slug)
  if (!college) return {}
  return {
    title: `Stays near ${college.name} — PG HELP Bangalore`,
    description: `Verified PGs, hostels and flats near ${college.name}, ${college.area}, Bangalore. Contact numbers and Google Maps listings.`,
  }
}

const VALID_TYPES: PropertyType[] = ['pg', 'hostel', 'flat']

const COLLEGE_COORDS: Record<string, { lat: number; lng: number }> = {
  'bms-college-of-engineering': { lat: 12.9410, lng: 77.5655 },
  'rv-college-of-engineering': { lat: 12.9237, lng: 77.4987 },
  'ramaiah-institute-of-technology': { lat: 13.0307, lng: 77.5649 },
  'pes-university': { lat: 12.9344, lng: 77.5345 },
  'bangalore-institute-of-technology': { lat: 12.9568, lng: 77.5750 },
  'dayananda-sagar-college-of-engineering': { lat: 12.9090, lng: 77.5663 },
  'christ-university': { lat: 12.9343, lng: 77.6062 },
  'jain-university': { lat: 12.9279, lng: 77.5830 },
}

export default async function CollegePage({ params, searchParams }: Props) {
  const [{ slug }, { type, budget }] = await Promise.all([params, searchParams])
  const college = getCollege(slug)
  if (!college) notFound()

  // Fetch college from db for coordinates if available
  let collegeCoords = COLLEGE_COORDS[slug] || { lat: 12.9716, lng: 77.5946 }
  try {
    const dbCollege = await prisma.college.findUnique({ where: { slug } })
    if (dbCollege) {
      collegeCoords = { lat: dbCollege.lat, lng: dbCollege.lng }
    }
  } catch {
    // fallback
  }

  const listings = await getListingsByCollege(slug)
  const initialType = VALID_TYPES.includes(type as PropertyType) ? (type as PropertyType) : null
  const budgetNumber = Number(budget)
  const initialBudget = Number.isFinite(budgetNumber) && budgetNumber > 0 ? budgetNumber : null

  return (
    <>
      <SiteHeader />
      <main>
        <section aria-labelledby="college-heading" className="border-b border-border">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-[1.1fr_1fr] md:items-center md:px-8 md:py-14">
            <div>
              <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
                <ArrowLeft className="size-4" aria-hidden="true" />
                Back to search
              </Link>
              <p className="mt-6 text-xs font-medium uppercase tracking-widest text-primary">Bangalore Stays Near</p>
              <h1 id="college-heading" className="mt-2 text-balance font-serif text-4xl font-medium tracking-tight md:text-6xl">
                {college.name}
              </h1>
              <p className="mt-3 flex items-start gap-1.5 text-muted-foreground">
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                {college.location}
              </p>
              <div className="mt-8 max-w-md">
                <Suspense fallback={<div className="h-[4.25rem]" />}>
                  <CollegeSwitcher key={college.slug} currentSlug={college.slug} />
                </Suspense>
              </div>
            </div>

            <figure>
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-muted shadow-sm">
                <Image
                  src={college.image}
                  alt={college.imageAlt}
                  fill
                  priority
                  sizes="(min-width: 768px) 45vw, 100vw"
                  className="object-cover"
                />
              </div>
              <figcaption className="mt-2 text-xs text-muted-foreground">
                Photo:{' '}
                <a href={college.imageSource} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">
                  {college.imageCredit}
                </a>{' '}
                via Wikimedia Commons, {college.imageLicense}
              </figcaption>
            </figure>
          </div>
        </section>

        <div className="mx-auto max-w-7xl px-4 py-10 md:px-8 space-y-8">
          <div className="flex items-start gap-2.5 rounded-xl border border-border bg-secondary/60 px-4 py-3.5 text-sm text-secondary-foreground">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <p>
              Showing verified student accommodation within walking distance of <strong>{college.shortName}</strong> ({college.area}, Bangalore). 
              Interactive map pins indicate rent tiers and exact locations relative to campus.
            </p>
          </div>

          {/* Interactive Map View for College */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-serif text-xl font-semibold text-foreground">Interactive Campus Map & Nearby Stays</h2>
                <p className="text-xs text-muted-foreground">Explore all {listings.length} verified stays around {college.shortName}</p>
              </div>
              <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                {listings.length} Verified Pins
              </span>
            </div>

            <InteractiveMap
              center={collegeCoords}
              zoom={14}
              height="380px"
              collegeLocation={{
                lat: collegeCoords.lat,
                lng: collegeCoords.lng,
                name: college.shortName,
              }}
              markers={listings.map((l) => ({
                id: l.id,
                title: l.name,
                lat: l.lat || collegeCoords.lat + (Math.random() - 0.5) * 0.01,
                lng: l.lng || collegeCoords.lng + (Math.random() - 0.5) * 0.01,
                type: l.type,
                rent: l.rent,
                address: l.address,
                distanceNote: l.distanceNote,
                url: `/listings/${l.id}`,
              }))}
            />
          </div>

          <ResultsView
            key={college.slug}
            listings={listings}
            collegeShortName={college.shortName}
            initialType={initialType}
            initialBudget={initialBudget}
          />
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
