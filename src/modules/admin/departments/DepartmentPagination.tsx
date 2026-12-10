import type { CompanyDepartmentsQuery } from '../../../api/departments/graphql';
import Button from '../../../components/common/Button';

type PageInfo = CompanyDepartmentsQuery['companyDepartments']['pageInfo'];
interface Props {
  info?: PageInfo;
  loading: boolean;
  page: number;
  onPage: (page: number) => void;
  label: string;
}
const DepartmentPagination = ({ info, loading, page, onPage, label }: Props) => (
  <nav aria-label={label} className="mt-3 flex flex-wrap items-center gap-3">
    <Button
      type="button"
      variant="outline"
      disabled={loading || !info?.hasPrevPage}
      onClick={() => onPage(page - 1)}
    >
      Previous
    </Button>
    <span className="text-sm">
      {info?.totalCount ?? 0} departments · page {page}
    </span>
    <Button
      type="button"
      variant="outline"
      disabled={loading || !info?.hasNextPage}
      onClick={() => onPage(page + 1)}
    >
      Next
    </Button>
  </nav>
);
export default DepartmentPagination;
