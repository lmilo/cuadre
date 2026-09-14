# Cuadre — tokens

Fuente de verdad en código: `src/constants/tokens.ts`. Este archivo documenta las
decisiones detrás de esos valores; si divergen, el código manda y este archivo se
actualiza.

## Paleta — claro

| Token | Valor | Uso |
|---|---|---|
| `fondo` | `#FAF7F2` | Fondo de toda pantalla — hueso cálido, no gris frío |
| `tarjeta` | `#FFFFFF` | Superficie elevada (Tarjeta) |
| `tarjetaAlt` | `#F1ECE3` | Campos de texto, fondo de inputs |
| `texto` / `texto2` / `texto3` | `#211C16` / `#5B534A` / `#8A8074` | Jerarquía tipográfica, los tres con tinte cálido |
| `borde` / `bordeFuerte` | `#E6DFD3` / `#CBC0AF` | Separadores y bordes de tarjeta/input |
| `primario` / `primarioOsc` / `primarioClaro` / `primarioSuave` | `#3D6FE0` / `#2C52B0` / `#6E93EA` / `#E7EDFC` | Azul de marca: botón primario, tabs activos, selección |
| `positivo` / `negativo` (+ `Fill`/`Suave`) | verde `#166534` / rojo `#B3261E` | Semántico, sin tocar — balance a favor/en contra |

## Paleta — oscuro

Mismos roles, no una inversión mecánica: el fondo oscuro es un marrón-carbón cálido
(`#18140F`), no negro puro ni gris azulado. El azul sube de luminosidad
(`#7DA1F2`) para mantener contraste AA sobre el fondo oscuro sin perder identidad.

## Espaciado, radios, tipografía, sombra, toque

Sin cambios de forma respecto al placeholder inicial — ver `src/constants/tokens.ts`.
Único ajuste de esta fase: `radius.md`/`radius.lg` subieron de `14`/`12` a `16`/`16`
(botones y tarjetas con el mismo radio, más suave) para reforzar el tono cercano.

## Regla de oro

`positivo`/`negativo` nunca se reemplazan por `primario`, ni al revés. Si una
pantalla necesita "destacar algo" que no es un balance a favor/en contra, usa
`primario`; si es una cifra de dinero que puede leerse como buena o mala noticia,
usa el semántico.
