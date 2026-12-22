import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../../tools/demo-recorder/package.json', import.meta.url));
const ts = require('typescript');
const prop = (node, key) => node.properties.find(p => ts.isPropertyAssignment(p) && p.name.getText().replaceAll(/['"]/g, '') === key)?.initializer;
const literal = node => node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) ? node.text : undefined;
const strings = node => node && ts.isArrayLiteralExpression(node) ? node.elements.map(literal).filter(Boolean) : [];
const digest = source => createHash('sha256').update(source).digest('hex');

const existing = {
  login: ['Sign in', 'EMPLOYEE', '/login', []],
  punch: ['Punch in and out', 'ATTENDANCE', '/dashboard', ['attendance:punch_self']],
  attendance: ['Review attendance', 'ATTENDANCE', '/attendance', ['attendance:read']],
  'leave-apply': ['Apply for leave', 'LEAVE', '/leave', ['leave:submit']],
  'leave-approve': ['Approve leave', 'LEAVE', '/hr/leaves', ['leave:approve']],
  payroll: ['Read your payslip, salary and tax', 'PAYROLL', '/payroll/payslips', ['payroll:read']],
  'expense-submit': ['Submit expense', 'EXPENSE', '/expenses', ['expense:submit']],
  'travel-submit': ['Request travel', 'EXPENSE', '/expenses', ['travel:submit']],
  'expense-travel-approve': ['Approve expense and travel', 'EXPENSE', '/expenses', ['expense:approve', 'travel:approve']],
};

function sourceTree(root, file) {
  const source = readFileSync(path.join(root, file), 'utf8');
  return { source, tree: ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true) };
}

// AST-selected mounted routes and registered tours, without loading application code.
export function buildTrainingRegistry(root, catalog) {
  const tasks = new Map();
  for (const [id, [title, moduleCode, route, permissions]] of Object.entries(existing)) {
    const guide = catalog.videos.find(video => video.id === id && video.captionSrc);
    tasks.set(id, { id, title, moduleCode, route,
      requiredPermissions: permissions.map(code => ({ code, scopes: code.endsWith(':approve') ? ['TEAM', 'DEPARTMENT', 'ALL'] : ['SELF', 'ALL'] })),
      versions: guide ? [{ version: guide.contentVersion, src: guide.src, captionSrc: guide.captionSrc,
        transcript: guide.transcript, durationSeconds: guide.durationSeconds, language: guide.language,
        disclosure: guide.disclosure, recordedAt: guide.recordedAt, sourceRun: guide.sourceRun }] : [] });
  }
  const routes = new Set();
  for (const file of ['src/routes/appRouteConfig.tsx', 'src/routes/loanRouteConfig.tsx', 'src/routes/organizationRouteConfig.tsx']) {
    const { tree } = sourceTree(root, file);
    const visit = node => {
      if (ts.isObjectLiteralExpression(node) && literal(prop(node, 'kind')) === 'page') routes.add(literal(prop(node, 'path')));
      ts.forEachChild(node, visit);
    };
    visit(tree);
  }
  const registryFile = 'src/guidance/tourRegistry.ts';
  const actions = JSON.parse(readFileSync(path.join(root, 'scripts/video-guides/action-tasks.json'), 'utf8'));
  for (const [id, title, moduleCode, route, permission, file] of actions) {
    const source = readFileSync(path.join(root, file), 'utf8');
    if (tasks.has(id)) throw new Error(`Duplicate training action: ${id}`);
    tasks.set(id, { id, title, moduleCode, route,
      requiredPermissions: [{ code: permission, scopes: ['ALL'] }], versions: [],
      source: { file, sha256: digest(source) } });
  }
  const { tree } = sourceTree(root, registryFile);
  for (const statement of tree.statements) {
    if (!ts.isImportDeclaration(statement)) continue;
    const specifier = literal(statement.moduleSpecifier);
    if (!specifier?.includes('Tour')) continue;
    const file = path.posix.normalize(path.posix.join('src/guidance', `${specifier}.ts`));
    const { source, tree: tourTree } = sourceTree(root, file);
    const visit = node => {
      if (ts.isObjectLiteralExpression(node)) {
        const paths = strings(prop(node, 'routePaths')).filter(route => routes.has(route));
        const steps = prop(node, 'steps');
        if (paths.length && steps && ts.isArrayLiteralExpression(steps)) {
          for (const route of paths) for (const step of steps.elements) {
            if (!ts.isObjectLiteralExpression(step)) continue;
            const stepId = literal(prop(step, 'id'));
            const title = literal(prop(step, 'title'));
            if (!stepId || !title) continue;
            const id = `${route.replaceAll('/', '-')}-${stepId}`;
            if (id.length > 160 || tasks.has(id)) throw new Error(`Ambiguous training task: ${id}`);
            // Complex tour predicates cannot safely be flattened into grants.
            // Unreviewed tasks are admin-only inventory until their access is mapped.
            tasks.set(id, { id, title, moduleCode: 'EMPLOYEE', route: `/${route}`,
              requiredPermissions: [{ code: 'learning:manage', scopes: ['ALL'] }],
              accessReviewRequired: true, versions: [], source: { file, sha256: digest(source), stepId } });
          }
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(tourTree);
  }
  return { schemaVersion: 1, tasks: [...tasks.values()].sort((a, b) => a.id.localeCompare(b.id)) };
}
