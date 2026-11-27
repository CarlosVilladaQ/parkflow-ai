import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/login/login.component').then((m) => m.LoginComponent)
  },
  {
    path: 'operacion',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/operacion/operacion.component').then((m) => m.OperacionComponent)
  },
  {
    path: 'admin/turnos',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/admin/admin-turnos.component').then((m) => m.AdminTurnosComponent)
  },
  {
    path: 'admin/usuarios',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/admin/admin-usuarios.component').then((m) => m.AdminUsuariosComponent)
  },
  { path: '', pathMatch: 'full', redirectTo: 'operacion' },
  { path: '**', redirectTo: 'operacion' }
];