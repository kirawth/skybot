import {
  Command,
  createBooleanOption,
  createIntegerOption,
  createStringOption,
  Declare,
  type GuildCommandContext,
  Options,
  PollBuilder,
} from 'seyfert';
import { UserError } from '../../lib/errors.js';

const MAX_ANSWERS = 10;
const MAX_ANSWER_LENGTH = 55;

const options = {
  question: createStringOption({
    description: 'What to ask',
    required: true,
    max_length: 300,
  }),
  answers: createStringOption({
    description: 'The answers, separated by | (2 to 10)',
    required: true,
    max_length: 600,
  }),
  hours: createIntegerOption({
    description: 'How long it stays open (default 24)',
    min_value: 1,
    max_value: 768,
  }),
  multiple: createBooleanOption({ description: 'Let people pick more than one answer' }),
};

@Declare({
  name: 'poll',
  description: 'Start a poll',
  contexts: ['Guild'],
  defaultMemberPermissions: ['SendPolls'],
  botPermissions: ['SendPolls'],
  props: { category: 'Utility' },
})
@Options(options)
export default class PollCommand extends Command {
  override async run(ctx: GuildCommandContext<typeof options>) {
    const { question, hours = 24, multiple = false } = ctx.options;
    const answers = ctx.options.answers
      .split('|')
      .map((answer) => answer.trim())
      .filter(Boolean);
    if (answers.length < 2 || answers.length > MAX_ANSWERS)
      throw new UserError(`Give 2 to ${MAX_ANSWERS} answers, separated by |.`);
    if (answers.some((answer) => answer.length > MAX_ANSWER_LENGTH))
      throw new UserError(`Keep each answer to ${MAX_ANSWER_LENGTH} characters or fewer.`);

    await ctx.write({
      poll: new PollBuilder()
        .setQuestion({ text: question })
        .setAnswers(answers.map((text) => ({ text })))
        .setDuration(hours)
        .allowMultiselect(multiple),
    });
  }
}
