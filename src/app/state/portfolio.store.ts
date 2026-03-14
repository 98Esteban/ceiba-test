import { Injectable, Signal, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Fund, Holding, NotificationMethod, Transaction } from '../models/fund.model';
import { FundApiService } from '../services/fund-api.service';

@Injectable({ providedIn: 'root' })
export class PortfolioStore {
  private readonly fundApi = inject(FundApiService);

  private readonly fundsSignal = signal<Fund[]>([]);
  private readonly balanceSignal = signal<number>(500_000);
  private readonly holdingsSignal = signal<Holding[]>([]);
  private readonly transactionsSignal = signal<Transaction[]>([]);
  private readonly loadingSignal = signal<boolean>(false);
  private readonly errorSignal = signal<string | null>(null);

  readonly funds = this.fundsSignal.asReadonly();
  readonly balance = this.balanceSignal.asReadonly();
  readonly holdings = this.holdingsSignal.asReadonly();
  readonly transactions = this.transactionsSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  readonly portfolioValue: Signal<number> = computed(() =>
    this.holdingsSignal().reduce((acc, item) => acc + item.amount, 0)
  );

  readonly totalTransactions: Signal<number> = computed(() => this.transactionsSignal().length);

  private loadedOnce = false;

  async loadFunds(force = false): Promise<void> {
    if (this.loadedOnce && !force) {
      return;
    }
    this.loadingSignal.set(true);
    this.errorSignal.set(null);
    try {
      const funds = await firstValueFrom(this.fundApi.getFunds());
      this.fundsSignal.set(funds);
      this.loadedOnce = true;
    } catch (error) {
      console.error('Error loading funds', error);
      this.errorSignal.set('No pudimos cargar los fondos. Intenta nuevamente.');
    } finally {
      this.loadingSignal.set(false);
    }
  }

  subscribeToFund(fundId: number, amount: number, method: NotificationMethod): { ok: boolean; message: string } {
    const numericAmount = Number(amount);
    const fund = this.fundsSignal().find((f) => f.id === fundId);
    if (!fund) {
      return { ok: false, message: 'Fondo no encontrado' };
    }

    if (numericAmount < fund.minAmount) {
      return { ok: false, message: `El monto mínimo para este fondo es ${this.formatCurrency(fund.minAmount)}.` };
    }

    if (numericAmount > this.balanceSignal()) {
      this.errorSignal.set('Saldo insuficiente para realizar la suscripción.');
      return { ok: false, message: 'Saldo insuficiente.' };
    }

    const updatedBalance = this.balanceSignal() - numericAmount;
    this.balanceSignal.set(updatedBalance);

    const currentHoldings = this.holdingsSignal();
    const existing = currentHoldings.find((h) => h.fundId === fundId);
    const updatedHoldings = existing
      ? currentHoldings.map((h) => (h.fundId === fundId ? { ...h, amount: h.amount + numericAmount } : h))
      : [...currentHoldings, { fundId, amount: numericAmount }];

    this.holdingsSignal.set(updatedHoldings);
    this.appendTransaction({
      id: this.createId(),
      fundId: fund.id,
      fundName: fund.name,
      amount: numericAmount,
      type: 'SUBSCRIPTION',
      notificationMethod: method,
      createdAt: new Date().toISOString()
    });

    this.errorSignal.set(null);
    return { ok: true, message: 'Suscripción registrada con éxito.' };
  }

  cancelParticipation(fundId: number): { ok: boolean; message: string } {
    const holding = this.holdingsSignal().find((h) => h.fundId === fundId);
    const fund = this.fundsSignal().find((f) => f.id === fundId);
    if (!holding || !fund) {
      return { ok: false, message: 'No hay participación registrada para este fondo.' };
    }

    this.holdingsSignal.set(this.holdingsSignal().filter((h) => h.fundId !== fundId));
    this.balanceSignal.set(this.balanceSignal() + holding.amount);

    this.appendTransaction({
      id: this.createId(),
      fundId: fund.id,
      fundName: fund.name,
      amount: holding.amount,
      type: 'CANCELLATION',
      createdAt: new Date().toISOString()
    });

    this.errorSignal.set(null);
    return { ok: true, message: 'Participación cancelada y saldo actualizado.' };
  }

  clearError(): void {
    this.errorSignal.set(null);
  }

  private appendTransaction(tx: Transaction): void {
    this.transactionsSignal.update((txs) => [tx, ...txs]);
  }

  private createId(): string {
    return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2);
  }

  private formatCurrency(value: number): string {
    return value.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
  }
}
