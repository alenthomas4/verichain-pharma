import { useEffect, useState } from 'react'
import { UserRound, Building2, CircleAlert } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { getStoredAuth } from '@/lib/auth'

type MeResponse = {
  userId: number
  username: string
  fullName: string
  email: string
  roles: string[]
  facilityId: number | null
  accountStatus: string
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<MeResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function loadProfile() {
      const auth = getStoredAuth()
      if (!auth?.accessToken) {
        if (!cancelled) {
          setError('You are not logged in.')
          setLoading(false)
        }
        return
      }

      try {
        const res = await fetch('/api/auth/me', {
          headers: {
            Authorization: `Bearer ${auth.accessToken}`,
          },
        })

        if (!res.ok) {
          let message = `Failed to load profile (${res.status})`
          try {
            const body = await res.json() as { message?: string }
            if (body?.message) message = body.message
          } catch {
            // Keep default message if response is not JSON.
          }
          throw new Error(message)
        }

        const data = await res.json() as MeResponse
        if (!cancelled) setProfile(data)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load profile')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadProfile()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <UserRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-800">Profile</h2>
              <p className="text-sm text-slate-500">Your authenticated account details</p>
            </div>
          </div>

          {loading && (
            <div className="space-y-3">
              <Skeleton className="h-5 w-56" />
              <Skeleton className="h-5 w-44" />
              <Skeleton className="h-5 w-64" />
              <Skeleton className="h-5 w-36" />
              <Skeleton className="h-5 w-32" />
            </div>
          )}

          {!loading && error && (
            <div className="flex items-center gap-2 rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-sm text-rose-600">
              <CircleAlert className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!loading && !error && profile && (
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="font-medium text-slate-500">Full name</dt>
                <dd className="text-slate-800">{profile.fullName}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Username</dt>
                <dd className="text-slate-800">{profile.username}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Email</dt>
                <dd className="text-slate-800">{profile.email}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Role(s)</dt>
                <dd className="text-slate-800">{profile.roles.length > 0 ? profile.roles.join(', ') : 'None'}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Account status</dt>
                <dd className="text-slate-800">{profile.accountStatus}</dd>
              </div>
            </dl>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-800">Facility</h2>
              <p className="text-sm text-slate-500">Facility scope for this account</p>
            </div>
          </div>

          {loading && (
            <div className="space-y-3">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-5 w-64" />
            </div>
          )}

          {!loading && error && (
            <p className="text-sm text-slate-500">Facility details unavailable until profile is loaded.</p>
          )}

          {!loading && !error && profile && (
            profile.facilityId !== null ? (
              <div className="space-y-2">
                <p className="text-base font-semibold text-slate-800">Facility ID: {profile.facilityId}</p>
                <p className="text-sm text-slate-500">You are scoped to this facility.</p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-base font-semibold text-slate-800">No facility scope (ADMIN)</p>
                <p className="text-sm text-slate-500">Admins can access multiple facilities across the system.</p>
              </div>
            )
          )}
        </section>
      </div>
    </div>
  )
}
