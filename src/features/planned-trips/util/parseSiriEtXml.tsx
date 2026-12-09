import type { Extrajourney } from '../../../shared/model/Extrajourney.tsx';
import type { EstimatedVehicleJourney } from '../../../shared/model/EstimatedVehicleJourney.tsx';
import type { EstimatedCall } from '../../../shared/model/EstimatedCall.tsx';
import type { DepartureStopAssignment } from '../../../shared/model/DepartureStopAssignment.tsx';

// Elements are found by local name, so any namespace prefix (or none) works.
const children = (parent: Element | undefined, name: string): Element[] =>
  parent ? Array.from(parent.children).filter(child => child.localName === name) : [];

const child = (parent: Element | undefined, name: string): Element | undefined =>
  children(parent, name)[0];

const text = (parent: Element | undefined, name: string): string | undefined =>
  child(parent, name)?.textContent?.trim();

const bool = (parent: Element, name: string): boolean | undefined => {
  const value = text(parent, name);
  return value === undefined ? undefined : value === 'true';
};

const number = (parent: Element | undefined, name: string): number | undefined => {
  const value = text(parent, name);
  return value === undefined ? undefined : Number(value);
};

// nunamnir keeps one area per stop, as departureStopAssignment. The last stop has an
// ArrivalStopAssignment instead, so that is used when there is no departure one.
const stopAssignment = (call: Element): DepartureStopAssignment | undefined => {
  const assignment = child(call, 'DepartureStopAssignment') ?? child(call, 'ArrivalStopAssignment');
  const area = child(assignment, 'ExpectedFlexibleArea');
  if (!area) return undefined;
  const circle = child(area, 'CircularArea');
  const posList = area.getElementsByTagNameNS('*', 'posList')[0]?.textContent?.trim();
  return {
    expectedFlexibleArea: {
      circularArea: circle && {
        latitude: number(circle, 'Latitude') as number,
        longitude: number(circle, 'Longitude') as number,
        // SIRI allows decimals, nunamnir takes whole metres.
        radius: Math.round(number(circle, 'Radius') as number),
      },
      polygon: posList ? { exterior: { posList } } : undefined,
    },
  };
};

const mapCall = (call: Element, index: number) =>
  ({
    stopPointRef: text(call, 'StopPointRef'),
    // Order is optional in SIRI, but nunamnir can't serve a call without one.
    order: number(call, 'Order') ?? index + 1,
    stopPointName: text(call, 'StopPointName'),
    cancellation: bool(call, 'Cancellation'),
    requestStop: bool(call, 'RequestStop'),
    destinationDisplay: text(call, 'DestinationDisplay'),
    aimedArrivalTime: text(call, 'AimedArrivalTime'),
    expectedArrivalTime: text(call, 'ExpectedArrivalTime'),
    latestExpectedArrivalTime: text(call, 'LatestExpectedArrivalTime'),
    aimedDepartureTime: text(call, 'AimedDepartureTime'),
    expectedDepartureTime: text(call, 'ExpectedDepartureTime'),
    arrivalStatus: text(call, 'ArrivalStatus'),
    arrivalBoardingActivity: text(call, 'ArrivalBoardingActivity'),
    departureStatus: text(call, 'DepartureStatus'),
    departureBoardingActivity: text(call, 'DepartureBoardingActivity'),
    departureStopAssignment: stopAssignment(call),
    expectedDepartureOccupancy: children(call, 'ExpectedDepartureOccupancy').map(occupancy => ({
      onboardCount: number(occupancy, 'OnboardCount'),
    })),
    expectedDepartureCapacities: children(call, 'ExpectedDepartureCapacities').map(capacity => ({
      totalCapacity: number(capacity, 'TotalCapacity'),
    })),
  }) as EstimatedCall;

const mapJourney = (journey: Element) => {
  const framedRef = child(journey, 'FramedVehicleJourneyRef');
  const contact = child(journey, 'PublicContact');
  return {
    // Now, like a save in the editor: the upload is the newest version of the trip.
    recordedAtTime: new Date().toISOString(),
    lineRef: text(journey, 'LineRef'),
    directionRef: text(journey, 'DirectionRef'),
    framedVehicleJourneyRef: framedRef && {
      dataFrameRef: text(framedRef, 'DataFrameRef'),
      datedVehicleJourneyRef: text(framedRef, 'DatedVehicleJourneyRef'),
    },
    cancellation: bool(journey, 'Cancellation'),
    estimatedVehicleJourneyCode: text(journey, 'EstimatedVehicleJourneyCode'),
    extraJourney: bool(journey, 'ExtraJourney'),
    vehicleMode: text(journey, 'VehicleMode'),
    routeRef: text(journey, 'RouteRef'),
    publishedLineName: text(journey, 'PublishedLineName'),
    groupOfLinesRef: text(journey, 'GroupOfLinesRef'),
    externalLineRef: text(journey, 'ExternalLineRef'),
    operatorRef: text(journey, 'OperatorRef'),
    monitored: bool(journey, 'Monitored'),
    dataSource: text(journey, 'DataSource'),
    estimatedCalls: {
      estimatedCall: children(child(journey, 'EstimatedCalls'), 'EstimatedCall').map(mapCall),
    },
    isCompleteStopSequence: bool(journey, 'IsCompleteStopSequence'),
    publicContact: contact && {
      phoneNumber: text(contact, 'PhoneNumber'),
      url: text(contact, 'Url'),
    },
  } as EstimatedVehicleJourney;
};

/**
 * The trips in a SIRI ET XML file (a whole Siri document or a bare EstimatedVehicleJourney) as
 * createOrUpdateExtrajourney input. Elements nunamnir can't store, such as ExtraCall,
 * RecordedCalls and Extensions, are left out.
 */
export const parseSiriEtXml = (xml: string): Extrajourney[] => {
  const document = new DOMParser().parseFromString(xml, 'application/xml');
  if (document.getElementsByTagName('parsererror').length) {
    throw new Error('The file is not valid XML.');
  }
  const journeys = Array.from(document.getElementsByTagNameNS('*', 'EstimatedVehicleJourney'));
  if (!journeys.length) {
    throw new Error('The file has no EstimatedVehicleJourney.');
  }
  return journeys.map(journey => ({ estimatedVehicleJourney: mapJourney(journey) }));
};
