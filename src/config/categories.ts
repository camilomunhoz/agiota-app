import type { CategoryId, CurrencyCode } from '../types/domain';

import iconFood from '../assets/figma/icon-food.svg';
import iconMarket from '../assets/figma/icon-market.svg';
import iconOnline from '../assets/figma/icon-online.svg';
import iconUber from '../assets/figma/icon-uber.svg';
import iconParking from '../assets/figma/icon-parking.svg';
import iconGas from '../assets/figma/icon-gas.svg';
import iconTicket from '../assets/figma/icon-ticket.svg';
import iconOthers from '../assets/figma/icon-others.svg';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  icon: string;
}

/** Ordered to match the 3x3 grid in Figma Tela: Pagar2 */
export const CATEGORIES: CategoryMeta[] = [
  { id: 'food', label: 'Comida', icon: iconFood },
  { id: 'market', label: 'Mercado', icon: iconMarket },
  { id: 'online', label: 'Online', icon: iconOnline },
  { id: 'uber', label: 'Transporte', icon: iconUber },
  { id: 'parking', label: 'Estacionamento', icon: iconParking },
  { id: 'gas', label: 'Combustível', icon: iconGas },
  { id: 'ticket', label: 'Lazer', icon: iconTicket },
  { id: 'others', label: 'Outros', icon: iconOthers },
];

export const CATEGORY_MAP: Record<CategoryId, CategoryMeta> = CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<CategoryId, CategoryMeta>,
);

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  label: string;
}

export const CURRENCIES: CurrencyMeta[] = [
  { code: 'BRL', symbol: 'R$', label: 'Real (BRL)' },
  { code: 'USD', symbol: 'US$', label: 'Dólar (USD)' },
  { code: 'ARS', symbol: 'ARS', label: 'Peso Argentino (ARS)' },
];

export const CURRENCY_MAP: Record<CurrencyCode, CurrencyMeta> = CURRENCIES.reduce(
  (acc, c) => {
    acc[c.code] = c;
    return acc;
  },
  {} as Record<CurrencyCode, CurrencyMeta>,
);
