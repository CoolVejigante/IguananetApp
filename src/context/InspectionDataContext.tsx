import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import { AuditProfileId } from '../audit/profiles';
import { AssetAuditMetrics, AuditEvaluation } from '../audit/evaluate';
import {
  CLIENT_BRIEFS_BY_ID,
  ClientBriefId,
  SoftwarePresetId,
  getPresetForBrief,
  isClientBriefId,
  resolveClientBriefParam
} from '../briefs';

export interface MeasurementPoint3D {
  x: number;
  y: number;
  z: number;
}

export interface MeasurementAnchor {
  meshPath: string;
  localPointMesh: MeasurementPoint3D;
  localNormalMesh: MeasurementPoint3D;
  rootPointMeters: MeasurementPoint3D;
}

export interface MeasurementRecord {
  id: string;
  modelKey: string;
  modelName: string;
  distanceMeters: number;
  sceneDistance: number;
  normalizationFactor: number;
  a: MeasurementAnchor;
  b: MeasurementAnchor;
  pointA: MeasurementPoint3D;
  pointB: MeasurementPoint3D;
  createdAt: string;
}

export interface GltfValidationSummary {
  status: 'idle' | 'validating' | 'ready' | 'not_applicable' | 'error';
  validatorVersion: string | null;
  numErrors: number | null;
  numWarnings: number | null;
  numInfos: number | null;
  numHints: number | null;
  errorMessage?: string | null;
}

export interface AuditSnapshot {
  modelKey: string;
  modelName: string;
  profileId: AuditProfileId;
  metrics: AssetAuditMetrics;
  evaluation: AuditEvaluation;
  gltfValidation: GltfValidationSummary | null;
  updatedAt: string;
}

export type StudioOverlayDrawer = 'none' | 'profile' | 'roadmap';
export type MobileStudioTab = 'catalog' | 'viewer' | 'inspector';

interface InspectionDataContextType {
  measurements: MeasurementRecord[];
  addMeasurement: (record: MeasurementRecord) => void;
  removeMeasurement: (id: string) => void;
  clearMeasurements: (modelKey?: string) => void;
  rescaleMeasurementsForModel: (modelKey: string, nextUnitScale: number, ratio: number) => void;
  auditSnapshot: AuditSnapshot | null;
  setAuditSnapshot: (snapshot: AuditSnapshot | null) => void;
  isBriefModalOpen: boolean;
  setIsBriefModalOpen: (open: boolean) => void;
  selectedBriefId: ClientBriefId;
  setSelectedBriefId: (id: ClientBriefId) => void;
  selectedBriefPresetId: SoftwarePresetId;
  setSelectedBriefPresetId: (id: SoftwarePresetId) => void;
  activeOverlayDrawer: StudioOverlayDrawer;
  setActiveOverlayDrawer: (drawer: StudioOverlayDrawer) => void;
  mobileStudioTab: MobileStudioTab;
  setMobileStudioTab: (tab: MobileStudioTab) => void;
  isStudioChromeHidden: boolean;
  setIsStudioChromeHidden: React.Dispatch<React.SetStateAction<boolean>>;
}

const InspectionDataContext = createContext<InspectionDataContextType | undefined>(undefined);

export const InspectionDataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [measurements, setMeasurements] = useState<MeasurementRecord[]>([]);
  const [auditSnapshot, setAuditSnapshot] = useState<AuditSnapshot | null>(null);
  const [activeOverlayDrawer, setActiveOverlayDrawer] = useState<StudioOverlayDrawer>('none');
  const [mobileStudioTab, setMobileStudioTab] = useState<MobileStudioTab>('viewer');
  const [isStudioChromeHidden, setIsStudioChromeHidden] = useState<boolean>(false);

  const [selectedBriefId, setSelectedBriefIdState] = useState<ClientBriefId>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return resolveClientBriefParam(params.get('brief'), params.get('preset')).briefId;
    }
    return 'webgl_realtime';
  });

  const [selectedBriefPresetId, setSelectedBriefPresetId] = useState<SoftwarePresetId>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return resolveClientBriefParam(params.get('brief'), params.get('preset')).presetId;
    }
    return 'three_r3f_hero';
  });

  const [isBriefModalOpen, setIsBriefModalOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const param = new URLSearchParams(window.location.search).get('brief');
      return isClientBriefId(param);
    }
    return false;
  });

  const setSelectedBriefId = useCallback((nextId: ClientBriefId) => {
    setSelectedBriefIdState(nextId);
    const brief = CLIENT_BRIEFS_BY_ID[nextId];
    if (brief) {
      setSelectedBriefPresetId((prevPreset) => {
        const stillValid = brief.presets.some((p) => p.id === prevPreset);
        return stillValid ? prevPreset : brief.defaultPresetId;
      });
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    const brief = CLIENT_BRIEFS_BY_ID[selectedBriefId];
    const resolvedPreset = getPresetForBrief(brief, selectedBriefPresetId).id;

    if (isBriefModalOpen) {
      let changed = false;
      if (url.searchParams.get('brief') !== selectedBriefId) {
        url.searchParams.set('brief', selectedBriefId);
        changed = true;
      }
      if (url.searchParams.get('preset') !== resolvedPreset) {
        url.searchParams.set('preset', resolvedPreset);
        changed = true;
      }
      if (changed) {
        window.history.replaceState(window.history.state, '', url.toString());
      }
    } else if (url.searchParams.has('brief') || url.searchParams.has('preset')) {
      url.searchParams.delete('brief');
      url.searchParams.delete('preset');
      window.history.replaceState(window.history.state, '', url.toString());
    }
  }, [isBriefModalOpen, selectedBriefId, selectedBriefPresetId]);

  const addMeasurement = useCallback((record: MeasurementRecord) => {
    setMeasurements((prev) => [...prev, record]);
  }, []);

  const removeMeasurement = useCallback((id: string) => {
    setMeasurements((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearMeasurements = useCallback((modelKey?: string) => {
    if (!modelKey) {
      setMeasurements([]);
      return;
    }
    setMeasurements((prev) => prev.filter((item) => item.modelKey !== modelKey));
  }, []);

  const rescaleMeasurementsForModel = useCallback(
    (modelKey: string, nextUnitScale: number, ratio: number) => {
      if (!Number.isFinite(ratio) || ratio <= 0) return;
      setMeasurements((prev) =>
        prev.map((item) => {
          if (item.modelKey !== modelKey) return item;
          return {
            ...item,
            distanceMeters: item.distanceMeters * ratio,
            sceneDistance: item.sceneDistance * ratio,
            normalizationFactor: nextUnitScale,
            a: {
              ...item.a,
              rootPointMeters: {
                x: item.a.rootPointMeters.x * ratio,
                y: item.a.rootPointMeters.y * ratio,
                z: item.a.rootPointMeters.z * ratio
              }
            },
            b: {
              ...item.b,
              rootPointMeters: {
                x: item.b.rootPointMeters.x * ratio,
                y: item.b.rootPointMeters.y * ratio,
                z: item.b.rootPointMeters.z * ratio
              }
            },
            pointA: {
              x: item.pointA.x * ratio,
              y: item.pointA.y * ratio,
              z: item.pointA.z * ratio
            },
            pointB: {
              x: item.pointB.x * ratio,
              y: item.pointB.y * ratio,
              z: item.pointB.z * ratio
            }
          };
        })
      );
    },
    []
  );

  return (
    <InspectionDataContext.Provider
      value={{
        measurements,
        addMeasurement,
        removeMeasurement,
        clearMeasurements,
        rescaleMeasurementsForModel,
        auditSnapshot,
        setAuditSnapshot,
        isBriefModalOpen,
        setIsBriefModalOpen,
        selectedBriefId,
        setSelectedBriefId,
        selectedBriefPresetId,
        setSelectedBriefPresetId,
        activeOverlayDrawer,
        setActiveOverlayDrawer,
        mobileStudioTab,
        setMobileStudioTab,
        isStudioChromeHidden,
        setIsStudioChromeHidden
      }}
    >
      {children}
    </InspectionDataContext.Provider>
  );
};

export const useInspectionData = (): InspectionDataContextType => {
  const context = useContext(InspectionDataContext);
  if (!context) {
    throw new Error('useInspectionData must be used within an InspectionDataProvider');
  }
  return context;
};
