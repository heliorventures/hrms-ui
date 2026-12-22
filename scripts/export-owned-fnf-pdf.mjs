import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createServer } from 'vite';

// Consume the immutable export written only after the actual owned native case passes.
const workspace = await realpath(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
);
assert.equal(process.argv.length, 3, 'provide the actual issued-fnf JSON artifact');
const input = await realpath(process.argv[2]);
const artifactBytes = await readFile(input);
const artifact = JSON.parse(artifactBytes.toString('utf8'));
assert.equal(artifact.kind, 'owned-issued-fnf-artifact-v1');
const receiptPath = await realpath(artifact.sourceServiceReceipt);
assert.equal(path.dirname(input), path.dirname(receiptPath));
const receiptBytes = await readFile(receiptPath);
assert.equal(
  createHash('sha256').update(receiptBytes).digest('hex'),
  artifact.sourceServiceReceiptSha256
);
const receipt = JSON.parse(receiptBytes.toString('utf8'));
assert.equal(receipt.kind, 'owned-financial-command-fixture-v1');
assert.equal(receipt.schema, artifact.schema);
assert.equal(receipt.tenant, artifact.tenant);
assert.equal(receipt.migrationReceiptSha256, artifact.migrationReceiptSha256);
const manifestPath = await realpath(receipt.sourceManifest);
const manifest = JSON.parse((await readFile(manifestPath, 'utf8')).replace(/^\uFEFF/, ''));
assert.equal(manifest.kind, 'owned-local-controls-fixture-v1');
assert.equal(manifest.host, '127.0.0.1');
assert.equal(manifest.user, 'controls_fixture');
assert.equal(receipt.database, manifest.databases.payroll);
const fixtureRoot = await realpath(manifest.root);
assert.equal(path.dirname(fixtureRoot), await realpath(path.join(workspace, '.codex-tmp')));
assert.equal(path.dirname(path.dirname(receiptPath)), fixtureRoot);
assert.match(path.basename(path.dirname(receiptPath)), /^financial-fullchain-[a-f0-9]{32}$/);
const { statement, cash } = artifact;
assert.equal(statement.finalized, true);
assert.equal(statement.employeeId, receipt.employee);
assert.match(statement.fnfId, /^[a-f0-9-]{36}$/);
assert.match(statement.fingerprint, /^[a-f0-9]{64}$/);
assert.ok(Number.isSafeInteger(statement.revision) && statement.revision > 0);
assert.equal(cash.issuedMinor, statement.controls.cash_minor);
assert.ok(Number.isSafeInteger(cash.outstandingMinor) && cash.outstandingMinor >= 0);
assert.ok(cash.outstandingMinor <= cash.issuedMinor);
const applicationSources = await Promise.all(
  [
    'src/modules/payroll/fnf/fnfStatementPdf.ts',
    'src/modules/payroll/fnf/fnfStatementPdfLayout.ts',
    'src/modules/payroll/fnf/fnfStatementPresentation.ts',
    'src/modules/payroll/fnf/fnfModel.ts',
    'src/modules/payroll/payrollFormatters.ts',
  ].map(async (relativePath) => ({
    path: relativePath,
    sha256: createHash('sha256')
      .update(await readFile(path.join(workspace, 'hrms-ui', relativePath)))
      .digest('hex'),
  }))
);
const server = await createServer({
  configFile: false,
  envFile: false,
  envDir: false,
  root: path.join(workspace, 'hrms-ui'),
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true },
  appType: 'custom',
});
try {
  const { createFnfStatementPdf } = await server.ssrLoadModule(
    '/src/modules/payroll/fnf/fnfStatementPdf.ts'
  );
  const pdf = createFnfStatementPdf(statement, cash);
  const directory = path.join(workspace, 'output/pdf');
  await mkdir(directory, { recursive: true });
  const bytes = Buffer.from(pdf.output('arraybuffer'));
  for (const source of applicationSources)
    assert.equal(
      createHash('sha256')
        .update(await readFile(path.join(workspace, 'hrms-ui', source.path)))
        .digest('hex'),
      source.sha256,
      'application source changed during PDF export'
    );
  const pdfSha256 = createHash('sha256').update(bytes).digest('hex');
  const name = `full-and-final-${statement.fnfId}-revision-${statement.revision}-${pdfSha256.slice(0, 12)}`;
  const pdfPath = path.join(directory, `${name}.pdf`);
  await writeFile(pdfPath, bytes, { flag: 'wx' });
  await writeFile(
    path.join(directory, `${name}-provenance.json`),
    JSON.stringify(
      {
        sourceArtifact: input,
        sourceArtifactSha256: createHash('sha256').update(artifactBytes).digest('hex'),
        applicationSources,
        sourceServiceReceiptSha256: artifact.sourceServiceReceiptSha256,
        migrationReceiptSha256: artifact.migrationReceiptSha256,
        fingerprint: statement.fingerprint,
        pdfSha256,
        pages: pdf.getNumberOfPages(),
      },
      null,
      2
    ),
    { flag: 'wx' }
  );
  process.stdout.write(`${pdfPath}\n`);
} finally {
  await server.close();
}
