export type BankAccount = {
  id: number;
  type: string;
  balance: number;
};

export type BankLogin = {
  firstName: string;
  accounts: BankAccount[];
};

export type BillPayReceipt = {
  payeeName: string;
  amount: number;
  accountId: number;
};

export const STORE_PAYEE_NAME = "Daily Basket";
export const BANK_USERNAME = "john";
export const BANK_PASSWORD = "demo";
