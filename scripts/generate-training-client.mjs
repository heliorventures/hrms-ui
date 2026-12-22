// Training clients use the merged source LMS schema, without client-side extensions.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generate } from '@graphql-codegen/cli';
import { preset } from '@graphql-codegen/client-preset';
import { buildSchema, parse, validate } from 'graphql';

const root = fileURLToPath(new URL('../', import.meta.url));
const argument = process.argv.indexOf('--schema-path');
if (argument === -1 || !process.argv[argument + 1]) throw new Error('An exported LMS --schema-path is required.');
const text = readFileSync(resolve(process.argv[argument + 1]), 'utf8');
const source = resolve(root, 'src/api/documents/trainingProgrammes.graphql');
const errors = validate(buildSchema(text), parse(readFileSync(source, 'utf8')));
if (errors.length) throw new Error(errors.map(error => error.message).join('\n'));
await generate({ schema: text, documents: source, generates: {
  [`${resolve(root, 'src/api/training')}/`]: {
    preset, presetConfig: { fragmentMasking: false, gqlTagName: 'trainingGraphql' },
    config: { onlyOperationTypes: true, useTypeImports: true, scalars: { UUID: 'string', JSON: 'unknown' } },
  },
} }, true);
