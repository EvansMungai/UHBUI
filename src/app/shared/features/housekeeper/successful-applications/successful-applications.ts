import { Component } from '@angular/core';
import { Table } from '../../../components/table/table';
import { HttpErrorResponse, httpResource } from '@angular/common/http';
import { ApplicationData } from '../../../../core/models/application';
import { environment } from '../../../../../environments/environment';
import { TableColumn } from '../../../../core/interfaces/Table';

@Component({
  imports: [Table],
  selector: 'app-successful-applications',
  styleUrl: './successful-applications.css',
  templateUrl: './successful-applications.html',
})
export class SuccessfulApplications {
  applicationResource = httpResource<ApplicationData[]>(() => {
    return {
      url: `${environment.apiUrl}/accepted-applications`,
      method: 'GET'
    }
  });
  applicationData = this.applicationResource.value;

  tableColumns: TableColumn<ApplicationData>[] = [
    { key: 'applicationPeriod', label: "Application period" },
    { key: 'registrationNo', label: "Registration number" },
    { key: 'status', label: "Status", status: true }
  ];
  isNotFoundError(error: Error | null): boolean {
    return error instanceof HttpErrorResponse && error.status === 404;
  }
}
