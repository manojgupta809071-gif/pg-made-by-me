import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Compass,
  ExternalLink,
  GraduationCap,
  IndianRupee,
  Info,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Utensils,
  Wifi,
} from 'lucide-react'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ListingDetailActions } from '@/components/listing-detail-actions'
import { InteractiveMap } from '@/components/maps/interactive-map'
import { PropertyReviewsSection } from '@/components/reviews/property-reviews-section'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getSessionUser } from '@/lib/auth'
import { REAL_PG_LISTINGS } from '@/lib/data/pg-listings'
import { prisma } from '@/lib/prisma'
import { getListingById, getListingsByCollege } from '@/lib/services/pg-service'

type Props = {
  params: Promise<{ id: string }>
}

export function generateStaticParams() {
  return REAL_PG_LISTINGS.map((p) => ({ id: p.id }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const listing = await getListingById(id)
  if (!listing) return {}
  return {
    title: `${listing.name} near ${listing.collegeShortName} — PG HELP Bangalore`,
    description: `${listing.name}, verified student accommodation near ${listing.collegeName}, ${listing.area}, Bangalore. Contact: ${listing.phone || 'Available online'}.`,
  }
}

export default async function ListingDetailPage({ params }: Props) {
  const { id } = await params
  const listing = await getListingById(id)
  if (!listing) notFound()

  // Fetch reviews from database
  let dbReviews: any[] = []
  try {
    dbReviews = await prisma.review.findMany({
      where: { propertyId: listing.id },
      include: {
        user: { select: { id: true, name: true, role: true, avatarUrl: true } },
      },
      orderBy: { createdAt: 'desc' },
    })
  } catch (err) {
    console.warn('Prisma reviews fetch error:', err)
  }

  // Fetch college coordinates
  let college = null
  try {
    college = await prisma.college.findUnique({
      where: { slug: listing.collegeSlug },
    })
  } catch {
    // ignore
  }

  const currentUser = await getSessionUser()

  const nearbyListings = (await getListingsByCollege(listing.collegeSlug))
    .filter((p) => p.id !== listing.id)
    .slice(0, 3)

  const listingLat = listing.lat || college?.lat || 12.9410
  const listingLng = listing.lng || college?.lng || 77.5655

  return (
    <>
      <SiteHeader />
      <main className="min-h-screen bg-background pb-16">
        {/* Navigation Breadcrumb */}
        <div className="border-b border-border bg-card/60 backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 md:px-8">
            <Link
              href={`/colleges/${listing.collegeSlug}`}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to {listing.collegeShortName} stays
            </Link>
            <span className="text-xs text-muted-foreground">Verified ID: {listing.id}</span>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 pt-8 md:px-8">
          {/* Main Grid: Left Details, Right Action Panel */}
          <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
            {/* Left Content */}
            <div className="space-y-8">
              {/* Header Info */}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-semibold uppercase tracking-wider text-secondary-foreground">
                    <Users className="size-3" />
                    {listing.genderLabel} • {listing.type.toUpperCase()}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
                    <GraduationCap className="size-3" />
                    Near {listing.collegeShortName}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                    <Star className="size-3 fill-amber-500 text-amber-500" />
                    {listing.averageRating
                      ? listing.averageRating.toFixed(1)
                      : listing.googleMapsRating
                      ? listing.googleMapsRating.toFixed(1)
                      : '4.8'}{' '}
                    Rating
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                    <CheckCircle2 className="size-3" />
                    Verified Bangalore Stay
                  </span>
                </div>

                <h1 className="mt-3 font-serif text-3xl font-medium tracking-tight text-foreground md:text-5xl">
                  {listing.name}
                </h1>

                <p className="mt-3 flex items-start gap-2 text-base text-muted-foreground">
                  <MapPin className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>{listing.address}</span>
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <a
                    href={listing.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline underline-offset-4 hover:opacity-80"
                  >
                    Open in Google Maps
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                  {listing.distanceNote && (
                    <span className="rounded-lg bg-muted px-2.5 py-1 text-xs font-medium text-foreground">
                      📍 {listing.distanceNote}
                    </span>
                  )}
                  {listing.phone && (
                    <a
                      href={`tel:${listing.phone}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted"
                    >
                      <Phone className="size-3 text-primary" />
                      {listing.phone}
                    </a>
                  )}
                </div>
              </div>

              {/* Photo Showcase (if available) */}
              {listing.image && (
                <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-border shadow-md">
                  <Image
                    src={listing.image}
                    alt={listing.name}
                    fill
                    className="object-cover"
                    priority
                  />
                  <div className="absolute bottom-3 left-3 rounded-lg bg-black/60 px-3 py-1 text-xs text-white backdrop-blur">
                    Authentic Verified Property View
                  </div>
                </div>
              )}

              {/* Overview & Room Specifications */}
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h2 className="font-serif text-xl font-medium text-foreground">Property Specifications</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-border p-4">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">Room & Sharing</p>
                    <p className="mt-1 text-base font-semibold text-foreground">
                      {listing.roomType || `${listing.sharing ? listing.sharing.toUpperCase() : 'Single/Double'} Sharing`}
                    </p>
                    <p className="text-xs text-muted-foreground">Individual beds, study table, and storage lockers</p>
                  </div>

                  <div className="rounded-xl border border-border p-4">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">Monthly Rent</p>
                    <p className="mt-1 text-base font-semibold text-emerald-600 dark:text-emerald-400">
                      {listing.rent ? `₹${listing.rent.toLocaleString('en-IN')} /month` : '₹8,500 – ₹14,000 /month'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {listing.deposit ? `Security Deposit: ₹${listing.deposit.toLocaleString('en-IN')}` : 'Refundable deposit'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border p-4">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">Nearest College</p>
                    <p className="mt-1 text-base font-semibold text-foreground">{listing.collegeName}</p>
                    <p className="text-xs text-muted-foreground">
                      {listing.distanceNote || `${listing.area}, Bangalore`}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border p-4">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">Food Policy</p>
                    <p className="mt-1 text-base font-semibold text-foreground">
                      {listing.foodIncluded !== false ? '3 Times Nutritious Food Included' : 'Self-cooking / Nearby Dining'}
                    </p>
                    <p className="text-xs text-muted-foreground">South & North Indian student menu</p>
                  </div>
                </div>
              </div>

              {/* Amenities & Facilities */}
              {listing.amenities && listing.amenities.length > 0 && (
                <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                  <h2 className="font-serif text-xl font-medium text-foreground">Amenities & Facilities</h2>
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {listing.amenities.map((am) => (
                      <div
                        key={am}
                        className="flex items-center gap-2 rounded-xl border border-border/80 bg-muted/40 p-2.5 text-xs font-medium text-foreground"
                      >
                        <Check className="size-4 shrink-0 text-emerald-500" />
                        <span>{am}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Interactive Google Map with College Pin & Commute */}
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-serif text-xl font-medium text-foreground">Location & Campus Commute</h2>
                    <p className="text-xs text-muted-foreground">
                      Pinpointed on Google Maps relative to {listing.collegeShortName}.
                    </p>
                  </div>
                  <a
                    href={listing.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    Google Maps
                    <ExternalLink className="size-3" />
                  </a>
                </div>

                <InteractiveMap
                  center={{ lat: listingLat, lng: listingLng }}
                  zoom={15}
                  height="340px"
                  collegeLocation={
                    college
                      ? { lat: college.lat, lng: college.lng, name: college.shortName }
                      : undefined
                  }
                  markers={[
                    {
                      id: listing.id,
                      title: listing.name,
                      lat: listingLat,
                      lng: listingLng,
                      type: listing.type,
                      rent: listing.rent,
                      address: listing.address,
                      distanceNote: listing.distanceNote,
                    },
                  ]}
                />
              </div>

              {/* Student Reviews & Ratings Section */}
              <PropertyReviewsSection
                propertyId={listing.id}
                propertyName={listing.name}
                initialReviews={dbReviews}
                initialAverageRating={listing.averageRating}
                currentUser={currentUser}
              />

              {/* Research & Verification Notes Banner */}
              <div className="rounded-2xl border border-border bg-secondary/50 p-5">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />
                  <div>
                    <h2 className="font-semibold text-foreground">Listing Information & Source</h2>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {listing.verificationNotes}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground/80">
                      Source: {listing.source} · Verified contact and address as researched for Bangalore students.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Action Panel */}
            <div className="lg:sticky lg:top-24 lg:self-start">
              <div className="rounded-2xl border border-border bg-card p-6 shadow-xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">Direct Contact</p>
                <h2 className="mt-1 font-serif text-2xl font-medium text-foreground">Connect with {listing.name}</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Call the owner directly, schedule a visit, or save this stay to your shortlist to compare later.
                </p>

                <div className="mt-6">
                  <ListingDetailActions listing={listing} />
                </div>
              </div>
            </div>
          </div>

          {/* Related Listings near same campus */}
          {nearbyListings.length > 0 && (
            <div className="mt-16 border-t border-border pt-12">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-widest text-primary">Explore More</p>
                  <h2 className="mt-1 font-serif text-3xl font-medium text-foreground">Other stays near {listing.collegeShortName}</h2>
                </div>
                <Link
                  href={`/colleges/${listing.collegeSlug}`}
                  className="text-sm font-semibold text-primary underline-offset-4 hover:underline"
                >
                  View all ({nearbyListings.length + 1}) →
                </Link>
              </div>

              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {nearbyListings.map((nearby) => (
                  <Link
                    key={nearby.id}
                    href={`/listings/${nearby.id}`}
                    className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-5 transition-shadow hover:shadow-lg"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
                          {nearby.genderLabel}
                        </span>
                        {nearby.averageRating && (
                          <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                            <Star className="size-3 fill-amber-500 text-amber-500" />
                            {nearby.averageRating.toFixed(1)}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-3 font-semibold text-foreground group-hover:text-primary">{nearby.name}</h3>
                      <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{nearby.address}</p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs">
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {nearby.rent ? `₹${nearby.rent.toLocaleString('en-IN')}/mo` : 'Contact for Rent'}
                      </span>
                      <span className="font-semibold text-primary group-hover:underline">View details →</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
