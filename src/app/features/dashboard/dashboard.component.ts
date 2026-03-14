import { CurrencyPipe, DatePipe, NgClass, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatChipListboxChange, MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Fund, Holding, NotificationMethod, Transaction } from '../../models/fund.model';
import { PortfolioStore } from '../../state/portfolio.store';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CurrencyPipe,
    DatePipe,
    NgClass,
    NgFor,
    NgIf,
    ReactiveFormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatCardModule,
    MatChipsModule,
    MatDividerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatListModule,
    MatProgressBarModule,
    MatSelectModule,
    MatSnackBarModule,
    MatTableModule,
    MatTooltipModule
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {
  private readonly store = inject(PortfolioStore);
  private readonly fb = inject(FormBuilder);
  private readonly snackBar = inject(MatSnackBar);

  readonly funds = this.store.funds;
  readonly balance = this.store.balance;
  readonly holdings = this.store.holdings;
  readonly transactions = this.store.transactions;
  readonly loading = this.store.loading;
  readonly error = this.store.error;
  readonly portfolioValue = this.store.portfolioValue;

  readonly filteredFunds = computed<Fund[]>(() => this.funds());

  readonly form = this.fb.nonNullable.group({
    fundId: [null as number | null, Validators.required],
    amount: [null as number | null, [Validators.required, Validators.min(1)]],
    notification: ['email' as NotificationMethod, Validators.required]
  });

  readonly displayedColumns = ['type', 'fund', 'amount', 'notification', 'date'];

  constructor() {
    this.form.controls.fundId.valueChanges.pipe(takeUntilDestroyed()).subscribe((fundId) => {
      const fund = this.funds().find((f) => f.id === fundId);
      const min = fund?.minAmount ?? 1;
      this.form.controls.amount.setValidators([Validators.required, Validators.min(min)]);
      this.form.controls.amount.updateValueAndValidity({ emitEvent: false });
    });
  }

  ngOnInit(): void {
    void this.store.loadFunds();
  }

  get selectedFund(): Fund | null {
    const id = this.form.controls.fundId.value;
    return this.funds().find((f) => f.id === id) ?? null;
  }

  get holdingsDetailed(): Array<Holding & { fund: Fund | undefined }> {
    return this.holdings().map((h) => ({
      ...h,
      fund: this.funds().find((f) => f.id === h.fundId)
    }));
  }

  submitSubscription(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { fundId, notification } = this.form.getRawValue();
    const amount = Number(this.form.controls.amount.value);
    if (!fundId || Number.isNaN(amount)) {
      return;
    }

    const result = this.store.subscribeToFund(fundId, amount, notification);
    if (result.ok) {
      this.snackBar.open(result.message, 'Cerrar', { duration: 3000 });
      this.form.reset({ fundId: null, amount: null, notification: 'email' });
      this.form.markAsPristine();
      this.form.markAsUntouched();
    } else {
      this.snackBar.open(result.message, 'Entendido', { duration: 3500 });
    }
  }

  cancelParticipation(fundId: number): void {
    const result = this.store.cancelParticipation(fundId);
    const duration = 3000;
    this.snackBar.open(result.message, 'Cerrar', { duration });
  }

  reloadFunds(): void {
    this.store.clearError();
    void this.store.loadFunds(true);
  }

  hasError(path: keyof typeof this.form.controls, error: string): boolean {
    const control = this.form.controls[path];
    return control.invalid && control.hasError(error) && (control.dirty || control.touched);
  }

  badgeForType(type: Transaction['type']): string {
    return type === 'SUBSCRIPTION' ? 'Alta' : 'Baja';
  }

  chipColor(category: Fund['category']): string {
    return category === 'FPV' ? 'primary' : 'accent';
  }

  formatCurrency(amount: number | null): string {
    const formatter = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
    return amount === null ? '-' : formatter.format(amount);
  }
}
