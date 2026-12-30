/**
 * @file conceptKey.ts
 * @description How a concept is written, and when two are the same one.
 * @module Utils/Text
 */

/**
 * A concept without the spaces that are left over.
 *
 * @param {string} [concept] - Concept as it was written; missing in the changes
 * a device kept before there were concepts.
 * @returns {string} Empty when there is none.
 */
export const tidyConcept = (concept?: string): string => (concept ?? '').replace(/\s+/g, ' ').trim()

/**
 * What identifies a concept: "Tacos", "tacos " and "TÁCOS" are the same one.
 * The application compares them with this same rule.
 *
 * @param {string} concept - Concept as it was written.
 * @returns {string}
 */
export const conceptKey = (concept: string): string => tidyConcept(concept).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
