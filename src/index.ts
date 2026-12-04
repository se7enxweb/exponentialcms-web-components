/**
 * @exponentialcms/web-components: framework-free custom elements for Exponential.
 *
 *   defineExponentialElements({ client: createClient({ url: 'https://www.example.com' }) });
 *   <exp-node url-alias="about"><template><h1 data-exp-field="name"></h1></template></exp-node>
 */
export { defineExponentialElements, NODE_SELECTION } from './elements.js';
export type { DefineOptions, ExpErrorDetail, ExpImageElement, ExpLoadDetail, ExpNodeElement, ExpRichTextElement, QueryClient, WindowLike } from './elements.js';
export { fillFields, valueAt } from './fields.js';
