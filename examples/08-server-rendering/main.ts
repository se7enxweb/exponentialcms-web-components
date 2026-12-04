// Rendering on a server: the elements run in a DOM of linkedom, and the filled HTML is sent as a string.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { defineExponentialElements, type ExpImageElement, type ExpNodeElement, type ExpRichTextElement } from '@exponentialcms/web-components';
import { answerNode, nodes } from '../_mock/content.js';
import { makeDom, settle } from '../_mock/dom.js';
import { mockSite, show } from '../_mock/site.js';

const site = mockSite({ operations: { ExponentialNode: answerNode } });

// one DOM per request: elements and their state never leak between visitors
async function renderPage(alias: string): Promise<string> {
  const { window, document } = makeDom(`<!doctype html><html><body>
    <exp-node url-alias="${alias}" fields="... on ng_article { intro { xml } }">
      <template><h1 data-exp-field="name"></h1></template>
    </exp-node>
    <exp-richtext></exp-richtext>
    <exp-image alias="i480"></exp-image>
  </body></html>`);
  defineExponentialElements({ client: createClient({ url: 'https://www.example.com', fetch: site.fetch }), window });
  await settle();
  const node = document.querySelector('exp-node') as ExpNodeElement;
  const intro = node.node?.['intro'] as { xml: string } | undefined;
  (document.querySelector('exp-richtext') as ExpRichTextElement).xml = intro?.xml ?? null;
  (document.querySelector('exp-image') as ExpImageElement).image = { alt: 'Stretch', variations: [{ alias: 'i480', url: '/img/stretch.jpg', width: 480, height: 320 }] };
  return document.toString();
}

const html = await renderPage(nodes[2]?.urlAlias ?? '');
show(html);
assert.match(html, /<h1 data-exp-field="name">Ten minutes of mobility<\/h1>/);
assert.match(html, /<p>Move <strong>every<\/strong> day.<\/p>/);
assert.match(html, /<img [^>]*src="\/img\/stretch.jpg"/);
assert.equal(html.match(/Ten minutes of mobility<\/h1>/g)?.length, 1);
// what the browser needs to take the result over: the copy between exp-rendered comments, and the data-exp-* attributes
assert.match(html, /<!--exp-rendered-->/);
assert.match(html, /data-exp-key=/);

// the browser: the same HTML, the elements defined again. <exp-node> takes the server's copy over: no request, no
// second copy, an exp-load with hydrated: true.
const requestsBefore = site.requests.length;
const browser = makeDom(html);
let hydrated: boolean | undefined;
browser.document.addEventListener('exp-load', (event) => {
  hydrated = (event as CustomEvent<{ hydrated?: boolean }>).detail.hydrated;
});
defineExponentialElements({ client: createClient({ url: 'https://www.example.com', fetch: site.fetch }), window: browser.window });
await settle();
assert.equal(site.requests.length, requestsBefore);
assert.equal(browser.document.toString().match(/Ten minutes of mobility<\/h1>/g)?.length, 1);
assert.equal(hydrated, true);
assert.equal((browser.document.querySelector('exp-node') as ExpNodeElement).node?.['name'], 'Ten minutes of mobility');

// declarative shadow DOM: with declarativeShadowDom, <exp-richtext shadow> is serialized as a shadowrootmode template
const shadowPage = makeDom('<!doctype html><html><body><exp-richtext shadow></exp-richtext></body></html>');
defineExponentialElements({ client: createClient({ url: 'https://www.example.com', fetch: site.fetch }), window: shadowPage.window, declarativeShadowDom: true });
(shadowPage.document.querySelector('exp-richtext') as ExpRichTextElement).xml = '<section><paragraph>In the shadow</paragraph></section>';
assert.match(shadowPage.document.toString(), /<template shadowrootmode="open"><p>In the shadow<\/p><\/template>/);
