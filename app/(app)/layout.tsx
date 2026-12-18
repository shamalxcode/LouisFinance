import { AppFrame } from "@/components/layout/AppFrame"

/** Shell shared by every signed-in page: header, page content, credit line. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return <AppFrame>{children}</AppFrame>
}
