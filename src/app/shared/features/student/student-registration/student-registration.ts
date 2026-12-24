import { NgTemplateOutlet } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { StudentData } from '../../../../core/models/student';
import { form, schema, FormRoot, FormField, required } from '@angular/forms/signals';
import { Student } from '../../../../core/services/student';
import { ToastService } from '../../../../core/services/toast';
import { extractErrorMessage } from '../../../../core/utils/ErrorHandling';
import { firstValueFrom } from 'rxjs';
import { Router } from '@angular/router';
import { AuthService } from '../../../../core/services/auth';

@Component({
  imports: [FormRoot, FormField, NgTemplateOutlet],
  selector: 'app-student-registration',
  styleUrl: './student-registration.css',
  templateUrl: './student-registration.html',
})
export class StudentRegistration {
  private studentService = inject(Student);
  private toastService = inject(ToastService);
  private router = inject(Router);
  private authService = inject(AuthService);

  loading = signal<boolean>(false);
  registrationModel = signal<StudentData>({ regNo: '', surname: '', firstName: '', secondName: '', gender: '' });
  registrationForm = form(this.registrationModel, schema(path => {
    required(path.regNo, { message: "Enter your registration number." });
    required(path.surname, { message: "Enter your surname." });
    required(path.firstName, { message: "Enter your first name." });
    required(path.secondName, { message: "Enter your second name." });
    required(path.gender, { message: "Choose your gender." });
  }), {
    submission: {
      onInvalid: (field) => field().errorSummary()[0]?.fieldTree().focusBoundControl(),
      action: async (field) => {
        this.loading.set(true);
        try {
          const data = field().value();
          await firstValueFrom(this.studentService.createStudentDetails(data));
          const user = this.authService.getUser();
          // A brand-new account has no registration number until these details are saved.
          if (user && !user.regNo) this.authService.setUser({ ...user, regNo: data.regNo });
          this.router.navigate(['uhb/student'])
          this.toastService.add({
            severity: 'success',
            summary: 'Your details are saved',
            life: 3000
          })
        } catch (err) {
          const error = extractErrorMessage(err);
          this.toastService.add({
            severity: 'error',
            summary: error.message ?? '',
            life: 3000
          })
        } finally {
          this.loading.set(false);
        }
      }
    }
  })
}
