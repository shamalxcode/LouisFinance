import type { Metadata } from "next"

import { SignInForm } from "@/components/auth/SignInForm"
import { SignInHero } from "@/components/auth/SignInHero"

export const metadata: Metadata = { title: "Sign in" }

export default function SignInPage() {
  return (
    // Side by side the screen is exactly one viewport tall (no page scrollbar); stacked it can grow.
    <div className="flex min-h-dvh flex-wrap min-[960px]:h-dvh min-[960px]:overflow-hidden">
      <SignInHero />
      <main className="grid min-w-0 flex-[1_1_420px] place-items-center px-6 py-[clamp(20px,6vh,56px)] min-[960px]:overflow-y-auto">
        <SignInForm />
      </main>
    </div>
  )
}
