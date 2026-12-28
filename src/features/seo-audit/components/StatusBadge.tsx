import type { RuleStatus, Severity } from '../types';
import { Badge } from '../../../components/ui';

const STATUS_LABEL: Record<RuleStatus, string> = {
  pass: 'Pass',
  warning: 'Review',
  fail: 'Fail',
  'not-tested': 'Not tested',
};

const STATUS_TONE: Record<RuleStatus, 'success' | 'warning' | 'danger' | 'muted'> = {
  pass: 'success',
  warning: 'warning',
  fail: 'danger',
  'not-tested': 'muted',
};

export function StatusBadge({ status }: { status: RuleStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>;
}

const SEVERITY_TONE: Record<Severity, 'danger' | 'warning' | 'info' | 'neutral' | 'muted'> = {
  critical: 'danger',
  high: 'danger',
  medium: 'warning',
  low: 'info',
  informational: 'muted',
};

const SEVERITY_LABEL: Record<Severity, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  informational: 'Info',
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return <Badge tone={SEVERITY_TONE[severity]}>{SEVERITY_LABEL[severity]}</Badge>;
}

export function statusLabel(status: RuleStatus): string {
  return STATUS_LABEL[status];
}

export function severityLabel(severity: Severity): string {
  return SEVERITY_LABEL[severity];
}
