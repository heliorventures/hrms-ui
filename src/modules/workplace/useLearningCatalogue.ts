import { useCallback, useEffect, useRef, useState } from 'react';

import { LearningCatalogDocument, type WorkplaceLearningQuery } from '../../api/graphql/graphql';
import { useGraphClient } from '../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../utils/graphqlUserMessage';

import { courseInput, SaveCourseDocument, SaveSkillDocument, skillInput } from './learningSetup';

export interface CatalogueEditor {
  kind: 'skill' | 'course';
  id?: string;
  values: Record<string, string | boolean>;
}
export const useLearningCatalogue = (tab: string) => {
  const client = useGraphClient('client');
  const [data, setData] = useState<WorkplaceLearningQuery | null>(null);
  const [editor, setEditor] = useState<CatalogueEditor | null>(null);
  const [loading, setLoading] = useState(true);
  const [offsets, setOffsets] = useState<Record<string, number>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const sequence = useRef(0);
  const offset = offsets[tab] ?? 0;
  const load = useCallback(
    () => client.request<WorkplaceLearningQuery>(LearningCatalogDocument, { offset }),
    [client, offset]
  );
  useEffect(() => {
    const current = ++sequence.current;
    setData(null);
    setLoading(true);
    setError(null);
    void load()
      .then((result) => {
        if (sequence.current === current) setData(result);
      })
      .catch((failure: unknown) => {
        if (sequence.current === current) setError(graphQlUserMessage(failure));
      })
      .finally(() => {
        if (sequence.current === current) setLoading(false);
      });
    return () => {
      sequence.current += 1;
    };
  }, [load]);
  const save = async (values: Record<string, string | boolean>) => {
    if (!editor) return;
    if (editor.kind === 'skill')
      await client.request(SaveSkillDocument, { input: skillInput(editor.id, values) });
    else await client.request(SaveCourseDocument, { input: courseInput(editor.id, values) });
    setNotice('Saved. Use Previous and Next to browse the catalog.');
    try {
      setData(await load());
      setError(null);
    } catch (failure) {
      setError(`Saved, but the list could not refresh. ${graphQlUserMessage(failure)}`);
    }
  };
  const setOffset = (value: number) => setOffsets((current) => ({ ...current, [tab]: value }));
  const count = tab === 'skills' ? (data?.skills.length ?? 0) : (data?.courses.length ?? 0);
  return { data, editor, setEditor, loading, notice, error, offset, setOffset, count, save };
};
