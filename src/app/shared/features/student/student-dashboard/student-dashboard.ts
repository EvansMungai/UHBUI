import { Component, computed, inject } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { StudentData } from '../../../../core/models/student';
import { HttpErrorResponse, httpResource } from '@angular/common/http';
import { environment } from '../../../../../environments/environment';
import { AuthService } from '../../../../core/services/auth';
import { ApplicationData } from '../../../../core/models/application';
import { TableColumn } from '../../../../core/interfaces/Table';
import { Table } from '../../../components/table/table';
import {
  isNotFoundError, loadErrorMessage, newestFirst, REQUEST_TIMEOUT_MS, statusKey, statusNote, statusStyle,
} from '../../../../core/utils/application-status';

type StepState = 'done' | 'current' | 'todo' | 'failed';
interface Step { label: string; state: StepState; }

@Component({
  imports: [Table, RouterLink, NgTemplateOutlet],
  selector: 'app-student-dashboard',
  styleUrl: './student-dashboard.css',
  templateUrl: './student-dashboard.html',
})
export class StudentDashboard {
  private authService = inject(AuthService);
  studentResource = httpResource<StudentData>(() => {
    const regNo = this.authService.getUser()?.regNo;
    if (!regNo) return undefined;

    return {
      url: `${environment.apiUrl}/student`,
      method: 'GET',
      params: { id: regNo },
      timeout: REQUEST_TIMEOUT_MS
    }
  });

  // value() throws while a resource is in error, so every read goes through hasValue().
  studentData = computed(() => this.studentResource.hasValue() ? this.studentResource.value() : undefined);

  applicationResource = httpResource<ApplicationData[]>(() => {
    const regNo = this.authService.getUser()?.regNo;
    if (!regNo) return undefined;

    return {
      url: `${environment.apiUrl}/user-applications`,
      method: 'GET',
      params: { regNo },
      timeout: REQUEST_TIMEOUT_MS
    }
  });
  applications = computed(() => this.applicationResource.hasValue() ? this.applicationResource.value() ?? [] : []);
  applicationColumns: TableColumn<ApplicationData>[] = [
    { key: 'applicationPeriod', label: 'Period' },
    { key: 'preferredHostel', label: 'Hostel' },
    { key: 'status', label: 'Status', status: true },
  ];
  newestFirst = computed(() => newestFirst(this.applications()));
  currentApplication = computed(() => this.newestFirst()[0]);
  private statusKey = computed(() => statusKey(this.currentApplication()));
  status = computed(() => statusStyle(this.currentApplication()));
  statusNote = computed(() => statusNote(this.currentApplication()));
  // The same three stages the landing page describes. Unknown statuses get no tracker.
  steps = computed<Step[]>(() => {
    const submitted: Step = { label: 'Submitted', state: 'done' };
    switch (this.statusKey()) {
      case 'pending':
        return [submitted, { label: 'Under review', state: 'current' }, { label: 'Room allocated', state: 'todo' }];
      case 'accepted':
        return [submitted, { label: 'Accepted', state: 'done' },
          { label: 'Room allocated', state: this.currentApplication()?.roomNo ? 'done' : 'current' }];
      case 'rejected':
        return [submitted, { label: 'Not accepted', state: 'failed' }];
      default:
        return [];
    }
  });
  isRegistered = computed(() => !!this.studentData());
  needsRegistration = computed(() =>
    !this.authService.getUser()?.regNo || this.isNotFoundError(this.studentResource.error() ?? null));

  readonly isNotFoundError = isNotFoundError;
  readonly errorMessage = loadErrorMessage;
}
