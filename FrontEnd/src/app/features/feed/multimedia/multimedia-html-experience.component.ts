import { CommonModule } from '@angular/common';
import {
  Component,
  DestroyRef,
  EventEmitter,
  Input,
  OnInit,
  Output,
  inject,
  signal
} from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { FeedApiService } from '../feed-api.service';

@Component({
  selector: 'app-multimedia-html-experience',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './multimedia-html-experience.component.html',
  styleUrl: './multimedia-html-experience.component.scss'
})
export class MultimediaHtmlExperienceComponent implements OnInit {
  private readonly api = inject(FeedApiService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly destroyRef = inject(DestroyRef);
  @Input({ required: true }) articuloId!: number;
  @Input() menuId = 'inicio';
  @Input() documentoHtml: string | null = null;
  @Output() readonly cargaFallida = new EventEmitter<void>();
  @Output() readonly cargaExitosa = new EventEmitter<void>();

  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  readonly documentoSrcdoc = signal<SafeHtml | null>(null);

  ngOnInit(): void {
    if (this.documentoHtml !== null) {
      this.mostrarDocumento(this.documentoHtml);
    } else {
      this.cargar();
    }
  }

  cargar(): void {
    if (this.cargando()) {
      return;
    }

    this.cargando.set(true);
    this.error.set(null);
    this.documentoSrcdoc.set(null);

    this.api
      .obtenerExperiencia(this.articuloId, this.menuId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (html) => this.mostrarDocumento(html),
        error: (error: unknown) => {
          console.error('No fue posible cargar la experiencia multimedia:', error);
          this.cargando.set(false);
          this.error.set(
            'No se pudo cargar la experiencia. Comprueba tu conexión e inténtalo de nuevo.'
          );
          this.cargaFallida.emit();
        }
      });
  }

  reintentar(): void {
    if (this.documentoHtml !== null) {
      this.error.set(null);
      this.cargando.set(true);
      this.mostrarDocumento(this.documentoHtml);
      return;
    }
    this.cargar();
  }

  informarCargaExitosa(): void {
    this.cargaExitosa.emit();
  }

  informarErrorDeCarga(): void {
    this.error.set('No se pudo mostrar la experiencia multimedia.');
    this.documentoSrcdoc.set(null);
    this.cargaFallida.emit();
  }

  private mostrarDocumento(html: string): void {
    this.documentoSrcdoc.set(
      this.sanitizer.bypassSecurityTrustHtml(this.ajustarDisenoIntegrado(html))
    );
    this.error.set(null);
    this.cargando.set(false);
  }

  private ajustarDisenoIntegrado(html: string): string {
    const documento = new DOMParser().parseFromString(html, 'text/html');
    const ajustesMoviles = `<style data-feed-embed-layout>
      @media (max-width: 720px) {
        .scene { align-items: stretch !important; }
        .scene-copy {
          display: flex !important;
          width: 100% !important;
          height: 100% !important;
          max-height: 100% !important;
          flex-direction: column !important;
          justify-content: flex-end !important;
          overflow-y: auto !important;
          padding: 56px 7vw 152px !important;
        }
        .controls { gap: 4px !important; padding: 12px 8px 14px !important; }
        .controls .control { width: 36px !important; height: 36px !important; flex-basis: 36px !important; }
        .toolbar { left: auto !important; right: 1rem !important; }
        .toolbar .control { width: auto !important; min-width: 44px; height: auto !important; flex-basis: auto !important; white-space: nowrap; }
        .progress { min-width: 24px !important; }
        .counter { min-width: 38px !important; }
      }
      .controls .control svg, .controls .control-btn svg {
        width: 20px; height: 20px; fill: none; stroke: currentColor;
        stroke-width: 2; stroke-linecap: round; stroke-linejoin: round;
      }
      .controls .control, .controls .control-btn { display: grid; place-items: center; }
      .slide-navigation-button {
        border: 0 !important; border-radius: 0 !important;
        color: #fff !important; background: transparent !important;
      }
      .slide-navigation-button svg {
        filter: drop-shadow(0 1px 1px #000) drop-shadow(0 0 3px #000);
        stroke-width: 2.5;
      }
    </style>`;
    const controlesNoDisponibles = `<style data-feed-embed-controls>
      #fullscreen, #fullScreen, #fullButton, #playPause, #playButton, #restart,
      #narration, #narrationButton, #narrate,
      #captionsToggle, #captionsButton, #voice, #voiceSelect, #readAloud,
      #captions, .captions, .scene .caption, .voice, .voice-select, .narration-range,
      button[aria-label*="pantalla completa" i], button[title*="pantalla completa" i],
      button[aria-label*="fullscreen" i], button[title*="fullscreen" i],
      button[aria-label*="narración" i], button[aria-label*="narracion" i],
      button[title*="narración" i], button[title*="narracion" i],
      button[aria-label*="subtítulos" i], button[aria-label*="subtitulos" i],
      button[title*="subtítulos" i], button[title*="subtitulos" i],
      button[aria-label*="leer en voz alta" i], button[title*="leer en voz alta" i] {
        display: none !important;
      }
    </style>`;

    if (!documento.head.querySelector('[data-feed-embed-layout]')) {
      documento.head.insertAdjacentHTML('beforeend', ajustesMoviles);
    }
    if (!documento.head.querySelector('[data-feed-embed-controls]')) {
      documento.head.insertAdjacentHTML('beforeend', controlesNoDisponibles);
    }

    const anterior = documento.querySelector<HTMLButtonElement>('#previous, #prev');
    const siguiente = documento.querySelector<HTMLButtonElement>('#next');
    if (anterior) {
      anterior.classList.add('slide-navigation-button');
      anterior.setAttribute('aria-label', 'Diapositiva anterior');
      anterior.title = 'Anterior';
      anterior.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v14"></path><path d="m19 5-7 7 7 7V5z"></path></svg>';
    }
    if (siguiente) {
      siguiente.classList.add('slide-navigation-button');
      siguiente.setAttribute('aria-label', 'Siguiente diapositiva');
      siguiente.title = 'Siguiente';
      siguiente.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 5v14"></path><path d="m5 5 7 7-7 7V5z"></path></svg>';
    }

    const inicioExistente = documento.querySelector<HTMLButtonElement>('#home, #homeButton');
    inicioExistente?.classList.add('slide-navigation-button');
    if (!inicioExistente && anterior && siguiente && documento.querySelector('.scene')) {
      const inicio = documento.createElement('button');
      inicio.type = 'button';
      inicio.id = 'homeButton';
      inicio.className = siguiente.className;
      inicio.setAttribute('aria-label', 'Ir a la primera diapositiva');
      inicio.title = 'Inicio';
      inicio.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7"></path><path d="M5 9v12h14V9"></path><path d="M9 21v-7h6v7"></path></svg>';
      siguiente.after(inicio);

      const codigoInicio = `
        const __feedHomeButton = document.getElementById('homeButton');
        const __feedPreviousButton = document.querySelector('#previous, #prev');
        const __feedScenes = document.querySelectorAll('.scene');
        __feedHomeButton.addEventListener('click', () => {
          if (typeof pause === 'function') pause();
          for (let __feedIndex = 1; __feedPreviousButton && __feedIndex < __feedScenes.length; __feedIndex++) {
            __feedPreviousButton.click();
          }
        });
      `;
      const scripts = documento.querySelectorAll('script');
      const ultimoScript = scripts[scripts.length - 1];
      if (ultimoScript) {
        ultimoScript.textContent += codigoInicio;
      } else {
        const script = documento.createElement('script');
        script.textContent = codigoInicio;
        documento.body.appendChild(script);
      }
    }

    return `<!doctype html>\n${documento.documentElement.outerHTML}`;
  }

}
