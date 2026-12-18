"use client"

import { useEffect, useRef, useState } from "react"

import {
  ALL_CONNECTIONS,
  CONNECTION_GROUPS,
  INITIALLY_CONNECTED,
  KIND_ACTION,
  KIND_DESCRIPTION,
  type Connection,
  type ConnectionFilter,
} from "@/data/connections"

const CONNECT_MS = 1600

/** Filter, selection and (simulated) connect / disconnect for the Connections page. */
export function useConnections() {
  const [filter, setFilter] = useState<ConnectionFilter>("All")
  const [selectedName, setSelectedName] = useState("Clio")
  const [connecting, setConnecting] = useState("")
  const [live, setLive] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(INITIALLY_CONNECTED.map((n) => [n, true]))
  )
  const [timing, setTiming] = useState<Record<string, number>>({})
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const isVendor = (c: Connection) => c.kind === "Needs vendor access"
  /** Connected for real (a requested vendor connection does not count). */
  const isConnected = (c: Connection) => !!live[c.name] && !isVendor(c)

  const matchesFilter = (c: Connection) =>
    filter === "All" || (filter === "Connected" ? isConnected(c) : c.kind === filter)

  const selected = ALL_CONNECTIONS.find((c) => c.name === selectedName)!
  const selectedLive = !!live[selected.name]
  const isBusy = connecting === selected.name

  const actionLabel = isBusy
    ? "Connecting"
    : selectedLive
      ? "Access requested"
      : KIND_ACTION[selected.kind] +
        (selected.name === "Your own system"
          ? "your own system"
          : selected.name === "Scheduled spreadsheet"
            ? "the spreadsheet"
            : selected.name)

  return {
    filter,
    setFilter,
    selected,
    select: setSelectedName,
    live,
    isVendor,

    filterCounts: (f: ConnectionFilter) =>
      f === "All"
        ? ALL_CONNECTIONS.length
        : f === "Connected"
          ? ALL_CONNECTIONS.filter(isConnected).length
          : ALL_CONNECTIONS.filter((c) => c.kind === f).length,

    visibleGroups: CONNECTION_GROUPS.map((g) => ({ ...g, items: g.items.filter(matchesFilter) })).filter(
      (g) => g.items.length
    ),

    panel: {
      description: KIND_DESCRIPTION[selected.kind],
      /** Connected: show timing, "Send a matter" and "Disconnect". */
      showConnected: selectedLive && !isVendor(selected),
      /** Not connected, or waiting for the vendor: show the connect button. */
      showAction: !selectedLive || isVendor(selected),
      actionLabel,
      actionBusy: isBusy,
      actionDisabled: isBusy || (selectedLive && isVendor(selected)),
      timing: timing[selected.name] ?? 0,
    },

    setTiming: (value: number) => setTiming((t) => ({ ...t, [selected.name]: value })),
    disconnect: () =>
      setLive((l) => {
        const next = { ...l }
        delete next[selected.name]
        return next
      }),
    connect: () => {
      const name = selected.name
      setConnecting(name)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => {
        setConnecting("")
        setLive((l) => ({ ...l, [name]: true }))
      }, CONNECT_MS)
    },
  }
}
