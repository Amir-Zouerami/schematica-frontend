/** "1 request", "3 requests". For words whose plural only adds an s. */
export const counted = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;
