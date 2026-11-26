'use client'

import {
  CheckCircle2,
  Clock,
  Home,
  MessageSquarePlus,
  Shield,
  Sparkles,
  Star,
  ThumbsDown,
  ThumbsUp,
  UserCheck,
  Utensils,
  Wifi,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'

export interface ReviewItem {
  id: string
  propertyId: string
  userId: string
  userName: string
  userRole: string
  rating: number
  foodRating?: number | null
  cleanlinessRating?: number | null
  safetyRating?: number | null
  wifiRating?: number | null
  stayDuration?: string | null
  roomType?: string | null
  pros?: string | null
  cons?: string | null
  comment: string
  createdAt: string | Date
}

interface PropertyReviewsSectionProps {
  propertyId: string
  propertyName: string
  initialReviews: ReviewItem[]
  initialAverageRating?: number | null
  currentUser?: { name: string; role: string; email: string } | null
}

export function PropertyReviewsSection({
  propertyId,
  propertyName,
  initialReviews = [],
  initialAverageRating = 4.5,
  currentUser,
}: PropertyReviewsSectionProps) {
  const [reviews, setReviews] = useState<ReviewItem[]>(initialReviews)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  // Client-synced authenticated user state
  const [user, setUser] = useState<{ id?: string; name: string; role: string; email: string } | null>(
    currentUser || null,
  )

  useEffect(() => {
    // 1. Fetch current user from server session with token
    const token = typeof window !== 'undefined' ? localStorage.getItem('pghelp_token') : null
    fetch('/api/auth/me', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.user) {
          setUser(data.user)
          setGuestName(data.user.name)
        } else {
          setUser(null)
        }
      })
      .catch(() => {})

    function onAuth(e: any) {
      if (e.detail) {
        setUser(e.detail)
        setGuestName(e.detail.name)
      } else {
        setUser(null)
      }
    }
    window.addEventListener('pg_help_auth_changed', onAuth)
    return () => window.removeEventListener('pg_help_auth_changed', onAuth)
  }, [currentUser])

  // Form State
  const [rating, setRating] = useState(5)
  const [foodRating, setFoodRating] = useState(4)
  const [cleanlinessRating, setCleanlinessRating] = useState(5)
  const [safetyRating, setSafetyRating] = useState(5)
  const [wifiRating, setWifiRating] = useState(4)
  const [stayDuration, setStayDuration] = useState('1 year')
  const [roomType, setRoomType] = useState('Double Sharing')
  const [pros, setPros] = useState('')
  const [cons, setCons] = useState('')
  const [comment, setComment] = useState('')
  const [guestName, setGuestName] = useState(currentUser?.name || '')

  const currentCount = reviews.length
  const avgRating =
    currentCount > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / currentCount
      : initialAverageRating || 4.5

  const avgFood =
    currentCount > 0
      ? reviews.reduce((sum, r) => sum + (r.foodRating || r.rating), 0) / currentCount
      : 4.2
  const avgClean =
    currentCount > 0
      ? reviews.reduce((sum, r) => sum + (r.cleanlinessRating || r.rating), 0) / currentCount
      : 4.5
  const avgSafety =
    currentCount > 0
      ? reviews.reduce((sum, r) => sum + (r.safetyRating || r.rating), 0) / currentCount
      : 4.8
  const avgWifi =
    currentCount > 0
      ? reviews.reduce((sum, r) => sum + (r.wifiRating || r.rating), 0) / currentCount
      : 4.3

  async function handleQuickDemoSignIn() {
    setErrorMsg('')
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: 'student@pghelp.in', password: 'student123' }),
      })
      const data = await res.json()
      if (data.success && data.user) {
        if (data.token) {
          localStorage.setItem('pghelp_token', data.token)
        }
        localStorage.setItem('pg_help_user_session_v1', JSON.stringify(data.user))
        setUser(data.user)
        setGuestName(data.user.name)
        window.dispatchEvent(new CustomEvent('pg_help_auth_changed', { detail: data.user }))
        setSuccessMsg(`Signed in as verified student: ${data.user.name} (BMSCE)`)
      } else {
        setErrorMsg(data.error || 'Failed to sign in with demo student account')
      }
    } catch {
      setErrorMsg('Could not reach server to sign in.')
    }
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')

    if (!user) {
      setErrorMsg('Authentication required. Please sign in as a student to submit a review.')
      return
    }

    if (user.role === 'landlord') {
      setErrorMsg('Forbidden: Only student accounts can post reviews on student stays.')
      return
    }

    setIsSubmitting(true)

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('pghelp_token') : null

      const res = await fetch(`/api/properties/${propertyId}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({
          rating,
          foodRating,
          cleanlinessRating,
          safetyRating,
          wifiRating,
          stayDuration,
          roomType,
          pros,
          cons,
          comment,
        }),
      })

      const result = await res.json()
      if (!res.ok || !result.success) {
        throw new Error(result.error || 'Failed to submit review')
      }

      setReviews([result.data, ...reviews])
      setSuccessMsg('Your student review has been posted and saved to MongoDB Atlas!')
      setShowForm(false)
      setComment('')
      setPros('')
      setCons('')
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred while posting your review.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-6 md:p-8 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
            Student Reviews & Ratings
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Authentic experiences from verified students who have lived at {propertyName}.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
        >
          <MessageSquarePlus className="size-4" />
          {showForm ? 'Cancel' : 'Write a Review'}
        </button>
      </div>

      {/* Ratings Overview Grid */}
      <div className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-border/60 bg-muted/30 p-4 md:grid-cols-5 md:p-6">
        <div className="col-span-2 flex items-center gap-4 border-b border-border/60 pb-4 md:col-span-1 md:border-b-0 md:border-r md:pb-0 md:pr-4">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <Star className="size-8 fill-amber-500 text-amber-500" />
          </div>
          <div>
            <div className="text-3xl font-bold tracking-tight text-foreground">{avgRating.toFixed(1)}</div>
            <div className="text-xs text-muted-foreground">Based on {reviews.length} student reviews</div>
          </div>
        </div>

        <div className="flex flex-col justify-center">
          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Utensils className="size-3.5 text-orange-500" />
            Food Quality
          </div>
          <div className="mt-1 text-lg font-bold text-foreground">{avgFood.toFixed(1)} <span className="text-xs font-normal text-muted-foreground">/ 5</span></div>
        </div>

        <div className="flex flex-col justify-center">
          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Sparkles className="size-3.5 text-blue-500" />
            Cleanliness
          </div>
          <div className="mt-1 text-lg font-bold text-foreground">{avgClean.toFixed(1)} <span className="text-xs font-normal text-muted-foreground">/ 5</span></div>
        </div>

        <div className="flex flex-col justify-center">
          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Shield className="size-3.5 text-emerald-500" />
            Safety & Curfew
          </div>
          <div className="mt-1 text-lg font-bold text-foreground">{avgSafety.toFixed(1)} <span className="text-xs font-normal text-muted-foreground">/ 5</span></div>
        </div>

        <div className="flex flex-col justify-center">
          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Wifi className="size-3.5 text-indigo-500" />
            Wi-Fi & Amenities
          </div>
          <div className="mt-1 text-lg font-bold text-foreground">{avgWifi.toFixed(1)} <span className="text-xs font-normal text-muted-foreground">/ 5</span></div>
        </div>
      </div>

      {/* Review Submission Form */}
      {showForm && (
        <form onSubmit={handleSubmitReview} className="mt-6 rounded-xl border border-primary/20 bg-primary/5 p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <h3 className="font-serif text-lg font-semibold text-foreground">Share Your Experience at {propertyName}</h3>
            {!user && (
              <button
                type="button"
                onClick={handleQuickDemoSignIn}
                className="text-xs text-primary font-semibold hover:underline"
              >
                ⚡ 1-Click Demo Student Sign In
              </button>
            )}
          </div>

          {/* Authentication Banner */}
          {!user ? (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-2.5">
              <div className="flex items-start gap-2.5">
                <Shield className="size-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-foreground">Student Authentication Required</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Reviews are saved directly to MongoDB Atlas. Please sign in as a student to submit your review.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleQuickDemoSignIn}
                  className="rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-amber-700 transition-colors"
                >
                  ⚡ 1-Click Demo Student Sign In (Aarav Sharma - BMSCE)
                </button>
                <Link
                  href="/login"
                  className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                >
                  Sign In with Existing Account / Register
                </Link>
              </div>
            </div>
          ) : user.role === 'landlord' ? (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between flex-wrap gap-2">
              <span>
                ⚠️ Signed in as Landlord (<strong>{user.name}</strong>). Landlords cannot post student reviews.
              </span>
              <button
                type="button"
                onClick={handleQuickDemoSignIn}
                className="font-semibold underline hover:no-underline"
              >
                Switch to Demo Student Account
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
              <span className="flex items-center gap-1.5 font-medium">
                <UserCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
                Posting as verified student: <strong>{user.name}</strong> ({user.email})
              </span>
              <span className="text-[11px] text-muted-foreground">Will be saved to MongoDB Atlas</span>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-lg bg-destructive/10 p-3 text-xs font-medium text-destructive">
              {errorMsg}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-foreground">Your Name / Alias</label>
              <input
                type="text"
                required
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="e.g. Rohit K. (BMSCE 2nd Year)"
                className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground">Overall Rating</label>
              <div className="mt-1 flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setRating(s)}
                    className="p-1 transition-transform hover:scale-125"
                  >
                    <Star
                      className={`size-6 ${
                        s <= rating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-2 text-sm font-bold text-foreground">{rating} / 5</span>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground">Stay Duration</label>
              <select
                value={stayDuration}
                onChange={(e) => setStayDuration(e.target.value)}
                className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="Currently Staying">Currently Staying</option>
                <option value="6 months">6 months</option>
                <option value="1 year">1 year</option>
                <option value="2+ years">2+ years</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground">Room Type Experienced</label>
              <select
                value={roomType}
                onChange={(e) => setRoomType(e.target.value)}
                className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="Single Room">Single Room</option>
                <option value="Double Sharing">Double Sharing</option>
                <option value="Triple Sharing">Triple Sharing</option>
                <option value="1BHK / 2BHK Flat">1BHK / 2BHK Flat</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <label className="text-[11px] font-medium text-muted-foreground">Food (1-5)</label>
              <input
                type="number"
                min="1"
                max="5"
                value={foodRating}
                onChange={(e) => setFoodRating(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-input bg-background px-2 py-1 text-sm text-center"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-muted-foreground">Cleanliness (1-5)</label>
              <input
                type="number"
                min="1"
                max="5"
                value={cleanlinessRating}
                onChange={(e) => setCleanlinessRating(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-input bg-background px-2 py-1 text-sm text-center"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-muted-foreground">Safety/Curfew (1-5)</label>
              <input
                type="number"
                min="1"
                max="5"
                value={safetyRating}
                onChange={(e) => setSafetyRating(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-input bg-background px-2 py-1 text-sm text-center"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-muted-foreground">Wi-Fi (1-5)</label>
              <input
                type="number"
                min="1"
                max="5"
                value={wifiRating}
                onChange={(e) => setWifiRating(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-input bg-background px-2 py-1 text-sm text-center"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Pros / Highlights</label>
              <input
                type="text"
                value={pros}
                onChange={(e) => setPros(e.target.value)}
                placeholder="e.g. Super fast Wi-Fi, 5 mins walk to college, great food"
                className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-rose-600 dark:text-rose-400">Cons / Things to Know</label>
              <input
                type="text"
                value={cons}
                onChange={(e) => setCons(e.target.value)}
                placeholder="e.g. Strict 10 PM curfew, laundry queues on Sunday"
                className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-foreground">Detailed Review Comments</label>
            <textarea
              required
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tell other students about the room maintenance, food quality, owners' responsiveness, and commute..."
              className="mt-1 w-full rounded-lg border border-input bg-background p-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !user || user.role === 'landlord'}
              className="rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {!user
                ? 'Sign In as Student to Post'
                : user.role === 'landlord'
                  ? 'Landlords Cannot Post Reviews'
                  : isSubmitting
                    ? 'Saving to MongoDB Atlas...'
                    : 'Post Review'}
            </button>
          </div>
        </form>
      )}

      {successMsg && (
        <div className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm font-medium text-emerald-700 dark:text-emerald-300">
          {successMsg}
        </div>
      )}

      {/* Reviews List */}
      <div className="mt-8 space-y-4">
        {reviews.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No reviews yet for this stay. Be the first student to review!
          </p>
        ) : (
          reviews.map((rev) => (
            <div
              key={rev.id}
              className="rounded-xl border border-border/80 bg-card/60 p-5 shadow-sm transition-all hover:border-border"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                    {rev.userName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground text-sm">{rev.userName}</span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="size-3" />
                        Verified Student
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      {rev.stayDuration && (
                        <span className="flex items-center gap-1">
                          <Clock className="size-3" />
                          Stayed {rev.stayDuration}
                        </span>
                      )}
                      {rev.roomType && (
                        <span className="flex items-center gap-1">
                          <Home className="size-3" />
                          {rev.roomType}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 rounded-lg bg-amber-500/10 px-2.5 py-1 text-sm font-bold text-amber-700 dark:text-amber-400">
                  <Star className="size-3.5 fill-amber-500 text-amber-500" />
                  {rev.rating.toFixed(1)}
                </div>
              </div>

              <p className="mt-3 text-sm text-foreground/90 leading-relaxed">{rev.comment}</p>

              {(rev.pros || rev.cons) && (
                <div className="mt-3 flex flex-wrap gap-2 pt-2 border-t border-border/40">
                  {rev.pros && (
                    <div className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-700 dark:text-emerald-300">
                      <ThumbsUp className="size-3" />
                      <span>{rev.pros}</span>
                    </div>
                  )}
                  {rev.cons && (
                    <div className="inline-flex items-center gap-1.5 rounded-md bg-rose-500/10 px-2.5 py-1 text-xs text-rose-700 dark:text-rose-300">
                      <ThumbsDown className="size-3" />
                      <span>{rev.cons}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
