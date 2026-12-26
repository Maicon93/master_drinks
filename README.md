# Master Drink's

Landing page and admin built with Nuxt, Vue 3 and TypeScript.

```sh
pnpm install
pnpm db:migrate       # creates the local database, with the default content of the site
pnpm db:add-samples   # optional: a few made-up events (pnpm db:clear-samples removes them)
pnpm dev              # http://localhost:3000 and http://localhost:3000/admin
```

```sh
pnpm typecheck
pnpm test
pnpm test:e2e         # browser tests, with their own server and database
pnpm test:production  # builds and checks that the admin is blocked
pnpm preview          # serves the production build
```

The admin has no login yet, so it only works in local development. See `CLAUDE.md` for the rules of the project.
