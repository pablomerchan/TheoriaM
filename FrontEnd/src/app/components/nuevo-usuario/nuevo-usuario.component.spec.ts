import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { environment } from '../../../environments/environment';
import { SessionService } from '../../core/session.service';
import { NuevoUsuarioComponent } from './nuevo-usuario.component';

describe('NuevoUsuarioComponent', () => {
  let httpTestingController: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [NuevoUsuarioComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    }).compileComponents();

    httpTestingController = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
  });

  afterEach(() => {
    httpTestingController.verify();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('inicia sesión y abre características físicas después de registrar al usuario', () => {
    const component = TestBed.createComponent(NuevoUsuarioComponent).componentInstance;
    component.formulario = { titulo: '', textos: {}, ayudas: {} };
    component.form.setValue({
      nombre: 'Persona',
      apellidos: 'Prueba',
      seudonimo: 'persona',
      dia_nacimiento: '1',
      mes_nacimiento: '1',
      anio_nacimiento: '2000',
      contacto: 'persona@example.com',
      contrasena: 'contrasena-segura',
      confirmar_contrasena: 'contrasena-segura'
    });

    component.enviarRegistro();
    httpTestingController.expectOne(`${environment.apiBaseUrl}/nuevo-usuario`).flush({
      id: 'usuario-1',
      estado: 'activo',
      token: 'token-prueba',
      redirectTo: '/cf',
      seudonimo: 'persona'
    });

    const session = TestBed.inject(SessionService);
    expect(session.estaAutenticado()).toBe(true);
    expect(session.usuario()).toEqual({ id: 'usuario-1', seudonimo: 'persona' });
    expect(router.navigateByUrl).toHaveBeenCalledWith('/cf');
  });
});
