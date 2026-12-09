import type { DepartureStopAssignment } from './DepartureStopAssignment.tsx';
import type { VehicleOccupancyStructure } from './VehicleOccupancyStructure.tsx';
import type { PassengerCapacityStructure } from './PassengerCapacityStructure.tsx';

export interface EstimatedCall {
  stopPointRef: string;
  order: number;
  stopPointName: string;
  cancellation?: boolean;
  requestStop?: boolean;
  destinationDisplay: string;
  aimedArrivalTime?: string;
  expectedArrivalTime?: string;
  latestExpectedArrivalTime?: string;
  aimedDepartureTime?: string;
  expectedDepartureTime?: string;
  arrivalStatus?: string;
  arrivalBoardingActivity?: string;
  departureStatus?: string;
  departureBoardingActivity?: string;
  departureStopAssignment: DepartureStopAssignment;
  expectedDepartureOccupancy?: VehicleOccupancyStructure[];
  expectedDepartureCapacities?: PassengerCapacityStructure[];
}
