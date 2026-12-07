/**
 * The custom elements: <exp-node>, <exp-richtext> and <exp-image>. The classes are made when
 * defineExponentialElements() runs, from the HTMLElement of the window it is given, so importing this module touches
 * no DOM (server rendering, tests with a DOM of their own).
 */

import { imageAttributes, type ExponentialClient, type ImageValueLike } from '@exponentialcms/client';
import { checkSelection, nodeQuery, type NodeBy } from '@exponentialcms/query';
import { parseRichText, toHtml, type RenderOptions, type RichTextDocument } from '@exponentialcms/richtext';
import { fillFields } from './fields.js';

/**
 * What the elements use of a client: `execute()`, which returns the answer with its cache tags. An
 * `ExponentialClient` fits; so does a stand-in in tests.
 *
 * @example
 * ```ts
 * import type { QueryClient } from '@exponentialcms/web-components';
 *
 * // a stand-in for tests: answers every <exp-node> with the same node
 * const client = {
 *   execute: async () => ({ data: { node: { id: 2, name: 'Home' } }, cacheTags: ['ez-all', 'l2'] }),
 * } as unknown as QueryClient;
 * ```
 */
export type QueryClient = Pick<ExponentialClient, 'execute'>;

/**
 * What the elements need of a window: its `customElements` registry, its `HTMLElement` and, optionally, its
 * `CustomEvent`. The browser's `window` fits, and so does the window of linkedom or happy-dom in tests and server code.
 *
 * @example
 * ```ts
 * import { parseHTML } from 'linkedom';
 * import { createClient } from '@exponentialcms/client';
 * import { defineExponentialElements, type WindowLike } from '@exponentialcms/web-components';
 *
 * const { window } = parseHTML('<!doctype html><html><body></body></html>');
 * defineExponentialElements({ client: createClient({ url: 'https://www.example.com' }), window: window as unknown as WindowLike });
 * ```
 */
export interface WindowLike {
  customElements: CustomElementRegistry;
  HTMLElement: typeof HTMLElement;
  CustomEvent?: typeof CustomEvent;
}

/**
 * The options of {@link defineExponentialElements}. Only `client` is required.
 *
 * @example
 * ```ts
 * import { createClient } from '@exponentialcms/client';
 * import type { DefineOptions } from '@exponentialcms/web-components';
 *
 * const options: DefineOptions = {
 *   client: createClient({ url: 'https://www.example.com', siteaccess: 'site' }),
 *   prefix: 'shop',                                                        // shop-node, shop-richtext, shop-image
 *   resolveLink: (link) => (link.nodeId ? `/node/${link.nodeId}` : undefined),
 *   renderEmbed: (embed) => (embed.objectId ? `<exp-embed object-id="${embed.objectId}"></exp-embed>` : ''),
 *   headingOffset: 1,
 * };
 * ```
 */
export interface DefineOptions {
  /** The client of the <exp-node> elements: anonymous in the browser (an API key in a page is public). */
  client: QueryClient;
  /** The prefix of the element names (default exp: exp-node, exp-richtext, exp-image). */
  prefix?: string;
  /** The address of a link into the site in rich text (url_id, node_id, object_id). */
  resolveLink?: RenderOptions['resolveLink'];
  /**
   * The HTML of an embedded object in rich text (an image, a video); default: embeds render nothing. Inserted as it
   * is: escape what you put in it (`escapeHtml()` of `@exponentialcms/richtext`).
   */
  renderEmbed?: RenderOptions['renderEmbed'];
  /** The HTML of a custom tag in rich text (its content comes already rendered and escaped); inserted as it is. */
  renderCustom?: RenderOptions['renderCustom'];
  /** Added to every heading level of rich text (the page has its own h1); default 0. */
  headingOffset?: number;
  /** The window (default: globalThis). */
  window?: WindowLike;
  /**
   * Render `<exp-richtext shadow>` as declarative shadow DOM (a `<template shadowrootmode="open">` child) instead of
   * attaching a shadow root: for server rendering, where an attached shadow root is not serialized. A browser turns the
   * template into the element's shadow root when it parses the page, and the element keeps using that root.
   * Default false.
   */
  declarativeShadowDom?: boolean;
}

/**
 * The fields every `<exp-node>` asks for: `id name url remoteId classIdentifier`. The `fields` attribute adds more.
 *
 * @example
 * ```ts
 * import { NODE_SELECTION } from '@exponentialcms/web-components';
 *
 * NODE_SELECTION; // 'id name url remoteId classIdentifier'
 * ```
 */
export const NODE_SELECTION = 'id name url remoteId classIdentifier';

/**
 * The `detail` of an `exp-load` event: the node of the answer (`null` when there is none, or the visitor may not
 * read it) and the answer's cache tags.
 *
 * @example
 * ```ts
 * import type { ExpLoadDetail } from '@exponentialcms/web-components';
 *
 * document.addEventListener('exp-load', (event) => {
 *   const { node, cacheTags } = (event as CustomEvent<ExpLoadDetail>).detail;
 *   console.log(node?.['name'], cacheTags);
 * });
 * ```
 */
export interface ExpLoadDetail {
  node: Record<string, unknown> | null;
  cacheTags: string[];
  /** True when the element took over content rendered on the server instead of asking the site again. */
  hydrated?: boolean;
}

/**
 * The `detail` of an `exp-error` event: the error of the request (usually an `ExponentialError`, or a `TypeError`
 * for invalid attributes or `fields`) of an `<exp-node>`, or the `XmlParseError` of malformed rich text of an
 * `<exp-richtext>`.
 *
 * @example
 * ```ts
 * import { ExponentialError } from '@exponentialcms/client';
 * import type { ExpErrorDetail } from '@exponentialcms/web-components';
 *
 * document.addEventListener('exp-error', (event) => {
 *   const { error } = (event as CustomEvent<ExpErrorDetail>).detail;
 *   console.warn(error instanceof ExponentialError ? `${error.kind} ${error.requestId ?? ''}` : String(error));
 * });
 * ```
 */
export interface ExpErrorDetail {
  error: unknown;
}

/**
 * An `<exp-node>` element: `node` and `cacheTags` of the latest answer, and `reload()`.
 *
 * @example
 * ```ts
 * import type { ExpNodeElement } from '@exponentialcms/web-components';
 *
 * const element = document.querySelector('exp-node') as ExpNodeElement | null;
 * element?.reload();
 * console.log(element?.node?.['name'], element?.cacheTags);
 * ```
 */
export interface ExpNodeElement extends HTMLElement {
  /** The node of the latest answer (null: there is none). */
  readonly node: Record<string, unknown> | null;
  /** The purge tags of the latest answer. */
  readonly cacheTags: string[];
  /** Loads the node again. */
  reload(): void;
}

/**
 * An `<exp-richtext>` element: set `xml` (the stored rich text) or `document` (a parsed tree) and it renders the
 * safe HTML of `toHtml()`.
 *
 * @example
 * ```ts
 * import type { ExpRichTextElement } from '@exponentialcms/web-components';
 *
 * const element = document.querySelector('exp-richtext') as ExpRichTextElement | null;
 * if (element) element.xml = '<section><paragraph>Hello <strong>world</strong></paragraph></section>';
 * ```
 */
export interface ExpRichTextElement extends HTMLElement {
  xml: string | null;
  document: RichTextDocument | null;
}

/**
 * An `<exp-image>` element: set `image` (an `Image` value with `variations`) and it renders an `<img>` of its
 * `alias` attribute.
 *
 * @example
 * ```ts
 * import type { ExpImageElement } from '@exponentialcms/web-components';
 *
 * const element = document.querySelector('exp-image') as ExpImageElement | null;
 * if (element) {
 *   element.image = { alt: 'Harbour', variations: [{ alias: 'i480', url: '/img/harbour-480.jpg', width: 480, height: 320 }] };
 * }
 * ```
 */
export interface ExpImageElement extends HTMLElement {
  image: ImageValueLike | null;
}

const PREFIX = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

/** The comments around the copy an `<exp-node>` rendered, so a browser can find a server's copy and take it over. */
const RENDERED_START = 'exp-rendered';
const RENDERED_END = '/exp-rendered';

/** The attributes an `<exp-node>` writes after a load, for the browser to take the server's result over. */
const HYDRATION_KEY = 'data-exp-key';
const HYDRATION_NODE = 'data-exp-node';
const HYDRATION_TAGS = 'data-exp-cache-tags';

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
 * Registers `<exp-node>`, `<exp-richtext>` and `<exp-image>` (or with another prefix) and returns their names.
 * Calling it again is a no-op: the elements of the first call stay, with their client. A name taken by another
 * element class throws, and then nothing is defined. Importing the module touches no DOM; only this call does.
 *
 * @param options - See {@link DefineOptions}.
 * @returns The element names: `{ node, richtext, image }`.
 * @throws TypeError for an invalid prefix, or when the window has no custom elements.
 * @throws Error when a name is defined already by another element class.
 *
 * @example
 * ```ts
 * import { createClient } from '@exponentialcms/client';
 * import { defineExponentialElements } from '@exponentialcms/web-components';
 *
 * const names = defineExponentialElements({
 *   client: createClient({ url: 'https://www.example.com', siteaccess: 'site' }),
 *   resolveLink: (link) => (link.nodeId ? `/node/${link.nodeId}` : undefined),
 * });
 * // names: { node: 'exp-node', richtext: 'exp-richtext', image: 'exp-image' }
 * ```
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
  const render: RenderOptions = {};
  if (options.resolveLink) render.resolveLink = options.resolveLink;
  if (options.renderEmbed) render.renderEmbed = options.renderEmbed;
  if (options.renderCustom) render.renderCustom = options.renderCustom;
  if (options.headingOffset !== undefined) render.headingOffset = options.headingOffset;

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
    #hydrationChecked = false;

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
      // an explicit reload always asks the site, also right after a server render was taken over
      this.#hydrationChecked = true;
      this.#abort();
      this.#schedule();
    }

    /** The attributes that decide the answer, as one string: a server's result is taken over only when they match. */
    #key(): string {
      return JSON.stringify(['node-id', 'url-alias', 'remote-id', 'language', 'fields'].map((name) => this.getAttribute(name)));
    }

    /**
     * Takes over what a server rendered (the copy between the exp-rendered comments, the node and the cache tags of
     * the data-exp-* attributes) when it was rendered for the same attributes. False: load from the site.
     */
    #adopt(): boolean {
      const state = this.getAttribute('data-state');
      if ((state !== 'loaded' && state !== 'missing') || this.getAttribute(HYDRATION_KEY) !== this.#key()) return false;
      let node: Record<string, unknown> | null;
      let tags: string[];
      try {
        const parsedNode: unknown = JSON.parse(this.getAttribute(HYDRATION_NODE) ?? 'null');
        const parsedTags: unknown = JSON.parse(this.getAttribute(HYDRATION_TAGS) ?? '[]');
        if ((parsedNode !== null && (typeof parsedNode !== 'object' || Array.isArray(parsedNode))) || !Array.isArray(parsedTags)) return false;
        node = parsedNode as Record<string, unknown> | null;
        tags = parsedTags.filter((tag): tag is string => typeof tag === 'string');
      } catch {
        return false;
      }
      const children = Array.from(this.childNodes);
      const start = children.findIndex((child) => child.nodeType === 8 && child.nodeValue === RENDERED_START);
      const end = children.findIndex((child, index) => index > start && child.nodeType === 8 && child.nodeValue === RENDERED_END);
      if ((state === 'loaded') !== (start >= 0 && end > start)) return false;
      this.#rendered = start >= 0 ? children.slice(start, end + 1) : [];
      this.#node = node;
      this.#cacheTags = tags;
      this.dispatchEvent(new EventClass<ExpLoadDetail>('exp-load', { detail: { node, cacheTags: tags, hydrated: true }, bubbles: true }));
      return true;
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
      if (!this.#hydrationChecked) {
        this.#hydrationChecked = true;
        if (this.#adopt()) return;
      }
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
        this.setAttribute(HYDRATION_KEY, this.#key());
        this.setAttribute(HYDRATION_NODE, JSON.stringify(this.#node));
        this.setAttribute(HYDRATION_TAGS, JSON.stringify(this.#cacheTags));
        this.setAttribute('data-state', this.#node ? 'loaded' : 'missing');
        this.dispatchEvent(new EventClass<ExpLoadDetail>('exp-load', { detail: { node: this.#node, cacheTags: this.#cacheTags }, bubbles: true }));
      } catch (error) {
        if (id !== this.#sequence) return;
        this.#controller = null;
        // nothing of an earlier node stays on the page next to the error
        this.#node = null;
        this.#cacheTags = [];
        this.#render();
        for (const name of [HYDRATION_KEY, HYDRATION_NODE, HYDRATION_TAGS]) this.removeAttribute(name);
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
      const doc = this.ownerDocument;
      fragment.insertBefore(doc.createComment(RENDERED_START), fragment.firstChild);
      fragment.appendChild(doc.createComment(RENDERED_END));
      this.#rendered = Array.from(fragment.childNodes);
      this.appendChild(fragment);
    }
  }

  // The state of <exp-richtext> and <exp-image> lives outside the instances (not in #private fields): a setter can
  // run while an element is upgraded, before the fields of its class exist (DOM emulations re-apply properties then).
  const texts = new WeakMap<HTMLElement, { xml: string | null; document: RichTextDocument | null; root: ShadowRoot | null; set: boolean }>();
  const textOf = (element: HTMLElement) => {
    let state = texts.get(element);
    if (!state) texts.set(element, (state = { xml: null, document: null, root: null, set: false }));
    return state;
  };
  const renderText = (element: HTMLElement): void => {
    if (!element.isConnected) return;
    const state = textOf(element);
    // nothing given yet (no xml or document property, no xml attribute): leave what is there, such as a server's
    // rendering, until the page sets the content
    if (!state.set && !element.hasAttribute('xml')) return;
    let html: string;
    let failed = false;
    try {
      // toHtml() escapes every text and attribute and keeps safe links only: its output is safe as HTML
      html = toHtml(state.document ?? parseRichText(state.xml ?? element.getAttribute('xml')), render);
    } catch (error) {
      // malformed XML: nothing of the old content stays next to the error, and the page hears of it
      html = '';
      failed = true;
      element.setAttribute('data-state', 'error');
      element.dispatchEvent(new EventClass<ExpErrorDetail>('exp-error', { detail: { error }, bubbles: true, composed: true }));
    }
    if (!failed) element.removeAttribute('data-state');
    if (element.hasAttribute('shadow') && options.declarativeShadowDom) {
      // server rendering: a template the browser's parser turns into the shadow root
      const template = element.ownerDocument.createElement('template');
      template.setAttribute('shadowrootmode', 'open');
      template.innerHTML = html;
      element.innerHTML = '';
      element.appendChild(template);
      return;
    }
    // once there is a shadow root, it stays the place of the content; a declarative one of the server is used as it is
    if (!state.root && element.hasAttribute('shadow')) {
      state.root = element.shadowRoot ?? element.attachShadow({ mode: 'open' });
      element.innerHTML = '';
    }
    const target: Element | ShadowRoot = state.root ?? element;
    target.innerHTML = html;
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
      state.set = true;
      renderText(this);
    }

    get document(): RichTextDocument | null {
      return textOf(this).document;
    }

    set document(value: RichTextDocument | null) {
      const state = textOf(this);
      state.document = value;
      state.set = true;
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
