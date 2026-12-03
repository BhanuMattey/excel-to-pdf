import { defineCliConfig } from 'sanity/cli'

export default defineCliConfig({
  api: { projectId: 'fieudhlv', dataset: 'production' },
  deployment: { appId: 'xzzpd1z0jmv38lwzutmuxnck' },
  typegen: {
    enabled: true,
    path: '../src/sanity/queries.ts',
    schema: 'schema.json',
    generates: '../src/sanity.types.ts',
    overloadClientMethods: true,
  },
})
