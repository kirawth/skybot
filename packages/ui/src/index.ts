import { Container, MessageFlags, Separator, TextDisplay } from 'seyfert';

export const ACCENT_COLOR = 0x4a7fa5;

/** A Components V2 message: a title, a separator, then one text block per section. */
export function card(title: string, ...sections: string[]) {
  const container = new Container()
    .setColor(ACCENT_COLOR)
    .addComponents(
      new TextDisplay().setContent(`### ${title}`),
      new Separator(),
      ...sections.map((section) => new TextDisplay().setContent(section)),
    );
  return { components: [container], flags: MessageFlags.IsComponentsV2 };
}

export function ephemeral(content: string) {
  return { content, flags: MessageFlags.Ephemeral };
}

export function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export function timestamp(date: Date, style: 'f' | 'R' = 'R'): string {
  return `<t:${Math.floor(date.getTime() / 1000)}:${style}>`;
}
