# Louis Finance: matter management (front-end demo)

Front-end only. All data is sample data kept in `data/`; there is no backend, API or real
authentication. The UI is a port of the HTML design exported from Claude
(`matter-ui-html`), rebuilt as reusable React components.

**Stack:** Next.js (App Router) + TypeScript + Tailwind CSS 4 + Lucide icons.
Base UI (via shadcn) is used only for the matter drawer.

## Run

```bash
npm install
npm run dev      # http://localhost:3000  (opens /login)
npm run build    # production build
npm run lint
```

## Pages

| URL | Screen | HTML file it came from |
| --- | --- | --- |
| `/login` | Sign in | `index.html` |
| `/dashboard` | Dashboard | `dashboard.html` |
| `/matters` | Matters table + details drawer | `matters.html` |
| `/matters/new` | Start a new matter | `new-matter.html` |
| `/matters/new/documents` | Add documents | `add-documents.html` |
| `/matters/new/check-details` | Check details | `check-details.html` |
| `/matters/new/claim-value` | Claim value | `claim-value.html` |
| `/send-to-systems` | Send to systems | `send-to-systems.html` |
| `/connections` | Connections | `connections.html` |
| `/audit-log` | Audit log | `audit-log.html` |

All URLs live in `lib/routes.ts`. Never type a path by hand; import `ROUTES`.

## Folder structure

```
app/
  layout.tsx               fonts (Public Sans, Caveat), metadata
  globals.css              design tokens (colours, fonts) + base styles
  login/page.tsx           sign-in (no header)
  (app)/                   every signed-in page; layout adds the header
    layout.tsx
    dashboard/ matters/ send-to-systems/ connections/ audit-log/
    matters/new/           new-matter flow: page, documents/, check-details/, claim-value/
styles/animations.css      keyframes + .skeleton .spinner .marker .beam
components/
  ui/                      generic building blocks (no business logic)
    button  chip  field  radio-card  pagination  skeleton  spinner  text-link  sheet
  layout/                  AppHeader, NotificationsPanel, PageMain, PageHeader, nav-config
  brand/Logo.tsx           PNG logo (public/brand/*)
  auth/ dashboard/ matters/ new-matter/ documents/
  check-details/ claim-value/ send-to-systems/ connections/ audit-log/
                           one folder per feature; "<Feature>View" is the client entry
hooks/                     state + simulations (use-matters-table, use-document-intake, ...)
data/                      all sample data and option lists (replace with API calls)
lib/                       routes, format (money), matter-draft (localStorage), utils (cn)
public/brand/              logo-navy-v3.png (on white), logo-white-v3.png (on navy)
```

### How a feature is laid out

1. `app/(app)/<route>/page.tsx` is a thin server component: metadata, `PageMain`, `PageHeader`.
2. `components/<feature>/<Feature>View.tsx` is the client component that owns the state.
3. State and fake loading/simulation live in a hook in `hooks/`.
4. Static content lives in `data/`.
5. Presentational pieces (rows, panels, tables) are small components in the same feature folder.

## Design tokens

Defined once in `app/globals.css` and used as Tailwind classes:

| Token | Use |
| --- | --- |
| `bg-navy`, `bg-navy-hover`, `bg-navy-active` | header, dark panels |
| `bg-brand`, `bg-brand-dark`, `bg-brand-tint` | primary buttons, links, selected rows |
| `bg-highlight`, `bg-highlight-soft` | yellow marker / "needs checking" |
| `text-ink`, `text-ink-soft`, `text-subtle` | text, strongest to weakest |
| `border-line`, `border-line-soft`, `border-field`, `border-control` | dividers, inputs, buttons |
| `text-success`, `bg-mint` | read / done |
| `font-sans` (Public Sans), `font-hand` (Caveat) | body, handwriting |

## Reusable components

- `Button` / `ButtonLink`: variants `default`, `primary`, `onDark`, `ghostOnDark`; sizes `sm`, `md`, `lg`.
- `Chip`: filter / toggle pill (`active`).
- `TextLink`, `LinkButton`: inline links and link-styled buttons.
- `Field`, `TextInput`, `Select`, `RadioCard`: form controls.
- `Pagination`, `Skeleton`, `Spinner`, `Sheet`.
- `PageMain`, `PageHeader`: page frame and title block.

## Connecting a real backend later

Each prototype behaviour is isolated so it can be swapped without touching the UI:

| Today (simulated) | Replace |
| --- | --- |
| Sign-in plays a progress sequence (`components/auth/SignInForm.tsx`) | your auth call in `begin()` |
| Fake loading timers (dashboard, matters, audit log) | data fetching / `loading` from your query hook |
| `data/*.ts` | API responses with the same TypeScript shapes |
| `hooks/use-document-intake.ts` (`advance`, `addFiles`) | real upload + extraction |
| `hooks/use-send-to-systems.ts` tick | real send requests |
| `hooks/use-connections.ts` timers | OAuth / connect flows |
| `lib/matter-draft.ts` (localStorage) | server-side draft |
| `data/notifications.ts` | notifications feed |

## Adding a page

1. Add the URL to `lib/routes.ts`.
2. Create `app/(app)/<name>/page.tsx` (use `PageMain` and `PageHeader`).
3. If it belongs in the header, add it to `components/layout/nav-config.ts`.
4. Put data in `data/`, state in `hooks/`, UI in `components/<name>/`.
