import type { WorkplaceLearningQuery } from '../../api/graphql/graphql';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';

import type { CatalogueEditor } from './useLearningCatalogue';

type Props = { loading: boolean; onEdit: (editor: CatalogueEditor) => void };
export const CatalogueSkills = ({
  rows,
  loading,
  onEdit,
}: Props & { rows: WorkplaceLearningQuery['skills'] }) => (
  <Card title="Skills">
    <Button
      variant="outline"
      data-tour-anchor="learning.skill-actions"
      onClick={() => onEdit({ kind: 'skill', values: { name: '', category: '', level: '' } })}
    >
      Create skill
    </Button>
    {loading && <p>Loading...</p>}
    {!loading && rows.length === 0 && <p>No Skills Catalog.</p>}
    {rows.map((skill) => (
      <div key={skill.id}>
        <span>
          {skill.name}
          {skill.level ? ` (${skill.level})` : ''}
        </span>
        <Button
          variant="outline"
          aria-label={`Edit skill ${skill.name}`}
          onClick={() =>
            onEdit({
              kind: 'skill',
              id: skill.id,
              values: {
                name: skill.name,
                category: skill.category ?? '',
                level: skill.level ?? '',
              },
            })
          }
        >
          Edit
        </Button>
      </div>
    ))}
  </Card>
);
export const CatalogueCourses = ({
  rows,
  loading,
  onEdit,
}: Props & { rows: WorkplaceLearningQuery['courses'] }) => (
  <Card title="Courses">
    <Button
      variant="outline"
      data-tour-anchor="learning.course-actions"
      onClick={() =>
        onEdit({
          kind: 'course',
          values: {
            title: '',
            category: '',
            deliveryMode: '',
            durationMinutes: '',
            isMandatory: false,
          },
        })
      }
    >
      Create course
    </Button>
    {loading && <p>Loading...</p>}
    {!loading && rows.length === 0 && <p>No Active Courses.</p>}
    {rows.map((course) => (
      <div key={course.id}>
        <p>{course.title}</p>
        <Button
          variant="outline"
          onClick={() =>
            onEdit({
              kind: 'course',
              id: course.id,
              values: {
                title: course.title,
                category: course.category ?? '',
                deliveryMode: course.deliveryMode ?? '',
                durationMinutes: course.durationMinutes?.toString() ?? '',
                isMandatory: course.isMandatory,
              },
            })
          }
        >
          Edit course
        </Button>
        <p>
          {course.deliveryMode ?? '—'} · {course.durationMinutes ?? '—'} min{' '}
          {course.isMandatory && '· mandatory'}
        </p>
      </div>
    ))}
  </Card>
);
