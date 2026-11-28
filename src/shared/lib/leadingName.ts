/** Splits off the person a sentence from the server begins with, if it does. */
export function leadingName(sentence: string, person: string) {
  return person !== '' && sentence.startsWith(person)
    ? { name: person, rest: sentence.slice(person.length) }
    : { name: null, rest: sentence };
}
