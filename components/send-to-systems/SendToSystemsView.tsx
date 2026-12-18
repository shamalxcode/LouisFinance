"use client"

import { PageHeader } from "@/components/layout/PageHeader"
import { Button, ButtonLink } from "@/components/ui/button"
import { Icon } from "@/components/ui/icon"
import { TextLink } from "@/components/ui/text-link"
import { useSendToSystems } from "@/hooks/use-send-to-systems"
import { ROUTES } from "@/lib/routes"
import { FieldMapping } from "./FieldMapping"
import { SystemList } from "./SystemList"

/** Choose which systems get the approved matter, check the mapping and send. */
export function SendToSystemsView() {
  const send = useSendToSystems()

  return (
    <>
      <PageHeader
        className="[&>div]:gap-2"
        title={send.title}
        description="Elena Grace Moretti, Motor: passenger. Approved by Daniel Okoye today at 11:14. Sample matter."
      />

      <div className="flex flex-wrap items-start gap-x-14 gap-y-9">
        <section className="flex min-w-0 flex-[1_1_380px] flex-col gap-[18px]">
          <h2 className="px-3.5">Where should it go?</h2>
          <SystemList
            selected={send.selected}
            included={send.included}
            run={send.run}
            started={send.started}
            needsAccount={send.needsAccount}
            onSelect={send.select}
            onToggle={send.toggleSystem}
            onRetry={send.retry}
          />
          <div role="status" className="flex flex-col gap-3.5 px-3.5">
            {!send.started && (
              <Button variant="primary" onClick={send.send} disabled={send.sendDisabled}>
                <Icon name="send" />
                {send.count === 1 ? "Send to 1 system" : `Send to ${send.count} systems`}
              </Button>
            )}
            {send.message && <p className="text-[15px]">{send.message}</p>}
            {send.finished && (
              <div className="flex flex-wrap gap-2.5">
                <ButtonLink variant="primary" href={ROUTES.auditLog}>
                  See it in the audit log
                </ButtonLink>
                <Button onClick={send.reset}>Send again</Button>
              </div>
            )}
            <TextLink href={ROUTES.connections} className="leading-8 font-normal">
              Connect another system
            </TextLink>
          </div>
        </section>

        <FieldMapping
          system={send.system}
          account={send.account}
          onAccount={send.setAccount}
          isRowIncluded={send.isRowIncluded}
          onToggleRow={send.toggleRow}
        />
      </div>
    </>
  )
}
