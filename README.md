# SkyBot

SkyBot is a small Discord bot you host yourself. It covers moderation, logging, tickets, welcome messages and a few everyday tools, and keeps its data in one SQLite file.

It runs as a single process. There is no dashboard, no telemetry and no paid tier.

## Features

- **Moderation**: bans, kicks, timeouts and warnings, each saved as a numbered case, plus bulk message deletion
- **Logging**: message edits and deletes, joins and leaves, bans, role and channel changes, and moderation cases, all in one channel
- **Tickets**: private support channels opened with a button, with an optional text transcript
- **Welcome**: a welcome message and up to five roles for new members
- **Utility**: AFK status, reminders that survive restarts, native polls, embeds

## Setup

You need [Node.js](https://nodejs.org) 22.12 or newer and [pnpm](https://pnpm.io).

1. Create an application in the [Discord developer portal](https://discord.com/developers/applications). On its **Bot** page, copy the token and turn on the two [privileged intents](#intents).
2. Invite the bot. Replace `APPLICATION_ID` with the ID from the **General Information** page:

   ```
   https://discord.com/oauth2/authorize?client_id=APPLICATION_ID&scope=bot+applications.commands&permissions=564324611517462
   ```

3. Get the code and create your settings file:

   ```sh
   git clone https://github.com/kirawth/skybot.git
   cd skybot
   pnpm install
   cp .env.example .env
   ```

4. Put your token in `.env`, then build and start the bot:

   ```sh
   pnpm build
   pnpm start
   ```

Move the bot's role above the roles it should moderate or hand out. Discord doesn't let a bot act on anyone whose top role is level with or above its own.

To update, run `git pull`, `pnpm install` and `pnpm build`, then start the bot again. Database changes are applied at startup.

## Environment

| Variable        | Required | What it does                                                                                                    |
| --------------- | -------- | --------------------------------------------------------------------------------------------------------------- |
| `DISCORD_TOKEN` | Yes      | The bot token                                                                                                   |
| `OWNER_IDS`     | No       | User IDs, separated by commas, that may use the [developer commands](#developer-commands). Empty turns them off |
| `DATABASE_PATH` | No       | Where to keep the SQLite file. Default: `./data/skybot.db`                                                      |
| `DEV_GUILD_ID`  | No       | A server ID. Slash commands then sync to that server only. Useful while developing                              |

## Intents

Turn both of these on under **Privileged Gateway Intents** on the Bot page. SkyBot can't connect without them.

| Intent          | Needed for                                                                             |
| --------------- | -------------------------------------------------------------------------------------- |
| Server Members  | Welcome messages, autoroles, and logging joins and leaves                              |
| Message Content | Logging what was edited or deleted, ticket transcripts, and the `?by` developer prefix |

SkyBot also uses the Guilds, Guild Moderation and Guild Messages intents, which need no setup.

Recent messages are kept in memory so the log can show what was deleted. Message content is never written to the database.

## Docker

With `.env` filled in:

```sh
docker compose up -d --build
```

The database lives in the `skybot-data` volume, so `DATABASE_PATH` is ignored here.

## Commands

| Command                                | What it does                                                                              |
| -------------------------------------- | ----------------------------------------------------------------------------------------- |
| `/ban` `/unban` `/kick`                | Remove people from the server, or let them back in                                        |
| `/timeout` `/untimeout`                | Stop a member from talking for up to 28 days                                              |
| `/warn`                                | Warn a member                                                                             |
| `/warnings list` `remove`              | See and remove warnings                                                                   |
| `/purge`                               | Delete up to 100 recent messages                                                          |
| `/logs set channel` `disable` `status` | Choose where log entries go                                                               |
| `/ticket setup` `panel`                | Set up tickets and post the button                                                        |
| `/ticket add` `remove` `close`         | Manage an open ticket                                                                     |
| `/welcome set` `disable` `test`        | Welcome new members. The message can use `{user}`, `{username}`, `{server}` and `{count}` |
| `/autorole add` `remove` `list`        | Give roles to new members                                                                 |
| `/afk`                                 | Tell people who mention you that you are away                                             |
| `/remind create` `list` `delete`       | Reminders                                                                                 |
| `/poll`                                | Start a Discord poll                                                                      |
| `/embed` `/say`                        | Post as the bot                                                                           |
| `/userinfo` `/serverinfo` `/avatar`    | Look things up                                                                            |
| `/help` `/ping` `/about`               | About the bot                                                                             |

### Developer commands

These come from [byaku](https://www.npmjs.com/package/byaku) and only work for the IDs in `OWNER_IDS`. **They can run any code on the machine that hosts the bot**, so list only accounts you fully trust. Without `OWNER_IDS` they aren't loaded at all.

Use `/byaku`, the `?by` prefix, or mention the bot:

| Message        | What it does                                                  |
| -------------- | ------------------------------------------------------------- |
| `?by help`     | List everything byaku can do                                  |
| `?by cmd sync` | Upload the slash commands. Add a server ID to sync only there |
| `?by servers`  | List the servers the bot is in                                |
| `?by shutdown` | Shut the bot down cleanly                                     |

## Project layout

```
apps/bot            The bot
  src/commands      Slash commands, one folder per category
  src/components    Buttons
  src/events        Gateway events
  src/services      What the commands and events share
  src/plugins       Developer commands
  src/lib           Small helpers
packages/config     Reads and checks the environment
packages/database   Schema, migrations and queries
packages/ui         Message styling
```

See [CONTRIBUTING.md](CONTRIBUTING.md) to work on it.

## Credits

SkyBot is made by [Hasibur Rahman](https://h4sib.pro/). It is built with [Seyfert](https://github.com/tiramisulabs/seyfert) and [byaku](https://github.com/kirawth/byaku).

Released under the [MIT license](LICENSE).
