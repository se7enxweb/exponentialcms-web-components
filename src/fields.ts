/** Filling a template with the values of an answer: text only, never markup. */

/** The value at a dot path of an object (own properties only), or undefined. */
export function valueAt(data: unknown, path: string): unknown {
  let current: unknown = data;
  for (const part of path.split('.')) {
    if (part === '' || typeof current !== 'object' || current === null || !Object.prototype.hasOwnProperty.call(current, part)) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

/**
 * Sets the textContent of every element with data-exp-field="<path>" below root to the value at that path of data
 * (strings, numbers and booleans; anything else empties the element). Markup in a value stays text.
 *
 *   fillFields(fragment, { name: 'About us', owner: { name: 'Ann' } });
 *   // <h2 data-exp-field="name"></h2> -> <h2 data-exp-field="name">About us</h2>
 */
export function fillFields(root: ParentNode, data: unknown): void {
  for (const element of Array.from(root.querySelectorAll('[data-exp-field]'))) {
    const value = valueAt(data, element.getAttribute('data-exp-field') ?? '');
    element.textContent = typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? String(value) : '';
  }
}
