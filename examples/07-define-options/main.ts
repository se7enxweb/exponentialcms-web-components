// defineExponentialElements(): prefixes, a second call, name conflicts, an invalid prefix, a window without elements.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { defineExponentialElements, type WindowLike } from '@exponentialcms/web-components';
import { answerNode } from '../_mock/content.js';
import { makeDom, settle } from '../_mock/dom.js';
import { mockSite, show } from '../_mock/site.js';

const shop = mockSite({ operations: { ExponentialNode: answerNode } });
const blog = mockSite({ operations: { ExponentialNode: answerNode } });
const { window, document } = makeDom();

// two sites (or siteaccesses) on one page: one prefix each, one client each
const a = defineExponentialElements({ client: createClient({ url: 'https://shop.example.com', fetch: shop.fetch }), window, prefix: 'shop' });
const b = defineExponentialElements({ client: createClient({ url: 'https://blog.example.com', fetch: blog.fetch }), window, prefix: 'blog' });
show(a, b);
assert.deepEqual(a, { node: 'shop-node', richtext: 'shop-richtext', image: 'shop-image' });

document.body.innerHTML = '<shop-node url-alias="about"></shop-node><blog-node node-id="868"></blog-node>';
await settle();
assert.equal(shop.requests.length, 1);
assert.equal(blog.requests.length, 1);

// a second call with the same prefix is a no-op: the first client stays
const again = defineExponentialElements({ client: createClient({ url: 'https://other.example.com', fetch: blog.fetch }), window, prefix: 'shop' });
assert.deepEqual(again, a);
document.body.innerHTML = '<shop-node url-alias="about"></shop-node>';
await settle();
assert.equal(shop.requests.length, 2, 'still the shop client');

// a name another class holds: an error, and nothing of this call is defined
class Other extends window.HTMLElement {}
window.customElements.define('taken-image', Other);
assert.throws(() => defineExponentialElements({ client: createClient({ url: 'https://x.example.com' }), window, prefix: 'taken' }), /defined already/);
assert.equal(window.customElements.get('taken-node'), undefined);

// prefixes are lower-case words joined by dashes
assert.throws(() => defineExponentialElements({ client: createClient({ url: 'https://x.example.com' }), window, prefix: 'Exp' }), TypeError);
assert.throws(() => defineExponentialElements({ client: createClient({ url: 'https://x.example.com' }), window, prefix: '1exp' }), TypeError);

// a window without custom elements (a server without a DOM): a TypeError that says what to do
const bare = {} as WindowLike;
assert.throws(() => defineExponentialElements({ client: createClient({ url: 'https://x.example.com' }), window: bare }), /pass options.window/);
