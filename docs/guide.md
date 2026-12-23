# Guide

How to set up each feature in your server, and how to look after a running bot. To install SkyBot, start with the [README](../README.md#setup).

- [Before you start](#before-you-start)
- [Logging](#logging)
- [Tickets](#tickets)
- [Welcome messages and autoroles](#welcome-messages-and-autoroles)
- [Moderation](#moderation)
- [Updating](#updating)
- [Backups](#backups)
- [Troubleshooting](#troubleshooting)

## Before you start

Discord doesn't let a bot act on anyone whose top role is level with or above its own. In **Server Settings > Roles**, drag the bot's role above the roles it should moderate or give out.

Durations are written like `10m`, `2h`, `3d` or `1w`, and can be combined: `1h 30m`.

## Logging

```text
/logs set channel channel:#mod-log
```

SkyBot needs View Channel and Send Messages there, and tells you if one is missing. Make the channel private, since deleted messages show up in it.

Messages from bots and from the log channel itself are not logged. If a message was sent before the bot started, or long ago, its old text is shown as unavailable.

## Tickets

1. Create a category for tickets and a role for the people who answer them.
2. Tell SkyBot about them. `transcripts` is optional:

   ```text
   /ticket setup category:Tickets staff:@Support transcripts:#ticket-archive
   ```

3. Go to the channel where members should open tickets and run `/ticket panel`.

Each ticket is a private channel for the member, the staff role and the bot. A member can have one open ticket at a time. Server administrators can see every channel, including tickets.

The member who opened a ticket and anyone with the staff role can close it. SkyBot posts the transcript first and then deletes the channel. If the transcript can't be posted, the channel stays.

## Welcome messages and autoroles

```text
/welcome set channel:#welcome message:Welcome to {server}, {user}! You are member {count}.
/welcome test
```

| Placeholder  | Becomes                     |
| ------------ | --------------------------- |
| `{user}`     | A mention of the new member |
| `{username}` | Their username              |
| `{server}`   | The server name             |
| `{count}`    | The number of members       |

`/autorole add` takes one role at a time, up to five. The role has to be below both the bot's top role and yours. If the server uses membership screening, members get the roles once they have finished it.

## Moderation

Every ban, unban, kick, timeout and warning gets a case number that counts up per server. The reason is saved with the case, and Discord's audit log shows it next to the moderator's name.

You can't moderate yourself, the bot, the server owner, or anyone whose top role is level with or above yours.

`/purge` skips messages older than 14 days, because Discord doesn't let bots delete those in bulk.

## Updating

Get the new version with `git pull`, then:

| You run it with | Commands                                                            |
| --------------- | ------------------------------------------------------------------- |
| Node.js         | `pnpm install`, `pnpm build`, then start it again with `pnpm start` |
| PM2             | `pnpm install`, `pnpm build`, `pm2 restart skybot`                  |
| Docker          | `docker compose up -d --build`                                      |

The database is updated when the bot starts. Make a backup first.

## Backups

Everything is in one SQLite database. Stop the bot before copying it, so the copy is complete.

With Node.js or PM2, copy the `data` folder. With Docker:

```sh
docker compose stop
docker compose cp skybot:/app/data ./backup
docker compose start
```

## Troubleshooting

**The bot says `DISCORD_TOKEN is missing`.** Check that `.env` is in the main folder of the project and that the token comes right after `DISCORD_TOKEN=`.

**Discord refused the connection.** Turn on both privileged intents on the Bot page of the developer portal, then start the bot again.

**The slash commands don't show up.** Reload Discord. If they are still missing, invite the bot again with the link in the README, which includes the `applications.commands` scope.

**Every command shows up twice.** You used `DEV_GUILD_ID` after registering the commands everywhere, or the other way round. Commands in one server and commands everywhere are separate lists. To clear the list of one server, put its ID in this developer command:

```text
?by await client.proxy.applications(client.applicationId).guilds('SERVER_ID').commands.put({ body: [] })
```

**SkyBot says a role is not below its own.** Move the bot's role higher in **Server Settings > Roles**.

**The bot stays off after `?by shutdown`.** That is intended. Start it again with `pnpm start`, `pm2 restart skybot` or `docker compose start`.
