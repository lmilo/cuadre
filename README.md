# Cuadre

App de finanzas personales, 100% local — sin backend, sin nube. Ingresos fijos
(con ley colombiana: auxilio de transporte y descuentos de salud/pensión si el
ingreso es un salario formal), ingresos extra, egresos fijos con categoría y
frecuencia mensual/quincenal, metas de gasto, y deudas a entidades y a personas.

## Levantar el proyecto

```
npm install
npm start
```

Escanea el QR con Expo Go, o `npm run android` / `npm run ios` con un emulador.

## Verificar

```
npx tsc --noEmit      # tipos
npm run lint          # eslint (expo lint)
npm run verificar     # lógica de negocio, sin Jest — scripts/casos.mts
```

Antes de tocar pantallas, `npx expo export --platform android` es la forma
confiable de detectar errores de import: el bundle del dev server
(`entry.bundle`) no basta porque expo-router carga las rutas de forma perezosa.

## Cifras de ley

`src/constants/leyColombia.ts` tiene el SMMLV y el auxilio de transporte del año
vigente. Se actualizan a mano cada enero, cuando sale el decreto nuevo.

## Estructura

- `src/lib/store.tsx` — todo el estado, un blob en AsyncStorage.
- `src/lib/calculos.ts` — lógica de negocio pura (sin Expo), lo que prueba
  `scripts/casos.mts`.
- `src/lib/avisos.ts` — notificaciones locales de vencimiento (carga perezosa:
  el módulo no existe en Expo Go sobre Android).
- `src/lib/bloqueo.tsx` + `src/lib/sesion.ts` — PIN de acceso con
  expo-secure-store.
- `src/app/` — pantallas (expo-router, file-based).
- `_branding/` — brief de marca y tokens de diseño.
