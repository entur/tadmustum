import { useConfig } from '../../../contexts/ConfigContext.tsx';
import api from '../../../shared/api/api.tsx';
import { useAuth } from 'react-oidc-context';
import type { Extrajourney } from '../../../shared/model/Extrajourney.tsx';
import type { AppError } from '../../../shared/error-message/AppError.tsx';

export const useCreateOrUpdateExtrajourney = () => {
  const config = useConfig();
  const auth = useAuth();

  return (trip: Extrajourney): Promise<{ data?: string; error?: AppError }> =>
    api(config, auth).createOrUpdateExtrajourney(trip)();
};
