import { useCallback, useRef, useState } from 'react';
import { AuditError, runAudit } from '../engines/audit';
import type { AuditRequest, AuditResult } from '../types';

export type AuditPhase = 'idle' | 'running' | 'success' | 'error';

export interface AuditFailure {
  message: string;
  detail?: string;
}

export interface AuditState {
  phase: AuditPhase;
  step: string;
  result: AuditResult | null;
  failure: AuditFailure | null;
}

const IDLE: AuditState = { phase: 'idle', step: '', result: null, failure: null };

/**
 * Drives one audit at a time. The five UI states the brief requires
 * (idle / fetching / analysing / success / error) all map onto `phase` + `step`.
 */
export function useAudit() {
  const [state, setState] = useState<AuditState>(IDLE);
  const runToken = useRef(0);

  const run = useCallback(async (request: AuditRequest) => {
    const token = runToken.current + 1;
    runToken.current = token;

    setState({
      phase: 'running',
      step: request.source === 'url' ? 'Fetching the page HTML…' : 'Reading the HTML…',
      result: null,
      failure: null,
    });

    try {
      if (request.source === 'url') {
        // Yield once so the "fetching" state paints before the request starts.
        await Promise.resolve();
      }
      if (runToken.current === token) {
        setState((previous) => ({ ...previous, step: 'Extracting on-page signals and running 30+ checks…' }));
      }
      const result = await runAudit(request);
      if (runToken.current !== token) return;
      setState({ phase: 'success', step: 'Audit complete', result, failure: null });
    } catch (error) {
      if (runToken.current !== token) return;
      const failure: AuditFailure =
        error instanceof AuditError
          ? { message: error.message, detail: error.detail }
          : {
              message: 'The audit stopped unexpectedly.',
              detail: error instanceof Error ? error.message : 'Unknown error',
            };
      setState({ phase: 'error', step: 'Audit failed', result: null, failure });
    }
  }, []);

  const reset = useCallback(() => {
    runToken.current += 1;
    setState(IDLE);
  }, []);

  return { state, run, reset };
}
