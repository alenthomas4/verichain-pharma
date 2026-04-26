import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

type Role = 'ADMIN' | 'PHARMACIST' | 'MANUFACTURER' | 'AUDITOR'
type View = 'login' | 'request-access'

type LoginResponse = {
    accessToken: string
    tokenType: string
    expiresIn: number
}

type MeResponse = {
    userId: number
    username: string
    fullName: string
    email: string
    roles: Role[]
    facilityId: number | null
    accountStatus: string
}

const roles: { id: Role; label: string }[] = [
    { id: 'PHARMACIST', label: 'Pharmacist' },
    { id: 'AUDITOR', label: 'Auditor' },
    { id: 'MANUFACTURER', label: 'Manufacturer' },
    { id: 'ADMIN', label: 'Admin' },
]

function LeftPanel() {
    return (
        <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 relative overflow-hidden text-white"
            style={{
                backgroundColor: '#2d6fd3',
                backgroundImage: 'linear-gradient(160deg, #224db6 0%, #2f79df 62%, #3f90ea 100%)',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
            }}>
          
            <div className="pointer-events-none absolute inset-0">
                <div className="absolute -top-40 -left-40 h-[480px] w-[480px] rounded-full border border-white/10" />
                <div className="absolute top-20 -left-20 h-[320px] w-[320px] rounded-full border border-white/10" />
                <div className="absolute -bottom-40 right-4 h-[480px] w-[480px] rounded-full border border-white/10" />
                <div className="absolute bottom-0 right-32 h-[240px] w-[240px] rounded-full border border-white/10" />
            </div>

     
            <div className="relative flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true">
                        <path d="M12 3l7 4v10l-7 4-7-4V7l7-4z" />
                        <path d="M8 12h8" />
                        <path d="M12 8v8" />
                    </svg>
                </div>
                <div>
                    <p className="text-lg font-bold leading-none">Verichain</p>
                    <p className="mt-0.5 text-xs text-white/60">Supply Chain OS</p>
                </div>
            </div>

       
            <div className="relative">
                <h1 className="text-5xl font-extrabold leading-tight tracking-tight">
                    Track every drug.<br />
                    <span className="text-white/50">Every facility.</span><br />
                    Every batch.
                </h1>
                <p className="mt-6 max-w-sm text-base leading-relaxed text-white/65">
                    Pharmaceutical supply chain tracking for regional health authorities.
                    Full chain of custody, real-time discrepancy detection, and
                    compliance-ready audit trails.
                </p>
                <div className="mt-10 flex gap-10">
                    {[
                        { value: '1,204', label: 'Drug Batches' },
                        { value: '9', label: 'Facilities' },
                        { value: '38', label: 'Active Shipments' },
                    ].map((s) => (
                        <div key={s.label}>
                            <p className="text-3xl font-bold">{s.value}</p>
                            <p className="mt-1 text-sm text-white/55">{s.label}</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Status footer */}
            <div className="relative flex items-center gap-2 text-sm text-white/45">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                All systems operational · CPSC 471 Group 6
            </div>
        </div>
    )
}

// Shared input styles
const inputCls =
    'w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-sm text-slate-800 placeholder-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100'

// Role Selector
function RoleSelector({
    value,
    onChange,
}: {
    value: Role
    onChange: (_role: Role) => void
}) {
    return (
        <div className="grid grid-cols-2 gap-2">
            {roles.map((r) => (
                <button
                    key={r.id}
                    type="button"
                    onClick={() => onChange(r.id)}
                    className={[
                        'flex flex-col items-center gap-1.5 rounded-xl border py-3 px-2 text-xs font-medium transition-colors',
                        value === r.id
                            ? 'border-blue-400 bg-blue-50 text-blue-500'
                            : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50',
                    ].join(' ')}
                >
                    {r.label}
                </button>
            ))}
        </div>
    )
}

// Login form
function LoginForm({ onRequestAccess }: { onRequestAccess: () => void }) {
    const navigate = useNavigate()
    const [role, setRole] = useState<Role>('PHARMACIST')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [rememberMe, setRememberMe] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [submitError, setSubmitError] = useState<string | null>(null)

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        setSubmitError(null)
        setSubmitting(true)
        const identifier = email.trim()

        try {
            const loginRes = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: identifier,
                    password,
                }),
            })

            if (!loginRes.ok) {
                let message = `Login failed (${loginRes.status})`
                try {
                    const body = await loginRes.json() as { message?: string }
                    if (body?.message) message = body.message
                } catch {
                    // Keep fallback message when error body is not JSON.
                }
                throw new Error(message)
            }

            const login = await loginRes.json() as LoginResponse

            const meRes = await fetch('/api/auth/me', {
                headers: { Authorization: `${login.tokenType} ${login.accessToken}` },
            })

            if (!meRes.ok) {
                let message = `Failed to load account profile (${meRes.status})`
                try {
                    const body = await meRes.json() as { message?: string }
                    if (body?.message) message = body.message
                } catch {
                    // Keep fallback message when error body is not JSON.
                }
                throw new Error(message)
            }

            const me = await meRes.json() as MeResponse

            if (!me.roles.map((r: string) => r.toUpperCase()).includes(role)) {
                const assigned = me.roles.length > 0 ? me.roles.join(', ') : 'NONE'
                throw new Error(`This account is not a ${role}. Assigned roles: ${assigned}.`)
            }

            const storage = rememberMe ? localStorage : sessionStorage
            const otherStorage = rememberMe ? sessionStorage : localStorage
            otherStorage.removeItem('vc_auth')
            storage.setItem('vc_auth', JSON.stringify({
                accessToken: login.accessToken,
                tokenType: login.tokenType,
                expiresIn: login.expiresIn,
                user: me,
                role,
            }))

        } catch (err) {
            setSubmitError(err instanceof Error ? err.message : 'Login failed')
            return
        } finally {
            setSubmitting(false)
        }

        navigate('/')
    }

    return (
        <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
            <h2 className="text-2xl font-bold text-slate-800">Welcome back</h2>
            <p className="mt-1 text-sm text-slate-500">
                Sign in to your Verichain account to continue.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                {/* Role */}
                <div>
                    <p className="mb-2 text-sm font-medium text-slate-700">Sign in as</p>
                    <RoleSelector value={role} onChange={setRole} />
                </div>

                {/* Email */}
                <div>
                    <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
                        Username or email
                    </label>
                    <div className="relative">
                        <MailIcon />
                        <input
                            id="email"
                            type="text"
                            required
                            autoComplete="username"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="alice or you@ahs.ca"
                            className={`${inputCls} pl-9 pr-4`}
                        />
                    </div>
                </div>

                {/* Password */}
                <div>
                    <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">
                        Password
                    </label>
                    <div className="relative">
                        <LockIcon />
                        <input
                            id="password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter your password"
                            className={`${inputCls} pl-9 pr-10`}
                        />
                        <button
                            type="button"
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            onClick={() => setShowPassword((v) => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                        </button>
                    </div>
                </div>

                {/* Remember + Forgot */}
                <div className="flex items-center justify-between">
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
                        <input
                            type="checkbox"
                            checked={rememberMe}
                            onChange={(e) => setRememberMe(e.target.checked)}
                            className="h-4 w-4 rounded border-slate-300 accent-blue-500"
                        />
                        Remember me
                    </label>
                    <button type="button" className="text-sm font-medium text-blue-600 hover:underline">
                        Forgot password?
                    </button>
                </div>

                {/* Submit */}
                <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-xl bg-blue-500 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-600 active:bg-blue-700"
                >
                    {submitting ? 'Signing in...' : 'Sign in to Verichain'}
                </button>

                {submitError && (
                    <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">
                        {submitError}
                    </p>
                )}

                <Divider />

                {/* SSO */}
                <button
                    type="button"
                    className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white py-3 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
                >
                    <MicrosoftLogo />
                    Continue with AHS Single Sign-On
                </button>
            </form>

            <p className="mt-5 text-center text-sm text-slate-500">
                Don't have an account?{' '}
                <button
                    type="button"
                    onClick={onRequestAccess}
                    className="font-medium text-blue-600 hover:underline"
                >
                    Request access
                </button>
            </p>
        </div>
    )
}

// Request-access form
function RequestAccessForm({ onBack }: { onBack: () => void }) {
    const [role, setRole] = useState<Role>('PHARMACIST')
    const [submitted, setSubmitted] = useState(false)

    if (submitted) {
        return (
            <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl">
                    ✓
                </div>
                <h2 className="text-xl font-bold text-slate-800">Request submitted</h2>
                <p className="mt-2 text-sm text-slate-500">
                    We'll review your request and reach out to your email shortly.
                </p>
                <button
                    type="button"
                    onClick={onBack}
                    className="mt-6 text-sm font-medium text-blue-600 hover:underline"
                >
                    Back to sign in
                </button>
            </div>
        )
    }

    return (
        <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
            <h2 className="text-2xl font-bold text-slate-800">Request access</h2>
            <p className="mt-1 text-sm text-slate-500">
                Submit your details and we'll get you set up.
            </p>

            <form
                className="mt-6 space-y-5"
                onSubmit={(e) => {
                    e.preventDefault()
                    setSubmitted(true)
                }}
            >
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="firstName" className="mb-1.5 block text-sm font-medium text-slate-700">
                            First name
                        </label>
                        <input
                            id="firstName"
                            type="text"
                            required
                            placeholder="Jane"
                            autoComplete="given-name"
                            className={`${inputCls} px-4`}
                        />
                    </div>
                    <div>
                        <label htmlFor="lastName" className="mb-1.5 block text-sm font-medium text-slate-700">
                            Last name
                        </label>
                        <input
                            id="lastName"
                            type="text"
                            required
                            placeholder="Smith"
                            autoComplete="family-name"
                            className={`${inputCls} px-4`}
                        />
                    </div>
                </div>

                <div>
                    <label htmlFor="reqEmail" className="mb-1.5 block text-sm font-medium text-slate-700">
                        Email address
                    </label>
                    <div className="relative">
                        <MailIcon />
                        <input
                            id="reqEmail"
                            type="email"
                            required
                            placeholder="you@ahs.ca"
                            autoComplete="email"
                            className={`${inputCls} pl-9 pr-4`}
                        />
                    </div>
                </div>

                <div>
                    <p className="mb-2 text-sm font-medium text-slate-700">Role</p>
                    <RoleSelector value={role} onChange={setRole} />
                </div>

                <div>
                    <label htmlFor="reason" className="mb-1.5 block text-sm font-medium text-slate-700">
                        Reason for access
                    </label>
                    <textarea
                        id="reason"
                        rows={3}
                        placeholder="Briefly describe your role and why you need access…"
                        className={`${inputCls} resize-none px-4 py-2.5`}
                    />
                </div>

                <button
                    type="submit"
                    className="w-full rounded-xl bg-blue-500 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-600 active:bg-blue-700"
                >
                    Submit request
                </button>
            </form>

            <p className="mt-5 text-center text-sm text-slate-500">
                Already have an account?{' '}
                <button
                    type="button"
                    onClick={onBack}
                    className="font-medium text-blue-600 hover:underline"
                >
                    Sign in
                </button>
            </p>
        </div>
    )
}

// Page
export default function LoginPage() {
    const [view, setView] = useState<View>('login')

    return (
        <div className="flex min-h-screen">
            <LeftPanel />
            <div className="flex flex-1 items-center justify-center bg-slate-50 p-6">
                <div className="w-full max-w-md">
                    {view === 'login' ? (
                        <LoginForm onRequestAccess={() => setView('request-access')} />
                    ) : (
                        <RequestAccessForm onBack={() => setView('login')} />
                    )}
                </div>
            </div>
        </div>
    )
}

// Micro icon components
function MailIcon() {
    return (
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
        </span>
    )
}

function LockIcon() {
    return (
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0110 0v4" />
            </svg>
        </span>
    )
}

function EyeIcon() {
    return (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
        </svg>
    )
}

function EyeOffIcon() {
    return (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
            <line x1="1" y1="1" x2="23" y2="23" />
        </svg>
    )
}

function Divider() {
    return (
        <div className="flex items-center gap-3 text-xs text-slate-400">
            <div className="flex-1 border-t border-slate-200" />
            or
            <div className="flex-1 border-t border-slate-200" />
        </div>
    )
}

function MicrosoftLogo() {
    return (
        <svg className="h-4 w-4" viewBox="0 0 21 21" aria-hidden="true">
            <rect x="1" y="1" width="9" height="9" fill="#f25022" />
            <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
            <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
            <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
        </svg>
    )
}
