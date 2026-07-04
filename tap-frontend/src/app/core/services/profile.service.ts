import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Profile } from '../models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly url = `${environment.apiUrl}/profiles`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<Profile[]> {
    return this.http.get<Profile[]>(this.url);
  }

  getById(id: string): Observable<Profile> {
    return this.http.get<Profile>(`${this.url}/${id}`);
  }

  create(data: Partial<Profile>): Observable<Profile> {
    return this.http.post<Profile>(this.url, data);
  }

  update(id: string, data: Partial<Profile>): Observable<Profile> {
    return this.http.put<Profile>(`${this.url}/${id}`, data);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  exportPdf(): void {
    window.open(`${this.url}/export/pdf?token=${localStorage.getItem('tap_token')}`, '_blank');
  }

  exportExcel(): void {
    window.open(`${this.url}/export/excel?token=${localStorage.getItem('tap_token')}`, '_blank');
  }
}
