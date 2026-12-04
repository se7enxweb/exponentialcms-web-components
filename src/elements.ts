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

/**
 * Registers <exp-node>, <exp-richtext> and <exp-image> (or with another prefix). An element name that is taken already
 * is left as it is, so calling it twice does no harm. Returns the element names.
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
        if (!/^\d{1,15}$/.test(value)) throw new TypeError('node-id is a number');
        return { id: Number(value) };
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

  class RichTextElement extends win.HTMLElement implements ExpRichTextElement {
    static get observedAttributes(): string[] {
      return ['xml', 'shadow'];
    }

    #xml: string | null = null;
    #document: RichTextDocument | null = null;

    get xml(): string | null {
      return this.#xml ?? this.getAttribute('xml');
    }

    set xml(value: string | null) {
      this.#xml = value;
      this.#document = null;
      this.#render();
    }

    get document(): RichTextDocument | null {
      return this.#document;
    }

    set document(value: RichTextDocument | null) {
      this.#document = value;
      this.#render();
    }

    connectedCallback(): void {
      this.#render();
    }

    attributeChangedCallback(): void {
      this.#render();
    }

    #render(): void {
      if (!this.isConnected) return;
      const target: Element | ShadowRoot = this.hasAttribute('shadow') ? (this.shadowRoot ?? this.attachShadow({ mode: 'open' })) : this;
      // toHtml() escapes every text and attribute and keeps safe links only: its output is safe as HTML
      target.innerHTML = toHtml(this.#document ?? parseRichText(this.xml), render);
    }
  }

  class ImageElement extends win.HTMLElement implements ExpImageElement {
    static get observedAttributes(): string[] {
      return ['alias', 'srcset-aliases', 'sizes', 'alt', 'loading'];
    }

    #image: ImageValueLike | null = null;

    get image(): ImageValueLike | null {
      return this.#image;
    }

    set image(value: ImageValueLike | null) {
      this.#image = value;
      this.#render();
    }

    connectedCallback(): void {
      this.#render();
    }

    attributeChangedCallback(): void {
      this.#render();
    }

    #render(): void {
      if (!this.isConnected) return;
      while (this.firstChild) this.removeChild(this.firstChild);
      const aliases = (this.getAttribute('srcset-aliases') ?? '').split(/[\s,]+/).filter(Boolean);
      const extra: { srcSetAliases: string[]; sizes?: string; alt?: string } = { srcSetAliases: aliases };
      const sizes = this.getAttribute('sizes');
      const alt = this.getAttribute('alt');
      if (sizes) extra.sizes = sizes;
      if (alt !== null) extra.alt = alt;
      const attributes = imageAttributes(this.#image, this.getAttribute('alias') ?? '', extra);
      if (!attributes) return;
      const img = this.ownerDocument.createElement('img');
      for (const [name, value] of Object.entries(attributes)) {
        img.setAttribute(name, String(value));
      }
      img.setAttribute('loading', this.getAttribute('loading') === 'eager' ? 'eager' : 'lazy');
      img.setAttribute('decoding', 'async');
      this.appendChild(img);
    }
  }

  const define = (name: string, element: CustomElementConstructor): void => {
    if (!win.customElements.get(name)) {
      win.customElements.define(name, element);
    }
  };
  define(names.node, NodeElement);
  define(names.richtext, RichTextElement);
  define(names.image, ImageElement);
  return names;
}
