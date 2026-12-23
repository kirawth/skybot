import { readFileSync } from 'node:fs';
import { card, timestamp } from '@skybot/ui';
import { Command, type CommandContext, Declare } from 'seyfert';

const { version }: { version: string } = JSON.parse(
  readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'),
);

@Declare({
  name: 'about',
  description: 'About SkyBot',
  contexts: ['Guild'],
  props: { category: 'Info' },
})
export default class AboutCommand extends Command {
  override async run(ctx: CommandContext) {
    const startedAt = new Date(Date.now() - process.uptime() * 1000);
    const lines = [
      `Version: ${version}`,
      `Started: ${timestamp(startedAt)}`,
      'Built with [Seyfert](https://github.com/tiramisulabs/seyfert) and [byaku](https://www.npmjs.com/package/byaku)',
      'Source: [github.com/kirawth/skybot](https://github.com/kirawth/skybot)',
      'Author: [h4sib.pro](https://h4sib.pro/)',
    ];
    await ctx.write(card('SkyBot', lines.join('\n')));
  }
}
