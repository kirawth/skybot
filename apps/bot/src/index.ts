import { fileURLToPath } from 'node:url';
import { type Config, loadConfig } from '@skybot/config';
import { openDatabase, releaseUnfinishedTickets } from '@skybot/database';
import { createClient } from './client.js';
import { shutdown } from './lib/shutdown.js';
import { startReminders } from './services/reminders.js';

const directory = (name: string) => fileURLToPath(new URL(name, import.meta.url));

async function start(config: Config) {
  const db = openDatabase(config.databasePath);
  releaseUnfinishedTickets(db);

  const client = createClient(config, db);
  process.once('SIGINT', () => shutdown(client));
  process.once('SIGTERM', () => shutdown(client));

  await client.start({
    commandsDir: directory('commands'),
    componentsDir: directory('components'),
    eventsDir: directory('events'),
  });
  await client.uploadCommands({ guildId: config.devGuildId });
  startReminders(client);
}

try {
  await start(loadConfig(process.env));
} catch (error) {
  console.error(`SkyBot could not start.\n${error instanceof Error ? error.message : error}`);
  process.exit(1);
}
