import { deleteReminder, listDueReminders, type Reminder } from '@skybot/database';
import { timestamp } from '@skybot/ui';
import type { UsingClient } from 'seyfert';
import { DiscordCode, isDiscordError } from '../lib/errors.js';

const CHECK_INTERVAL = 5_000;

async function send(client: UsingClient, reminder: Reminder) {
  const message = {
    content: `<@${reminder.userId}>, you asked me ${timestamp(reminder.createdAt)} to remind you: ${reminder.text}`,
    allowed_mentions: { users: [reminder.userId] },
  };
  try {
    await client.messages.write(reminder.channelId, message);
  } catch (error) {
    const channelGone = isDiscordError(
      error,
      DiscordCode.UnknownChannel,
      DiscordCode.MissingAccess,
      DiscordCode.MissingPermissions,
    );
    if (!channelGone) throw error;
    await client.users.write(reminder.userId, message);
  }
}

/** Sends everything that is due, including reminders missed while the bot was offline. */
export async function deliverDueReminders(client: UsingClient) {
  const { db } = client;
  for (const reminder of listDueReminders(db)) {
    try {
      await send(client, reminder);
    } catch (error) {
      const unreachable = isDiscordError(
        error,
        DiscordCode.CannotMessageUser,
        DiscordCode.UnknownUser,
      );
      client.logger.warn(`Could not deliver reminder ${reminder.id}`, error);
      // Anything else may be a passing outage, so keep the reminder and try again on the next check.
      if (!unreachable) continue;
    }
    deleteReminder(db, reminder.id, reminder.userId);
  }
}

export function startReminders(client: UsingClient) {
  // Rescheduled after each run rather than on an interval, so two runs never send the same reminder.
  const check = async () => {
    await deliverDueReminders(client);
    setTimeout(check, CHECK_INTERVAL);
  };
  return check();
}
