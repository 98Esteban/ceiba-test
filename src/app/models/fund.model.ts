export type FundCategory = 'FPV' | 'FIC';

export interface Fund {
  id: number;
  name: string;
  minAmount: number;
  category: FundCategory;
}

export type NotificationMethod = 'email' | 'sms';

export interface Holding {
  fundId: number;
  amount: number;
}

export type TransactionKind = 'SUBSCRIPTION' | 'CANCELLATION';

export interface Transaction {
  id: string;
  fundId: number;
  fundName: string;
  amount: number;
  type: TransactionKind;
  notificationMethod?: NotificationMethod;
  createdAt: string;
}
