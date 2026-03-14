import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { FundApiService } from '../../services/fund-api.service';
import { PortfolioStore } from '../../state/portfolio.store';
import { DashboardComponent } from './dashboard.component';

const mockFunds = [
  { id: 1, name: 'FPV Test', minAmount: 50000, category: 'FPV' as const },
  { id: 2, name: 'FIC Test', minAmount: 100000, category: 'FIC' as const }
];

describe('DashboardComponent', () => {
  let fixture: ComponentFixture<DashboardComponent>;
  let component: DashboardComponent;
  let store: PortfolioStore;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardComponent, NoopAnimationsModule],
      providers: [
        PortfolioStore,
        {
          provide: FundApiService,
          useValue: { getFunds: jest.fn().mockReturnValue(of(mockFunds)) }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    store = TestBed.inject(PortfolioStore);
    await store.loadFunds();
    fixture.detectChanges();
  });

  it('should render funds in list', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const cards = compiled.querySelectorAll('.fund');
    expect(cards.length).toBe(2);
  });

  it('should validate amount against min when fund changes', () => {
    component.form.patchValue({ fundId: 1 });
    component.form.controls.amount.setValue(1000);
    expect(component.form.controls.amount.valid).toBe(false);
    component.form.controls.amount.setValue(60000);
    expect(component.form.controls.amount.valid).toBe(true);
  });

  it('should submit subscription and add transaction', () => {
    component.form.patchValue({ fundId: 1, amount: 60000, notification: 'email' });
    component.submitSubscription();
    expect(store.transactions()[0]).toMatchObject({ fundId: 1, type: 'SUBSCRIPTION' });
  });
});
