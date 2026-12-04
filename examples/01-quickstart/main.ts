// Define the elements once, put an <exp-node> with a template on the page, and read the filled result.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { defineExponentialElements, type ExpNodeElement } from '@exponentialcms/web-components';
import { answerNode } from '../_mock/content.js';
import { makeDom, settle } from '../_mock/dom.js';
import { mockSite, show } from '../_mock/site.js';

// In a browser: no `window` option, and no `fetch` option (the client talks to your site).
const site = mockSite({ operations: { ExponentialNode: answerNode } });
const { window, document } = makeDom();
defineExponentialElements({ client: createClient({ url: 'https://www.example.com', fetch: site.fetch }), window });

document.body.innerHTML = `
  <exp-node url-alias="about">
    <template><h1 data-exp-field="name"></h1><p>By <span data-exp-field="owner.name"></span></p></template>
  </exp-node>`;
await settle();

const element = document.querySelector('exp-node') as ExpNodeElement;
show(element.innerHTML);
assert.equal(element.querySelector('h1')?.textContent, 'About us');
assert.equal(element.querySelector('span')?.textContent, 'Ann');
assert.equal(element.getAttribute('data-state'), 'loaded');
assert.equal(site.requests.length, 1);
