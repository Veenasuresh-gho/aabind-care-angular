import {
  Component,
  Input,
  ChangeDetectionStrategy,
  signal,
  inject,
  OnInit,
} from '@angular/core';

import { NgOptimizedImage } from '@angular/common';
import { Router } from '@angular/router';

import { StatusBadge } from '../../../../components/status-badge/status-badge';
import { CancelAppointment } from '../../../../components/cancel-appointment/cancel-appointment';
import { Dialog } from '../../../../components/dialog/dialog';
import { ByStander } from './by-stander/by-stander';
import { tags } from '../../../../models/gho-model';
import { GHOService } from '../../../../services/gho.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-upcoming-appointment-card',
  standalone: true,
  imports: [
    StatusBadge,
    NgOptimizedImage,
    CancelAppointment,
    Dialog,
    ByStander
  ],
  templateUrl: './upcoming-appointment-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UpcomingAppointmentCard implements OnInit {

  private readonly router = inject(Router);
  private srv = inject(GHOService);
  private toastr = inject(ToastrService);
  @Input() appointment: any;
  @Input() isLoading = false;
  @Input() patientId: any;

  showCancelDialog = signal(false);
  showBystanderDialog = signal(false);
  bystanders = signal<any[]>([]);
  ngOnInit(): void {
    this.getBystander();
  }

  get paymentStatus(): string {
    return this.appointment?.PayStatus?.trim()?.toLowerCase() || 'unknown';
  }

  openBystanderDialog(): void {
    this.showBystanderDialog.set(true);
  }


  handleViewClick(): void {
    this.router.navigate([
      '/appointments',
      this.appointment.ID,
    ]);
  }

  openCancelDialog(): void {
    this.showCancelDialog.set(true);
  }

  closeCancelDialog(): void {
    this.showCancelDialog.set(false);
  }

  refetchAppointments(): void {
    this.showCancelDialog.set(false);
  }


  getBystander(): void {
    const tv: tags[] = [
      { T: 'dk1', V: this.appointment?.ID },
      { T: 'c10', V: '5' }
    ];

    this.srv.getdata('bystander', tv).subscribe({
      next: (r) => {
        this.bystanders.set(r.Data?.[0] ?? []);
      },
      error: (err) => {
        console.error('Bystander API Error:', err);
        this.toastr.error('Failed to load bystander details');
      }
    });
  }

  onBystanderSaved(data: any): void {
    this.showBystanderDialog.set(false);
    this.getBystander();
  }

  deleteBystander(person: any): void {
    const tv: tags[] = [
      {
        T: 'dk1',
        V: person.ByStanderID
      },
      {
        T: 'c10',
        V: '4'
      }
    ];
    this.srv.getdata('bystander', tv).subscribe({
      next: (r) => {
        if (r.Status === 1) {
          this.toastr.success('Bystander deleted successfully');
          this.getBystander();
        } else {
          this.toastr.error(r.Error || 'Failed to delete bystander');
        }
      },
      error: (err) => {
        console.error('Delete Bystander Error:', err);
        this.toastr.error('Failed to delete bystander');
      }
    });
  }
}