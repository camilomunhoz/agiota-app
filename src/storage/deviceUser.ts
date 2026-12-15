import type { ParticipantId } from '../types/domain';

const DEVICE_USER_STORAGE_KEY = 'agiota:default_user';

export function getDefaultDeviceUser(): ParticipantId | null {
  try {
    const raw = window.localStorage.getItem(DEVICE_USER_STORAGE_KEY);
    if (raw === 'ele' || raw === 'ela') {
      return raw;
    }
    return null;
  } catch {
    return null;
  }
}

export function setDefaultDeviceUser(user: ParticipantId | null): void {
  try {
    if (user === null) {
      window.localStorage.removeItem(DEVICE_USER_STORAGE_KEY);
    } else {
      window.localStorage.setItem(DEVICE_USER_STORAGE_KEY, user);
    }
  } catch {
    // Ignore storage quota / private mode errors
  }
}
