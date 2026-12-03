import * as HelmetModule from 'react-helmet-async'

// The package exposes ESM to Vite, while tsx can wrap it as CommonJS during
// homepage prerendering. Resolve both module shapes without changing the API.
const helmet = ('Helmet' in HelmetModule ? HelmetModule : Reflect.get(HelmetModule, 'default')) as typeof HelmetModule

export const { Helmet, HelmetProvider } = helmet
