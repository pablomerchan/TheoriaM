import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  HostListener,
  inject,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  computed,
  signal
} from '@angular/core';

import { BlockImageComponent } from '../blocks/block-image.component';
import { BlockTextComponent } from '../blocks/block-text.component';
import { BlockVideoComponent } from '../blocks/block-video.component';
import { BlockFormComponent } from '../blocks/block-form.component';
import { ArticuloFeed } from '../feed.models';
import { MultimediaExperienceService } from './multimedia-experience.service';
import { MultimediaScene } from './models/multimedia-experience.models';

type ExperienceMode = 'experience' | 'reading';
type PlayerState = 'IDLE' | 'PLAYING' | 'PAUSED' | 'FINISHED';

@Component({
  selector: 'app-multimedia-experience',
  standalone: true,
  imports: [BlockTextComponent, BlockImageComponent, BlockVideoComponent, BlockFormComponent],
  templateUrl: './multimedia-experience.component.html',
  styleUrl: './multimedia-experience.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MultimediaExperienceComponent implements OnChanges, OnDestroy {
  private readonly builder = inject(MultimediaExperienceService);

  @Input({ required: true }) articulo!: ArticuloFeed;
  @Input() menuId = 'inicio';
  @Output() readonly cerrar = new EventEmitter<void>();

  readonly modo = signal<ExperienceMode>('experience');
  readonly estado = signal<PlayerState>('IDLE');
  readonly indice = signal(0);
  readonly musicEnabled = signal(false);
  readonly progresoEscena = signal(0);
  readonly escenaFallida = signal(false);

  readonly escenas = signal<MultimediaScene[]>([]);
  readonly escenaActual = computed(() => this.escenas()[this.indice()] ?? null);
  readonly progresoGlobal = computed(() => {
    const total = this.escenas().length;
    return total > 0 ? ((this.indice() + this.progresoEscena() / 100) / total) * 100 : 0;
  });

  private timer: number | null = null;
  private sceneStartedAt = 0;
  private remainingMs = 0;
  private previousOverflow = '';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['articulo'] && this.articulo) {
      this.escenas.set(this.builder.crearEscenas(this.articulo));
      this.indice.set(0);
      this.estado.set('IDLE');
      this.progresoEscena.set(0);
      this.remainingMs = this.escenaActual()?.duration ?? 0;
      this.previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
  }

  ngOnDestroy(): void {
    this.limpiarReproduccion();
    document.body.style.overflow = this.previousOverflow;
  }

  cambiarModo(modo: ExperienceMode): void {
    this.modo.set(modo);
  }

  comenzar(): void {
    this.indice.set(0);
    this.estado.set('PLAYING');
    this.iniciarTimerEscena();
  }

  alternarReproduccion(): void {
    if (this.estado() === 'PLAYING') {
      this.pausar();
    } else if (this.estado() === 'PAUSED') {
      this.reanudar();
    } else {
      this.comenzar();
    }
  }

  pausar(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.estado() === 'PLAYING') {
      this.remainingMs = Math.max(
        0,
        this.remainingMs - (performance.now() - this.sceneStartedAt)
      );
    }
    this.estado.set('PAUSED');
  }

  reanudar(): void {
    if (this.estado() !== 'PAUSED') {
      return;
    }
    this.estado.set('PLAYING');
    this.iniciarTimerEscena(true);
  }

  irAlInicio(): void {
    this.limpiarReproduccion();
    this.estado.set('IDLE');
    this.mostrarEscena(0);
  }

  anterior(): void {
    this.mostrarEscena(Math.max(0, this.indice() - 1));
  }

  siguiente(): void {
    if (this.indice() >= this.escenas().length - 1) {
      this.finalizar();
      return;
    }
    this.mostrarEscena(this.indice() + 1);
  }

  seleccionarEscena(indice: number): void {
    this.mostrarEscena(indice);
  }

  alternarMusica(): void {
    this.musicEnabled.update((activo) => !activo);
  }

  salir(): void {
    this.limpiarReproduccion();
    this.cerrar.emit();
  }

  onImageError(): void {
    this.escenaFallida.set(true);
  }

  @HostListener('document:keydown', ['$event'])
  manejarTeclado(evento: KeyboardEvent): void {
    const objetivo = evento.target as HTMLElement | null;
    if (
      objetivo &&
      (objetivo.tagName === 'INPUT' ||
        objetivo.tagName === 'TEXTAREA' ||
        objetivo.tagName === 'SELECT' ||
        objetivo.isContentEditable)
    ) {
      return;
    }

    if (evento.code === 'Space') {
      evento.preventDefault();
      this.alternarReproduccion();
    } else if (evento.code === 'ArrowRight') {
      evento.preventDefault();
      this.siguiente();
    } else if (evento.code === 'ArrowLeft') {
      evento.preventDefault();
      this.anterior();
    } else if (evento.code === 'Escape') {
      this.salir();
    }
  }

  private mostrarEscena(indice: number): void {
    if (this.escenas().length === 0) {
      return;
    }
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.indice.set(Math.max(0, Math.min(indice, this.escenas().length - 1)));
    this.escenaFallida.set(false);
    this.progresoEscena.set(0);
    this.remainingMs = this.escenaActual()?.duration ?? 0;
    if (this.estado() === 'PLAYING') {
      this.iniciarTimerEscena();
    }
  }

  private iniciarTimerEscena(reanudar = false): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
    }
    const duracion = this.escenaActual()?.duration ?? 8000;
    if (!reanudar) {
      this.remainingMs = duracion;
    }
    const duracionRestante = reanudar ? Math.max(100, this.remainingMs) : duracion;
    this.sceneStartedAt = performance.now();
    this.progresoEscena.set(reanudar ? this.progresoEscena() : 0);
    const progresoInicial = reanudar
      ? duracion - duracionRestante
      : 0;

    this.timer = window.setInterval(() => {
      if (this.estado() !== 'PLAYING') {
        return;
      }
      const transcurrido = progresoInicial + performance.now() - this.sceneStartedAt;
      const progreso = Math.min(100, (transcurrido / duracion) * 100);
      this.progresoEscena.set(progreso);
      if (transcurrido >= duracion) {
        window.clearInterval(this.timer!);
        this.timer = null;
        this.siguiente();
      }
    }, 100);
  }

  private finalizar(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.estado.set('FINISHED');
    this.progresoEscena.set(100);
  }

  private limpiarReproduccion(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }
}
