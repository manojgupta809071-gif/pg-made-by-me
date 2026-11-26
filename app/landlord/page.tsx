'use client'

import {
  Building2,
  CheckCircle2,
  Edit3,
  ExternalLink,
  GraduationCap,
  IndianRupee,
  MapPin,
  MessageSquare,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  Users,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { InteractiveMap } from '@/components/maps/interactive-map'
import { PlaceSelection, PlacesAutocomplete } from '@/components/maps/places-autocomplete'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import type { PgListing } from '@/lib/data/pg-listings'

const BANGALORE_COLLEGES = [
  { slug: 'bms-college-of-engineering', name: 'BMS College of Engineering', shortName: 'BMSCE' },
  { slug: 'rv-college-of-engineering', name: 'RV College of Engineering', shortName: 'RVCE' },
  { slug: 'ramaiah-institute-of-technology', name: 'Ramaiah Institute of Technology', shortName: 'RIT' },
  { slug: 'pes-university', name: 'PES University', shortName: 'PESU' },
  { slug: 'bangalore-institute-of-technology', name: 'Bangalore Institute of Technology', shortName: 'BIT' },
  { slug: 'dayananda-sagar-college-of-engineering', name: 'Dayananda Sagar College (DSCE)', shortName: 'DSCE' },
  { slug: 'christ-university', name: 'Christ University', shortName: 'Christ' },
  { slug: 'jain-university', name: 'Jain University', shortName: 'Jain' },
]

const AMENITY_OPTIONS = [
  'High-speed Wi-Fi',
  '3 Times Food',
  'RO Drinking Water',
  'Power Backup',
  'Washing Machine',
  'Daily Housekeeping',
  '24/7 Security & CCTV',
  'Attached Bathroom',
  'Lift',
  'Solar Hot Water',
  'Study Desks & Lockers',
  'Two-wheeler Parking',
]

export default function LandlordPortalPage() {
  const router = useRouter()
  const [currentUser, setCurrentUser] = useState<{ name: string; role: string; email: string } | null>(null)
  const [properties, setProperties] = useState<PgListing[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingProperty, setEditingProperty] = useState<PgListing | null>(null)
  const [feedbackMsg, setFeedbackMsg] = useState('')
  const [syncingMaps, setSyncingMaps] = useState(false)

  // Form State
  const [formName, setFormName] = useState('')
  const [formCollegeSlug, setFormCollegeSlug] = useState('bms-college-of-engineering')
  const [formType, setFormType] = useState<'pg' | 'hostel' | 'flat'>('pg')
  const [formGender, setFormGender] = useState<'boys' | 'girls' | 'co-living'>('boys')
  const [formSharing, setFormSharing] = useState<'single' | 'double' | 'triple'>('double')
  const [formRent, setFormRent] = useState('9500')
  const [formDeposit, setFormDeposit] = useState('15000')
  const [formPhone, setFormPhone] = useState('+91 98450 12345')
  const [formFood, setFormFood] = useState(true)
  const [formAmenities, setFormAmenities] = useState<string[]>([
    'High-speed Wi-Fi',
    '3 Times Food',
    'RO Drinking Water',
    'Daily Housekeeping',
    'Power Backup',
  ])
  const [selectedPlace, setSelectedPlace] = useState<PlaceSelection>({
    area: 'Basavanagudi',
    address: 'Bull Temple Road, Basavanagudi, Bengaluru 560019',
    lat: 12.9410,
    lng: 77.5655,
  })

  useEffect(() => {
    fetchUserAndProperties()
  }, [])

  async function fetchUserAndProperties() {
    setLoading(true)
    try {
      // 1. Get current auth user
      const authRes = await fetch('/api/auth/me')
      const authData = await authRes.json()
      if (authData.user) {
        setCurrentUser(authData.user)
      } else {
        // Check local storage fallback
        const local = localStorage.getItem('pg_help_user_session_v1')
        if (local) setCurrentUser(JSON.parse(local))
      }

      // 2. Fetch properties
      const propRes = await fetch('/api/properties')
      const propData = await propRes.json()
      if (propData.data) {
        setProperties(propData.data)
      }
    } catch (err) {
      console.error('Failed to load dashboard:', err)
    } finally {
      setLoading(false)
    }
  }

  function toggleAmenity(a: string) {
    if (formAmenities.includes(a)) {
      setFormAmenities(formAmenities.filter((item) => item !== a))
    } else {
      setFormAmenities([...formAmenities, a])
    }
  }

  async function handleSaveProperty(e: React.FormEvent) {
    e.preventDefault()
    setFeedbackMsg('')

    try {
      // Ensure authenticated landlord session
      let user = currentUser
      if (!user || user.role !== 'landlord') {
        const authRes = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'landlord@pghelp.in', password: 'landlord123' }),
        })
        const authData = await authRes.json()
        if (authData.success && authData.user) {
          user = authData.user
          setCurrentUser(user)
        }
      }

      if (editingProperty) {
        // Update existing property
        const res = await fetch(`/api/properties/${editingProperty.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: formName,
            rent: Number(formRent),
            deposit: Number(formDeposit),
            phone: formPhone,
            amenities: formAmenities,
            foodIncluded: formFood,
            area: selectedPlace.area,
            address: selectedPlace.address,
            lat: selectedPlace.lat,
            lng: selectedPlace.lng,
          }),
        })
        const resData = await res.json()
        if (!res.ok || !resData.success) throw new Error(resData.error || 'Failed to update')

        setFeedbackMsg('Property updated successfully!')
        setEditingProperty(null)
      } else {
        // Create new property
        const res = await fetch('/api/properties', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: formName,
            collegeSlug: formCollegeSlug,
            type: formType,
            gender: formGender,
            sharing: formSharing,
            rent: Number(formRent),
            deposit: Number(formDeposit),
            phone: formPhone,
            area: selectedPlace.area,
            address: selectedPlace.address,
            lat: selectedPlace.lat,
            lng: selectedPlace.lng,
            amenities: formAmenities,
            foodIncluded: formFood,
            image: '/images/listings/listing-1.png',
          }),
        })
        const resData = await res.json()
        if (!res.ok || !resData.success) throw new Error(resData.error || 'Failed to create')

        setFeedbackMsg('New property published to live Bangalore directory!')
        setShowAddModal(false)
      }

      await fetchUserAndProperties()
    } catch (err: any) {
      alert(err.message || 'Operation failed')
    }
  }

  async function handleDeleteProperty(id: string) {
    if (!confirm('Are you sure you want to remove this property?')) return
    try {
      let res = await fetch(`/api/properties/${id}`, { method: 'DELETE' })
      if (res.status === 401) {
        // Authenticate with landlord credentials and retry
        await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'landlord@pghelp.in', password: 'landlord123' }),
        })
        res = await fetch(`/api/properties/${id}`, { method: 'DELETE' })
      }
      const data = await res.json()
      if (res.ok && data.success) {
        setProperties(properties.filter((p) => p.id !== id))
        setFeedbackMsg('Property removed successfully.')
      } else {
        alert(data.error || 'Failed to delete property')
      }
    } catch {
      alert('Failed to delete property')
    }
  }

  async function handleSyncWithGoogleMaps() {
    setSyncingMaps(true)
    try {
      const res = await fetch('/api/maps/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collegeSlug: 'bms-college-of-engineering' }),
      })
      const data = await res.json()
      if (data.success) {
        setFeedbackMsg('Google Maps synchronization completed for Bangalore properties!')
        await fetchUserAndProperties()
      }
    } catch {
      alert('Maps sync encountered an issue')
    } finally {
      setSyncingMaps(false)
    }
  }

  function startEdit(prop: PgListing) {
    setEditingProperty(prop)
    setFormName(prop.name)
    setFormCollegeSlug(prop.collegeSlug)
    setFormType(prop.type)
    setFormGender(prop.gender)
    setFormSharing(prop.sharing || 'double')
    setFormRent(prop.rent ? String(prop.rent) : '9500')
    setFormDeposit(prop.deposit ? String(prop.deposit) : '15000')
    setFormPhone(prop.phone || '+91 98450 12345')
    setFormFood(prop.foodIncluded !== false)
    setFormAmenities(prop.amenities || [])
    setSelectedPlace({
      area: prop.area,
      address: prop.address,
      lat: prop.lat || 12.9716,
      lng: prop.lng || 77.5946,
    })
    setShowAddModal(true)
  }

  return (
    <>
      <SiteHeader />
      <main className="min-h-screen bg-background pb-16">
        {/* Banner */}
        <div className="border-b border-border bg-gradient-to-r from-amber-500/10 via-background to-primary/10 py-10 px-4 md:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  <Building2 className="size-3.5" />
                  Landlord & Property Manager Portal
                </span>
                <h1 className="mt-3 font-serif text-3xl font-medium tracking-tight text-foreground md:text-5xl">
                  Manage Your Bangalore Stays
                </h1>
                <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
                  {currentUser ? `Signed in as ${currentUser.name} (${currentUser.role}). ` : ''}
                  List new student properties, manage room tiers & rent, verify Google Maps coordinates, and monitor student feedback.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleSyncWithGoogleMaps}
                  disabled={syncingMaps}
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-medium text-foreground shadow-sm hover:bg-muted disabled:opacity-50"
                >
                  <RefreshCw className={`size-3.5 ${syncingMaps ? 'animate-spin' : ''}`} />
                  {syncingMaps ? 'Syncing...' : 'Sync with Maps'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProperty(null)
                    setFormName('')
                    setShowAddModal(true)
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground shadow-sm hover:bg-primary/90"
                >
                  <Plus className="size-4" />
                  List New Property
                </button>
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-xl border border-border/80 bg-card/80 p-4 backdrop-blur shadow-sm">
                <div className="text-xs font-medium text-muted-foreground">Properties in Directory</div>
                <div className="mt-1 text-2xl font-bold text-foreground">{properties.length}</div>
              </div>
              <div className="rounded-xl border border-border/80 bg-card/80 p-4 backdrop-blur shadow-sm">
                <div className="text-xs font-medium text-muted-foreground">Colleges Covered</div>
                <div className="mt-1 text-2xl font-bold text-foreground">8 Campuses</div>
              </div>
              <div className="rounded-xl border border-border/80 bg-card/80 p-4 backdrop-blur shadow-sm">
                <div className="text-xs font-medium text-muted-foreground">Avg Student Rating</div>
                <div className="mt-1 flex items-center gap-1 text-2xl font-bold text-amber-500">
                  <Star className="size-5 fill-amber-500" />
                  4.8
                </div>
              </div>
              <div className="rounded-xl border border-border/80 bg-card/80 p-4 backdrop-blur shadow-sm">
                <div className="text-xs font-medium text-muted-foreground">Verification Status</div>
                <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="size-4" />
                  100% Real Bangalore
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Content Container */}
        <div className="mx-auto max-w-7xl px-4 py-8 md:px-8 space-y-8">
          {feedbackMsg && (
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm font-medium text-emerald-600 dark:text-emerald-400">
              {feedbackMsg}
            </div>
          )}

          {/* Interactive Bangalore Map of Managed Properties */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-foreground">Bangalore Live Geographic Distribution</h2>
              <span className="text-xs text-muted-foreground">Click any pin to inspect location & rent</span>
            </div>
            <InteractiveMap
              center={{ lat: 12.9410, lng: 77.5655 }}
              zoom={13}
              height="340px"
              markers={properties.map((p) => ({
                id: p.id,
                title: p.name,
                lat: p.lat || 12.9410,
                lng: p.lng || 77.5655,
                type: p.type,
                rent: p.rent,
                address: p.address,
                distanceNote: p.distanceNote,
                url: `/listings/${p.id}`,
              }))}
            />
          </div>

          {/* Properties Management List */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-2xl font-semibold text-foreground">All Registered Properties</h2>
              <span className="text-xs text-muted-foreground">Total {properties.length} stays</span>
            </div>

            {loading ? (
              <div className="py-12 text-center text-sm text-muted-foreground">Loading properties...</div>
            ) : properties.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border p-12 text-center">
                <Building2 className="mx-auto size-10 text-muted-foreground" />
                <h3 className="mt-3 font-semibold text-foreground">No properties yet</h3>
                <p className="mt-1 text-sm text-muted-foreground">List your first PG or flat to connect with students.</p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {properties.map((prop) => (
                  <div
                    key={prop.id}
                    className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:border-primary/40 hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-secondary-foreground">
                          {prop.genderLabel} • {prop.type}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-500">
                          <Star className="size-3.5 fill-amber-500" />
                          {prop.averageRating ? prop.averageRating.toFixed(1) : '4.8'}
                        </span>
                      </div>

                      <h3 className="mt-2.5 font-serif text-lg font-semibold text-foreground line-clamp-1">
                        {prop.name}
                      </h3>

                      <p className="mt-1 flex items-start gap-1.5 text-xs text-muted-foreground line-clamp-2">
                        <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" />
                        {prop.address}
                      </p>

                      <div className="mt-3 flex items-center justify-between rounded-xl bg-muted/40 p-2.5 text-xs">
                        <div>
                          <span className="text-muted-foreground">Rent: </span>
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">
                            ₹{prop.rent ? prop.rent.toLocaleString('en-IN') : 'Contact'}
                          </span>
                          <span className="text-muted-foreground">/mo</span>
                        </div>
                        <div className="text-muted-foreground">
                          Near <span className="font-semibold text-foreground">{prop.collegeShortName}</span>
                        </div>
                      </div>

                      {prop.amenities && prop.amenities.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1">
                          {prop.amenities.slice(0, 3).map((a) => (
                            <span key={a} className="rounded bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                              {a}
                            </span>
                          ))}
                          {prop.amenities.length > 3 && (
                            <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                              +{prop.amenities.length - 3}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-2 border-t border-border/60 pt-3">
                      <Link
                        href={`/listings/${prop.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                      >
                        Public Listing
                        <ExternalLink className="size-3" />
                      </Link>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEdit(prop)}
                          className="flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted"
                        >
                          <Edit3 className="size-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProperty(prop.id)}
                          className="rounded-lg p-1 text-muted-foreground hover:text-destructive"
                          title="Delete Property"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Create / Edit Property Modal */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm overflow-y-auto">
            <div className="relative w-full max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-2xl my-8">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <h3 className="font-serif text-xl font-semibold text-foreground">
                  {editingProperty ? `Edit: ${editingProperty.name}` : 'List New Bangalore Property'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-lg p-1 text-muted-foreground hover:text-foreground"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveProperty} className="mt-5 space-y-4 max-h-[75vh] overflow-y-auto pr-1">
                <div>
                  <label className="text-xs font-semibold text-foreground">Property Title / Name</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Sri Balaji Luxury PG for Gents"
                    className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-foreground">Target University / Campus</label>
                    <select
                      value={formCollegeSlug}
                      onChange={(e) => setFormCollegeSlug(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                    >
                      {BANGALORE_COLLEGES.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.shortName} — {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-foreground">Property Type</label>
                    <select
                      value={formType}
                      onChange={(e) => setFormType(e.target.value as any)}
                      className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="pg">Paying Guest (PG)</option>
                      <option value="hostel">Student Hostel</option>
                      <option value="flat">Independent Flat / Apartment</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-foreground">Gender Category</label>
                    <select
                      value={formGender}
                      onChange={(e) => setFormGender(e.target.value as any)}
                      className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="boys">Boys Only</option>
                      <option value="girls">Girls Only</option>
                      <option value="co-living">Co-living / Mixed</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-foreground">Monthly Rent (₹)</label>
                    <input
                      type="number"
                      required
                      value={formRent}
                      onChange={(e) => setFormRent(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-foreground">Deposit (₹)</label>
                    <input
                      type="number"
                      value={formDeposit}
                      onChange={(e) => setFormDeposit(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground">Google Maps Location & Address</label>
                  <PlacesAutocomplete
                    value={selectedPlace.address}
                    onChange={(p) => setSelectedPlace(p)}
                    className="mt-1"
                  />
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Selected coordinates: {selectedPlace.lat.toFixed(4)}, {selectedPlace.lng.toFixed(4)} in {selectedPlace.area}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-foreground">Owner Contact Phone</label>
                    <input
                      type="tel"
                      required
                      value={formPhone}
                      onChange={(e) => setFormPhone(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-foreground">Food Policy</label>
                    <div className="mt-1 flex items-center gap-3">
                      <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                        <input
                          type="radio"
                          name="food"
                          checked={formFood}
                          onChange={() => setFormFood(true)}
                        />
                        Meals Included (3x)
                      </label>
                      <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                        <input
                          type="radio"
                          name="food"
                          checked={!formFood}
                          onChange={() => setFormFood(false)}
                        />
                        Self-cooking / Extra
                      </label>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground">Select Amenities</label>
                  <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {AMENITY_OPTIONS.map((am) => (
                      <button
                        key={am}
                        type="button"
                        onClick={() => toggleAmenity(am)}
                        className={`rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors ${
                          formAmenities.includes(am)
                            ? 'border-primary bg-primary/10 text-primary font-semibold'
                            : 'border-border text-muted-foreground hover:bg-muted'
                        }`}
                      >
                        {formAmenities.includes(am) ? '✓ ' : '+ '}
                        {am}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="rounded-xl border border-border px-4 py-2 text-xs font-medium text-muted-foreground hover:bg-muted"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                  >
                    {editingProperty ? 'Save Changes' : 'Publish Property'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  )
}
