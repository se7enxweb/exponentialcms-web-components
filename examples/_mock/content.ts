/** The content the examples' mock site answers with: three nodes, found by id, URL alias or remote id. */
import type { MockHandler } from './site.js';

export const nodes = [
  { id: 2, name: 'Fit & Healthy', url: '/', urlAlias: '', remoteId: 'root', classIdentifier: 'folder', owner: { name: 'Ann' } },
  { id: 60, name: 'About us', url: '/about', urlAlias: 'about', remoteId: 'about-page', classIdentifier: 'folder', owner: { name: 'Ann' } },
  {
    id: 868, name: 'Ten minutes of mobility', url: '/fitness/ten-minutes-of-mobility', urlAlias: 'fitness/ten-minutes-of-mobility',
    remoteId: 'mobility', classIdentifier: 'ng_article', owner: { name: 'Ben' },
    intro: { xml: '<section><paragraph>Move <strong>every</strong> day.</paragraph></section>' },
    translations: { 'ger-DE': 'Zehn Minuten Mobilität' },
  },
];

/** Answers the query of <exp-node> (operation ExponentialNode) from its variables, like a real site would. */
export const answerNode: MockHandler = (request) => {
  const v = request.variables ?? {};
  const values = Object.values(v);
  const node = nodes.find((n) => values.includes(n.id) || values.includes(n.urlAlias) || values.includes(n.remoteId));
  if (!node) return { data: { node: null }, cacheTags: ['ez-all'] };
  const language = values.find((x) => typeof x === 'string' && /^[a-z]{3}-[A-Z]{2}$/.test(x)) as string | undefined;
  const name = (language && (node.translations as Record<string, string> | undefined)?.[language]) ?? node.name;
  return { data: { node: { ...node, name } }, cacheTags: ['ez-all', `l${node.id}`] };
};
