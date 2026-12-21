import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseSiriEtXml } from './parseSiriEtXml';

const SIRI = `<?xml version="1.0" encoding="UTF-8"?>
<Siri xmlns="http://www.siri.org.uk/siri" xmlns:gml="http://www.opengis.net/gml/3.2" version="2.1">
  <ServiceDelivery>
    <EstimatedTimetableDelivery version="2.1">
      <EstimatedJourneyVersionFrame>
        <EstimatedVehicleJourney>
          <RecordedAtTime>2027-11-24T10:00:00+01:00</RecordedAtTime>
          <LineRef>ATB:Line:1</LineRef>
          <DirectionRef>0</DirectionRef>
          <EstimatedVehicleJourneyCode>ATB:ServiceJourney:1</EstimatedVehicleJourneyCode>
          <ExtraJourney>true</ExtraJourney>
          <VehicleMode>bus</VehicleMode>
          <OperatorRef>ATB:Operator:1</OperatorRef>
          <PublicContact>
            <Url>https://example.org/trips/1?pickup={from}&amp;dropoff={to}</Url>
          </PublicContact>
          <Monitored>true</Monitored>
          <DataSource>ATB</DataSource>
          <EstimatedCalls>
            <EstimatedCall>
              <StopPointRef>ATB:StopPoint:home</StopPointRef>
              <Order>1</Order>
              <StopPointName>Home</StopPointName>
              <AimedDepartureTime>2027-11-25T07:00:00+01:00</AimedDepartureTime>
              <ExpectedDepartureTime>2027-11-25T07:00:00+01:00</ExpectedDepartureTime>
              <DepartureBoardingActivity>boarding</DepartureBoardingActivity>
              <DepartureStopAssignment>
                <ExpectedFlexibleArea>
                  <CircularArea id="home">
                    <Longitude>10.817091</Longitude>
                    <Latitude>59.904178</Latitude>
                    <Radius>1</Radius>
                  </CircularArea>
                </ExpectedFlexibleArea>
              </DepartureStopAssignment>
              <ExpectedDepartureOccupancy>
                <OnboardCount>1</OnboardCount>
              </ExpectedDepartureOccupancy>
              <ExpectedDepartureCapacities>
                <TotalCapacity>4</TotalCapacity>
              </ExpectedDepartureCapacities>
            </EstimatedCall>
            <EstimatedCall>
              <StopPointRef>ATB:StopPoint:work</StopPointRef>
              <Order>2</Order>
              <StopPointName>Work</StopPointName>
              <AimedArrivalTime>2027-11-25T08:00:00+01:00</AimedArrivalTime>
              <ExpectedArrivalTime>2027-11-25T08:06:00+01:00</ExpectedArrivalTime>
              <LatestExpectedArrivalTime>2027-11-25T08:20:00+01:00</LatestExpectedArrivalTime>
              <ArrivalBoardingActivity>alighting</ArrivalBoardingActivity>
              <ArrivalStopAssignment>
                <ExpectedFlexibleArea>
                  <gml:Polygon gml:id="work">
                    <gml:exterior>
                      <gml:LinearRing>
                        <gml:posList>59.74 10.19 59.75 10.19 59.75 10.20 59.74 10.19</gml:posList>
                      </gml:LinearRing>
                    </gml:exterior>
                  </gml:Polygon>
                </ExpectedFlexibleArea>
              </ArrivalStopAssignment>
            </EstimatedCall>
          </EstimatedCalls>
        </EstimatedVehicleJourney>
      </EstimatedJourneyVersionFrame>
    </EstimatedTimetableDelivery>
  </ServiceDelivery>
</Siri>`;

describe('parseSiriEtXml', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2027-11-24T12:00:00.000Z'), toFake: ['Date'] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('maps each EstimatedVehicleJourney to createOrUpdateExtrajourney input', () => {
    expect(parseSiriEtXml(SIRI)).toEqual([
      {
        estimatedVehicleJourney: {
          recordedAtTime: '2027-11-24T12:00:00.000Z',
          lineRef: 'ATB:Line:1',
          directionRef: '0',
          estimatedVehicleJourneyCode: 'ATB:ServiceJourney:1',
          extraJourney: true,
          vehicleMode: 'bus',
          operatorRef: 'ATB:Operator:1',
          publicContact: { url: 'https://example.org/trips/1?pickup={from}&dropoff={to}' },
          monitored: true,
          dataSource: 'ATB',
          estimatedCalls: {
            estimatedCall: [
              {
                stopPointRef: 'ATB:StopPoint:home',
                order: 1,
                stopPointName: 'Home',
                aimedDepartureTime: '2027-11-25T07:00:00+01:00',
                expectedDepartureTime: '2027-11-25T07:00:00+01:00',
                departureBoardingActivity: 'boarding',
                departureStopAssignment: {
                  expectedFlexibleArea: {
                    circularArea: { latitude: 59.904178, longitude: 10.817091, radius: 1 },
                  },
                },
                expectedDepartureOccupancy: [{ onboardCount: 1 }],
                expectedDepartureCapacities: [{ totalCapacity: 4 }],
              },
              {
                stopPointRef: 'ATB:StopPoint:work',
                order: 2,
                stopPointName: 'Work',
                aimedArrivalTime: '2027-11-25T08:00:00+01:00',
                expectedArrivalTime: '2027-11-25T08:06:00+01:00',
                latestExpectedArrivalTime: '2027-11-25T08:20:00+01:00',
                arrivalBoardingActivity: 'alighting',
                // The last stop's ArrivalStopAssignment, as nunamnir keeps one area per stop.
                departureStopAssignment: {
                  expectedFlexibleArea: {
                    polygon: {
                      exterior: { posList: '59.74 10.19 59.75 10.19 59.75 10.20 59.74 10.19' },
                    },
                  },
                },
                expectedDepartureOccupancy: [],
                expectedDepartureCapacities: [],
              },
            ],
          },
        },
      },
    ]);
  });

  it('numbers calls by position when they have no Order', () => {
    const [trip] = parseSiriEtXml(`
      <EstimatedVehicleJourney xmlns="http://www.siri.org.uk/siri">
        <EstimatedCalls>
          <EstimatedCall><StopPointName>Home</StopPointName></EstimatedCall>
          <EstimatedCall><StopPointName>Work</StopPointName></EstimatedCall>
        </EstimatedCalls>
      </EstimatedVehicleJourney>`);

    expect(trip.estimatedVehicleJourney.estimatedCalls.estimatedCall.map(c => c.order)).toEqual([
      1, 2,
    ]);
  });

  it('rejects a file that is not SIRI ET', () => {
    expect(() => parseSiriEtXml('not xml')).toThrow('The file is not valid XML.');
    expect(() => parseSiriEtXml('<Siri/>')).toThrow('The file has no EstimatedVehicleJourney.');
  });
});
