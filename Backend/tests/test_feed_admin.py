from uuid import UUID

import pytest
from fastapi import HTTPException
from pydantic import ValidationError

from routes.feed_routes import (
    CondicionSegmentacionEntrada,
    CrearComentarioEntrada,
    GuardarArticuloFeedEntrada,
    GuardarExperienciaFeedEntrada,
)
from routes import feed_routes
from repositories.sql_server_feed_repo import (
    ErrorArticuloFeedNoEncontrado,
    _fetch_result_set,
)
from services.auth_dependencies import UsuarioActual
from services.feed_admin_dependencies import get_editor_feed


class CursorConResultados:
    def __init__(self, resultados: list[list[tuple[int]] | None]) -> None:
        self.resultados = resultados
        self.indice = 0

    @property
    def description(self) -> tuple[str] | None:
        return ("columna",) if self.resultados[self.indice] is not None else None

    def fetchall(self) -> list[tuple[int]]:
        return self.resultados[self.indice] or []

    def nextset(self) -> bool:
        self.indice += 1
        return self.indice < len(self.resultados)


def test_fetch_result_set_omite_resultados_sin_filas() -> None:
    cursor = CursorConResultados([None, [(1,)], None, [(2,)]])

    assert _fetch_result_set(cursor) == [(1,)]
    assert _fetch_result_set(cursor, advance=True) == [(2,)]


def test_condicion_numerica_admite_operador_de_rango() -> None:
    condicion = CondicionSegmentacionEntrada(
        atributo="perfil.edad",
        operador="gte",
        valor=18,
    )

    assert condicion.valor == 18


def test_condicion_textual_rechaza_operador_de_rango() -> None:
    with pytest.raises(ValidationError):
        CondicionSegmentacionEntrada(
            atributo="perfil.sexo",
            operador="gte",
            valor=18,
        )


def test_condicion_exists_requiere_booleano() -> None:
    with pytest.raises(ValidationError):
        CondicionSegmentacionEntrada(
            atributo="perfil.sexo",
            operador="exists",
            valor="true",
        )


def test_condicion_id_usuario_admite_uuid_y_comparacion_exacta() -> None:
    condicion = CondicionSegmentacionEntrada(
        atributo="perfil.id_usuario",
        operador="eq",
        valor="00000000-0000-0000-0000-000000000001",
    )

    assert condicion.valor == "00000000-0000-0000-0000-000000000001"


@pytest.mark.parametrize(
    ("operador", "valor"),
    [("eq", "no-es-uuid"), ("ne", "00000000-0000-0000-0000-000000000001")],
)
def test_condicion_id_usuario_rechaza_uuid_o_comparacion_invalidos(
    operador: str,
    valor: str,
) -> None:
    with pytest.raises(ValidationError):
        CondicionSegmentacionEntrada(
            atributo="perfil.id_usuario",
            operador=operador,
            valor=valor,
        )


def test_articulo_rechaza_titulo_vacio() -> None:
    with pytest.raises(ValidationError):
        GuardarArticuloFeedEntrada(
            titulo="   ",
            estado=0,
            reglas=None,
        )


def test_articulo_admite_prioridad_por_defecto_y_personalizada() -> None:
    por_defecto = GuardarArticuloFeedEntrada(titulo="Artículo", estado=0)
    personalizada = GuardarArticuloFeedEntrada(
        titulo="Artículo prioritario",
        estado=1,
        prioridad=-2,
    )

    assert por_defecto.prioridad == 0
    assert personalizada.prioridad == -2
    assert personalizada.asignaciones == []


def test_articulo_admite_contenido_html_hasta_dos_megabytes() -> None:
    contenido = "x" * 2_000_000

    entrada = GuardarArticuloFeedEntrada(
        titulo="Artículo HTML extenso",
        estado=1,
        contenido=contenido,
    )

    assert entrada.contenido == contenido


def test_articulo_rechaza_contenido_html_mayor_a_dos_megabytes() -> None:
    with pytest.raises(ValidationError):
        GuardarArticuloFeedEntrada(
            titulo="Artículo HTML demasiado extenso",
            estado=1,
            contenido="x" * 2_000_001,
        )


def test_articulo_admite_nombre_html_y_rechaza_rutas() -> None:
    entrada = GuardarArticuloFeedEntrada(
        titulo="Artículo",
        estado=1,
        archivo_html="Presentacion.html",
    )
    assert entrada.archivo_html == "Presentacion.html"

    with pytest.raises(ValidationError):
        GuardarArticuloFeedEntrada(
            titulo="Artículo",
            estado=1,
            archivo_html="../Presentacion.html",
        )


def test_articulo_admite_orden_por_menu_y_rechaza_asignaciones_duplicadas() -> None:
    entrada = GuardarArticuloFeedEntrada(
        titulo="Artículo",
        estado=1,
        asignaciones=[
            {"menu_id": "inicio", "orden": 2},
            {"menu_id": "consejos", "orden": 1},
        ],
    )
    assert [item.menu_id for item in entrada.asignaciones] == ["inicio", "consejos"]

    with pytest.raises(ValidationError):
        GuardarArticuloFeedEntrada(
            titulo="Artículo",
            estado=1,
            asignaciones=[
                {"menu_id": "inicio", "orden": 2},
                {"menu_id": "inicio", "orden": 1},
            ],
        )


def test_articulo_rechaza_prioridad_fuera_del_rango_sql() -> None:
    with pytest.raises(ValidationError):
        GuardarArticuloFeedEntrada(
            titulo="Artículo",
            estado=0,
            prioridad=2147483648,
        )


def test_experiencia_requiere_documento_html_completo() -> None:
    entrada = GuardarExperienciaFeedEntrada(
        documento_html="<!doctype html><html><head></head><body>"
        + ("contenido " * 10)
        + "</body></html>"
    )

    assert entrada.documento_html.startswith("<!doctype html>")

    with pytest.raises(ValidationError):
        GuardarExperienciaFeedEntrada(documento_html="<p>Contenido sin documento</p>")


def test_asignacion_a_usuario_requiere_modo_todos() -> None:
    with pytest.raises(ValidationError):
        GuardarArticuloFeedEntrada(
            titulo="Artículo asignado",
            estado=0,
            reglas={
                "modo": "alguno",
                "condiciones": [
                    {
                        "atributo": "perfil.id_usuario",
                        "operador": "eq",
                        "valor": "00000000-0000-0000-0000-000000000001",
                    }
                ],
            },
        )


def test_comentario_rechaza_contenido_vacio() -> None:
    with pytest.raises(ValidationError):
        CrearComentarioEntrada(contenido="   ")


def test_comentario_admite_contenido_con_espacios() -> None:
    entrada = CrearComentarioEntrada(contenido="  Opinión  ")

    assert entrada.contenido == "  Opinión  "


def test_editor_feed_requiere_id_autorizado(monkeypatch: pytest.MonkeyPatch) -> None:
    usuario: UsuarioActual = {
        "id": UUID("00000000-0000-0000-0000-000000000001"),
        "seudonimo": "editor",
    }
    monkeypatch.setenv(
        "THEORIAM_FEED_PUBLISHER_IDS",
        "00000000-0000-0000-0000-000000000002",
    )

    with pytest.raises(HTTPException) as error:
        get_editor_feed(usuario)

    assert error.value.status_code == 403


def test_editor_feed_acepta_id_autorizado(monkeypatch: pytest.MonkeyPatch) -> None:
    usuario: UsuarioActual = {
        "id": UUID("00000000-0000-0000-0000-000000000001"),
        "seudonimo": "editor",
    }
    monkeypatch.setenv(
        "THEORIAM_FEED_PUBLISHER_IDS",
        "00000000-0000-0000-0000-000000000001",
    )

    assert get_editor_feed(usuario) == usuario


def test_eliminar_articulo_feed_invoca_repositorio(monkeypatch: pytest.MonkeyPatch) -> None:
    eliminados: list[int] = []

    class Repositorio:
        def eliminar_articulo(self, articulo_id: int) -> None:
            eliminados.append(articulo_id)

    monkeypatch.setattr(feed_routes, "feed_repository", Repositorio())

    assert feed_routes.eliminar_articulo_feed(12) is None
    assert eliminados == [12]


def test_eliminar_articulo_feed_devuelve_404_si_no_existe(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    class Repositorio:
        def eliminar_articulo(self, articulo_id: int) -> None:
            raise ErrorArticuloFeedNoEncontrado

    monkeypatch.setattr(feed_routes, "feed_repository", Repositorio())

    with pytest.raises(HTTPException) as error:
        feed_routes.eliminar_articulo_feed(12)

    assert error.value.status_code == 404


def test_busqueda_archivos_feed_lista_solo_html_ordenados(
    tmp_path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    (tmp_path / "zeta.HTML").write_text("", encoding="utf-8")
    (tmp_path / "alfa.html").write_text("", encoding="utf-8")
    (tmp_path / "imagen.png").write_text("", encoding="utf-8")
    (tmp_path / "subdirectorio.html").mkdir()
    monkeypatch.setattr(feed_routes, "DIRECTORIO_ARTICULOS_FEED", tmp_path)

    assert feed_routes.listar_archivos_html_feed() == ["alfa.html", "zeta.HTML"]


def test_lectura_archivo_html_feed_devuelve_contenido_y_rechaza_rutas(
    tmp_path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    contenido = "<article><h1>Guía</h1></article>"
    (tmp_path / "guia.html").write_text(contenido, encoding="utf-8")
    monkeypatch.setattr(feed_routes, "DIRECTORIO_ARTICULOS_FEED", tmp_path)

    respuesta = feed_routes.obtener_archivo_html_feed("guia.html")

    assert respuesta.body.decode("utf-8") == contenido

    with pytest.raises(HTTPException) as error:
        feed_routes.obtener_archivo_html_feed("../guia.html")

    assert error.value.status_code == 404
