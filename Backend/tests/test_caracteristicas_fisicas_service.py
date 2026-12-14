from typing import Any

from services.caracteristicas_fisicas_service import CaracteristicasFisicasService


class ContenidoCaracteristicasFalso:
    def get_campos(self) -> list[dict[str, Any]]:
        return [
            {"clave": "sexo", "requerido": True},
            {"clave": "peso_kg", "requerido": True},
            {"clave": "nota", "requerido": False},
        ]


class RepositorioCaracteristicasFalso:
    def __init__(self, valores: dict[str, Any] | None) -> None:
        self.valores = valores

    def obtener(self, id_reg: str) -> dict[str, Any] | None:
        return self.valores


def crear_servicio(valores: dict[str, Any] | None) -> CaracteristicasFisicasService:
    return CaracteristicasFisicasService(
        ContenidoCaracteristicasFalso(),
        RepositorioCaracteristicasFalso(valores),
    )


def test_caracteristicas_esta_incompleta_si_no_hay_registro() -> None:
    assert not crear_servicio(None).esta_completa("usuario-1")


def test_caracteristicas_esta_incompleta_si_falta_un_campo_requerido() -> None:
    servicio = crear_servicio({"sexo": "femenino", "peso_kg": None})

    assert not servicio.esta_completa("usuario-1")


def test_caracteristicas_esta_completa_si_todos_los_requeridos_tienen_valor() -> None:
    servicio = crear_servicio({"sexo": "femenino", "peso_kg": 65.0, "nota": None})

    assert servicio.esta_completa("usuario-1")
