import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { finalize } from 'rxjs';

interface ServiceRequest {
  id: number;
  client_name: string;
  phone: string;
  service: string;
  scheduled_date?: string | null;
  status: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <main style="max-width: 780px; margin: 2rem auto; font-family: sans-serif;">
      <h1>Mini-CRM</h1>

      <form (ngSubmit)="createRequest()" style="display: grid; gap: 0.5rem; margin-bottom: 1.5rem;">
        <input [(ngModel)]="form.client_name" name="client_name" placeholder="Nom client" required />
        <input [(ngModel)]="form.phone" name="phone" placeholder="Téléphone" required />
        <input [(ngModel)]="form.service" name="service" placeholder="Service" required />
        <input [(ngModel)]="form.scheduled_date" name="scheduled_date" placeholder="Date (ex: 2026-12-28)" />
        <button type="submit" [disabled]="saving()">{{ saving() ? 'Envoi...' : 'Ajouter' }}</button>
      </form>

      <ul>
        @for (item of requests(); track item.id) {
          <li style="margin-bottom: 0.5rem;">
            <strong>{{ item.client_name }}</strong> — {{ item.service }} ({{ item.status }})
            <button type="button" [disabled]="saving()" (click)="deleteRequest(item.id)">Supprimer</button>
          </li>
        }
      </ul>
    </main>
  `,
})
export class App implements OnInit {
  private http = inject(HttpClient);
  requests = signal<ServiceRequest[]>([]);
  saving = signal(false);
  form = { client_name: '', phone: '', service: '', scheduled_date: '' };

  ngOnInit() {
    this.loadRequests();
  }

  loadRequests() {
    this.http.get<ServiceRequest[]>('/api/requests').subscribe((data) => {
      this.requests.set(data);
    });
  }

  createRequest() {
    if (this.saving()) return;
    this.saving.set(true);

    const payload = {
      client_name: this.form.client_name.trim(),
      phone: this.form.phone.trim(),
      service: this.form.service.trim(),
      scheduled_date: this.form.scheduled_date ? this.form.scheduled_date.trim() : null,
    };

    this.http
      .post<ServiceRequest>('/api/requests', payload)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.form = { client_name: '', phone: '', service: '', scheduled_date: '' };
          this.loadRequests();
        },
        error: (err) => console.error('POST /api/requests failed:', err),
      });
  }

  deleteRequest(id: number) {
    if (this.saving()) return;
    this.saving.set(true);

    this.http
      .delete(`/api/requests/${id}`)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => this.loadRequests(),
        error: (err) => console.error('DELETE /api/requests failed:', err),
      });
  }
}