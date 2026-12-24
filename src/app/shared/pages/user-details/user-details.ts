import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth';

@Component({
  imports: [RouterLink],
  selector: 'app-user-details',
  styleUrl: './user-details.css',
  templateUrl: './user-details.html',
})
export class UserDetails {
  private readonly authService = inject(AuthService);
  username = this.authService.getUser()?.userName;
  roles = this.authService.getUser()?.roles;
}
