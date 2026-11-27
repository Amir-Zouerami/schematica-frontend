/** The characters the server reads as part of a mention, including marks and the Persian half-space. */
const handle = '[\\p{L}\\p{M}\\p{N}_.\\-\\u200c]';

/** A mention that is still being typed at the end of the text. */
export const typedMention = new RegExp(`(^|\\s)@(${handle}{2,})$`, 'u');

const anyMention = new RegExp(`(^|\\s)@(${handle}+)`, 'gu');

/** How a person is written after `@`: their name without its spaces. */
export const mentionHandle = (displayName: string) => displayName.replace(/\s+/g, '');

export const emphasiseMentions = (text: string) => text.replace(anyMention, '$1**@$2**');
