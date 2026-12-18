"use client"

import { useEffect, useState } from "react"

import { FAILING_SYSTEM_INDEX, SEND_SPEED, SYSTEMS, XERO_INDEX } from "@/data/systems"

/** null = not started, number = % sent, otherwise finished. */
export type RunState = null | number | "ok" | "bad"

interface SendState {
  /** System shown in the mapping table. */
  selected: number
  /** Which systems are ticked. */
  included: boolean[]
  /** Mapping rows turned off, keyed "system-row". */
  off: Record<string, boolean>
  account: string
  run: RunState[]
  started: boolean
  /** The failed system has been retried once. */
  retried: boolean
}

const TICK_MS = 80

const initial = (): SendState => ({
  selected: 0,
  included: SYSTEMS.map((s) => !s.offByDefault),
  off: Object.fromEntries(
    SYSTEMS.flatMap((s, i) => s.mapping.map((r, j) => [`${i}-${j}`, !!r.offByDefault]))
  ),
  account: "",
  run: SYSTEMS.map(() => null),
  started: false,
  retried: false,
})

/**
 * Selection + simulated sending to the connected systems.
 * Replace the tick in `useEffect` with real requests; keep the state shape.
 */
export function useSendToSystems() {
  const [state, setState] = useState<SendState>(initial)

  useEffect(() => {
    const t = setInterval(() => {
      setState((s) => {
        if (!s.started || !s.run.some((v) => typeof v === "number")) return s
        return {
          ...s,
          run: s.run.map((v, i): RunState => {
            if (typeof v !== "number") return v
            const next = v + SEND_SPEED[i]
            if (i === FAILING_SYSTEM_INDEX && !s.retried && next > 68) return "bad"
            return next >= 100 ? "ok" : next
          }),
        }
      })
    }, TICK_MS)
    return () => clearInterval(t)
  }, [])

  const { selected, included, off, account, run, started } = state
  const count = included.filter(Boolean).length
  const needsAccount = included[XERO_INDEX] && !account && !started
  const active = run.filter((_, i) => included[i])
  const finished = started && active.every((v) => v === "ok")
  const failed = active.includes("bad")
  const busy = active.some((v) => typeof v === "number")

  const title = !started
    ? "Send this matter to other systems"
    : finished
      ? "Every system has it"
      : busy
        ? "Sending the matter"
        : "One system could not take it"

  const message = started
    ? finished
      ? `All ${active.length} confirmed. Each one is recorded with the time and your name.`
      : failed && !busy
        ? "The others are done and will not be sent twice."
        : ""
    : needsAccount
      ? "Xero needs an account before this can go."
      : !count
        ? "Choose at least one system."
        : ""

  return {
    selected,
    included,
    account,
    run,
    started,
    finished,
    title,
    message,
    needsAccount,
    count,
    sendDisabled: needsAccount || !count,
    system: SYSTEMS[selected],

    select: (i: number) => setState((s) => ({ ...s, selected: i })),
    toggleSystem: (i: number) =>
      setState((s) =>
        s.started ? s : { ...s, included: s.included.map((b, j) => (j === i ? !b : b)), selected: i }
      ),
    isRowIncluded: (j: number) => !off[`${selected}-${j}`],
    toggleRow: (j: number) =>
      setState((s) => {
        const key = `${s.selected}-${j}`
        if (s.started || SYSTEMS[s.selected].mapping[j].needsAccount) return s
        return { ...s, off: { ...s.off, [key]: !s.off[key] } }
      }),
    setAccount: (account: string) => setState((s) => ({ ...s, account })),
    send: () => setState((s) => ({ ...s, started: true, retried: false, run: s.included.map((b) => (b ? 0 : null)) })),
    retry: (i: number) =>
      setState((s) => ({ ...s, retried: true, run: s.run.map((b, j) => (j === i ? 0 : b)) })),
    reset: () => setState((s) => ({ ...s, started: false, retried: false, run: SYSTEMS.map(() => null) })),
  }
}
