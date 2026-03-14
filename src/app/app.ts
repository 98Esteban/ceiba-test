import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterOutlet } from '@angular/router';
import { PortfolioStore } from './state/portfolio.store';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, MatToolbarModule, CurrencyPipe],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  private readonly store = inject(PortfolioStore);
  protected readonly title = signal('test-ceiba');
  readonly balance = this.store.balance;
}
