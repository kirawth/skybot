# Contributing

Bug fixes and small improvements are welcome. For a new feature, open an issue first so we can agree on it before you write the code.

## Getting started

Follow the setup in the [README](README.md) and set `DEV_GUILD_ID` to a test server, so command changes show up there at once. After a change, run `pnpm build` and `pnpm start` again.

## Before you open a pull request

```sh
pnpm lint
pnpm typecheck
pnpm test
```

`pnpm format` fixes most lint errors.

- Put SQL in `packages/database`. After changing the schema, run `pnpm --filter @skybot/database generate` and commit the new migration.
- Files in `commands`, `components` and `events` are loaded automatically, so keep shared code out of those folders.
- Seyfert loads one handler per gateway event. If an event already has a file, add your call to it.
- Add a test when you change permissions, case numbers, tickets, reminders or mentions.
- Write commit messages like `fix: keep the ticket when the transcript fails`.
