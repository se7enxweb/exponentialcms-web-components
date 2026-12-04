/** <exp-node> against a real Exponential: EXPONENTIAL_CONTRACT_URL (a demo or test site, read only). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseHTML } from 'linkedom';
import { createClient } from '@exponentialcms/client';
import { defineExponentialElements, type ExpLoadDetail, type WindowLike } from '../src/index.js';

const url = process.env['EXPONENTIAL_CONTRACT_URL'];

test('<exp-node url-alias=""> loads the root node of the siteaccess', { skip: url ? false : 'EXPONENTIAL_CONTRACT_URL is not set' }, async () => {
  const { window, document } = parseHTML('<!doctype html><html><body></body></html>');
  defineExponentialElements({ client: createClient({ url: url ?? '' }), window: window as unknown as WindowLike });
  const el = document.createElement('exp-node');
  el.setAttribute('url-alias', '');
  el.innerHTML = '<template><h1 data-exp-field="name"></h1></template>';
  const loaded = new Promise<ExpLoadDetail>((resolve, reject) => {
    el.addEventListener('exp-load', (e: Event) => resolve((e as CustomEvent<ExpLoadDetail>).detail));
    el.addEventListener('exp-error', (e: Event) => reject((e as CustomEvent<{ error: unknown }>).detail.error));
  });
  document.body.appendChild(el);
  const detail = await loaded;
  assert.equal(typeof detail.node?.['id'], 'number');
  assert.ok(String(detail.node?.['name'] ?? '').length > 0);
  assert.equal(el.querySelector('h1')?.textContent, detail.node?.['name']);
  assert.ok(detail.cacheTags.includes('ez-all'));
});
