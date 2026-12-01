import type { EstimatedCalls } from './EstimatedCalls.tsx';
import type { SimpleContactStructure } from './SimpleContactStructure.tsx';

export interface EstimatedVehicleJourney {
  recordedAtTime: string;
  lineRef: string;
  directionRef: string;
  framedVehicleJourneyRef?: { dataFrameRef?: string; datedVehicleJourneyRef?: string };
  cancellation: boolean;
  estimatedVehicleJourneyCode: string;
  extraJourney: boolean;
  vehicleMode: string;
  routeRef: string;
  publishedLineName: string;
  groupOfLinesRef: string;
  externalLineRef?: string;
  operatorRef: string;
  monitored: boolean;
  dataSource: string;
  estimatedCalls: EstimatedCalls;
  isCompleteStopSequence: boolean;
  publicContact: SimpleContactStructure;
}
