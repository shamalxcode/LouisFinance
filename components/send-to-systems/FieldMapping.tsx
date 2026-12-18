import { Select } from "@/components/ui/field"
import type { TargetSystem } from "@/data/systems"
import { XERO_ACCOUNTS } from "@/data/systems"
import { cn } from "@/lib/utils"

interface FieldMappingProps {
  system: TargetSystem
  account: string
  onAccount: (account: string) => void
  isRowIncluded: (row: number) => boolean
  onToggleRow: (row: number) => void
}

const cell = "border-b border-line-soft py-3 pr-3.5 text-left align-middle text-[15px] font-normal"
const head = "border-b border-field py-3 pr-3.5 text-left text-sm font-semibold text-ink-soft"

/** "What X will get": a table of our details and where each one goes. */
export function FieldMapping({ system, account, onAccount, isRowIncluded, onToggleRow }: FieldMappingProps) {
  return (
    <section className="flex min-w-0 flex-[1.6_1_480px] flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2>What {system.name} will get</h2>
        <p className="text-subtle">{system.description}</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border-separate border-spacing-0">
          <thead>
            <tr>
              <th scope="col" className={head} style={{ width: "9%" }}>Send</th>
              <th scope="col" className={head} style={{ width: "27%" }}>Our detail</th>
              <th scope="col" className={head} style={{ width: "30%" }}>Value</th>
              <th scope="col" className={head} style={{ width: "34%" }}>Goes into</th>
            </tr>
          </thead>
          <tbody>
            {system.mapping.map((row, j) => {
              const included = isRowIncluded(j)
              return (
                <tr key={row.detail}>
                  <td className={cell}>
                    <input
                      type="checkbox"
                      checked={included}
                      onChange={() => onToggleRow(j)}
                      aria-label={`Send ${row.detail}`}
                      className="m-0 size-[22px] flex-none accent-brand"
                    />
                  </td>
                  <th scope="row" className={cn(cell, "font-semibold")}>
                    {row.detail}
                  </th>
                  <td className={cell} style={{ color: included ? "#12203A" : "#56627A" }}>
                    {row.needsAccount && account ? "Set" : row.value}
                  </td>
                  <td className={cell}>
                    {row.needsAccount ? (
                      <Select
                        aria-label="Xero account"
                        value={account}
                        onChange={(e) => onAccount(e.target.value)}
                        placeholder="Choose an account"
                        options={XERO_ACCOUNTS}
                        className={cn("h-11 rounded-[9px] px-2.5", !account && "border-[#8a6a00] bg-highlight-soft")}
                      />
                    ) : (
                      <span>{included ? row.target : "Stays here"}</span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="text-[15px] text-subtle">
        {system.privacyNote} Field names are examples until each system is mapped.
      </p>
    </section>
  )
}
