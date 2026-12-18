/** Credit line on every signed-in page. The name opens the Xcode Web Solutions site. */
export function AppFooter() {
  return (
    <footer className="mt-auto shrink-0 border-t border-line-soft">
      <div className="mx-auto flex w-full max-w-[1560px] justify-center px-5 py-3.5 sm:px-6">
        <a
          href="https://www.xcodewebsolutions.com/"
          target="_blank"
          rel="noreferrer"
          className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-sm text-subtle hover:text-ink"
        >
          <span>© 2026 - 2027 Designed and developed by</span>
          <img src="/brand/xcode-mark.png" alt="" width={22} height={23} className="h-[22px] w-auto" />
          <span className="font-semibold text-ink">Xcode Web Solutions LLP</span>
        </a>
      </div>
    </footer>
  )
}
