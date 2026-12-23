import { SeyfertError } from 'seyfert';

/** An expected failure. The message is shown to the member as it is. */
export class UserError extends Error {}

export const DiscordCode = {
  UnknownChannel: 10003,
  UnknownUser: 10013,
  UnknownBan: 10026,
  MissingAccess: 50001,
  CannotMessageUser: 50007,
  MissingPermissions: 50013,
  InvalidFormBody: 50035,
} as const;

export function isDiscordError(error: unknown, ...codes: number[]): boolean {
  return SeyfertError.is(error) && codes.some((code) => error.code.endsWith(`_${code}`));
}
