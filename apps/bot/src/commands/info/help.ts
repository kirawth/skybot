import { card } from '@skybot/ui';
import { Command, type CommandContext, Declare, MessageFlags, SubCommand } from 'seyfert';

function describeCommand(command: Command): string[] {
  const subcommands = (command.options ?? []).filter((option) => option instanceof SubCommand);
  if (subcommands.length === 0) return [`\`/${command.name}\` ${command.description}`];
  return subcommands.map((sub) => {
    const path = [command.name, sub.group, sub.name].filter(Boolean).join(' ');
    return `\`/${path}\` ${sub.description}`;
  });
}

/** One block of text per category, in alphabetical order. */
export function helpSections(commands: Command[]): string[] {
  const categories = Map.groupBy(commands, (command) => command.props.category);
  return [...categories]
    .flatMap(([category, members]) => (category ? [{ category, members }] : []))
    .sort((a, b) => a.category.localeCompare(b.category))
    .map(({ category, members }) =>
      [`**${category}**`, ...members.flatMap(describeCommand).sort()].join('\n'),
    );
}

@Declare({
  name: 'help',
  description: 'List the commands',
  contexts: ['Guild'],
  props: { category: 'Info' },
})
export default class HelpCommand extends Command {
  override async run(ctx: CommandContext) {
    const commands = ctx.client.commands.values.filter((command) => command instanceof Command);
    const message = card('Commands', ...helpSections(commands));
    await ctx.write({ ...message, flags: message.flags | MessageFlags.Ephemeral });
  }
}
