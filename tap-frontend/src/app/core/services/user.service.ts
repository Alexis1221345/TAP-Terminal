import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { User } from '../models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly url = `${environment.apiUrl}/users`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<User[]> {
    return this.http.get<User[]>(this.url);
  }

  getById(id: string): Observable<User> {
    return this.http.get<User>(`${this.url}/${id}`);
  }

  create(data: Partial<User> & { password: string }): Observable<User> {
    return this.http.post<User>(this.url, data);
  }

  update(id: string, data: Partial<User>): Observable<User> {
    return this.http.put<User>(`${this.url}/${id}`, data);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  uploadPhoto(file: File): Observable<{ url: string }> {
    const form = new FormData();
    form.append('photo', file);
    return this.http.post<{ url: string }>(`${this.url}/upload-photo`, form);
  }

  exportPdf(): void {
    window.open(`${this.url}/export/pdf?token=${localStorage.getItem('tap_token')}`, '_blank');
  }

  exportExcel(): void {
    window.open(`${this.url}/export/excel?token=${localStorage.getItem('tap_token')}`, '_blank');
  }
}
