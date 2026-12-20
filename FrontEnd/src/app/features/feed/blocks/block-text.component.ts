import {
  AfterViewChecked,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  Output,
  Renderer2,
  SimpleChanges,
  inject,
  signal
} from '@angular/core';

import { FeedArticleIndexComponent } from '../feed-article-index.component';
import { MARCADOR_INDICE_FEED } from '../feed.constants';
import { FeedContractService } from '../feed-contract.service';

interface SegmentoContenidoFeed {
  tipo: 'html' | 'indice';
  contenido?: string;
}

@Component({
  selector: 'app-block-text',
  standalone: true,
  imports: [FeedArticleIndexComponent],
  templateUrl: './block-text.component.html',
  styleUrl: './block-text.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BlockTextComponent implements OnChanges, AfterViewChecked {
  private readonly contrato = inject(FeedContractService);
  private readonly elemento = inject(ElementRef<HTMLElement>);
  private readonly renderer = inject(Renderer2);

  @Input({ required: true }) payload!: Record<string, unknown>;
  @Input() menuId = 'inicio';
  @Output() readonly navegarAArticulo = new EventEmitter<number>();

  readonly modoCine = signal(false);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['payload']) {
      this.modoCine.set(false);
    }
  }

  ngAfterViewChecked(): void {
    if (!this.contieneVideo()) {
      return;
    }

    const hostElement: HTMLElement = this.elemento.nativeElement;
    hostElement.querySelectorAll('video').forEach((video: HTMLVideoElement) => {
      if (!video.nextElementSibling?.classList.contains('cinema-mode-controls')) {
        const controles = this.renderer.createElement('div');
        this.renderer.addClass(controles, 'cinema-mode-controls');
        const boton = this.renderer.createElement('button');
        this.renderer.setAttribute(boton, 'type', 'button');
        this.renderer.addClass(boton, 'cinema-mode-toggle');
        this.renderer.insertBefore(video.parentElement, controles, video.nextSibling);
        this.renderer.appendChild(controles, boton);
      }

      const boton = video.nextElementSibling?.querySelector<HTMLButtonElement>(
        '.cinema-mode-toggle'
      );
      if (boton) {
        this.actualizarBotonModoCine(boton);
      }
    });
  }

  contenido(): string | null {
    const contenido = this.payload['contenido'];
    return typeof contenido === 'string' ? contenido : null;
  }

  contieneVideo(): boolean {
    return /<video\b/i.test(this.contenido() ?? '');
  }

  alternarModoCine(): void {
    this.modoCine.update((activo) => !activo);
  }

  @HostListener('click', ['$event'])
  manejarClickModoCine(evento: MouseEvent): void {
    const objetivo = evento.target;
    if (!(objetivo instanceof Element)) {
      return;
    }

    const boton = objetivo.closest<HTMLButtonElement>('.cinema-mode-toggle');
    if (!boton) {
      return;
    }

    this.alternarModoCine();
    this.actualizarBotonModoCine(boton);
  }

  textoModoCine(): string {
    return this.contrato.texto(
      this.modoCine() ? 'feed.video.cinemaMode.exit' : 'feed.video.cinemaMode'
    );
  }

  segmentos(): SegmentoContenidoFeed[] | null {
    const contenido = this.contenido();
    if (!contenido) {
      return null;
    }

    const partes = contenido.split(MARCADOR_INDICE_FEED);
    const segmentos: SegmentoContenidoFeed[] = [];
    for (let indice = 0; indice < partes.length; indice++) {
      if (partes[indice]) {
        segmentos.push({ tipo: 'html', contenido: partes[indice] });
      }
      if (indice < partes.length - 1) {
        segmentos.push({ tipo: 'indice' });
      }
    }
    return segmentos;
  }

  private actualizarBotonModoCine(boton: HTMLButtonElement): void {
    this.renderer.setAttribute(boton, 'aria-pressed', String(this.modoCine()));
    this.renderer.setProperty(boton, 'textContent', this.textoModoCine());
  }

  textoInvalido(): string {
    return this.contrato.texto('feed.block.text.invalid');
  }
}
