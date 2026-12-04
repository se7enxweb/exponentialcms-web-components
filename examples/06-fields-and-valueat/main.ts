// fillFields() and valueAt() on their own: text only, own properties only, dot paths.
import assert from 'node:assert/strict';
import { fillFields, valueAt } from '@exponentialcms/web-components';
import { makeDom } from '../_mock/dom.js';
import { show } from '../_mock/site.js';

const { document } = makeDom();
const card = document.createElement('article');
card.innerHTML = `
  <h2 data-exp-field="name">placeholder</h2>
  <p data-exp-field="owner.name"></p>
  <span data-exp-field="published"></span>
  <i data-exp-field="tags"></i>
  <b data-exp-field="constructor"></b>
  <s data-exp-field="views"></s>
  <u data-exp-field="hidden"></u>`;

fillFields(card, {
  name: '<img src=x onerror=alert(1)>',
  owner: { name: 'Ann' },
  published: null,
  tags: ['a', 'b'],
  views: 42,
  hidden: false,
});
show(card.innerHTML);
assert.equal(card.querySelector('h2')?.textContent, '<img src=x onerror=alert(1)>');
assert.equal(card.querySelector('img'), null, 'markup in a value stays text');
assert.equal(card.querySelector('p')?.textContent, 'Ann');
assert.equal(card.querySelector('span')?.textContent, '', 'null empties the element');
assert.equal(card.querySelector('i')?.textContent, '', 'an array is not text');
assert.equal(card.querySelector('b')?.textContent, '', 'inherited properties are never read');
assert.equal(card.querySelector('s')?.textContent, '42');
assert.equal(card.querySelector('u')?.textContent, 'false');

assert.equal(valueAt({ a: { b: { c: 1 } } }, 'a.b.c'), 1);
assert.equal(valueAt({ a: 1 }, 'a.b'), undefined);
assert.equal(valueAt({ a: { b: 1 } }, 'a..b'), undefined);
assert.equal(valueAt(null, 'a'), undefined);
assert.equal(valueAt({ __proto__: { x: 1 } }, 'x'), undefined);
