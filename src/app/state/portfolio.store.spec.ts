import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { FundApiService } from '../services/fund-api.service';
import { PortfolioStore } from './portfolio.store';
import { NotificationMethod } from '../models/fund.model';

const mockFunds = [
  { id: 1, name: 'FPV Test', minAmount: 50000, category: 'FPV' as const },
  { id: 2, name: 'FIC Test', minAmount: 100000, category: 'FIC' as const }
];

describe('PortfolioStore', () => {
  let store: PortfolioStore;
  let fundApi: jest.Mocked<FundApiService>;
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    TestBed.configureTestingModule({
      providers: [
        PortfolioStore,
        {
          provide: FundApiService,
          useValue: {
            getFunds: jest.fn().mockReturnValue(of(mockFunds))
          }
        }
      ]
    });

    store = TestBed.inject(PortfolioStore);
    fundApi = TestBed.inject(FundApiService) as jest.Mocked<FundApiService>;
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it('should load funds successfully', async () => {
    await store.loadFunds();
    expect(store.funds()).toHaveLength(2);
    expect(store.error()).toBeNull();
  });

  it('should set error when load fails', async () => {
    fundApi.getFunds.mockReturnValueOnce(throwError(() => new Error('network')));
    await store.loadFunds();
    expect(store.error()).toContain('No pudimos cargar los fondos');
  });

  it('should subscribe when amount >= min and balance', async () => {
    await store.loadFunds();
    const result = store.subscribeToFund(1, 60000, 'email');
    expect(result.ok).toBe(true);
    expect(store.balance()).toBe(440000);
    expect(store.holdings()[0]).toEqual({ fundId: 1, amount: 60000 });
    expect(store.transactions()[0]).toMatchObject({ fundId: 1, type: 'SUBSCRIPTION' });
  });

  it('should reject subscription below min', async () => {
    await store.loadFunds();
    const result = store.subscribeToFund(1, 1000, 'sms');
    expect(result.ok).toBe(false);
    expect(store.transactions()).toHaveLength(0);
  });

  it('should cancel participation and refund balance', async () => {
    await store.loadFunds();
    store.subscribeToFund(2, 120000, 'email' as NotificationMethod);
    const result = store.cancelParticipation(2);
    expect(result.ok).toBe(true);
    expect(store.holdings()).toHaveLength(0);
    expect(store.balance()).toBe(500000);
    expect(store.transactions()[0]).toMatchObject({ fundId: 2, type: 'CANCELLATION' });
  });
});
