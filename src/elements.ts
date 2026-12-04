/**
 * The custom elements: <exp-node>, <exp-richtext> and <exp-image>. The classes are made when
 * defineExponentialElements() runs, from the HTMLElement of the window it is given, so importing this module touches
 * no DOM (server rendering, tests with a DOM of their own).
 */

import { imageAttributes, type ExponentialClient, type ImageValueLike } from '@exponentialcms/client';
import { checkSelection, nodeQuery, type NodeBy } from '@exponentialcms/query';
import { parseRichText, toHtml, type RenderOptions, type RichTextDocument } from '@exponentialcms/richtext';
import { fillFields } from './fields.js';

/** What the elements use of a client: execute() (the answer with its cache tags). */
export type QueryClient = Pick<ExponentialClient, 'execute'>;

/** What the elements need of a window (the browser's, or one of linkedom or happy-dom). */
export interface WindowLike {
  customElements: CustomElementRegistry;
  HTMLElement: typeof HTMLElement;
  CustomEvent?: typeof CustomEvent;
}

export interface DefineOptions {
  /** The client of the <exp-node> elements: anonymous in the browser (an API key in a page is public). */
  client: QueryClient;
  /** The prefix of the element names (default exp: exp-node, exp-richtext, exp-image). */
  prefix?: string;
  /** The address of a link into the site in rich text (url_id, node_id, object_id). */
  resolveLink?: RenderOptions['resolveLink'];
  /** The window (default: globalThis). */
  window?: WindowLike;
}

/** The fields every <exp-node> asks for; the attribute fields adds more. */
export const NODE_SELECTION = 'id name url remoteId classIdentifier';

/** The detail of an exp-load event. */
export interface ExpLoadDetail {
  node: Record<string, unknown> | null;
  cacheTags: string[];
}

/** The detail of an exp-error event. */
export interface ExpErrorDetail {
  error: unknown;
}

/** An <exp-node> element. */
export interface ExpNodeElement extends HTMLElement {
  /** The node of the latest answer (null: there is none). */
  readonly node: Record<string, unknown> | null;
  /** The purge tags of the latest answer. */
  readonly cacheTags: string[];
  /** Loads the node again. */
  reload(): void;
}

/** An <exp-richtext> element. */
export interface ExpRichTextElement extends HTMLElement {
  xml: string | null;
  document: RichTextDocument | null;
}

/** An <exp-image> element. */
export interface ExpImageElement extends HTMLElement {
  image: ImageValueLike | null;
}

const PREFIX = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

/** Marks the element classes of this package (shared across copies of it), so a second define is recognized. */
const ELEMENT_KIND = Symbol.for('exponentialcms.web-components.kind');

/**
 * A property set on the element before its class was defined is an own property that hides the class's accessor:
 * take it off and set it again through the accessor (the "lazy property" pattern).
 */
function upgradeProperty(element: HTMLElement, name: string): void {
  if (Object.prototype.hasOwnProperty.call(element, name)) {
    const value: unknown = (element as unknown as Record<string, unknown>)[name];
    Reflect.deleteProperty(element, name);
    (element as unknown as Record<string, unknown>)[name] = value;
  }
}

/**
 * Registers <exp-node>, <exp-richtext> and <exp-image> (or with another prefix). Calling it again is a no-op: the
 * elements of the first call stay, with their client. A name taken by another element class throws, and nothing is
 * defined then. Returns the element names.
 *
 *   import { createClient } from '@exponentialcms/client';
 *   defineExponentialElements({ client: createClient({ url: 'https://www.example.com' }), resolveLink: (l) => (l.nodeId ? `/node/${l.nodeId}` : undefined) });
 *
 *   <exp-node url-alias="about" fields="... on ng_article { intro { xml } }">
 *     <template><h2 data-exp-field="name"></h2></template>
 *   </exp-node>
 */
export function defineExponentialElements(options: DefineOptions): { node: string; richtext: string; image: string } {
  const prefix = options.prefix ?? 'exp';
  if (!PREFIX.test(prefix)) {
    throw new TypeError('The prefix is lower-case letters and digits, starting with a letter (dashes between)');
  }
  const win = options.window ?? (globalThis as unknown as WindowLike);
  if (!win.customElements || !win.HTMLElement) {
    throw new TypeError('No custom elements here: pass options.window');
  }
  const names = { node: `${prefix}-node`, richtext: `${prefix}-richtext`, image: `${prefix}-image` };
  const EventClass = win.CustomEvent ?? globalThis.CustomEvent;
  const render: RenderOptions = options.resolveLink ? { resolveLink: options.resolveLink } : {};

  class NodeElement extends win.HTMLElement implements ExpNodeElement {
    static get observedAttributes(): string[] {
      return ['node-id', 'url-alias', 'remote-id', 'language', 'fields'];
    }

    #node: Record<string, unknown> | null = null;
    #cacheTags: string[] = [];
    #controller: AbortController | null = null;
    #sequence = 0;
    #scheduled = false;
    #rendered: Node[] = [];

    get node(): Record<string, unknown> | null {
      return this.#node;
    }

    get cacheTags(): string[] {
      return this.#cacheTags;
    }

    connectedCallback(): void {
      this.#schedule();
    }

    disconnectedCallback(): void {
      this.#abort();
    }

    attributeChangedCallback(_name: string, before: string | null, after: string | null): void {
      if (before !== after && this.isConnected) {
        // several attributes set in a row are one request
        this.#abort();
        this.#schedule();
      }
    }

    reload(): void {
      this.#abort();
      this.#schedule();
    }

    #abort(): void {
      this.#sequence++;
      this.#controller?.abort();
      this.#controller = null;
    }

    #schedule(): void {
      if (this.#scheduled) return;
      this.#scheduled = true;
      queueMicrotask(() => {
        this.#scheduled = false;
        if (this.isConnected) void this.#load();
      });
    }

    #by(): NodeBy {
      const given = ['node-id', 'url-alias', 'remote-id'].filter((name) => this.hasAttribute(name));
      if (given.length !== 1) {
        throw new TypeError(`<${names.node}> needs exactly one of node-id, url-alias and remote-id`);
      }
      const value = this.getAttribute(given[0] ?? '') ?? '';
      if (given[0] === 'node-id') {
        const number = /^\d{1,10}$/.test(value) ? Number(value) : 0;
        // a GraphQL Int is 32 bits
        if (number < 1 || number > 2147483647) throw new TypeError('node-id is a number from 1 to 2147483647');
        return { id: number };
      }
      return given[0] === 'url-alias' ? { urlAlias: value } : { remoteId: value };
    }

    async #load(): Promise<void> {
      this.#abort();
      const own = new AbortController();
      this.#controller = own;
      const id = this.#sequence;
      this.setAttribute('data-state', 'loading');
      try {
        const fields = this.getAttribute('fields')?.trim();
        const selection = fields ? `${NODE_SELECTION} ${checkSelection(fields)}` : NODE_SELECTION;
        const language = this.getAttribute('language') || undefined;
        const q = nodeQuery<{ node: Record<string, unknown> | null }>(this.#by(), selection, language);
        const result = await options.client.execute<{ node: Record<string, unknown> | null }>(q.document, q.variables, { signal: own.signal });
        if (id !== this.#sequence) return;
        this.#controller = null;
        this.#node = result.data.node ?? null;
        this.#cacheTags = result.cacheTags;
        this.#render();
        this.setAttribute('data-state', this.#node ? 'loaded' : 'missing');
        this.dispatchEvent(new EventClass<ExpLoadDetail>('exp-load', { detail: { node: this.#node, cacheTags: this.#cacheTags }, bubbles: true }));
      } catch (error) {
        if (id !== this.#sequence) return;
        this.#controller = null;
        // nothing of an earlier node stays on the page next to the error
        this.#node = null;
        this.#cacheTags = [];
        this.#render();
        this.setAttribute('data-state', 'error');
        this.dispatchEvent(new EventClass<ExpErrorDetail>('exp-error', { detail: { error }, bubbles: true }));
      }
    }

    #render(): void {
      for (const node of this.#rendered) {
        node.parentNode?.removeChild(node);
      }
      this.#rendered = [];
      const template = Array.from(this.children).find((child) => child.tagName === 'TEMPLATE') as HTMLTemplateElement | undefined;
      if (!template || !this.#node) return;
      const fragment = template.content.cloneNode(true) as DocumentFragment;
      fillFields(fragment, this.#node);
      this.#rendered = Array.from(fragment.childNodes);
      this.appendChild(fragment);
    }
  }

  // The state of <exp-richtext> and <exp-image> lives outside the instances (not in #private fields): a setter can
  // run while an element is upgraded, before the fields of its class exist (DOM emulations re-apply properties then).
  const texts = new WeakMap<HTMLElement, { xml: string | null; document: RichTextDocument | null; root: ShadowRoot | null }>();
  const textOf = (element: HTMLElement) => {
    let state = texts.get(element);
    if (!state) texts.set(element, (state = { xml: null, document: null, root: null }));
    return state;
  };
  const renderText = (element: HTMLElement): void => {
    if (!element.isConnected) return;
    const state = textOf(element);
    // once there is a shadow root, it stays the place of the content
    if (!state.root && element.hasAttribute('shadow')) {
      state.root = element.shadowRoot ?? element.attachShadow({ mode: 'open' });
      element.innerHTML = '';
    }
    const target: Element | ShadowRoot = state.root ?? element;
    // toHtml() escapes every text and attribute and keeps safe links only: its output is safe as HTML
    target.innerHTML = toHtml(state.document ?? parseRichText(state.xml ?? element.getAttribute('xml')), render);
  };

  class RichTextElement extends win.HTMLElement implements ExpRichTextElement {
    static get observedAttributes(): string[] {
      return ['xml', 'shadow'];
    }

    get xml(): string | null {
      return textOf(this).xml ?? this.getAttribute('xml');
    }

    set xml(value: string | null) {
      const state = textOf(this);
      state.xml = value;
      state.document = null;
      renderText(this);
    }

    get document(): RichTextDocument | null {
      return textOf(this).document;
    }

    set document(value: RichTextDocument | null) {
      textOf(this).document = value;
      renderText(this);
    }

    connectedCallback(): void {
      upgradeProperty(this, 'xml');
      upgradeProperty(this, 'document');
      renderText(this);
    }

    attributeChangedCallback(): void {
      renderText(this);
    }
  }

  const images = new WeakMap<HTMLElement, ImageValueLike | null>();
  const renderImage = (element: HTMLElement): void => {
    if (!element.isConnected) return;
    while (element.firstChild) element.removeChild(element.firstChild);
    const aliases = (element.getAttribute('srcset-aliases') ?? '').split(/[\s,]+/).filter(Boolean);
    const extra: { srcSetAliases: string[]; sizes?: string; alt?: string } = { srcSetAliases: aliases };
    const sizes = element.getAttribute('sizes');
    const alt = element.getAttribute('alt');
    if (sizes) extra.sizes = sizes;
    if (alt !== null) extra.alt = alt;
    const attributes = imageAttributes(images.get(element), element.getAttribute('alias') ?? '', extra);
    if (!attributes) return;
    const img = element.ownerDocument.createElement('img');
    for (const [name, value] of Object.entries(attributes)) {
      img.setAttribute(name, String(value));
    }
    img.setAttribute('loading', element.getAttribute('loading') === 'eager' ? 'eager' : 'lazy');
    img.setAttribute('decoding', 'async');
    element.appendChild(img);
  };

  class ImageElement extends win.HTMLElement implements ExpImageElement {
    static get observedAttributes(): string[] {
      return ['alias', 'srcset-aliases', 'sizes', 'alt', 'loading'];
    }

    get image(): ImageValueLike | null {
      return images.get(this) ?? null;
    }

    set image(value: ImageValueLike | null) {
      images.set(this, value);
      renderImage(this);
    }

    connectedCallback(): void {
      upgradeProperty(this, 'image');
      renderImage(this);
    }

    attributeChangedCallback(): void {
      renderImage(this);
    }
  }

  // every name is checked before any is defined: a conflict leaves the registry as it was
  const plan: [string, string, CustomElementConstructor][] = [
    [names.node, 'node', NodeElement],
    [names.richtext, 'richtext', RichTextElement],
    [names.image, 'image', ImageElement],
  ];
  const todo = plan.filter(([name, kind]) => {
    const existing = win.customElements.get(name) as (CustomElementConstructor & { [ELEMENT_KIND]?: string }) | undefined;
    if (!existing) return true;
    if (existing[ELEMENT_KIND] === kind) return false;
    throw new Error(`<${name}> is defined already by another element class: choose another prefix`);
  });
  for (const [name, kind, element] of todo) {
    Object.defineProperty(element, ELEMENT_KIND, { value: kind });
    win.customElements.define(name, element);
  }
  return names;
}
