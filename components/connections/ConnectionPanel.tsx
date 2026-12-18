import { Button, ButtonLink } from "@/components/ui/button"
import { Icon } from "@/components/ui/icon"
import { Spinner } from "@/components/ui/spinner"
import { LinkButton } from "@/components/ui/text-link"
import { SEND_TIMING, type Connection } from "@/data/connections"
import { ROUTES } from "@/lib/routes"
import { cn } from "@/lib/utils"

interface ConnectionPanelProps {
  connection: Connection
  description: string
  showConnected: boolean
  showAction: boolean
  actionLabel: string
  actionBusy: boolean
  actionDisabled: boolean
  timing: number
  onTiming: (value: number) => void
  onConnect: () => void
  onDisconnect: () => void
}

/** Navy detail panel for the selected system. */
export function ConnectionPanel({
  connection,
  description,
  showConnected,
  showAction,
  actionLabel,
  actionBusy,
  actionDisabled,
  timing,
  onTiming,
  onConnect,
  onDisconnect,
}: ConnectionPanelProps) {
  return (
    <aside
      aria-live="polite"
      className="flex min-w-0 flex-[1_1_360px] flex-col gap-[22px] rounded-[14px] bg-navy px-8 pt-[30px] pb-8 text-white"
    >
      <div className="flex flex-col gap-1.5">
        <h2 className="text-[26px] tracking-[-0.01em]">{connection.name}</h2>
        <p className="text-sky-light">{description}</p>
      </div>

      <div>
        <p className="pb-2 font-semibold">What it would receive</p>
        {connection.receives.map((r) => (
          <div key={r} className="flex gap-3 border-t border-navy-line py-[9px]">
            <span className="text-sky">
              <Icon name="check" />
            </span>
            <span>{r}</span>
          </div>
        ))}
      </div>

      {showConnected && (
        <>
          <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
            <legend className="pb-2.5 font-semibold">When should it go?</legend>
            {SEND_TIMING.map((t, i) => (
              <label
                key={t}
                className={cn(
                  "flex cursor-pointer gap-3 rounded-[10px] border border-control bg-white px-4 py-[13px] text-ink"
                )}
              >
                <input
                  type="radio"
                  name="when"
                  checked={timing === i}
                  onChange={() => onTiming(i)}
                  className="mt-0.5 size-5 flex-none accent-brand"
                />
                <span>{t}</span>
              </label>
            ))}
          </fieldset>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
            <ButtonLink variant="onDark" href={ROUTES.sendToSystems}>
              Send a matter
            </ButtonLink>
            <LinkButton className="text-sky-light" onClick={onDisconnect}>
              Disconnect
            </LinkButton>
          </div>
        </>
      )}

      {showAction && (
        <Button variant="onDark" onClick={onConnect} disabled={actionDisabled}>
          {actionBusy && <Spinner />}
          {actionLabel}
        </Button>
      )}

      <p className="text-sm text-sky-light">Prototype: no real system is contacted.</p>
    </aside>
  )
}
