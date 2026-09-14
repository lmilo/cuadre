# Cuadre — layout

## Densidad

Una tarjeta por bloque de información (ingresos fijos, egresos fijos, deudas,
metas). Listas dentro de la tarjeta, separadas por un borde de un pelo
(`c.borde`), no por espacio en blanco — así una lista larga no se siente como
tarjetas apiladas sin fin.

## Radios

`radius.sm = 10` (inputs, chips de categoría), `radius.md = radius.lg = 16`
(tarjetas y botones al mismo radio — más suave que la generación anterior de
placeholder, sin llegar a "burbuja").

## Espaciado

Escala existente sin cambios (`space` en `tokens.ts`): `space[5]` (20dp) como
padding estándar de pantalla y de tarjeta, `space[3]` (12dp) entre filas de una
lista.

## Áreas táctiles

`toque.min = 52`, `toque.boton = 74`, `toque.tab = 68` — sin cambios; ya cumplen
holgadamente el mínimo de 48dp de Android.

## Patrón de formularios inline

Los formularios de "agregar X" no navegan a otra pantalla: se abren dentro de la
misma tarjeta (toggle abierto/cerrado), con Cancelar/Guardar al final. Se mantiene
en toda la fase nueva (categorías, frecuencia, salario formal, fecha nativa) para
no romper la consistencia ya establecida en `movimientos.tsx` y `deudas.tsx`.
