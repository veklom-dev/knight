import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CANONICAL_AUDITS } from './data/canonicalAudits';
import {
  AuditCase,
  FailureInjection,
  LiveTelemetrySample,
  SimulationParams,
} from './types/audit';
import {
  buildSpectrumSample,
  measureLocalMemoryNsPerOp,
  measureLoopbackRttMs,
} from './engine/liveTelemetryProbe';
import { ChalkboardOverlay } from './components/ChalkboardOverlay';
import { NewAuditModal } from './components/NewAuditModal';
import {
  VeklomEcosystemHeader,
  VeklomEcosystemSections,
  useVeklomLocale,
} from './kit/VeklomEcosystemKit';

const STORAGE_KEY = 'veklom_night_knight_custom_audits_v1';
const LIFECYCLE_STORAGE_KEY = 'veklom_night_knight_lifecycle_steps_v1';
const SESSION_STORAGE_KEY = 'veklom_night_knight_session_v1';

interface SavedSession {
  activeAuditId?: string;
  simParams?: SimulationParams;
  activeFailure?: FailureInjection;
  isLiveProbing?: boolean;
}

function loadSavedSession(): SavedSession {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as SavedSession) : {};
  } catch {
    return {};
  }
}

export const App: React.FC = () => {
  const [locale] = useVeklomLocale();
  const [edgeAuditMsg, setEdgeAuditMsg] = useState<string>('Ready');
  const [initialSession] = useState<SavedSession>(() => loadSavedSession());

  const [customAudits, setCustomAudits] = useState<AuditCase[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [completedStepIds, setCompletedStepIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(LIFECYCLE_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const allAudits = [...customAudits, ...CANONICAL_AUDITS];

  const [activeAuditId, setActiveAuditId] = useState<string>(
    () => initialSession.activeAuditId ?? CANONICAL_AUDITS[0].id
  );
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);

  const activeAudit =
    allAudits.find((a) => a.id === activeAuditId) ?? CANONICAL_AUDITS[0];

  const [simParams, setSimParams] = useState<SimulationParams>(
    () => initialSession.simParams ?? activeAudit.simulatorDefaults
  );
  const [activeFailure, setActiveFailure] = useState<FailureInjection>(
    () => initialSession.activeFailure ?? 'none'
  );
  const [isLiveProbing, setIsLiveProbing] = useState(
    () => initialSession.isLiveProbing ?? true
  );
  const [liveSample, setLiveSample] = useState<LiveTelemetrySample | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({
          activeAuditId,
          simParams,
          activeFailure,
          isLiveProbing,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [activeAuditId, simParams, activeFailure, isLiveProbing]);

  const jitterRef = useRef<number>(0.4);
  const fpsRef = useRef<number>(60);
  const probeInFlightRef = useRef<boolean>(false);

  const runHardwareProbe = useCallback(async () => {
    if (probeInFlightRef.current) return;
    probeInFlightRef.current = true;
    try {
      const localNs = measureLocalMemoryNsPerOp();
      const loopbackMs = await measureLoopbackRttMs();
      const sample = buildSpectrumSample(
        simParams,
        activeFailure,
        localNs,
        loopbackMs,
        jitterRef.current,
        fpsRef.current,
        performance.now() / 1000
      );
      setLiveSample(sample);
    } finally {
      probeInFlightRef.current = false;
    }
  }, [simParams, activeFailure]);

  // Measure real main-thread event-loop jitter via rAF drift
  useEffect(() => {
    let rafId = 0;
    let lastStamp = performance.now();
    let smoothedJitter = 0.4;

    const measureFrame = (now: number) => {
      const dt = now - lastStamp;
      lastStamp = now;
      if (dt > 0 && dt < 250) {
        const expected = 16.67;
        const drift = Math.abs(dt - expected);
        smoothedJitter = smoothedJitter * 0.85 + drift * 0.15;
        jitterRef.current = smoothedJitter;
        fpsRef.current = Math.min(144, Math.max(10, 1000 / dt));
      }
      rafId = requestAnimationFrame(measureFrame);
    };

    rafId = requestAnimationFrame(measureFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Run initial and periodic real hardware probe
  useEffect(() => {
    runHardwareProbe();
    if (!isLiveProbing) return;
    const timer = window.setInterval(() => {
      runHardwareProbe();
    }, 2500);
    return () => window.clearInterval(timer);
  }, [isLiveProbing, runHardwareProbe]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(customAudits));
    } catch {
      // Ignore storage quota errors
    }
  }, [customAudits]);

  useEffect(() => {
    try {
      localStorage.setItem(
        LIFECYCLE_STORAGE_KEY,
        JSON.stringify(completedStepIds)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [completedStepIds]);

  const handleToggleLifecycleStep = (stepId: string) => {
    setCompletedStepIds((prev) =>
      prev.includes(stepId) ? prev.filter((id) => id !== stepId) : [...prev, stepId]
    );
  };

  const handleSelectAudit = (id: string) => {
    const found = allAudits.find((a) => a.id === id);
    setActiveAuditId(id);
    if (found) {
      setSimParams(found.simulatorDefaults);
      setActiveFailure('none');
    }
  };

  const handleCreateAudit = (created: AuditCase) => {
    setCustomAudits((prev) => [created, ...prev]);
    setActiveAuditId(created.id);
    setSimParams(created.simulatorDefaults);
    setActiveFailure('none');
  };

  const handleDeleteCustomAudit = (id: string) => {
    setCustomAudits((prev) => prev.filter((item) => item.id !== id));
    if (activeAuditId === id) {
      const fallback = CANONICAL_AUDITS[0];
      setActiveAuditId(fallback.id);
      setSimParams(fallback.simulatorDefaults);
      setActiveFailure('none');
    }
  };

  const runEdgePremortemVerify = async () => {
    setEdgeAuditMsg(locale === 'fr-CA' ? 'Vérification Edge...' : 'Verifying on Edge...');
    try {
      const res = await fetch('https://vgpu.veklom.com/api/v1/fabric/offload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: [
            {
              id: activeAudit.id,
              payloadText: `KNIGHT::${activeAudit.receiptCode}::FAULT=${activeFailure}::OPS=${simParams.opsPerSec}::NODES=${simParams.nodeCount}`,
              windowSize: 64,
            },
          ],
        }),
      });
      const data = await res.json();
      setEdgeAuditMsg(`HTTP ${res.status} · ${String(data?.items?.[0]?.digest ?? data?.digest ?? 'verified').slice(0, 22)}...`);
    } catch (err) {
      setEdgeAuditMsg(`Edge error: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1219] text-white overflow-x-hidden">
      <VeklomEcosystemHeader
        activeProduct="knight"
        productLabel="Knight"
        primaryCtaHref="#knight-stage"
        primaryCtaLabel={locale === 'fr-CA' ? 'Banc 3D ↓' : '3D Audit Bench ↓'}
      />

      <section className="border-b border-amber-500/20 bg-[#0B1219] px-6 py-4">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-wider text-amber-400">
              {locale === 'fr-CA'
                ? 'VEKLOM INC. · LCSA #1846466-9 · BANC ADVERSARIAL 3D'
                : 'VEKLOM INC. · CBCA #1846466-9 · 3D ADVERSARIAL AUDIT BENCH'}
            </div>
            <h1 className="mt-1 text-lg font-bold text-white">
              {locale === 'fr-CA'
                ? 'Knight — Simulateur de falaise physique et tamis éliminatoire de Semmelweis'
                : 'Knight — Adversarial Cliff Simulator & 6-Stage Semmelweis Sieve'}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void runEdgePremortemVerify()}
              className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-3.5 py-2 font-mono text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
            >
              {locale === 'fr-CA' ? 'Vérifier le pré-mortem sur Edge' : 'Verify Premortem on Edge'}
            </button>
            <span className="rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 font-mono text-xs text-slate-300">
              {edgeAuditMsg}
            </span>
          </div>
        </div>
      </section>

      <div id="knight-stage">
      <ChalkboardOverlay
        audits={allAudits}
        activeAudit={activeAudit}
        simParams={simParams}
        activeFailure={activeFailure}
        liveSample={liveSample}
        isLiveProbing={isLiveProbing}
        completedStepIds={completedStepIds}
        onSelectAudit={handleSelectAudit}
        onChangeParams={setSimParams}
        onChangeFailure={setActiveFailure}
        onToggleProbing={() => setIsLiveProbing((p) => !p)}
        onRunProbeNow={runHardwareProbe}
        onToggleStep={handleToggleLifecycleStep}
        onOpenNewAuditModal={() => setIsNewModalOpen(true)}
        onDeleteCustomAudit={handleDeleteCustomAudit}
      />
      </div>

      <NewAuditModal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        onCreateAudit={handleCreateAudit}
      />

      <VeklomEcosystemSections
        activeProduct="knight"
        productLabel="Knight"
        repo="knight"
        packageName="knight · knight.veklom.com"
        cliCommand="git clone https://github.com/veklom-dev/knight.git"
        quickstartCmd="npm install && npm run build"
      />
    </div>
  );
};

export default App;
