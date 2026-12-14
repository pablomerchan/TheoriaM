import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';

import { environment } from '../../../environments/environment';
import { IniciarSesionComponent } from './iniciar-sesion.component';

describe('IniciarSesionComponent', () => {
  let httpTestingController: HttpTestingController;
  let router: Router;
  let returnUrl: string | null;

  beforeEach(async () => {
    localStorage.clear();
    returnUrl = null;
    await TestBed.configureTestingModule({
      imports: [IniciarSesionComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              get queryParamMap() {
                return convertToParamMap(returnUrl ? { returnUrl } : {});
              }
            }
          }
        }
      ]
    }).compileComponents();

    httpTestingController = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    httpTestingController.verify();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  function iniciarSesion(destino: string): void {
    const component = TestBed.createComponent(IniciarSesionComponent).componentInstance;
    component.formulario = { titulo: '', textos: {}, ayudas: {} };
    component.form.patchValue({
      identificador: 'persona@example.com',
      contrasena: 'contrasena-segura'
    });

    component.enviarLogin();
    httpTestingController.expectOne(`${environment.apiBaseUrl}/iniciar-sesion`).flush({
      token: 'token-prueba',
      id: 'usuario-1',
      seudonimo: 'persona',
      redirectTo: destino
    });
  }

  it('usa la ruta de perfil del backend aunque returnUrl apunte a características físicas', () => {
    returnUrl = '/cf?origen=guard';

    iniciarSesion('/feed');

    expect(router.navigateByUrl).toHaveBeenCalledWith('/feed');
  });

  it('envía a características físicas cuando el perfil está incompleto aunque returnUrl apunte al feed', () => {
    returnUrl = '/feed?menu=inicio';

    iniciarSesion('/cf');

    expect(router.navigateByUrl).toHaveBeenCalledWith('/cf');
  });

  it('lleva a registro cuando el backend indica que la cuenta no existe', () => {
    const component = TestBed.createComponent(IniciarSesionComponent).componentInstance;
    component.formulario = { titulo: '', textos: {}, ayudas: {} };
    component.form.patchValue({
      identificador: 'nueva@example.com',
      contrasena: 'contrasena-segura'
    });

    component.enviarLogin();
    httpTestingController.expectOne(`${environment.apiBaseUrl}/iniciar-sesion`).flush(
      { detail: 'Usuario no registrado.' },
      { status: 404, statusText: 'Not Found' }
    );

    expect(router.navigate).toHaveBeenCalledWith(['/nu']);
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });
});
