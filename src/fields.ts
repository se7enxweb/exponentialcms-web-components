/** Filling a template with the values of an answer: text only, never markup. */

/**
 * The value at a dot path of an object (`owner.name`), reading own properties only, or `undefined`. An empty
 * segment (`a..b`), a missing property, an inherited property (`constructor`, `__proto__`) or a step through a
 * non-object gives `undefined`.
 *
 * @param data - The object (an answer's node).
 * @param path - The dot path.
 *
 * @example
 * ```ts
 * import { valueAt } from '@exponentialcms/web-components';
 *
 * valueAt({ owner: { name: 'Ann' } }, 'owner.name'); // 'Ann'
 * valueAt({ owner: { name: 'Ann' } }, 'constructor'); // undefined: inherited
 * valueAt({ a: { b: 1 } }, 'a..b');                  // undefined: empty segment
 * ```
 */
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
 * Sets the `textContent` of every element with `data-exp-field="<path>"` below `root` to the value at that path of
 * `data`. Strings, numbers and booleans are written as text; anything else (an object, an array, `null`, a missing
 * value) empties the element. Markup in a value stays text. This is the template filling of `<exp-node>`.
 *
 * @param root - A document fragment or an element.
 * @param data - The values (an answer's node).
 *
 * @example
 * ```ts
 * import { fillFields } from '@exponentialcms/web-components';
 *
 * const card = document.createElement('div');
 * card.innerHTML = '<h2 data-exp-field="name"></h2><p data-exp-field="owner.name"></p>';
 * fillFields(card, { name: 'About us', owner: { name: 'Ann' } });
 * card.querySelector('h2')?.textContent; // 'About us'
 * ```
 */
export function fillFields(root: ParentNode, data: unknown): void {
  for (const element of Array.from(root.querySelectorAll('[data-exp-field]'))) {
    const value = valueAt(data, element.getAttribute('data-exp-field') ?? '');
    element.textContent = typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? String(value) : '';
  }
}
