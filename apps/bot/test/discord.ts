import { type Config, loadConfig } from '@skybot/config';
import { type Db, openDatabase } from '@skybot/database';
import { vi } from 'vitest';
import { createClient } from '../src/client.js';

export const BOT_ID = '900000000000000000';
const TOKEN = `${Buffer.from(BOT_ID).toString('base64url')}.test.token`;

interface Sent {
  method: string;
  path: string;
  // biome-ignore lint/suspicious/noExplicitAny: tests read whatever the bot sent to Discord.
  body: any;
}

type Route = (request: Sent) => { status?: number; body: unknown } | undefined;

async function readBody(body: unknown) {
  if (body instanceof FormData) {
    const files = [...body.values()].filter((value) => value instanceof Blob);
    return {
      ...JSON.parse(String(body.get('payload_json'))),
      fileText: await files[0]?.text(),
    };
  }
  return typeof body === 'string' ? JSON.parse(body) : undefined;
}

/** Stands in for Discord's HTTP API and records every request. */
export function stubDiscord(route: Route = () => undefined) {
  const sent: Sent[] = [];
  vi.stubGlobal('fetch', async (input: string | URL | Request, init?: RequestInit) => {
    const request = {
      method: init?.method ?? 'GET',
      path: new URL(String(input)).pathname.replace(/^\/api\/v\d+/, ''),
      body: await readBody(init?.body),
    };
    sent.push(request);
    const { status = 200, body } = route(request) ?? { body: defaultReply(request) };
    return Response.json(body, { status });
  });
  return sent;
}

function defaultReply({ path }: Sent) {
  if (path === '/gateway/bot')
    return {
      url: 'wss://gateway.invalid',
      shards: 1,
      session_start_limit: { total: 1, remaining: 1, reset_after: 0, max_concurrency: 1 },
    };
  return {
    id: '1',
    channel_id: '1',
    author: { id: BOT_ID, username: 'skybot' },
    mentions: [],
    attachments: [],
    embeds: [],
    timestamp: new Date(0).toISOString(),
  };
}

export function discordError(status: number, code: number) {
  return { status, body: { code, message: 'Error' } };
}

/** A real client with every plugin set up, but no gateway connection. */
export async function startClient(env: NodeJS.ProcessEnv = {}, db: Db = openDatabase(':memory:')) {
  const config: Config = loadConfig({ DISCORD_TOKEN: TOKEN, ...env });
  const client = createClient(config, db);
  client.logger.active = false;
  await client.start({}, false);
  return client;
}
