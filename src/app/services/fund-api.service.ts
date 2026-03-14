import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { Fund, FundCategory } from '../models/fund.model';

interface FundDto {
  id: number;
  name: string;
  minAmount: number;
  category: FundCategory;
}

@Injectable({ providedIn: 'root' })
export class FundApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api';

  getFunds(): Observable<Fund[]> {
    return this.http.get<FundDto[]>(`${this.baseUrl}/funds.json`).pipe(
      map((items) =>
        items.map((item) => ({
          ...item,
          minAmount: Number(item.minAmount)
        }))
      )
    );
  }
}
