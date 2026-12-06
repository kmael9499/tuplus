# db/

Esquema MySQL que usa la API antigua de `back/`. Los archivos están numerados en el orden en que se ejecutan.

| Archivo | Qué crea |
|---|---|
| `esquema/10_tablas_cotizaciones.sql` | La base `cotizador_db` y la tabla `cotizaciones` |
| `esquema/20_tablas_acceso.sql` | Cuentas, sesiones, códigos de verificación y recuperación de contraseña |

## Crear la base

Desde la raíz del repositorio:

```bash
mysql -u root -p < db/esquema/10_tablas_cotizaciones.sql
mysql -u root -p < db/esquema/20_tablas_acceso.sql
```

El segundo archivo usa la base que crea el primero, así que el orden importa. Las dos versiones de la API (Node y PHP) usan esta misma base.
