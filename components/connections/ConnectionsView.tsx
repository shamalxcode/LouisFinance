"use client"

import { PageHeader } from "@/components/layout/PageHeader"
import { Chip } from "@/components/ui/chip"
import { CONNECTION_FILTERS } from "@/data/connections"
import { useConnections } from "@/hooks/use-connections"
import { ConnectionList } from "./ConnectionList"
import { ConnectionPanel } from "./ConnectionPanel"

/** Filter chips, grouped list of systems and the detail panel. */
export function ConnectionsView() {
  const c = useConnections()

  return (
    <>
      <PageHeader
        className="[&>div]:gap-2"
        title="Connections"
        description="Pass checked matter details to the systems your firm already uses, so nobody types them twice."
      />

      <div className="flex flex-wrap gap-2">
        {CONNECTION_FILTERS.map((f) => (
          <Chip key={f} active={c.filter === f} onClick={() => c.setFilter(f)}>
            {f} {c.filterCounts(f)}
          </Chip>
        ))}
      </div>

      <div className="flex flex-wrap items-start gap-x-14 gap-y-9">
        <ConnectionList
          groups={c.visibleGroups}
          selectedName={c.selected.name}
          live={c.live}
          isVendor={c.isVendor}
          onSelect={c.select}
        />
        <ConnectionPanel
          connection={c.selected}
          {...c.panel}
          onTiming={c.setTiming}
          onConnect={c.connect}
          onDisconnect={c.disconnect}
        />
      </div>
    </>
  )
}
