// data-state, exp-load and exp-error, cacheTags, and what an error does to the rendered template.
import assert from 'node:assert/strict';
import { createClient, ExponentialGraphQLError } from '@exponentialcms/client';
import { defineExponentialElements, type ExpErrorDetail, type ExpLoadDetail, type ExpNodeElement } from '@exponentialcms/web-components';
import { answerNode } from '../_mock/content.js';
import { makeDom, settle } from '../_mock/dom.js';
import { mockSite, show } from '../_mock/site.js';

let failNext = false;
const site = mockSite({
  operations: {
    ExponentialNode: (request) =>
      failNext ? { errors: [{ message: 'Not allowed', extensions: { code: 'FORBIDDEN' } }] } : answerNode(request),
  },
});
const { window, document } = makeDom();
defineExponentialElements({ client: createClient({ url: 'https://www.example.com', fetch: site.fetch, retry: false }), window });

const loads: ExpLoadDetail[] = [];
const errors: ExpErrorDetail[] = [];
// both events bubble: one listener on the body sees every element
document.body.addEventListener('exp-load', (e) => loads.push((e as CustomEvent<ExpLoadDetail>).detail));
document.body.addEventListener('exp-error', (e) => errors.push((e as CustomEvent<ExpErrorDetail>).detail));

const element = document.createElement('exp-node') as ExpNodeElement;
element.setAttribute('url-alias', 'about');
element.innerHTML = '<template><h2 data-exp-field="name"></h2></template>';
document.body.appendChild(element);
assert.equal(element.getAttribute('data-state'), null); // the request starts in a microtask
await settle();
assert.equal(element.getAttribute('data-state'), 'loaded');
assert.deepEqual(element.cacheTags, ['ez-all', 'l60']);
assert.deepEqual(loads.at(-1)?.cacheTags, ['ez-all', 'l60']);

// a node that is not there (or that the visitor may not read): missing, node null, the template removed
element.setAttribute('url-alias', 'no/such/page');
await settle();
assert.equal(element.getAttribute('data-state'), 'missing');
assert.equal(element.node, null);
assert.equal(element.querySelector('h2'), null);

// a failure: error state, exp-error with the client's error, nothing of the earlier node stays
element.setAttribute('url-alias', 'about');
await settle();
assert.equal(element.querySelector('h2')?.textContent, 'About us');
failNext = true;
element.reload();
await settle();
assert.equal(element.getAttribute('data-state'), 'error');
assert.ok(errors.at(-1)?.error instanceof ExponentialGraphQLError);
assert.equal(element.querySelector('h2'), null);
assert.deepEqual(element.cacheTags, []);

// invalid attributes are errors too (a TypeError), and nothing is sent
failNext = false;
const sent = site.requests.length;
const both = document.createElement('exp-node');
both.setAttribute('node-id', '2');
both.setAttribute('url-alias', 'about');
document.body.appendChild(both);
const huge = document.createElement('exp-node');
huge.setAttribute('node-id', '99999999999');
document.body.appendChild(huge);
await settle();
assert.equal(both.getAttribute('data-state'), 'error');
assert.equal(huge.getAttribute('data-state'), 'error');
assert.ok(errors.slice(-2).every((e) => e.error instanceof TypeError));
assert.equal(site.requests.length, sent);
show(errors.slice(-2).map((e) => String(e.error)));
