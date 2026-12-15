import type { AgiotaDatabase, Settlement, Transaction } from '../types/domain';

export type DbMutationAction =
  | { action: 'addTransaction'; payload: Transaction }
  | { action: 'updateTransaction'; payload: Transaction }
  | { action: 'deleteTransaction'; payload: { id: string } }
  | { action: 'addSettlement'; payload: Settlement }
  | { action: 'deleteSettlement'; payload: { id: string } };

export const EMPTY_DATABASE: AgiotaDatabase = {
  transactions: [],
  settlements: [],
};

export function normalizeDatabase(raw: unknown): AgiotaDatabase {
  if (!raw || typeof raw !== 'object') {
    return { transactions: [], settlements: [] };
  }
  const obj = raw as Partial<AgiotaDatabase>;
  return {
    transactions: Array.isArray(obj.transactions) ? obj.transactions : [],
    settlements: Array.isArray(obj.settlements) ? obj.settlements : [],
  };
}

export function applyDbMutation(
  db: AgiotaDatabase,
  mutation: DbMutationAction,
): AgiotaDatabase {
  switch (mutation.action) {
    case 'addTransaction':
      return {
        ...db,
        transactions: [...db.transactions, mutation.payload],
      };
    case 'updateTransaction':
      return {
        ...db,
        transactions: db.transactions.map((item) =>
          item.id === mutation.payload.id ? mutation.payload : item,
        ),
      };
    case 'deleteTransaction':
      return {
        ...db,
        transactions: db.transactions.filter(
          (item) => item.id !== mutation.payload.id,
        ),
      };
    case 'addSettlement':
      return {
        ...db,
        settlements: [...db.settlements, mutation.payload],
      };
    case 'deleteSettlement':
      return {
        ...db,
        settlements: db.settlements.filter(
          (item) => item.id !== mutation.payload.id,
        ),
      };
  }
}
