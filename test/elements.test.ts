import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseHTML } from 'linkedom';
import type { ClientResult, RequestOptions } from '@exponentialcms/client';
import { defineExponentialElements, fillFields, valueAt, type ExpImageElement, type ExpNodeElement, type ExpRichTextElement, type QueryClient, type WindowLike } from '../src/index.js';

interface Call {
  document: string;
  variables: Record<string, unknown> | undefined;
  signal: AbortSignal | undefined;
  resolve: (data: unknown, tags?: string[]) => void;
  reject: (error: unknown) => void;
}

function manualClient() {
  const calls: Call[] = [];
  const client = {
    execute: <TData>(document: string, variables?: Record<string, unknown>, options?: RequestOptions) =>
      new Promise<ClientResult<TData>>((resolve, reject) => {
        calls.push({
          document,
          variables,
          signal: options?.signal,
          resolve: (data, tags = ['ez-all']) => resolve({ data: data as TData, cacheTags: tags } as ClientResult<TData>),
          reject,
        });
      }),
  } as QueryClient;
  return { client, calls };
}

function dom() {
  const { window, document } = parseHTML('<!doctype html><html><body></body></html>');
  return { window: window as unknown as WindowLike & Window, document: document as unknown as Document };
}

const tick = () => new Promise((resolve) => setImmediate(resolve));

test('fillFields sets text only, from own properties by dot paths', () => {
  const { document } = dom();
  const div = document.createElement('div');
  div.innerHTML = '<h2 data-exp-field="name">old</h2><p data-exp-field="owner.name"></p><i data-exp-field="list"></i><b data-exp-field="constructor"></b><s data-exp-field="n"></s>';
  fillFields(div, { name: '<img src=x onerror=alert(1)>', owner: { name: 'Ann' }, list: [1], n: 3 });
  assert.equal(div.querySelector('h2')?.textContent, '<img src=x onerror=alert(1)>');
  assert.equal(div.querySelector('img'), null, 'markup in a value stays text');
  assert.equal(div.querySelector('p')?.textContent, 'Ann');
  assert.equal(div.querySelector('i')?.textContent, '', 'an object is not text');
  assert.equal(div.querySelector('b')?.textContent, '', 'inherited properties are not read');
  assert.equal(div.querySelector('s')?.textContent, '3');
  assert.equal(valueAt({ a: { b: 1 } }, 'a..b'), undefined);
});

test('<exp-node> loads by url-alias, fills its template and reports exp-load', async () => {
  const { window, document } = dom();
  const { client, calls } = manualClient();
  const names = defineExponentialElements({ client, window });
  assert.deepEqual(names, { node: 'exp-node', richtext: 'exp-richtext', image: 'exp-image' });
  const el = document.createElement('exp-node') as ExpNodeElement;
  el.setAttribute('url-alias', 'about');
  el.setAttribute('language', 'eng-GB');
  el.setAttribute('fields', 'owner { name }');
  el.innerHTML = '<template><h2 data-exp-field="name"></h2><p data-exp-field="owner.name"></p></template>';
  const loads: unknown[] = [];
  el.addEventListener('exp-load', (e) => loads.push((e as CustomEvent).detail));
  document.body.appendChild(el);
  await tick();
  assert.equal(calls.length, 1, 'the attributes set before connecting are one request');
  assert.match(calls[0]?.document ?? '', /node\(urlAlias: \$nodeUrlAlias, language: \$nodeLanguage\) \{ id name url remoteId classIdentifier owner \{ name \} \}/);
  assert.deepEqual(calls[0]?.variables, { nodeUrlAlias: 'about', nodeLanguage: 'eng-GB' });
  assert.equal(el.getAttribute('data-state'), 'loading');
  calls[0]?.resolve({ node: { id: 5, name: 'About <b>us</b>', owner: { name: 'Ann' } } }, ['ez-all', 'c5']);
  await tick();
  assert.equal(el.querySelector('h2')?.textContent, 'About <b>us</b>');
  assert.equal(el.querySelector('b'), null);
  assert.equal(el.querySelector('p')?.textContent, 'Ann');
  assert.equal(el.getAttribute('data-state'), 'loaded');
  assert.deepEqual(loads, [{ node: { id: 5, name: 'About <b>us</b>', owner: { name: 'Ann' } }, cacheTags: ['ez-all', 'c5'] }]);
  assert.deepEqual(el.cacheTags, ['ez-all', 'c5']);

  el.reload();
  await tick();
  calls[1]?.resolve({ node: { id: 5, name: 'Again' } });
  await tick();
  assert.equal(el.querySelectorAll('h2').length, 1, 'the earlier rendering is replaced');
  assert.equal(el.querySelector('h2')?.textContent, 'Again');
});

test('<exp-node> aborts on attribute change and on disconnect, and ignores late answers', async () => {
  const { window, document } = dom();
  const { client, calls } = manualClient();
  defineExponentialElements({ client, window });
  const el = document.createElement('exp-node') as ExpNodeElement;
  el.setAttribute('node-id', '2');
  el.innerHTML = '<template><span data-exp-field="name"></span></template>';
  document.body.appendChild(el);
  await tick();
  assert.deepEqual(calls[0]?.variables, { nodeId: 2 });
  el.setAttribute('node-id', '3');
  assert.equal(calls[0]?.signal?.aborted, true, 'a new attribute aborts the request on its way');
  await tick();
  assert.deepEqual(calls[1]?.variables, { nodeId: 3 });
  calls[0]?.resolve({ node: { name: 'two' } });
  await tick();
  assert.equal(el.querySelector('span'), null, 'the stale answer renders nothing');
  el.remove();
  assert.equal(calls[1]?.signal?.aborted, true, 'leaving the page aborts');
  calls[1]?.resolve({ node: { name: 'three' } });
  await tick();
  assert.equal(el.querySelector('span'), null);
});

test('<exp-node> reports bad attributes and failures as exp-error', async () => {
  const { window, document } = dom();
  const { client, calls } = manualClient();
  defineExponentialElements({ client, window });
  const errors: string[] = [];
  const make = (attrs: Record<string, string>) => {
    const el = document.createElement('exp-node');
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    el.addEventListener('exp-error', (e) => errors.push(String((e as CustomEvent<{ error: unknown }>).detail.error)));
    document.body.appendChild(el);
    return el;
  };
  make({});
  make({ 'node-id': '2', 'url-alias': 'x' });
  make({ 'node-id': '2; drop' });
  make({ 'node-id': '2', fields: 'name } } mutation { x' });
  make({ 'node-id': '2', fields: 'name # comment' });
  await tick();
  assert.equal(calls.length, 0, 'nothing is sent for bad attributes');
  assert.equal(errors.length, 5);
  assert.match(errors[0] ?? '', /exactly one of/);
  assert.match(errors[2] ?? '', /node-id is a number/);
  assert.match(errors[3] ?? '', /unbalanced braces/);
  const failing = make({ 'remote-id': 'abc' });
  await tick();
  assert.deepEqual(calls[0]?.variables, { nodeRemoteId: 'abc' });
  calls[0]?.reject(new Error('network down'));
  await tick();
  assert.match(errors[5] ?? '', /network down/);
  assert.equal(failing.getAttribute('data-state'), 'error');
  const missing = make({ 'url-alias': '' });
  await tick();
  calls[1]?.resolve({ node: null });
  await tick();
  assert.equal(missing.getAttribute('data-state'), 'missing');
});

test('<exp-richtext> renders escaped HTML from a property or an attribute', async () => {
  const { window, document } = dom();
  defineExponentialElements({ client: manualClient().client, window, resolveLink: (l) => (l.nodeId ? `/node/${l.nodeId}` : undefined) });
  const el = document.createElement('exp-richtext') as ExpRichTextElement;
  document.body.appendChild(el);
  el.xml = '<section><paragraph>a &lt;script&gt;x&lt;/script&gt; <link href="javascript:alert(1)">bad</link> <link node_id="7">in</link></paragraph></section>';
  assert.equal(el.querySelector('script'), null);
  assert.doesNotMatch(el.innerHTML, /javascript:/);
  assert.equal(el.querySelector('a')?.getAttribute('href'), '/node/7');
  assert.match(el.textContent ?? '', /<script>x<\/script>/);
  el.document = { type: 'document', children: [{ type: 'heading', level: 2, children: [{ type: 'text', value: 'T' }] }] };
  assert.equal(el.innerHTML, '<h2>T</h2>');
  const fromAttribute = document.createElement('exp-richtext');
  fromAttribute.setAttribute('xml', '<section><paragraph>attr</paragraph></section>');
  document.body.appendChild(fromAttribute);
  assert.equal(fromAttribute.innerHTML, '<p>attr</p>');
  const shadowed = document.createElement('exp-richtext') as ExpRichTextElement;
  shadowed.setAttribute('shadow', '');
  document.body.appendChild(shadowed);
  shadowed.xml = '<section><paragraph>inside</paragraph></section>';
  assert.equal(shadowed.shadowRoot?.innerHTML, '<p>inside</p>');
  assert.equal(shadowed.innerHTML, '', 'the light DOM stays empty');
});

test('<exp-image> renders a safe <img>, nothing for an unsafe alias', () => {
  const { window, document } = dom();
  defineExponentialElements({ client: manualClient().client, window });
  const el = document.createElement('exp-image') as ExpImageElement;
  el.setAttribute('alias', 'large');
  el.setAttribute('srcset-aliases', 'small, large evil');
  el.setAttribute('sizes', '100vw');
  document.body.appendChild(el);
  el.image = {
    alt: 'A cat',
    variations: [
      { alias: 'small', url: '/var/small.jpg', width: 480, height: 320 },
      { alias: 'large', url: 'https://cdn.example.com/large.jpg', width: 1200, height: 800 },
      { alias: 'evil', url: 'javascript:alert(1)', width: 1, height: 1 },
    ],
  };
  const img = el.querySelector('img');
  assert.equal(img?.getAttribute('src'), 'https://cdn.example.com/large.jpg');
  assert.equal(img?.getAttribute('alt'), 'A cat');
  assert.equal(img?.getAttribute('width'), '1200');
  assert.equal(img?.getAttribute('srcset'), '/var/small.jpg 480w, https://cdn.example.com/large.jpg 1200w');
  assert.equal(img?.getAttribute('sizes'), '100vw');
  assert.equal(img?.getAttribute('loading'), 'lazy');
  el.setAttribute('alias', 'evil');
  assert.equal(el.querySelector('img'), null);
  el.setAttribute('alias', 'small');
  assert.equal(el.querySelectorAll('img').length, 1);
});

test('defining twice is harmless; a bad prefix is refused; a prefix renames the elements', () => {
  const { window } = dom();
  const { client } = manualClient();
  defineExponentialElements({ client, window });
  assert.doesNotThrow(() => defineExponentialElements({ client, window }));
  assert.throws(() => defineExponentialElements({ client, window, prefix: 'Bad prefix' }), /prefix/);
  assert.deepEqual(defineExponentialElements({ client, window, prefix: 'my-site' }), { node: 'my-site-node', richtext: 'my-site-richtext', image: 'my-site-image' });
  assert.ok(window.customElements.get('my-site-node'));
  assert.throws(() => defineExponentialElements({ client, window: {} as WindowLike }), /No custom elements/);
});

test('properties set before the elements were defined are applied on upgrade', () => {
  const { window, document } = dom();
  const text = document.createElement('exp-richtext') as ExpRichTextElement;
  const image = document.createElement('exp-image') as ExpImageElement;
  image.setAttribute('alias', 'small');
  document.body.append(text, image);
  text.xml = '<section><paragraph>early</paragraph></section>';
  image.image = { alt: 'x', variations: [{ alias: 'small', url: '/s.jpg', width: 10, height: 10 }] };
  defineExponentialElements({ client: manualClient().client, window });
  assert.equal(text.innerHTML, '<p>early</p>');
  assert.equal(text.xml, '<section><paragraph>early</paragraph></section>', 'the accessor of the class serves it now');
  assert.equal(image.querySelector('img')?.getAttribute('src'), '/s.jpg');
  const tree = document.createElement('exp-richtext') as ExpRichTextElement;
  tree.document = { type: 'document', children: [{ type: 'paragraph', children: [{ type: 'text', value: 'tree' }] }] };
  document.body.appendChild(tree);
  assert.equal(tree.innerHTML, '<p>tree</p>');
});

test('a name taken by another class is refused, and nothing is defined then', () => {
  const { window } = dom();
  window.customElements.define('exp-image', class extends window.HTMLElement {});
  assert.throws(() => defineExponentialElements({ client: manualClient().client, window }), /<exp-image> is defined already by another element class/);
  assert.equal(window.customElements.get('exp-node'), undefined);
});

test('node-id must fit a GraphQL Int', async () => {
  const { window, document } = dom();
  const { client, calls } = manualClient();
  defineExponentialElements({ client, window });
  const errors: string[] = [];
  for (const id of ['0', '2147483648', '99999999999', '2147483647']) {
    const el = document.createElement('exp-node');
    el.setAttribute('node-id', id);
    el.addEventListener('exp-error', (e) => errors.push(String((e as CustomEvent<{ error: unknown }>).detail.error)));
    document.body.appendChild(el);
  }
  await tick();
  assert.equal(errors.length, 3);
  assert.match(errors[0] ?? '', /1 to 2147483647/);
  assert.deepEqual(calls.map((c) => c.variables), [{ nodeId: 2147483647 }]);
});

test('an error clears the template rendered for an earlier node', async () => {
  const { window, document } = dom();
  const { client, calls } = manualClient();
  defineExponentialElements({ client, window });
  const el = document.createElement('exp-node') as ExpNodeElement;
  el.setAttribute('node-id', '2');
  el.innerHTML = '<template><h2 data-exp-field="name"></h2></template>';
  document.body.appendChild(el);
  await tick();
  calls[0]?.resolve({ node: { name: 'Two' } });
  await tick();
  assert.equal(el.querySelector('h2')?.textContent, 'Two');
  el.setAttribute('node-id', '3');
  await tick();
  calls[1]?.reject(new Error('down'));
  await tick();
  assert.equal(el.querySelector('h2'), null);
  assert.equal(el.node, null);
  assert.deepEqual(el.cacheTags, []);
  assert.equal(el.getAttribute('data-state'), 'error');
});

test('<exp-richtext> keeps rendering into its shadow root once it has one', () => {
  const { window, document } = dom();
  defineExponentialElements({ client: manualClient().client, window });
  const el = document.createElement('exp-richtext') as ExpRichTextElement;
  el.setAttribute('shadow', '');
  document.body.appendChild(el);
  el.xml = '<section><paragraph>one</paragraph></section>';
  el.removeAttribute('shadow');
  el.xml = '<section><paragraph>two</paragraph></section>';
  assert.equal(el.shadowRoot?.innerHTML, '<p>two</p>');
  assert.equal(el.innerHTML, '');
});

test('malformed rich text renders nothing and dispatches exp-error instead of throwing', () => {
  const { window, document } = dom();
  defineExponentialElements({ client: manualClient().client, window });
  const element = document.createElement('exp-richtext') as ExpRichTextElement;
  document.body.appendChild(element);
  const errors: unknown[] = [];
  document.addEventListener('exp-error', (event) => errors.push((event as CustomEvent<{ error: unknown }>).detail.error));
  element.xml = '<section><paragraph>Good</paragraph></section>';
  assert.match(element.innerHTML, /Good/);
  assert.doesNotThrow(() => {
    element.xml = '<section><paragraph>broken';
  });
  assert.equal(element.innerHTML, '');
  assert.equal(element.getAttribute('data-state'), 'error');
  assert.equal(errors.length, 1);
  assert.equal((errors[0] as Error).name, 'XmlParseError');
  element.xml = '<section><paragraph>Fixed</paragraph></section>';
  assert.match(element.innerHTML, /Fixed/);
  assert.equal(element.hasAttribute('data-state'), false);
});

test('a server-rendered <exp-node> is taken over in the browser without a request or a second copy', async () => {
  // the server
  const server = dom();
  const { client, calls } = manualClient();
  defineExponentialElements({ client, window: server.window });
  server.document.body.innerHTML = '<exp-node node-id="58"><template><h1 data-exp-field="name"></h1></template></exp-node>';
  await tick();
  calls[0]?.resolve({ node: { id: 58, name: 'About us' } }, ['ez-all', 'c58']);
  await tick();
  const html = server.document.body.innerHTML;
  assert.equal(html.match(/About us<\/h1>/g)?.length, 1);

  // the browser: the same HTML, the elements defined again
  const browser = dom();
  const second = manualClient();
  browser.document.body.innerHTML = html;
  const loads: { hydrated?: boolean; cacheTags: string[] }[] = [];
  browser.document.addEventListener('exp-load', (event) => loads.push((event as CustomEvent).detail));
  defineExponentialElements({ client: second.client, window: browser.window });
  await tick();
  const element = browser.document.querySelector('exp-node') as ExpNodeElement;
  assert.equal(second.calls.length, 0, 'no request');
  assert.equal(browser.document.body.innerHTML.match(/About us<\/h1>/g)?.length, 1, 'one copy');
  assert.equal(element.node?.['name'], 'About us');
  assert.deepEqual(element.cacheTags, ['ez-all', 'c58']);
  assert.equal(loads[0]?.hydrated, true);

  // a change of the attributes loads again and replaces the server's copy
  element.setAttribute('node-id', '60');
  await tick();
  assert.equal(second.calls.length, 1);
  second.calls[0]?.resolve({ node: { id: 60, name: 'Contact' } });
  await tick();
  assert.equal(browser.document.body.innerHTML.includes('About us'), false);
  assert.equal(browser.document.body.innerHTML.match(/Contact<\/h1>/g)?.length, 1);
});

test('a server copy rendered for other attributes is not taken over', async () => {
  const browser = dom();
  const { client, calls } = manualClient();
  browser.document.body.innerHTML =
    '<exp-node node-id="60" data-state="loaded" data-exp-key=\'["58",null,null,null,null]\' data-exp-node=\'{"id":58,"name":"About us"}\' data-exp-cache-tags="[]"><template><h1 data-exp-field="name"></h1></template><!--exp-rendered--><h1 data-exp-field="name">About us</h1><!--/exp-rendered--></exp-node>';
  defineExponentialElements({ client, window: browser.window });
  await tick();
  assert.equal(calls.length, 1);
});

test('declarativeShadowDom renders <exp-richtext shadow> as a shadowrootmode template, and the element keeps an existing shadow root', () => {
  const server = dom();
  defineExponentialElements({ client: manualClient().client, window: server.window, declarativeShadowDom: true });
  const element = server.document.createElement('exp-richtext') as ExpRichTextElement;
  element.setAttribute('shadow', '');
  server.document.body.appendChild(element);
  element.xml = '<section><paragraph>Shadowed</paragraph></section>';
  assert.match(server.document.body.innerHTML, /<template shadowrootmode="open"><p>Shadowed<\/p><\/template>/);

  // a browser that parsed the template has a shadow root already: the element renders into it
  const browser = dom();
  defineExponentialElements({ client: manualClient().client, window: browser.window });
  const host = browser.document.createElement('exp-richtext') as ExpRichTextElement;
  host.setAttribute('shadow', '');
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = '<p>Shadowed</p>';
  browser.document.body.appendChild(host);
  assert.equal(host.shadowRoot, root, 'the existing root is kept');
  assert.equal(root.innerHTML, '<p>Shadowed</p>', 'nothing set yet: the server content stays');
  host.xml = '<section><paragraph>Updated</paragraph></section>';
  assert.equal(root.innerHTML, '<p>Updated</p>');
});

test('<exp-richtext> renders embeds, custom tags and heading levels through the options of defineExponentialElements', () => {
  const { window, document } = dom();
  defineExponentialElements({
    client: manualClient().client,
    window,
    prefix: 'emb',
    renderEmbed: (e, inline) => `<figure data-id="${String(e.objectId)}" data-inline="${String(inline)}"></figure>`,
    renderCustom: (name, _attributes, children) => `<aside data-tag="${name}">${children}</aside>`,
    headingOffset: 1,
  });
  const el = document.createElement('emb-richtext') as ExpRichTextElement;
  document.body.appendChild(el);
  el.xml = '<section><section><header>T</header><paragraph><embed object_id="5" /></paragraph><paragraph><custom name="factbox">f &lt;b&gt;</custom></paragraph></section></section>';
  assert.equal(el.querySelector('h2')?.textContent, 'T');
  assert.equal(el.querySelector('figure')?.getAttribute('data-id'), '5');
  assert.equal(el.querySelector('aside[data-tag="factbox"]')?.textContent, 'f <b>');
  assert.equal(el.querySelector('b'), null, 'the content of a custom tag stays escaped');
});
