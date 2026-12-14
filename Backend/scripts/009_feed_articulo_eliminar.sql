/* Permite eliminar artículos del Feed y sus relaciones en cascada.
   Ejecutar después de 008_feed_multimedia_experiencia.sql en TheoriaM. */
USE [TheoriaM];
GO

SET NOCOUNT ON;
SET XACT_ABORT ON;
GO

CREATE OR ALTER PROCEDURE [tm_feed].[usp_feed_admin_articulo_eliminar]
    @articulo_id BIGINT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    DELETE FROM [tm_feed].[articulo]
    WHERE articulo_id = @articulo_id;

    SELECT CONVERT(BIT, CASE WHEN @@ROWCOUNT > 0 THEN 1 ELSE 0 END) AS eliminado;
END
GO
