"use client"

import { useEffect, useState } from "react"

/**
 * Animates a number from 0 to `target` (ease-out) once, after mount.
 * The first render shows the final value so the server HTML is complete.
 */
export function useCountUp(target: number, durationMs = 1100) {
  const [value, setValue] = useState(target)

  useEffect(() => {
    const start = Date.now()
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setValue(0)
    const timer = setInterval(() => {
      const k = Math.min(1, (Date.now() - start) / durationMs)
      setValue(Math.round(target * (1 - Math.pow(1 - k, 3))))
      if (k >= 1) clearInterval(timer)
    }, 40)
    return () => clearInterval(timer)
  }, [target, durationMs])

  return value
}
