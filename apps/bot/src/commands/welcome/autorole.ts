import { addAutorole, listAutoroles, removeAutorole } from '@skybot/database';
import { ephemeral } from '@skybot/ui';
import {
  Command,
  createRoleOption,
  Declare,
  type GuildCommandContext,
  Options,
  SubCommand,
} from 'seyfert';
import { UserError } from '../../lib/errors.js';
import { topRole } from '../../lib/permissions.js';
import { autoroleProblem, MAX_AUTOROLES } from '../../services/autorole.js';

const roleOptions = {
  role: createRoleOption({ description: 'The role', required: true }),
};

@Declare({
  name: 'add',
  description: 'Give a role to everyone who joins',
  botPermissions: ['ManageRoles'],
})
@Options(roleOptions)
class AddAutorole extends SubCommand {
  override async run(ctx: GuildCommandContext<typeof roleOptions>) {
    const { role } = ctx.options;
    const [guild, me] = await Promise.all([ctx.guild(), ctx.me()]);
    const problem = autoroleProblem({
      guildId: ctx.guildId,
      role,
      botTopRole: await topRole(ctx.guildId, me),
      adderTopRole:
        ctx.author.id === guild.ownerId ? undefined : await topRole(ctx.guildId, ctx.member),
    });
    if (problem) throw new UserError(problem);

    const current = listAutoroles(ctx.client.db, ctx.guildId);
    if (current.includes(role.id)) throw new UserError('That role is already an autorole.');
    if (current.length >= MAX_AUTOROLES)
      throw new UserError(`You can have ${MAX_AUTOROLES} autoroles. Remove one first.`);

    addAutorole(ctx.client.db, ctx.guildId, role.id);
    await ctx.write(ephemeral(`New members will get <@&${role.id}>.`));
  }
}

@Declare({ name: 'remove', description: 'Stop giving a role to new members' })
@Options(roleOptions)
class RemoveAutorole extends SubCommand {
  override async run(ctx: GuildCommandContext<typeof roleOptions>) {
    const { role } = ctx.options;
    if (!removeAutorole(ctx.client.db, ctx.guildId, role.id))
      throw new UserError("That role isn't an autorole.");
    await ctx.write(ephemeral(`New members will no longer get <@&${role.id}>.`));
  }
}

@Declare({ name: 'list', description: 'Show the roles new members get' })
class ListAutoroles extends SubCommand {
  override async run(ctx: GuildCommandContext) {
    const roles = listAutoroles(ctx.client.db, ctx.guildId);
    await ctx.write(
      ephemeral(
        roles.length > 0
          ? `New members get ${roles.map((id) => `<@&${id}>`).join(', ')}.`
          : 'There are no autoroles. Add one with /autorole add.',
      ),
    );
  }
}

@Declare({
  name: 'autorole',
  description: 'Give roles to new members',
  contexts: ['Guild'],
  defaultMemberPermissions: ['ManageRoles'],
  props: { category: 'Welcome' },
})
@Options([AddAutorole, RemoveAutorole, ListAutoroles])
export default class AutoroleCommand extends Command {}
