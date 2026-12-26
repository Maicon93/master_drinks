# Master Drink's

Landing page and admin built with Nuxt, Vue 3 and TypeScript.

```sh
pnpm install
pnpm db:migrate       # creates the local database, with the default content of the site
pnpm user:create      # asks for the e-mail and the password of who may use the admin
pnpm db:add-samples   # optional: a few made-up events (pnpm db:clear-samples removes them)
pnpm dev              # http://localhost:3000 and http://localhost:3000/admin
```

```sh
pnpm typecheck
pnpm test
pnpm test:e2e         # browser tests, with their own servers and databases
pnpm test:production  # builds and checks the login and the landing page
pnpm preview          # serves the production build
```

The admin asks for an e-mail and a password. `pnpm user:reset-password` gives a user a new one. See `CLAUDE.md` for the rules of the project.
