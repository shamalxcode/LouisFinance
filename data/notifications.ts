export interface AppNotification {
  id: number
  day: string
  time: string
  title: string
  sub: string
  href: string
  /** Needs the signed-in user to do something. */
  needsYou?: boolean
}
