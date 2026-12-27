/**
 * Joins truthy class names into a single string.
 */
export const cn = (...classes) => classes.filter(Boolean).join(' ');
