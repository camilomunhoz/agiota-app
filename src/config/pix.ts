import type { ParticipantId, ParticipantPixConfig } from '../types/domain';

const env = import.meta.env;

export const PARTICIPANTS: Record<ParticipantId, ParticipantPixConfig> = {
  ele: {
    id: 'ele',
    name: 'Ele',
    pixKey: env.VITE_ELE_PIX_KEY || 'ele@exemplo.com',
    pixName: env.VITE_ELE_PIX_NAME || 'ELE',
    pixCity: env.VITE_ELE_PIX_CITY || 'SAO PAULO',
  },
  ela: {
    id: 'ela',
    name: 'Ela',
    pixKey: env.VITE_ELA_PIX_KEY || 'ela@exemplo.com',
    pixName: env.VITE_ELA_PIX_NAME || 'ELA',
    pixCity: env.VITE_ELA_PIX_CITY || 'SAO PAULO',
  },
};
