export const candidate = {
  id: 'candidate-1',
  email: 'alex@example.com',
  status: 'SUBMITTED',
  revision: 2,
  config: {
    expiryHours: 48,
    fields: [
      { key: 'firstName', label: 'First name', required: true },
      { key: 'lastName', label: 'Last name', required: true },
      { key: 'email', label: 'Email', required: true },
    ],
    documents: [{ id: 'req-1', documentTypeId: 'type-1', label: 'Identity proof', required: true }],
  },
  answers: { firstName: 'Alex', lastName: 'Morgan', email: 'alex@example.com' },
  feedback: null,
  documents: [
    {
      id: 'doc-1',
      requirementId: 'req-1',
      filename: 'identity.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 1200,
    },
  ],
  expiresAt: '2026-09-10T00:00:00Z',
  employeeId: null,
  createdAt: '2026-09-08T00:00:00Z',
  updatedAt: '2026-09-08T01:00:00Z',
};
