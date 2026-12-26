/**
 * What an action failed with.
 *
 * @param {Promise<unknown>} action - Action that may fail.
 * @returns {Promise<string>} Status and message of its error, or `done`.
 */
export const resultOf = async (action: Promise<unknown>): Promise<string> => await action.then(() => 'done', (error) => `${String(error.status)} ${String(error.message)}`)
