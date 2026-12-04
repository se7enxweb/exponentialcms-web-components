/**
 * A DOM for the examples: linkedom's window, which has custom elements, templates and shadow roots. In a browser you
 * use the real window instead and pass nothing.
 */
import { parseHTML } from 'linkedom';
import type { WindowLike } from '@exponentialcms/web-components';

export function makeDom(html = '<!doctype html><html><body></body></html>'): { window: WindowLike; document: Document } {
  const { window, document } = parseHTML(html);
  return { window: window as unknown as WindowLike, document: document as unknown as Document };
}

/** Lets queued microtasks (the scheduled request) and the mock's answer run. */
export const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 10));
