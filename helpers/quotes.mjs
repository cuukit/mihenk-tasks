// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
/*
 * An issue writes what the app says with straight quotes and apostrophes; an app that sets the typographic ones
 * says the same words. Only for the app's own words: what somebody typed has to come back to the letter. A task
 * that needs it carries a copy of this file in its hidden tests, byte for byte the one in helpers/.
 */

/** `text` with straight quotes and apostrophes, for texts that are compared one by one. */
export const straight = (text) => text.replace(/[‘’‚‛ʼ′]/g, "'").replace(/[“”„‟″]/g, '"');

const EITHER = { "'": "['‘’‚‛ʼ′]", '"': '["“”„‟″]' };
/** Spaces as Playwright reads those of a string: as many as there are. */
const pattern = (text) =>
  straight(text)
    .trim()
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\s+/g, '\\s+')
    .replace(/['"]/g, (quote) => EITHER[quote]);

/** For `toHaveText` and the names of things: exactly this text, in either kind of quotes. */
export const exactly = (text) => new RegExp(`^\\s*${pattern(text)}\\s*$`);

/** For `getByText`: this text somewhere in an element, capitals aside, as it reads a string. */
export const somewhere = (text) => new RegExp(pattern(text), 'i');
