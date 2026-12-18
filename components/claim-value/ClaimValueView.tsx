"use client"

import { useEffect, useRef, useState } from "react"

import { PageHeader } from "@/components/layout/PageHeader"
import { SendPanel, type SendStatus } from "./SendPanel"
import { ValueBreakdown } from "./ValueBreakdown"

const SEND_MS = 1500

/** Step 4: review the claim value and send the matter to an evaluator. */
export function ClaimValueView() {
  const [status, setStatus] = useState<SendStatus>("idle")
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const send = () => {
    setStatus("sending")
    timer.current = setTimeout(() => setStatus("sent"), SEND_MS)
  }

  return (
    <>
      <PageHeader
        className="[&>div]:gap-2"
        title={status === "sent" ? "This matter is on its way" : "Review the claim value and send it"}
        description="Elena Grace Moretti, Motor: passenger, Current Finance. Sample figures."
      />
      <div className="flex flex-wrap items-start gap-x-16 gap-y-10">
        <ValueBreakdown />
        <SendPanel status={status} onSend={send} />
      </div>
    </>
  )
}
