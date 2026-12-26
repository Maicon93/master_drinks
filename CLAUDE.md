# Master Drink's

Landing page and admin for a Brazilian event cocktail company.

## Language rule (mandatory)

- **Everything inside the project is in English:** folders, files (images included), components, variables, types, CSS classes, comments, docs, ids and anchors.
- **Everything the end user sees is in Brazilian Portuguese**, with correct accents: copy, title and meta tags, `alt`, `aria-label`, form and API errors, the WhatsApp message, the error page and the fields of the contract template (`{{cliente}}`). Keep `<html lang="pt-BR">`.

## Stack

Nuxt 4, Vue 3, TypeScript and pnpm.

- **Landing page (`/`)**: rendered on the server from the database, cached by content version, with self-hosted fonts from Fontsource.
- **Admin (`/admin`)**: Quasar, rendered only in the browser.
- **API (`server/`)**: Nitro for Cloudflare Workers, with D1 (Drizzle) and R2. Everything is emulated on this computer; there is no Cloudflare account yet.

## Commands

- `pnpm db:migrate`: create or update the local database and add the default content that is missing. It never changes what was already edited. Run it once after cloning and after every new migration.
- `pnpm dev`: development server, with the admin at `/admin`
- `pnpm db:add-samples` / `pnpm db:clear-samples`: add or remove a few made-up events
- `pnpm db:generate`: write a migration after changing `server/database/schema.ts`
- `pnpm typecheck`, `pnpm test`
- `pnpm test:production`: build and check the result: the admin blocked and the landing page complete
- `pnpm test:e2e`: browser tests of the landing page and the admin, in Chromium and WebKit, on a computer and on a phone. Install the browsers once with `pnpm exec playwright install chromium webkit`. Add `--project mobile-webkit` or part of a file name to run less, and see the last report with `pnpm exec playwright show-report .e2e/report`.
- `pnpm build`, then `pnpm preview`: production build, where the admin is blocked

Local data (clients, events, contracts, template, company data, site content and uploaded images) lives in `.wrangler/`, outside version control. **Deleting that folder erases it.**

## Browser tests

- They live in `tests/e2e/` and start their own server on port 3105, with a new database in `.e2e/`. They never touch `.wrangler/` nor a server that is already running. `MASTER_DRINKS_WORKSPACE` in `nuxt.config.ts` is what keeps them apart.
- They check the address of the WhatsApp links and never open them: `support.ts` blocks and reports every request to another site, and any error in the page fails the test.
- Each test creates what it needs, with made-up data, and undoes changes of the content. When one finds a defect, fix the defect, not the test.

## Landing page content

- The user edits it in the admin: Bebidas, Pacotes and Site. It lives in the database, typed by `shared/types/content.ts` and validated by `shared/schemas/content.ts`. Keep it out of components.
- `server/content/defaultContent.ts` holds the default content. It fills an empty database (`scripts/seed-content.ts`, run by `pnpm db:migrate`) and is shown if the database fails. Changing it does not change a database that already has content.
- **Cache**: only a page without a query string is kept, because Nuxt writes the address of the visitor in it.
- **Publishing**: every change of content goes through `commitContent`, which also bumps the content version. The page is cached under the build and that version, so a change shows on the next visit, without a build. The page shown when the database fails is never cached.
- `/api/landing` and `/media/` are the only public routes. They return only what the page shows; `buildLanding` decides it and leaves hidden items out. A section without items disappears, along with its menu link.
- `{{quantidade}}` in a text becomes the number of drinks shown.
- **Images**: files in `public/images/` get their sizes at build time. Uploads are resized to WebP by the browser of the admin (`app/admin/images.ts`), because Workers cannot do it, then checked by the server and kept in the public bucket `MEDIA`. Contracts stay in the private bucket `DOCUMENTS`. Never mix them, and never accept SVG. Uploads that no content uses are deleted after a day.
- Plans can be edited and hidden, not created or deleted: the section is composed for three cards, with the featured one in the middle.
- `arrangeBottles` stands the bottles of a plan in two rows for any number up to `MAX_PLAN_BEVERAGES`.
- The likes in `app/utils/sampleLikes.ts` are made up and exist only in development. Never turn them into content or send them to production.
- "Desenvolvido por Maicon Ramos", the menu labels and the domain (`shared/utils/site.ts`, `null` until known) stay in the code.
- Never invent facts about the company, such as numbers, clients, reviews, cities or events.

## Admin rules

- **Access**: `server/utils/adminAccess.ts` is the only place that decides who gets in. Without a real login it only allows this computer in local development, even with `nuxt dev --host`, and always blocks production builds. Plug the Cloudflare Access validation in there before publishing.
- Every route in `server/api/admin/` uses `defineAdminHandler`; a test enforces it. Validate input with the schemas in `shared/schemas/`, which the forms share.
- Customer data and contracts never go to logs, public routes or public buckets. Contracts are only served by the admin API.
- The user owns a bar and is not technical: plain words in every label, hint and error.
- Money is whole cents. Event dates are `YYYY-MM-DD` text in Sao Paulo time: use `shared/utils/dates.ts` and never convert them through `Date` in local time.
- Admin pages set `definePageMeta({ layout: 'admin', middleware: 'admin' })`. The middleware loads Quasar on demand; register new Quasar components in `app/admin/quasar.ts`.
- Everything is created and edited in a side panel over the current page, opened through the address: `useEventPanel` for events (`?event=<id>`), `AdminItemPanel` for items of a list (`?edit=<id>` or `?edit=new`) and `AdminSiteTextPanel` for texts (`?section=<name>`). New ones build on `useSidePanel`, `AdminSidePanel` and `AdminPanelForm`.
- `useUnsavedChanges` asks before leaving a form. Tell it which parameter of the address keeps the form open (`panel` in `useItemForm`), so other panels can open over it without a question.
- Forms of the site use `useItemForm` (saving, deleting, unsaved changes), `AdminImageInput` and `AdminFocusPicker`. Lists that can be put in order use `AdminSortableList`, which works by dragging, by keyboard and with buttons.
- Forms: wrap every control in `AdminField`, which provides the fixed label and the error next to the field, and take messages from `useValidation`. Sizes and colors come from the `--admin-control-*` variables in `app/admin/admin.css`. Give each field the width its content needs.
- Styles stay apart: the landing page loads its CSS in `app/layouts/default.vue`, the admin in `app/admin/quasar.ts`. Do not add global `css` to `nuxt.config.ts`.
- **Clients** (`clients`) are people or companies. An event points to one through `clientId`. Deleting a client leaves its events without a client and asks first. A repeated document is only a warning. The address of the event is not the address of the client.
- A form can open over the form of an event (`AdminClientPicker`, the company data in `AdminEventContract`). It is kept in local state instead of the address, so the event does not lose what was typed.
- **Contract**: `server/utils/defaultContractTemplate.ts` is the real text of the company, word for word. Do not fix or reword it without being asked. `shared/utils/contract.ts` fills it in (fields, `{{se …}}` parts, singular and plural, what is missing) for both the preview and the PDF, and `server/utils/contractPdf.ts` draws the layout with the Gelasio fonts in `server/assets/fonts/`.
- The data of the company (CNPJ, representative) is typed in the Contrato page and exists only in the database. Never put a real CPF, CNPJ or customer in code, samples, tests, logs or docs. Test numbers: `529.982.247-25` and `11.222.333/0001-81`.
