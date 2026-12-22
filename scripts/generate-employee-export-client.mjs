import { generate } from '@graphql-codegen/cli';
import { preset } from '@graphql-codegen/client-preset';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argument = process.argv.indexOf('--schema-path');
if (argument !== -1 && !process.argv[argument + 1])
  throw new Error('--schema-path needs an Employee SDL file');
const schema =
  argument === -1
    ? [
        'scalar DateTime\ntype Query { _employeeExportSchema: Boolean }',
        resolve(root, 'src/api/schema-extensions/employee-export.graphql'),
      ]
    : readFileSync(resolve(process.argv[argument + 1]), 'utf8');
await generate(
  {
    schema,
    documents: resolve(root, 'src/api/documents/employeeExport.graphql'),
    generates: {
      [resolve(root, 'src/api/employee-export') + '/']: {
        preset,
        presetConfig: { fragmentMasking: false, gqlTagName: 'employeeExportGraphql' },
        config: { onlyOperationTypes: true, useTypeImports: true, scalars: { DateTime: 'string' } },
      },
    },
  },
  true
);
