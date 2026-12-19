import { FinanceData, Account, Transaction, UserSettings } from './types';
import { DEFAULT_CATEGORIES, CategoryDefinition } from './constants';

const LEGACY_STORAGE_KEYS = [
  'artyx_ceo_money_management_data_v1',
  'artyx_ceo_money_management_data_v2',
];
const STORAGE_KEY = 'artyx_ceo_money_management_data_v3';

export const INITIAL_EMPTY_DATA: FinanceData = {
  settings: {
    currency: 'BDT',
    currencySymbol: '৳',
    theme: 'dark',
    name: 'Executive Portfolio',
    hideBalances: false,
  },
  categories: DEFAULT_CATEGORIES,
  accounts: [],
  budgets: [],
  goals: [],
  recurringBills: [],
  transactions: [],
};

// Kept as alias for backwards compatibility with any existing imports
export const INITIAL_SAMPLE_DATA: FinanceData = INITIAL_EMPTY_DATA;

export function clearLegacyFinanceCache(): void {
  if (typeof window === 'undefined') return;
  try {
    for (const key of LEGACY_STORAGE_KEYS) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadFinanceData(): FinanceData {
  if (typeof window === 'undefined') {
    return INITIAL_EMPTY_DATA;
  }

  // Always drop legacy v1 cache that contained old dummy sample records
  clearLegacyFinanceCache();

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return INITIAL_EMPTY_DATA;
    }

    const parsed: FinanceData = JSON.parse(raw);

    const cleanSettings: UserSettings = {
      ...INITIAL_EMPTY_DATA.settings,
      ...parsed.settings,
      currency: parsed.settings?.currency || 'BDT',
      currencySymbol: (parsed.settings?.currencySymbol ?? '৳').replace(/\$/g, ''),
    };

    const cleanAccounts = Array.isArray(parsed.accounts)
      ? parsed.accounts.map((acc) => ({
          ...acc,
          currency: acc.currency ? acc.currency.replace(/\$/g, '') : cleanSettings.currency,
        }))
      : [];

    const cleanTransactions = Array.isArray(parsed.transactions)
      ? parsed.transactions.map((tx) => ({
          ...tx,
          currency: tx.currency ? tx.currency.replace(/\$/g, '') : cleanSettings.currency,
        }))
      : [];

    let loadedCategories: CategoryDefinition[] =
      Array.isArray(parsed.categories) && parsed.categories.length > 0
        ? parsed.categories
        : DEFAULT_CATEGORIES;

    const existingCatNames = new Set(loadedCategories.map((c) => c.name.toLowerCase()));
    const missingDefaults = DEFAULT_CATEGORIES.filter((dc) => !existingCatNames.has(dc.name.toLowerCase()));
    if (missingDefaults.length > 0) {
      loadedCategories = [...loadedCategories, ...missingDefaults];
    }

    return {
      settings: cleanSettings,
      accounts: cleanAccounts,
      transactions: cleanTransactions,
      budgets: Array.isArray(parsed.budgets) ? parsed.budgets : [],
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      recurringBills: Array.isArray(parsed.recurringBills) ? parsed.recurringBills : [],
      categories: loadedCategories,
    };
  } catch (err) {
    console.error('Failed to parse financial data from localStorage:', err);
    return INITIAL_EMPTY_DATA;
  }
}

export function saveFinanceData(data: FinanceData): void {
  if (typeof window === 'undefined') return;
  try {
    clearLegacyFinanceCache();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    window.dispatchEvent(new Event('finance_data_updated'));
  } catch (err) {
    console.error('Failed to save financial data to localStorage:', err);
  }
}

export function resetToSampleData(): FinanceData {
  return clearAllData();
}

export function clearAllData(): FinanceData {
  const blank: FinanceData = {
    settings: { ...INITIAL_EMPTY_DATA.settings },
    categories: DEFAULT_CATEGORIES,
    accounts: [],
    transactions: [],
    budgets: [],
    goals: [],
    recurringBills: [],
  };
  saveFinanceData(blank);
  return blank;
}

export function exportDataAsJSON(data: FinanceData): string {
  return JSON.stringify(data, null, 2);
}

export function importDataFromJSON(jsonString: string): FinanceData {
  const parsed = JSON.parse(jsonString) as FinanceData;
  if (!parsed.accounts || !parsed.transactions) {
    throw new Error('Invalid financial backup format.');
  }

  if (!parsed.categories || !Array.isArray(parsed.categories)) {
    parsed.categories = DEFAULT_CATEGORIES;
  }

  saveFinanceData(parsed);
  return parsed;
}

export function exportTransactionsAsCSV(transactions: Transaction[], accounts: Account[]): string {
  const accountMap = new Map(accounts.map((a) => [a.id, a.name]));
  const headers = ['Date', 'Type', 'Amount', 'Currency', 'Category', 'Account', 'To Account', 'Payee', 'Note', 'Tags'];

  const rows = transactions.map((tx) => [
    tx.date,
    tx.type,
    tx.amount.toFixed(2),
    tx.currency,
    `"${(tx.category || '').replace(/"/g, '""')}"`,
    `"${(accountMap.get(tx.accountId) || tx.accountId).replace(/"/g, '""')}"`,
    tx.toAccountId ? `"${(accountMap.get(tx.toAccountId) || tx.toAccountId).replace(/"/g, '""')}"` : '',
    `"${(tx.payee || '').replace(/"/g, '""')}"`,
    `"${(tx.note || '').replace(/"/g, '""')}"`,
    `"${(tx.tags || []).join('; ')}"`,
  ]);

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
