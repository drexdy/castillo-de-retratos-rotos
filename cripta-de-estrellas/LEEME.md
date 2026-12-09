# Cripta de Estrellas

Un juego pixel art: recorres una cripta oscura, esquivas sombras y buscas las piezas de un rompecabezas. Al completarlo, la imagen se vuelve un enlace.

## Qué hay en la carpeta

| Archivo | Para qué sirve |
|---|---|
| `index.html` | La página: título, botones, pantallas de inicio y final, textos de ayuda. |
| `estilos.css` | Los colores, letras y tamaños de la página. |
| `juego.js` | Todo el juego: mapa, personaje, sombras, piezas, luces y música. |
| `rompecabezas.jpg` | La imagen que se arma. |

## Lo más fácil de cambiar (al inicio de `juego.js`)

```js
const CONFIG = {
  LINK_FINAL: "https://example.com/",  // a dónde lleva la imagen completa
  IMAGEN: "rompecabezas.jpg",          // nombre del archivo de la imagen
  COLUMNAS: 4, FILAS: 3,               // 4 x 3 = 12 piezas
  VIDAS: 3,
  SOMBRAS: 8,                          // cuántas sombras (máximo 8)
  VELOCIDAD: 62,                       // velocidad del personaje
  RECARGA_DESTELLO: 5,                 // segundos para volver a usar el destello
  CONGELAR: 3.5,                       // segundos que una sombra queda congelada
  ALCANCE_DESTELLO: 58                 // qué tan lejos llega el destello
};
```

**Cambiar la imagen:** pon tu foto en esta carpeta con el nombre `rompecabezas.jpg` (o cambia `IMAGEN`). Debe ser horizontal 16:9, idealmente 1920×1080.

## Otras partes de `juego.js`, por si quieres explorar

- `ROOMS` y `HALLS`: las salas y pasillos (en casillas de 12 px; el mapa mide 64 × 40).
- `TORCHES`: dónde están los braseros (las sombras no se acercan al fuego).
- Las líneas `put('shelf', ...)`, `put('coffin', ...)`, etc.: los muebles de cada sala. `DRAW` dice cómo se dibuja cada uno.
- `BODY` y `LEGS`: el personaje, dibujado letra por letra (cada letra es un color de `PAL`). Por ejemplo `h` = cabello, `j` = chaqueta, `n` = collar de estrella.
- `SH`: las sombras.
- `MEL` y `BASS`: las notas de la canción de cuna.

## Probarlo en tu compu

Abre la carpeta en Visual Studio Code. Instala la extensión **Live Server**, haz clic derecho en `index.html` y elige **Open with Live Server**. Cada vez que guardes un cambio, la página se recarga sola.

(También puedes darle doble clic a `index.html` para abrirlo en el navegador.)

## Subirlo a internet gratis con GitHub Pages

1. Crea una cuenta en https://github.com (si no tienes).
2. Arriba a la derecha: **+** → **New repository**. Nombre: `cripta-de-estrellas`. Déjalo en **Public** y dale **Create repository**.
3. En la página del repositorio vacío, haz clic en **uploading an existing file**. Arrastra los 4 archivos (`index.html`, `estilos.css`, `juego.js`, `rompecabezas.jpg`) y dale **Commit changes**.
4. Ve a **Settings** → **Pages**. En "Branch" elige **main** y la carpeta **/ (root)**, y dale **Save**.
5. Espera 1 o 2 minutos y recarga esa página: aparecerá tu link, algo como `https://TU-USUARIO.github.io/cripta-de-estrellas/`. Ese link lo puede abrir cualquiera.

**Para actualizarlo después:** en el repositorio, **Add file** → **Upload files**, arrastra los archivos que cambiaste (se reemplazan) y **Commit changes**. En un par de minutos el link muestra la nueva versión.