import { City } from '@/types';

/**
 * Strictly configured for Bukhara, Uzbekistan only.
 */
export const BUKHARA_LOCATION: City = {
  id: 'bukhara',
  name: 'Bukhara',
  region: 'Bukhara',
  country: 'Uzbekistan',
  state: 'Bukhara, Uzbekistan',
  popular: true,
};

export const MOCK_CITIES: City[] = [BUKHARA_LOCATION];
