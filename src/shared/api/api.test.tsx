import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthState } from 'react-oidc-context';
import type { Config } from '../../contexts/ConfigContext.tsx';
import type { Extrajourney } from '../model/Extrajourney.tsx';
import api from './api';

const config = {
  'carpool-messages-api': 'https://api.example.com/carpool-messages/v1/graphql',
  'journey-planner-api': 'https://api.example.com/journey-planner/v3/graphql',
} as Config;
const auth = { user: { access_token: 'token' } } as AuthState;
const trip = {
  estimatedVehicleJourney: {
    dataSource: 'ENT',
    estimatedVehicleJourneyCode: 'ENT:ServiceJourney:1',
  },
} as Extrajourney;

const jsonResponse = (body: unknown) =>
  new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } });

describe('api', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const fetchMock = () => globalThis.fetch as ReturnType<typeof vi.fn>;

  it('returns the mutation result', async () => {
    fetchMock().mockResolvedValueOnce(
      jsonResponse({ data: { createOrUpdateExtrajourney: 'ENT:ServiceJourney:1' } })
    );

    expect(await api(config, auth).cancelExtrajourney(trip)()).toEqual({
      data: 'ENT:ServiceJourney:1',
    });
  });

  it('maps a GraphQL error to its classification', async () => {
    fetchMock().mockResolvedValueOnce(
      jsonResponse({
        data: null,
        errors: [
          {
            message: 'Not allowed',
            path: ['createOrUpdateExtrajourney'],
            extensions: { classification: 'FORBIDDEN' },
          },
        ],
      })
    );

    expect(await api(config, auth).cancelExtrajourney(trip)()).toEqual({
      error: { message: 'Not allowed', code: 'FORBIDDEN', details: ['createOrUpdateExtrajourney'] },
    });
  });

  it('maps a failed request to NETWORK_ERROR', async () => {
    fetchMock().mockRejectedValueOnce(new TypeError('Failed to fetch'));

    const { error } = await api(config, auth).cancelExtrajourney(trip)();

    expect(error?.code).toBe('NETWORK_ERROR');
    expect(error?.message).toBe('Failed to fetch');
  });
});
