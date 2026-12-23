# SkyBot

A small Discord bot you host yourself, for moderation, logging, tickets, welcome messages and everyday server tools. One process, one SQLite file, no dashboard and no telemetry.

[Setup](#setup) · [Commands](#commands) · [Configuration](#configuration) · [Guide](docs/guide.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

## Features

|                |                                                                                              |
| -------------- | -------------------------------------------------------------------------------------------- |
| **Moderation** | Bans, kicks, timeouts and warnings, each saved as a numbered case with a reason              |
| **Logging**    | Message edits and deletes, joins, leaves, bans, role and channel changes, all in one channel |
| **Tickets**    | Private support channels opened with a button, with an optional text transcript              |
| **Welcome**    | A welcome message and up to five roles for new members                                       |
| **Utility**    | AFK status, reminders that survive restarts, native polls and embeds                         |

## Setup

### 1. Create the bot

1. Open the [Discord developer portal](https://discord.com/developers/applications) and create an application.
2. On the **Bot** page, turn on **Server Members Intent** and **Message Content Intent**, then reset and copy the token.
3. Open this link to invite the bot. Replace `APPLICATION_ID` with the ID on the **General Information** page.

   ```text
   https://discord.com/oauth2/authorize?client_id=APPLICATION_ID&scope=bot+applications.commands&permissions=564324611517462
   ```

4. In your server's role settings, move the bot's role above the roles it should moderate or hand out.

### 2. Get the code

```sh
git clone https://github.com/kirawth/skybot.git
cd skybot
cp .env.example .env
```

Open `.env` and paste the token after `DISCORD_TOKEN=`.

### 3. Run it

Pick one:

|                                 | Good for                                         | You need                  |
| ------------------------------- | ------------------------------------------------ | ------------------------- |
| [**Node.js**](#option-a-nodejs) | Trying it out or developing                      | Node.js 22.12+, pnpm      |
| [**PM2**](#option-b-pm2)        | A server where you already run Node.js apps      | Node.js 22.12+, pnpm, PM2 |
| [**Docker**](#option-c-docker)  | A server where you don't want to install Node.js | Docker with Compose       |

#### Option A: Node.js

```sh
pnpm install
pnpm build
pnpm start
```

The bot runs until you close the terminal or press Ctrl+C.

#### Option B: PM2

[PM2](https://pm2.keymetrics.io) keeps the bot running in the background and restarts it after a crash. Install it with `npm install -g pm2`.

```sh
pnpm install
pnpm build
pm2 start ecosystem.config.cjs
```

`pm2 logs skybot` shows the output. To start the bot when the server boots, run `pm2 startup`, follow what it prints, then run `pm2 save`.

#### Option C: Docker

```sh
docker compose up -d --build
```

`docker compose logs -f` shows the output. The database is kept in the `skybot-data` volume.

---

The console says `Logged in as` and the bot's name once it is online. Try `/help` in your server, then follow the [guide](docs/guide.md) to set up logging, tickets and welcome messages.

## Configuration

Settings are read from `.env` when the bot starts.

| Variable        | Required | What it does                                                                                                    |
| --------------- | -------- | --------------------------------------------------------------------------------------------------------------- |
| `DISCORD_TOKEN` | Yes      | The bot token                                                                                                   |
| `OWNER_IDS`     | No       | User IDs, separated by commas, that may use the [developer commands](#developer-commands). Empty turns them off |
| `DATABASE_PATH` | No       | The SQLite file. Default: `./data/skybot.db`. Docker always uses its volume                                     |
| `DEV_GUILD_ID`  | No       | A server ID. Slash commands are then registered in that server only. For development                            |

### Intents

SkyBot can't connect without the two privileged intents from step 1.

| Privileged intent | Needed for                                                                          |
| ----------------- | ----------------------------------------------------------------------------------- |
| Server Members    | Welcome messages, autoroles, and logging joins and leaves                           |
| Message Content   | Logging edited and deleted text, ticket transcripts, and the `?by` developer prefix |

It also uses Guilds, Guild Moderation and Guild Messages, which need no setup.

## Commands

The last column is the permission a member needs. You can limit commands to certain roles or channels in **Server Settings > Integrations**.

### Moderation

| Command                    | What it does                                 | Permission      |
| -------------------------- | -------------------------------------------- | --------------- |
| `/ban`                     | Ban a user, even one who isn't in the server | Ban Members     |
| `/unban`                   | Lift a ban                                   | Ban Members     |
| `/kick`                    | Kick a member                                | Kick Members    |
| `/timeout`                 | Stop a member from talking for up to 28 days | Timeout Members |
| `/untimeout`               | End a timeout early                          | Timeout Members |
| `/warn`                    | Warn a member                                | Timeout Members |
| `/warnings list`, `remove` | See or remove warnings                       | Timeout Members |
| `/purge`                   | Delete up to 100 recent messages             | Manage Messages |

### Server setup

| Command                                  | What it does                                 | Permission                   |
| ---------------------------------------- | -------------------------------------------- | ---------------------------- |
| `/logs set channel`, `disable`, `status` | Choose where log entries go                  | Manage Server                |
| `/welcome set`, `disable`, `test`        | Welcome new members                          | Manage Server                |
| `/autorole add`, `remove`, `list`        | Give roles to new members                    | Manage Roles                 |
| `/ticket setup`, `panel`                 | Set up tickets and post the button           | Manage Server                |
| `/ticket add`, `remove`                  | Let a member into a ticket, or take them out | Ticket staff role            |
| `/ticket close`                          | Close a ticket                               | Its opener or the staff role |

### Utility

| Command                            | What it does                                  | Permission      |
| ---------------------------------- | --------------------------------------------- | --------------- |
| `/afk`                             | Tell people who mention you that you are away | Everyone        |
| `/remind create`, `list`, `delete` | Set reminders up to a year ahead              | Everyone        |
| `/poll`                            | Start a Discord poll                          | Create Polls    |
| `/embed`                           | Post an embed                                 | Manage Messages |
| `/say`                             | Post a message as the bot                     | Manage Messages |

### Info

`/help`, `/ping`, `/about`, `/userinfo`, `/serverinfo` and `/avatar` are open to everyone.

### Developer commands

> [!WARNING]
> These can run any code on the machine that hosts the bot. Only put accounts you fully trust in `OWNER_IDS`.

They come from [byaku](https://github.com/kirawth/byaku) and aren't loaded at all while `OWNER_IDS` is empty. Use `/byaku`, the `?by` prefix, or mention the bot:

| Message        | What it does                                                           |
| -------------- | ---------------------------------------------------------------------- |
| `?by help`     | List everything byaku can do                                           |
| `?by cmd sync` | Register the slash commands again. Add a server ID to do it only there |
| `?by servers`  | List the servers the bot is in                                         |
| `?by shutdown` | Shut the bot down cleanly                                              |

## Privacy

SkyBot stores settings, moderation cases, open and closed tickets, reminders and AFK texts in its SQLite file. It keeps recent messages in memory so the log can show what was deleted, and never writes them to the database. If you turn on logging or ticket transcripts, that text is posted in the Discord channels you choose.

## Project layout

```text
apps/bot            The bot
  src/commands      Slash commands, one folder per category
  src/components    Buttons
  src/events        Gateway events
  src/services      Logic shared by commands and events
  src/plugins       Developer commands
  src/lib           Small helpers
packages/config     Reads and checks the environment
packages/database   Schema, migrations and queries
packages/ui         Message styling
```

## Contributing

Bug reports and small improvements are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, and report security problems as described in [SECURITY.md](SECURITY.md).

## Credits

Made by [Hasibur Rahman](https://h4sib.pro/). Built with [Seyfert](https://github.com/tiramisulabs/seyfert) and [byaku](https://github.com/kirawth/byaku).

[MIT license](LICENSE)
