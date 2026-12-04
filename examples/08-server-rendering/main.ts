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
// the template stays in the page next to the filled copy: a browser that defines the elements again appends a second
// copy (it does not know the server's), so send server-rendered <exp-node> content only to pages that do not define
// the elements again, or drop the server's copy before they do (docs/rendering-ssr-ssg-edge.md)
assert.match(html, /<template>/);
assert.equal(html.match(/Ten minutes of mobility<\/h1>/g)?.length, 1);
