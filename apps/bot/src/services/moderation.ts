import { type Case, createCase, type NewCase } from '@skybot/database';
import { timestamp } from '@skybot/ui';
import { createStringOption, type GuildCommandContext } from 'seyfert';
import { sendLog } from './logging.js';

const PAST_TENSE: Record<Case['type'], string> = {
  ban: 'Banned',
  unban: 'Unbanned',
  kick: 'Kicked',
  timeout: 'Timed out',
  untimeout: 'Removed the timeout from',
  warn: 'Warned',
};

export const reasonOption = createStringOption({
  description: 'Why you are doing this',
  max_length: 400,
});

export function auditReason(ctx: GuildCommandContext, reason?: string): string {
  return `${ctx.author.username}: ${reason ?? 'no reason given'}`;
}

/** Saves the case, answers the moderator and writes the log entry. */
export async function finishCase(
  ctx: GuildCommandContext,
  target: { id: string; username: string },
  details: Pick<NewCase, 'type' | 'reason' | 'expiresAt'>,
) {
  const entry = createCase(ctx.client.db, {
    ...details,
    guildId: ctx.guildId,
    targetId: target.id,
    moderatorId: ctx.author.id,
  });

  const summary = `${PAST_TENSE[entry.type]} ${target.username} (case ${entry.number})`;
  await ctx.write({ content: entry.reason ? `${summary}: ${entry.reason}` : `${summary}.` });

  const lines = [
    `Member: <@${target.id}> (${target.username})`,
    `Moderator: <@${ctx.author.id}>`,
    `Reason: ${entry.reason ?? 'none given'}`,
  ];
  if (entry.expiresAt) lines.push(`Ends: ${timestamp(entry.expiresAt, 'f')}`);
  await sendLog(ctx.client, ctx.guildId, `Case ${entry.number}: ${entry.type}`, lines.join('\n'));
}
