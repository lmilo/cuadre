# Cuadre

App de finanzas personales, 100% local: sin backend, sin nube. Todo vive en tu
teléfono (AsyncStorage) y el PIN, si lo activas, en `expo-secure-store`.

<p>
  <img src="docs/bienvenida.png" width="200" alt="Primer uso">
  <img src="docs/resumen.png" width="200" alt="Resumen del mes">
  <img src="docs/movimientos.png" width="200" alt="Movimientos">
</p>

<details>
<summary>English summary</summary>

Cuadre is a local-first personal finance app for Colombia, built with Expo
(React Native + TypeScript). It tracks fixed and extra income, fixed expenses
(monthly or biweekly), spending goals and debts to institutions and people. For a
formal salary it applies Colombian rules for 2026: transport allowance up to 2
minimum wages, and 4 % health + 4 % pension deductions. No account, no server:
data never leaves the device. The calculations are indicative, not labor or tax
advice.
</details>

> **Aviso:** los cálculos son orientativos y no constituyen asesoría laboral ni
> tributaria.

## Estado

- Cubre: salario con auxilio de transporte y descuentos de salud y pensión,
  ingresos y egresos fijos y extra, metas por categoría, deudas con cuotas y
  mora, PIN de acceso y exportación CSV del mes.
- **No** calcula horas extra, recargos, prima, cesantías ni vacaciones.
- Probado en un emulador Android 15 (primer uso, ingreso, gasto, persistencia).
  No hay APK publicado; se instala compilando (abajo).

## Levantar el proyecto

```
npm install
npm start
```

Usa un build de desarrollo (`npx expo run:android`; necesita JDK 17 y el SDK de
Android). El proyecto usa módulos nativos, así que Expo Go puede no bastar.

## Verificar

```
npx tsc --noEmit      # tipos
npm run lint          # eslint (expo lint)
npm test              # reglas de negocio y de ley (Vitest, tests/)
```

Antes de tocar pantallas, `npx expo export --platform android` es la forma
confiable de detectar errores de import: el bundle del dev server
(`entry.bundle`) no basta porque expo-router carga las rutas de forma perezosa.

## Cifras de ley

`src/constants/leyColombia.ts` tiene el SMMLV y el auxilio de transporte del año
vigente (2026: Decretos 1469 y 1470 de 2025). Se actualizan a mano cada enero,
cuando sale el decreto nuevo.

## Estructura

- `src/lib/store.tsx` — todo el estado, un blob en AsyncStorage.
- `src/lib/calculos.ts` — lógica de negocio pura (sin Expo), lo que prueban
  los tests de `tests/`.
- `src/lib/avisos.ts` — notificaciones locales de vencimiento (carga perezosa:
  el módulo no existe en Expo Go sobre Android).
- `src/lib/bloqueo.tsx` + `src/lib/sesion.ts` — PIN de acceso con
  expo-secure-store.
- `src/app/` — pantallas (expo-router, file-based).
- `_branding/` — brief de marca y tokens de diseño.

## Licencia

MIT, ver [LICENSE](LICENSE).
