import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';

import { amount, label, type Issued, type Statement } from './fnfModel';
import { downloadFnfStatement } from './fnfStatementPdf';
import { statementEvidence } from './fnfStatementPresentation';

export const FnfStatementView = ({
  statement,
  cash,
}: {
  statement: Statement;
  cash?: Issued['cash'];
}) => (
  <Card
    title={
      statement.finalized ? 'Issued full and final statement' : 'Prepared full and final statement'
    }
  >
    <p>
      Revision {statement.revision} · Settlement date {statement.valueDate}
    </p>
    <section aria-label="Sealed financial evidence">
      {statementEvidence(statement).map(({ id, text }) => (
        <p key={id}>{text}</p>
      ))}
    </section>
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr>
            {[
              'Source',
              'Gross / due',
              'Previously paid',
              'Previously transferred',
              'Withholding',
              'Selected outstanding',
            ].map((title) => (
              <th key={title} scope="col">
                {title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {statement.sources.map((line) => (
            <tr key={`${line.kind}:${line.source_id ?? line.approval_reference}`}>
              <th scope="row">
                {label(line.kind)} {line.direction === 'RECEIVABLE' && '(recovery)'}
              </th>
              {Object.entries({
                gross: line.gross_minor,
                paid: line.prior_paid_minor,
                transferred: line.prior_transferred_minor,
                withholding: line.withholding_minor,
                selected: line.selected_minor,
              }).map(([column, value]) => (
                <td key={column}>{amount(value)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <dl className="grid grid-cols-2 gap-2">
      {Object.entries(statement.controls).map(([key, value]) => (
        <div key={key}>
          <dt>{label(key.replace(/_minor$/, ''))}</dt>
          <dd>{amount(value)}</dd>
        </div>
      ))}
    </dl>
    {cash && (
      <p role="status">
        Cash status: {label(cash.status)}. Issued {amount(cash.issuedMinor)}; outstanding{' '}
        {amount(cash.outstandingMinor)}.
      </p>
    )}
    <p>
      Issuing this statement preserves outstanding cash and recovery balances. Cash payment is
      recorded from actual settlement evidence.
    </p>
    {statement.finalized && (
      <Button onClick={() => downloadFnfStatement(statement, cash)}>Download statement PDF</Button>
    )}
  </Card>
);
