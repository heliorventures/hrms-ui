export type Preview = {
  employeeId: string;
  leaveTypeId: string;
  year: number;
  classification: string;
  provenance: string;
  confirmationDate: string | null;
  mode: string;
  rate: string;
  theoreticalEarned: string;
  trackedPeriods: string;
  theoreticalDifference: string;
  priorHistory: boolean;
  quantityTransition?: {
    status: 'NEW' | 'REVIEW' | 'BLOCKED' | 'ACTIVE';
    version: number;
    reason?: string;
    delta?: string;
    before?: Record<string, string>;
    after?: Record<string, string>;
  };
  carry?: {
    enabled: boolean;
    cap: number | null;
    priorAvailable: string | null;
    potential: string | null;
  };
  enrolledMode: string | null;
  correctionEligible: boolean;
  corrections: {
    period: string;
    source: string;
    credited: string;
    target: string;
    delta: string;
  }[];
  review?: { status: string; reason: string | null; observedAt: string } | null;
  balance: {
    entitled: string;
    used: string;
    pending: string;
    carried: string;
    available: string;
  } | null;
};
