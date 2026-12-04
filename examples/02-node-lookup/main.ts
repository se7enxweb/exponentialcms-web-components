// Finding a node: node-id, url-alias, remote-id, language, fields; one request for several attribute changes; reload().
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { defineExponentialElements, NODE_SELECTION, type ExpNodeElement } from '@exponentialcms/web-components';
import { answerNode } from '../_mock/content.js';
import { makeDom, settle } from '../_mock/dom.js';
import { mockSite, show } from '../_mock/site.js';

const site = mockSite({ operations: { ExponentialNode: answerNode } });
const { window, document } = makeDom();
defineExponentialElements({ client: createClient({ url: 'https://www.example.com', fetch: site.fetch }), window });

function node(attributes: Record<string, string>): ExpNodeElement {
  const element = document.createElement('exp-node') as ExpNodeElement;
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  element.innerHTML = '<template><b data-exp-field="name"></b></template>';
  document.body.appendChild(element);
  return element;
}

// by id, by remote id, and the root by url-alias=""
const byId = node({ 'node-id': '868' });
const byRemote = node({ 'remote-id': 'about-page' });
const root = node({ 'url-alias': '' });
// another translation, and more fields (checked before they are sent)
const german = node({ 'node-id': '868', language: 'ger-DE', fields: '... on ng_article { intro { xml } }' });
await settle();
assert.equal(byId.node?.['name'], 'Ten minutes of mobility');
assert.equal(byRemote.node?.['name'], 'About us');
assert.equal(root.node?.['id'], 2);
assert.equal(german.node?.['name'], 'Zehn Minuten Mobilität');
show(german.querySelector('b')?.textContent);

// every request asks for NODE_SELECTION, plus `fields`
const last = site.requests.at(-1);
assert.ok(last?.query?.includes(NODE_SELECTION));
assert.ok(last?.query?.includes('... on ng_article { intro { xml } }'));

// several attributes changed in a row are one request
const before = site.requests.length;
byId.removeAttribute('node-id');
byId.setAttribute('url-alias', 'about');
byId.setAttribute('language', 'eng-GB');
await settle();
assert.equal(site.requests.length - before, 1);
assert.equal(byId.node?.['name'], 'About us');

// reload() asks again
byId.reload();
await settle();
assert.equal(site.requests.length - before, 2);
