import type { Config } from '@skybot/config';
import type { Db } from '@skybot/database';
import { ephemeral } from '@skybot/ui';
import {
  type AnySeyfertPlugin,
  Client,
  type CommandContext,
  type ComponentContext,
  LimitedMemoryAdapter,
  type MenuCommandContext,
  type PermissionStrings,
} from 'seyfert';
import { DiscordCode, isDiscordError, UserError } from './lib/errors.js';
import { ownerTools } from './plugins/owner-tools.js';

const CACHED_MESSAGES_PER_SERVER = 1000;

export type Category = 'Moderation' | 'Logging' | 'Tickets' | 'Welcome' | 'Utility' | 'Info';

export type SkyClient = Client<true> & { db: Db };

declare module 'seyfert' {
  interface SeyfertRegistry {
    client: SkyClient;
  }
  interface ExtraProps {
    category?: Category;
  }
}

// biome-ignore lint/suspicious/noExplicitAny: Seyfert types menu contexts this way in its handlers.
type AnyContext = CommandContext | MenuCommandContext<any, never> | ComponentContext;

function describeError(error: unknown): string | undefined {
  if (error instanceof UserError) return error.message;
  if (isDiscordError(error, DiscordCode.MissingPermissions, DiscordCode.MissingAccess))
    return "Discord refused that. Check my permissions, my role's position and the channel's settings.";
  return undefined;
}

async function replyWithError(ctx: AnyContext, error: unknown) {
  const message = describeError(error);
  if (!message) ctx.client.logger.error(error);
  await ctx.editOrReply(ephemeral(message ?? 'Something went wrong. Try again in a moment.'));
}

function replyMissingPermissions(ctx: AnyContext, owner: string, permissions: PermissionStrings) {
  return ctx.editOrReply(ephemeral(`${owner} these permissions first: ${permissions.join(', ')}.`));
}

export function createClient(config: Config, db: Db): SkyClient {
  const client = new Client<AnySeyfertPlugin[], true>({
    plugins: ownerTools(config),
    getRC: () => ({
      token: config.token,
      intents: ['Guilds', 'GuildMembers', 'GuildModeration', 'GuildMessages', 'MessageContent'],
      locations: { base: '.' },
    }),
    allowedMentions: { parse: [], replied_user: false },
    commands: {
      defaults: {
        onRunError: replyWithError,
        onPermissionsFail: (ctx, permissions) =>
          replyMissingPermissions(ctx, 'You need', permissions),
        onBotPermissionsFail: (ctx, permissions) =>
          replyMissingPermissions(ctx, 'Give me', permissions),
      },
    },
    components: { defaults: { onRunError: replyWithError } },
  });

  client.setServices({
    cache: {
      adapter: new LimitedMemoryAdapter({ message: { limit: CACHED_MESSAGES_PER_SERVER } }),
      disabledCache: {
        presences: true,
        voiceStates: true,
        stickers: true,
        emojis: true,
        stageInstances: true,
        bans: true,
      },
      trackMemberCount: true,
    },
  });

  return Object.assign(client, { db });
}
