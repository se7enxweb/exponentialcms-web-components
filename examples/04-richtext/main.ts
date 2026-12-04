// <exp-richtext>: from the xml attribute, the xml property or a parsed document; light DOM or shadow root; link resolving.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { parseRichText } from '@exponentialcms/richtext';
import { defineExponentialElements, type ExpRichTextElement } from '@exponentialcms/web-components';
import { makeDom } from '../_mock/dom.js';
import { mockSite, show } from '../_mock/site.js';

const { window, document } = makeDom();
defineExponentialElements({
  client: createClient({ url: 'https://www.example.com', fetch: mockSite().fetch }),
  window,
  resolveLink: (link) => (link.nodeId ? `/node/${link.nodeId}` : undefined),
});

// 1. the xml attribute (escaped by the HTML parser as any attribute)
document.body.innerHTML = `<exp-richtext xml="&lt;section&gt;&lt;paragraph&gt;Hello&lt;/paragraph&gt;&lt;/section&gt;"></exp-richtext>`;
const fromAttribute = document.querySelector('exp-richtext') as ExpRichTextElement;
assert.equal(fromAttribute.innerHTML, '<p>Hello</p>');

// 2. the xml property, usually from an exp-load event; internal links go through resolveLink
const text = document.createElement('exp-richtext') as ExpRichTextElement;
document.body.appendChild(text);
text.xml = '<section><paragraph>See <link node_id="60">about us</link> and <link href="javascript:alert(1)">this</link>.</paragraph></section>';
show(text.innerHTML);
assert.match(text.innerHTML, /<a href="\/node\/60">about us<\/a>/);
assert.doesNotMatch(text.innerHTML, /javascript:/);

// 3. a document parsed once and shared (no second parse)
const parsed = parseRichText('<section><heading>Title</heading><paragraph>Body</paragraph></section>');
const fromDocument = document.createElement('exp-richtext') as ExpRichTextElement;
document.body.appendChild(fromDocument);
fromDocument.document = parsed;
assert.equal(fromDocument.document, parsed);
assert.match(fromDocument.innerHTML, /<p>Body<\/p>/);

// 4. a shadow root: page styles do not reach the text
const shadowed = document.createElement('exp-richtext') as ExpRichTextElement;
shadowed.setAttribute('shadow', '');
document.body.appendChild(shadowed);
shadowed.xml = '<section><paragraph>inside</paragraph></section>';
assert.equal(shadowed.shadowRoot?.innerHTML, '<p>inside</p>');
assert.equal(shadowed.innerHTML, '');

// 5. a property set before the element was upgraded is picked up (lazy properties)
const { window: w2, document: d2 } = makeDom();
const early = d2.createElement('exp-richtext') as ExpRichTextElement;
d2.body.appendChild(early);
early.xml = '<section><paragraph>early</paragraph></section>';
defineExponentialElements({ client: createClient({ url: 'https://www.example.com', fetch: mockSite().fetch }), window: w2 });
assert.equal(early.innerHTML, '<p>early</p>');

// 6. malformed XML: nothing is rendered, data-state="error", and an exp-error event carries the XmlParseError
const broken = document.createElement('exp-richtext') as ExpRichTextElement;
document.body.appendChild(broken);
let reported: unknown;
broken.addEventListener('exp-error', (event) => {
  reported = (event as CustomEvent<{ error: unknown }>).detail.error;
});
broken.xml = '<section><paragraph>not closed';
assert.equal(broken.innerHTML, '');
assert.equal(broken.getAttribute('data-state'), 'error');
assert.equal((reported as Error | undefined)?.name, 'XmlParseError');
