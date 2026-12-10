// Generate only department documents. --schema-path verifies against a local Employee export.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { generate } from '@graphql-codegen/cli';
import { preset } from '@graphql-codegen/client-preset';
import { buildSchema, Kind, parse, print, validate } from 'graphql';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argument = process.argv.indexOf('--schema-path');
if (argument !== -1 && !process.argv[argument + 1])
  throw new Error('--schema-path needs an Employee SDL file');
const contract = parse(
  readFileSync(resolve(root, 'src/api/schema-extensions/departments.graphql'), 'utf8')
);
// Shared types match the existing Employee DTO and common pagination contract.
const shared = `
type Department { id: ID!, tenantId: ID!, name: String!, code: String!, parentDepartmentId: ID }
input PageInput { page: Int! = 1, perPage: Int! = 25 }
type PageInfo { totalCount: Int!, totalPages: Int!, currentPage: Int!, perPage: Int!, hasNextPage: Boolean!, hasPrevPage: Boolean! }
`;
const local =
  shared +
  print({
    ...contract,
    definitions: contract.definitions.map((definition) => {
      if (definition.kind === Kind.OBJECT_TYPE_EXTENSION)
        return { ...definition, kind: Kind.OBJECT_TYPE_DEFINITION };
      return definition;
    }),
  });
const text = argument === -1 ? local : readFileSync(resolve(process.argv[argument + 1]), 'utf8');
const schema = buildSchema(text);
const source = resolve(root, 'src/api/documents/departments.graphql');
const errors = validate(schema, parse(readFileSync(source, 'utf8')));
if (errors.length) throw new Error(errors.map((error) => error.message).join('\n'));
await generate(
  {
    schema: text,
    documents: source,
    generates: {
      [resolve(root, 'src/api/departments') + '/']: {
        preset,
        presetConfig: { fragmentMasking: false, gqlTagName: 'departmentsGraphql' },
        config: { onlyOperationTypes: true, useTypeImports: true, scalars: { ID: 'string' } },
      },
    },
  },
  true
);
