"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"

import { Button, ButtonLink } from "@/components/ui/button"
import { Field, TextInput } from "@/components/ui/field"
import { Icon } from "@/components/ui/icon"
import { Spinner } from "@/components/ui/spinner"
import { LinkButton } from "@/components/ui/text-link"
import { ROUTES } from "@/lib/routes"

type Method = "microsoft" | "email"

/** 0 = idle, 1 = first check running, 2 = loading matters, 3 = ready. */
type Stage = 0 | 1 | 2 | 3

const STEPS: Record<Method, [string, string]> = {
  microsoft: ["Microsoft account confirmed", "Loading your matters"],
  email: ["Email and password checked", "Loading your matters"],
}

const AUTO_OPEN_MS = 900

/**
 * Demo sign-in. No real authentication: it plays a short progress sequence and then
 * opens the dashboard. Replace `begin()` with your auth call (NextAuth, MSAL, etc.).
 */
export function SignInForm() {
  const router = useRouter()
  const [stage, setStage] = useState<Stage>(0)
  const [method, setMethod] = useState<Method>("email")
  const [email, setEmail] = useState("demo@yourfirm.com")
  const [showPassword, setShowPassword] = useState(false)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  const clearTimers = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }

  useEffect(() => clearTimers, [])

  // Once everything is ready, open the dashboard automatically.
  useEffect(() => {
    if (stage !== 3) return
    const t = setTimeout(() => router.push(ROUTES.dashboard), AUTO_OPEN_MS)
    return () => clearTimeout(t)
  }, [stage, router])

  const begin = (how: Method) => {
    clearTimers()
    setMethod(how)
    setStage(1)
    timers.current = [setTimeout(() => setStage(2), 1100), setTimeout(() => setStage(3), 2100)]
  }

  const back = () => {
    clearTimers()
    setStage(0)
  }

  return (
    <div className="flex w-full max-w-[400px] flex-col gap-7">
      <div className="flex flex-col gap-2">
        <h2 className="text-[32px] tracking-[-0.02em]">Sign in</h2>
        <p className="text-subtle">Use the account your firm gave you.</p>
      </div>

      {stage === 0 ? (
        <>
          <Button variant="primary" className="w-full" onClick={() => begin("microsoft")}>
            <Icon name="briefcase" />
            Continue with Microsoft
          </Button>

          <div className="flex items-center gap-3.5 text-sm text-subtle">
            <span className="h-px flex-1 bg-line" />
            or use your email
            <span className="h-px flex-1 bg-line" />
          </div>

          <form
            className="flex flex-col gap-[18px]"
            onSubmit={(e) => {
              e.preventDefault()
              begin("email")
            }}
          >
            <Field label="Email address" htmlFor="email">
              <TextInput
                id="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Field
              label="Password"
              htmlFor="password"
              aside={
                <a href="#forgot" className="text-[15px] leading-8 text-brand underline hover:text-navy">
                  Forgot password?
                </a>
              }
            >
              <div className="relative">
                <TextInput
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Any text works in this demo"
                  className="pr-14"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1 right-1 grid size-11 cursor-pointer place-items-center border-0 bg-transparent text-subtle"
                >
                  <Icon name="eye" />
                </button>
              </div>
            </Field>
            <Button type="submit">
              Sign in with email
            </Button>
          </form>

          <p className="text-[15px] text-subtle">No account? Your firm&apos;s administrator can add you.</p>
        </>
      ) : (
        <>
          <div
            aria-live="polite"
            className="flex flex-col gap-5 border-y border-line py-7"
          >
            {STEPS[method].map((label, i) => {
              const done = stage > i + 1
              const busy = stage === i + 1
              return (
                <div
                  key={label}
                  className="flex items-center gap-3.5 transition-opacity duration-300"
                  style={{ opacity: stage > i ? 1 : 0.4 }}
                >
                  {done && (
                    <span className="grid size-6 animate-pop place-items-center rounded-full bg-success text-white">
                      <Icon name="check" size={16} />
                    </span>
                  )}
                  {busy && <Spinner className="size-6" />}
                  <span className="font-semibold">{label}</span>
                </div>
              )
            })}
          </div>
          {stage === 3 && (
            <ButtonLink variant="primary" href={ROUTES.dashboard}>
              Open your dashboard
            </ButtonLink>
          )}
          <LinkButton onClick={back}>Use a different account</LinkButton>
        </>
      )}
    </div>
  )
}
