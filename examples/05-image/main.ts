// <exp-image>: an image alias with a srcset, sizes, alt fallback and loading; unsafe addresses render nothing.
import assert from 'node:assert/strict';
import { createClient, type ImageValueLike } from '@exponentialcms/client';
import { defineExponentialElements, type ExpImageElement } from '@exponentialcms/web-components';
import { makeDom } from '../_mock/dom.js';
import { mockSite, show } from '../_mock/site.js';

const { window, document } = makeDom();
defineExponentialElements({ client: createClient({ url: 'https://www.example.com', fetch: mockSite().fetch }), window });

// image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } }
const harbour: ImageValueLike = {
  alt: 'The harbour at dawn',
  variations: [
    { alias: 'i480', url: 'https://cms.example.com/var/site/storage/images/harbour-480.jpg', width: 480, height: 320 },
    { alias: 'i1200', url: 'https://cms.example.com/var/site/storage/images/harbour-1200.jpg', width: 1200, height: 800 },
  ],
};

document.body.innerHTML = '<exp-image alias="i1200" srcset-aliases="i480 i1200" sizes="(min-width: 800px) 50vw, 100vw"></exp-image>';
const element = document.querySelector('exp-image') as ExpImageElement;
element.image = harbour;
const img = element.querySelector('img');
show(element.innerHTML);
assert.equal(img?.getAttribute('src'), 'https://cms.example.com/var/site/storage/images/harbour-1200.jpg');
assert.equal(img?.getAttribute('alt'), 'The harbour at dawn');
assert.equal(img?.getAttribute('srcset')?.split(', ').length, 2);
assert.equal(img?.getAttribute('sizes'), '(min-width: 800px) 50vw, 100vw');
assert.equal(img?.getAttribute('loading'), 'lazy');
assert.equal(img?.getAttribute('decoding'), 'async');

// attributes re-render at once: eager loading for the image above the fold, another alias
element.setAttribute('loading', 'eager');
element.setAttribute('alias', 'i480');
assert.equal(element.querySelector('img')?.getAttribute('loading'), 'eager');
assert.equal(element.querySelector('img')?.getAttribute('width'), '480');

// the alt attribute is the fallback for an image without alternative text
element.setAttribute('alt', 'Photo');
element.image = { alt: '', variations: harbour.variations ?? [] };
assert.equal(element.querySelector('img')?.getAttribute('alt'), 'Photo');

// an alias that was not asked for, an unsafe address, no image: nothing is rendered
element.setAttribute('alias', 'huge');
assert.equal(element.querySelector('img'), null);
element.setAttribute('alias', 'x');
element.image = { variations: [{ alias: 'x', url: 'javascript:alert(1)', width: 1, height: 1 }] };
assert.equal(element.querySelector('img'), null);
element.image = null;
assert.equal(element.innerHTML, '');
