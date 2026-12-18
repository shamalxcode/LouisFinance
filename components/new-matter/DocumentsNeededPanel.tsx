import { Icon } from "@/components/ui/icon"
import { Skeleton } from "@/components/ui/skeleton"
import { countWord } from "@/data/new-matter"
import type { RequiredDocument } from "@/lib/types"

interface DocumentsNeededPanelProps {
  /** `undefined` while nothing has been chosen yet. */
  documents: RequiredDocument[] | undefined
  loading: boolean
  error?: string
}

function Row({ name }: { name: string }) {
  return (
    <div className="flex animate-add items-center gap-3.5 border-t border-navy-line py-[13px]">
      <span className="text-sky">
        <Icon name="file" />
      </span>
      <span>{name}</span>
    </div>
  )
}

/** Navy side panel listing the documents to gather. Comes from the database for the chosen Legal Status. */
export function DocumentsNeededPanel({ documents, loading, error }: DocumentsNeededPanelProps) {
  const always = documents?.filter((d) => d.kind === "always") ?? []
  const oneOf = documents?.filter((d) => d.kind === "one_of") ?? []
  const optional = documents?.filter((d) => d.kind === "optional") ?? []

  return (
    <aside
      aria-live="polite"
      className="min-w-0 flex-[1_1_320px] rounded-[14px] bg-navy px-8 pt-[30px] pb-[34px] text-white"
    >
      {documents === undefined && !loading && !error ? (
        <>
          <h2 className="text-[22px]">Documents you need</h2>
          <p className="pt-1.5 text-sky-light">Choose the legal status and the list appears here.</p>
        </>
      ) : (
        <>
          <h2 className="text-[22px]">
            {loading || !documents ? "Finding the documents you need" : `Have these ${countWord(always.length + (oneOf.length ? 1 : 0))} ready`}
          </h2>
          <p className="pt-1.5 pb-5 text-sky-light">Scans, photos and handwritten Docs</p>

          {error && <p className="rounded-lg bg-white/10 px-4 py-3 text-white">{error}</p>}

          {loading &&
            [0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3.5 border-t border-navy-line py-[17px]">
                <Skeleton tone="onDark" className="size-5 rounded" />
                <Skeleton tone="onDark" className="h-4 w-3/4" />
              </div>
            ))}

          {!loading && documents && documents.length === 0 && (
            <p className="border-t border-navy-line pt-4 text-sky-light">No documents are required at this legal status.</p>
          )}

          {!loading && always.map((d) => <Row key={d.synapsDoctypeId} name={d.name} />)}

          {!loading && oneOf.length > 0 && (
            <>
              <p className="border-t border-navy-line pt-4 pb-1 font-semibold text-sky-light">
                {always.length ? "And any one of these" : "Any one of these"}
              </p>
              {oneOf.map((d) => (
                <Row key={d.synapsDoctypeId} name={d.name} />
              ))}
            </>
          )}

          {!loading && optional.length > 0 && (
            <>
              <p className="border-t border-navy-line pt-4 pb-1 font-semibold text-sky-light">Optional</p>
              {optional.map((d) => (
                <Row key={d.synapsDoctypeId} name={d.name} />
              ))}
            </>
          )}
        </>
      )}
    </aside>
  )
}
