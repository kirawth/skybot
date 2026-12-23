const SNOWFLAKE = /^\d{17,20}$/;

export interface Config {
  token: string;
  ownerIds: string[];
  databasePath: string;
  devGuildId?: string;
}

export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const problems: string[] = [];

  const token = env.DISCORD_TOKEN?.trim();
  if (!token) problems.push('DISCORD_TOKEN is missing.');
  else if (token.split('.').length !== 3)
    problems.push('DISCORD_TOKEN does not look like a bot token.');

  const ownerIds = (env.OWNER_IDS ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
  if (!ownerIds.every((id) => SNOWFLAKE.test(id)))
    problems.push('OWNER_IDS must be user IDs separated by commas.');

  const devGuildId = env.DEV_GUILD_ID?.trim() || undefined;
  if (devGuildId && !SNOWFLAKE.test(devGuildId)) problems.push('DEV_GUILD_ID must be a server ID.');

  if (!token || problems.length > 0) throw new Error(problems.join('\n'));

  return {
    token,
    ownerIds,
    databasePath: env.DATABASE_PATH?.trim() || './data/skybot.db',
    devGuildId,
  };
}
