const key = 'schematica-external-sign-in';

/**
 * A sign-in result arrives in the address, where anyone could have put it. Only the tab that left for
 * the provider accepts one, so a crafted link cannot sign somebody into another account.
 */
export function startExternalSignIn() {
  window.sessionStorage.setItem(key, 'started');
}

export const startedExternalSignIn = () => window.sessionStorage.getItem(key) !== null;

/** A start is good for one result. */
export const finishExternalSignIn = () => window.sessionStorage.removeItem(key);
