# TestCeiba

Aplicación Angular (standalone) para manejo de fondos FPV/FIC con señales, Material y json-server local.

## Requisitos previos
- Node 20+
- npm 10+

## Instalación
```bash
npm install
```

## Ejecutar en modo desarrollo
```bash
npm start
```
Abre `http://localhost:4200/`.

Datos mock:
- Servidos desde `public/api/funds.json` (no necesitas backend).
- Balance inicial: COP $500.000 (ver tarjeta de saldo).

## Ejecutar pruebas unitarias (Jest)
```bash
npm test -- --runInBand
```

## Construir para producción
```bash
npm run build -- --configuration production
```
Salida en `dist/`.

## Notas de UX/funcionalidad
- Suscribe y cancela participaciones; el saldo y movimientos se actualizan en tiempo real.
- Validaciones de monto mínimo por fondo y saldo insuficiente con feedback visual (snackbars).
- UI responsiva con Angular Material, optimizada para móvil y desktop.
