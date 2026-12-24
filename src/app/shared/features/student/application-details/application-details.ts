import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { httpResource } from '@angular/common/http';
import { ApplicationData } from '../../../../core/models/application';
import { AuthService } from '../../../../core/services/auth';
import { environment } from '../../../../../environments/environment';
import {
  isNotFoundError, loadErrorMessage, newestFirst, REQUEST_TIMEOUT_MS, statusKey, statusNote, statusStyle,
} from '../../../../core/utils/application-status';
import { needsAssessment } from '../../../../core/utils/needs-assessment';

@Component({
  imports: [RouterLink],
  selector: 'app-application-details',
  styleUrl: './application-details.css',
  templateUrl: './application-details.html',
})
export class ApplicationDetails {
  private authService = inject(AuthService);
  readonly regNo = this.authService.getUser()?.regNo;

  readonly statusKey = statusKey;
  readonly statusStyle = statusStyle;
  readonly statusNote = statusNote;
  readonly errorMessage = loadErrorMessage;
  readonly answers = needsAssessment;

  applicationResource = httpResource<ApplicationData[]>(() => this.regNo
    ? { url: `${environment.apiUrl}/user-applications`, params: { regNo: this.regNo }, timeout: REQUEST_TIMEOUT_MS }
    : undefined);

  // value() throws while a resource is in error, so it is only read through hasValue().
  applications = computed(() => newestFirst(this.applicationResource.hasValue() ? this.applicationResource.value() ?? [] : []));
  // A 404 is how the API says "none yet".
  failure = computed(() => {
    const error = this.applicationResource.error();
    return error && !isNotFoundError(error) ? error : undefined;
  });
}
