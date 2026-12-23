import { countReminders, createReminder, deleteReminder, listReminders } from '@skybot/database';
import { card, ephemeral, timestamp, truncate } from '@skybot/ui';
import {
  Command,
  createIntegerOption,
  createStringOption,
  Declare,
  type GuildCommandContext,
  MessageFlags,
  Options,
  SubCommand,
} from 'seyfert';
import { parseDuration } from '../../lib/duration.js';
import { UserError } from '../../lib/errors.js';

const MAX_DELAY = 365 * 86_400_000;
const MAX_REMINDERS = 20;

const createOptions = {
  in: createStringOption({
    description: 'How long from now, such as 30m, 2h or 3d',
    required: true,
    max_length: 30,
  }),
  text: createStringOption({
    description: 'What to remind you about',
    required: true,
    max_length: 1000,
  }),
};

@Declare({
  name: 'create',
  description: 'Set a reminder',
  botPermissions: ['ViewChannel', 'SendMessages'],
})
@Options(createOptions)
class CreateReminder extends SubCommand {
  override async run(ctx: GuildCommandContext<typeof createOptions>) {
    const { db } = ctx.client;
    const delay = parseDuration(ctx.options.in);
    if (!delay || delay > MAX_DELAY)
      throw new UserError('Use a time between 1m and 365d, such as 30m, 2h or 3d.');
    if (countReminders(db, ctx.author.id) >= MAX_REMINDERS)
      throw new UserError(`You have ${MAX_REMINDERS} reminders. Delete one first.`);

    const { id, dueAt } = createReminder(db, {
      userId: ctx.author.id,
      channelId: ctx.channelId,
      text: ctx.options.text,
      dueAt: new Date(Date.now() + delay),
    });
    await ctx.write(ephemeral(`I'll remind you here ${timestamp(dueAt)} (reminder ${id}).`));
  }
}

@Declare({ name: 'list', description: 'Show your reminders' })
class ListReminders extends SubCommand {
  override async run(ctx: GuildCommandContext) {
    const reminders = listReminders(ctx.client.db, ctx.author.id);
    if (reminders.length === 0) return ctx.write(ephemeral('You have no reminders.'));

    const lines = reminders.map(
      ({ id, dueAt, text }) => `${id}, ${timestamp(dueAt)}: ${truncate(text, 100)}`,
    );
    const message = card('Your reminders', lines.join('\n'));
    await ctx.write({ ...message, flags: message.flags | MessageFlags.Ephemeral });
  }
}

const deleteOptions = {
  id: createIntegerOption({
    description: 'The number shown in /remind list',
    required: true,
    min_value: 1,
  }),
};

@Declare({ name: 'delete', description: 'Delete a reminder' })
@Options(deleteOptions)
class DeleteReminder extends SubCommand {
  override async run(ctx: GuildCommandContext<typeof deleteOptions>) {
    if (!deleteReminder(ctx.client.db, ctx.options.id, ctx.author.id))
      throw new UserError('You have no reminder with that number. Check /remind list.');
    await ctx.write(ephemeral(`Deleted reminder ${ctx.options.id}.`));
  }
}

@Declare({
  name: 'remind',
  description: 'Reminders',
  contexts: ['Guild'],
  props: { category: 'Utility' },
})
@Options([CreateReminder, ListReminders, DeleteReminder])
export default class RemindCommand extends Command {}
