// Explicit local Notification SDL only. This script cannot fall back to a gateway.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generate } from '@graphql-codegen/cli';
import { preset } from '@graphql-codegen/client-preset';
import { buildSchema, Kind, parse, print, validate, visit } from 'graphql';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argument = process.argv.indexOf('--schema-path');
if (argument === -1 || !process.argv[argument + 1])
  throw new Error('Pass --schema-path with a local kabipay-notification export_schema SDL.');
const text = readFileSync(resolve(process.argv[argument + 1]), 'utf8');
const schema = buildSchema(text);
const source = resolve(root, 'src/api/documents/emailSettings.graphql');
const errors = validate(schema, parse(readFileSync(source, 'utf8')));
if (errors.length) throw new Error(errors.map(error => error.message).join('\n'));

const wanted = new Set(['emailSettings', 'emailSettingsTest', 'saveEmailSettings', 'sendEmailSettingsTest']);
const ast = parse(text);
const names = new Set();
const extensions = [[schema.getQueryType(), 'Query'], [schema.getMutationType(), 'Mutation']].map(([type, name]) => {
  if (!type) throw new Error('Notification SDL must include query and mutation roots.');
  const fields = Object.values(type.getFields()).filter(field => wanted.has(field.name)).map(field => field.astNode);
  if (fields.length !== 2 || fields.some(field => !field)) throw new Error('Authoritative email settings fields are missing.');
  const extension = { ...type.astNode, kind: Kind.OBJECT_TYPE_EXTENSION, name: { kind: Kind.NAME, value: name }, fields };
  visit({ kind: Kind.DOCUMENT, definitions: [extension] }, { NamedType(node) { names.add(node.name.value); } });
  return extension;
});
const definitions = [], pending = [...names], emitted = new Set(['Query', 'Mutation']);
while (pending.length) {
  const name = pending.pop();
  if (emitted.has(name)) continue;
  emitted.add(name);
  const definition = ast.definitions.find(item => item.name?.value === name);
  if (!definition || name.startsWith('_')) continue;
  definitions.push(definition);
  visit(definition, { NamedType(node) { if (!emitted.has(node.name.value)) pending.push(node.name.value); } });
}
writeFileSync(resolve(root, 'src/api/schema-extensions/notification-email.graphql'),
  '# Generated from local kabipay-notification export_schema SDL.\n' + print({ kind: Kind.DOCUMENT, definitions: [...definitions, ...extensions] }) + '\n');
await generate({
  schema: text, documents: source,
  generates: { [resolve(root, 'src/api/notification') + '/']: {
    preset, presetConfig: { fragmentMasking: false, gqlTagName: 'notificationGraphql' },
    config: { onlyOperationTypes: true, useTypeImports: true, scalars: { UUID: 'string', DateTime: 'string', NaiveDate: 'string', JSON: 'unknown' } },
  } },
}, true);
