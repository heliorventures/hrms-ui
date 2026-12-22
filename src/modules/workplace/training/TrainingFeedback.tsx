import Button from '../../../components/common/Button';

export const TrainingListStatus = ({
  loading,
  error,
  count,
  empty,
}: {
  loading: boolean;
  error: string | null;
  count: number;
  empty: string;
}) => {
  if (loading) return <p>Loading training records…</p>;
  if (error) return null;
  return count === 0 ? <p>{empty}</p> : null;
};

export const TrainingFeedback = ({
  error,
  notice,
}: {
  error?: string | null;
  notice?: string | null;
}) => {
  return (
    <>
      {error && (
        <p role="alert" className="text-danger-600">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
    </>
  );
};
export const TrainingPagination = ({
  offset,
  count,
  loading,
  onChange,
}: {
  offset: number;
  count: number;
  loading: boolean;
  onChange: (offset: number) => void;
}) => {
  return (
    <div className="flex gap-2">
      <Button
        variant="outline"
        disabled={loading || offset === 0}
        onClick={() => onChange(Math.max(0, offset - 20))}
      >
        Previous
      </Button>
      <span>
        Records {offset + 1}–{offset + count}
      </span>
      <Button
        variant="outline"
        disabled={loading || count < 20}
        onClick={() => onChange(offset + 20)}
      >
        Next
      </Button>
    </div>
  );
};
