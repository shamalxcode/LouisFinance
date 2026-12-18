import Link from "next/link"
import { Button, ButtonLink } from "@/components/ui/button"
import { Icon } from "@/components/ui/icon"
import { Spinner } from "@/components/ui/spinner"
import { PRE_APPROVAL_AMOUNT, SEND_CHECKS } from "@/data/claim-value"
import { formatMoneyExact } from "@/lib/format"
import { ROUTES } from "@/lib/routes"

export type SendStatus = "idle" | "sending" | "sent"

interface SendPanelProps {
  status: SendStatus
  onSend: () => void
}

const NEXT_STEPS = [
  { label: "Sent just now", done: true },
  { label: "Evaluator reviews it", done: false },
  { label: "Submitted to Synaps", done: false },
]

/** Navy side panel: pre-approval + send button, then the "on its way" confirmation. */
export function SendPanel({ status, onSend }: SendPanelProps) {
  const sending = status === "sending"

  return (
    <aside className="flex min-w-0 flex-[1_1_340px] flex-col gap-[22px] rounded-[14px] bg-navy p-8 text-white">
      {status !== "sent" ? (
        <>
          <div>
            <p className="text-sky-light">Possible pre-approval</p>
            <p className="text-4xl leading-tight font-bold tracking-[-0.02em]">
              {formatMoneyExact(PRE_APPROVAL_AMOUNT)}
            </p>
            <p className="text-sky-light">20% of the estimate. An evaluator confirms the final amount.</p>
          </div>
          <div className="flex flex-col gap-3 border-t border-navy-line pt-[22px]">
            {SEND_CHECKS.map((c) => (
              <div key={c} className="flex gap-3">
                <Icon name="check" />
                <span>{c}</span>
              </div>
            ))}
          </div>
          <Button variant="onDark" onClick={onSend} disabled={sending}>
            {sending ? <Spinner /> : <Icon name="send" />}
            {sending ? "Sending" : "Send for evaluator review"}
          </Button>
        </>
      ) : (
        <>
          <span className="grid size-[60px] animate-[pop_.5s] place-items-center rounded-full bg-mint text-navy">
            <Icon name="check" size={34} />
          </span>
          <div className="flex flex-col gap-1.5">
            <h2 className="text-[24px]">Sent for evaluator review</h2>
            <p className="text-sky-light">You will get a notification when it moves.</p>
          </div>
          <ol className="m-0 flex list-none flex-col gap-4 border-t border-navy-line p-0 pt-[22px]">
            {NEXT_STEPS.map((s) => (
              <li key={s.label} className="flex items-center gap-3.5">
                <span
                  className={`size-3.5 rounded-full ${s.done ? "bg-mint" : "border-2 border-sky"}`}
                />
                {s.label}
              </li>
            ))}
          </ol>
          <ButtonLink variant="onDark" href={ROUTES.sendToSystems}>
            Choose where it goes next
          </ButtonLink>
          <Link href={ROUTES.matters} className="leading-8 text-sky-light underline hover:text-white">
            Back to matters
          </Link>
        </>
      )}
    </aside>
  )
}
