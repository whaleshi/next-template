<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

## AI Component Placement Rule (Must Follow)

When creating page-specific components, place them under `components/<page>/`.

- Example: for `token` page, component `Top` must be created at `components/token/top.tsx`.
- Do not place page-specific components in shared/global directories.
- Use shared directories (like `components/ui/`) only for truly reusable components used by multiple pages.
- If a page-specific component file does not exist yet, create the page folder first and then create the component inside it.

## AI Development Constraints (Must Follow)

### 1) Route File Responsibility

- `app/<route>/page.tsx` should only compose page sections and perform route-level server data wiring.
- Do not place complex business logic, long JSX blocks, or feature-specific hooks directly inside route files.

### 2) Reuse Threshold

- A component can be moved to shared directories only if it is reused by at least 2 pages/features.
- Otherwise, it must stay inside `components/<page>/`.

### 3) Data Fetching Preference

- Prefer server-side data fetching in App Router pages/layouts.
- Do not convert a Server Component page to Client Component unless interaction requirements make it necessary.

### 4) API Access Layer

- Do not call raw `fetch` directly inside UI components for business APIs.
- Use centralized request helpers in `lib/api.ts` (or files re-exported from it).

### 5) Styling Boundaries

- Do not use inline style objects for normal styling.
- Use Tailwind utility classes and shared utility helpers.

### 6) State Scope Rules

- Use local component state by default.
- Only use global stores in `stores/` for cross-page or cross-module shared state.

### 7) Secrets and Environment Safety

- Never write real secrets/tokens/private keys into the repository.
- `.env*` files should only contain placeholder keys in template form.

### 8) Change Scope Discipline

- Modify only files directly related to the request.
- For broad refactors across unrelated modules, first ask for confirmation.

<!-- END:nextjs-agent-rules -->
