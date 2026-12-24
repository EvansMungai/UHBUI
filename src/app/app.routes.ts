import { Routes } from '@angular/router';
import { Landing } from './shared/pages/landing/landing';
import { Auth } from './shared/pages/auth/auth';
import { WebPart } from './shared/layouts/web-part/web-part';
import { AccessDenied } from './shared/pages/access-denied/access-denied';
import { NotFound } from './shared/pages/not-found/not-found';
import { roleGuard } from './core/guards/role-guard';

export const routes: Routes = [
    { path: '', title: 'UHB', component: Landing },
    { path: 'auth', title: 'Sign in · UHB', component: Auth },
    { path: 'uhb', redirectTo: '', pathMatch: 'full' },
    {
        path: 'uhb', children: [
            {
                path: 'student', component: WebPart, data: { menu: 'student', breadcrumb: 'Dashboard', roles: ['Student'] }, canActivateChild: [roleGuard], children: [
                    { path: '', title: 'Dashboard · UHB', loadComponent: () => import('./shared/features/student/student-dashboard/student-dashboard').then(m => m.StudentDashboard) },
                    { path: 'register', title: 'Add your details · UHB', data: { breadcrumb: 'Add your details' }, loadComponent: () => import('./shared/features/student/student-registration/student-registration').then(m => m.StudentRegistration) },
                    { path: 'booking', title: 'Book a room · UHB', data: { breadcrumb: 'Booking' }, loadComponent: () => import('./shared/features/student/booking/booking').then(m => m.Booking) },
                    { path: 'application-details', title: 'My applications · UHB', data: { breadcrumb: 'My applications' }, loadComponent: () => import('./shared/features/student/application-details/application-details').then(m => m.ApplicationDetails) },
                    // Folded into the dashboard and My applications; old links land on the dashboard.
                    { path: 'accommodation-details', redirectTo: '', pathMatch: 'full' },
                    { path: 'my-account', title: 'My account · UHB', data: { breadcrumb: 'My account' }, loadComponent: () => import('./shared/pages/user-details/user-details').then(m => m.UserDetails) },
                    { path: 'change-password', title: 'Change password · UHB', data: { breadcrumb: 'Change password' }, loadComponent: () => import('./shared/pages/change-password/change-password').then(m => m.ChangePassword) }
                ]
            },
            {
                path: 'housekeeper', component: WebPart, data: { menu: 'housekeeper', breadcrumb: 'Dashboard', roles: ['Housekeeper'] }, canActivateChild: [roleGuard], children: [
                    { path: '', title: 'Applications to review · UHB', loadComponent: () => import('./shared/features/housekeeper/review-applications/review-applications').then(m => m.ReviewApplications) },
                    { path: 'view-application/:id', title: 'Application · UHB', data: { breadcrumb: 'Application' }, loadComponent: () => import('./shared/features/housekeeper/view-application/view-application').then(m => m.ViewApplication) },
                    { path: 'successful-applications', title: 'Successful applications · UHB', data: { breadcrumb: 'Successful applications' }, loadComponent: () => import('./shared/features/housekeeper/successful-applications/successful-applications').then(m => m.SuccessfulApplications) },
                    { path: 'my-account', title: 'My account · UHB', data: { breadcrumb: 'My account' }, loadComponent: () => import('./shared/pages/user-details/user-details').then(m => m.UserDetails) },
                    { path: 'change-password', title: 'Change password · UHB', data: { breadcrumb: 'Change password' }, loadComponent: () => import('./shared/pages/change-password/change-password').then(m => m.ChangePassword) }
                ]
            },
            {
                path: 'matron', component: WebPart, data: { menu: 'matron', breadcrumb: 'Dashboard', roles: ['Matron'] }, canActivateChild: [roleGuard], children: [
                    { path: '', title: 'Rooms to allocate · UHB', loadComponent: () => import('./shared/features/matron/review-allocations/review-allocations').then(m => m.ReviewAllocations) },
                    { path: 'view-allocation/:id', title: 'Allocation · UHB', data: { breadcrumb: 'Allocation' }, loadComponent: () => import('./shared/features/matron/view-allocation/view-allocation').then(m => m.ViewAllocation) },
                    { path: 'allocated-rooms', title: 'Allocated rooms · UHB', data: { breadcrumb: 'Allocated rooms' }, loadComponent: () => import('./shared/features/matron/rooms-allocated/rooms-allocated').then(m => m.default) },
                    { path: 'my-account', title: 'My account · UHB', data: { breadcrumb: 'My account' }, loadComponent: () => import('./shared/pages/user-details/user-details').then(m => m.UserDetails) },
                    { path: 'change-password', title: 'Change password · UHB', data: { breadcrumb: 'Change password' }, loadComponent: () => import('./shared/pages/change-password/change-password').then(m => m.ChangePassword) }
                ]
            },
            {
                path: 'admin', component: WebPart, data: { menu: 'admin', breadcrumb: 'Dashboard', roles: ['Admin'] }, canActivateChild: [roleGuard], children: [
                    { path: '', title: 'Hostels and rooms · UHB', loadComponent: () => import('./shared/features/administrator/admin-dashboard/admin-dashboard').then(m => m.AdminDashboard) },
                    // Registration now happens on the hostels page; old links land there.
                    { path: 'resources', redirectTo: '', pathMatch: 'full' },
                    { path: 'change-user-role', title: 'Users and roles · UHB', data: { breadcrumb: 'Users and roles' }, loadComponent: () => import('./shared/features/administrator/change-user-role/change-user-role').then(m => m.ChangeUserRole) },
                    { path: 'my-account', title: 'My account · UHB', data: { breadcrumb: 'My account' }, loadComponent: () => import('./shared/pages/user-details/user-details').then(m => m.UserDetails) },
                    { path: 'change-password', title: 'Change password · UHB', data: { breadcrumb: 'Change password' }, loadComponent: () => import('./shared/pages/change-password/change-password').then(m => m.ChangePassword) }
                ]
            }
        ]
    },
    { path: 'access-denied', title: 'Access denied · UHB', component: AccessDenied },
    { path: '**', title: 'Page not found · UHB', component: NotFound }
];
