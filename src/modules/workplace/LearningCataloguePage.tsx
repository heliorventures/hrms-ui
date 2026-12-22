import Button from '../../components/common/Button';
import { usePageTabs } from '../../hooks/usePageTabs';

import { CatalogueSkills, CatalogueCourses } from './LearningCatalogueSections';
import { courseFields, skillFields } from './learningSetup';
import { SetupEditor } from './learningSetupEditor';
import { useLearningCatalogue } from './useLearningCatalogue';

const CatalogueEditorDialog = ({ model }: { model: ReturnType<typeof useLearningCatalogue> }) => {
  const { editor, setEditor } = model;
  if (!editor) return null;
  return (
    <SetupEditor
      title={`${editor.id ? 'Edit' : 'Create'} ${editor.kind}`}
      fields={editor.kind === 'skill' ? skillFields : courseFields}
      initial={editor.values}
      onClose={() => setEditor(null)}
      onSave={model.save}
    />
  );
};

const LearningCataloguePage = () => {
  const { tab } = usePageTabs([
    { id: 'courses', label: 'Courses' },
    { id: 'skills', label: 'Skills' },
  ]);
  const model = useLearningCatalogue(tab);
  const { setEditor } = model;
  return (
    <div className="space-y-4">
      {model.notice && <p role="status">{model.notice}</p>}
      {model.error && <p role="alert">{model.error}</p>}
      {tab === 'skills' && (
        <CatalogueSkills
          rows={model.data?.skills ?? []}
          loading={model.loading}
          onEdit={setEditor}
        />
      )}
      {tab === 'courses' && (
        <CatalogueCourses
          rows={model.data?.courses ?? []}
          loading={model.loading}
          onEdit={setEditor}
        />
      )}
      <nav aria-label="Learning pagination" className="flex items-center justify-between gap-3">
        <Button
          variant="outline"
          disabled={model.loading || model.offset === 0}
          onClick={() => model.setOffset(Math.max(0, model.offset - 20))}
        >
          Previous
        </Button>
        <span>Page {model.offset / 20 + 1}</span>
        <Button
          variant="outline"
          disabled={model.loading || model.count < 20}
          onClick={() => model.setOffset(model.offset + 20)}
        >
          Next
        </Button>
      </nav>
      <CatalogueEditorDialog model={model} />
    </div>
  );
};
export default LearningCataloguePage;
