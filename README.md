# ¡Stop! · El juego de la letra

PWA del clásico juego de la letra (*Stop*, *Basta*, *Tutti Frutti*). React + Vite + Tailwind. La compilación es un único `dist/index.html` con fuentes, iconos e ilustración incrustados: el modo local funciona sin conexión y la app se puede instalar.

## Dos modos de juego

| Modo | Jugadores | Cómo funciona |
|---|---|---|
| **Un solo dispositivo** | 1–8 | Se pasa el móvil en cada turno. Elección de letra, temporizador clásico/fijo/sin tiempo, revisión y puntuación. Funciona sin internet. |
| **Cada uno en su móvil** (salas) | 2–8 | El anfitrión crea una sala con un código de 5 caracteres. Cada jugador entra desde su propio teléfono con ese código. Todos escriben a la vez y el primero en pulsar «¡Stop!» fija el tiempo de los demás. |

### Cómo jugar en salas

1. Todos abren la misma dirección web (la publicada en GitHub Pages).
2. Una persona entra en **Multijugador en línea → Crear una sala** y comparte el código (copiar/compartir).
3. Los demás entran en **Multijugador en línea → Ya tengo un código** y escriben el código y su nombre.
4. El anfitrión ajusta rondas, tiempo, categorías y letras difíciles, y pulsa **Empezar**.
5. En cada ronda el anfitrión gira la ruleta o elige la letra. Todos escriben en su pantalla; al primer «¡Stop!» los demás tienen ese mismo tiempo.
6. El anfitrión puede tachar respuestas inválidas, confirma los puntos y pasa a la siguiente ronda. Al final puede pedir **revancha** con los mismos jugadores.

**Requisitos y límites del modo en línea:** los dispositivos necesitan internet, porque las conexiones se coordinan con el servidor público de salas de [PeerJS](https://peerjs.com/) (gratuito, sin cuenta ni backend propio). Los datos de la partida viajan cifrados (WebRTC) entre los dispositivos; no se guardan en un servidor. Si una red corporativa o un firewall bloquea WebRTC, prueba con datos móviles o usa el modo de un solo dispositivo. La partida en línea no se guarda al salir; el modo local sí se autoguarda.

## Desarrollo

```bash
npm install
npm run dev
```

## Publicar en GitHub Pages

> **Nunca publiques el `index.html` de la raíz del repositorio.** Ese archivo es la versión de desarrollo: carga `/src/main.tsx` y el navegador no puede ejecutarlo, por eso se ve una página en blanco. Hay que publicar la **compilación**.

### Opción A · Automática con GitHub Actions (recomendada)

1. Sube todo el proyecto (incluida la carpeta oculta `.github/` y `package-lock.json`).
2. En GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Pestaña **Actions** → workflow «Publicar en GitHub Pages» → espera el check verde.
4. Abre `https://TU_USUARIO.github.io/TU_REPO/`.

Cada `git push` a `main` recompila y republica solo, incluido el modo en línea.

### Opción B · Sin Actions, con la carpeta `docs/`

```bash
npm run build
node scripts/publish-docs.mjs
git add docs
git commit -m "publicar app"
git push
```

En GitHub: **Settings → Pages → Source: Deploy from a branch → Branch: `main` → Folder: `/docs` → Save**. Espera 1–2 minutos.

Cada vez que cambies el juego repite `npm run build`, `node scripts/publish-docs.mjs` y el `push`.

## Archivos que no se suben

- `node_modules/` → se reinstala con `npm ci`.
- `dist/` → se genera con `npm run build`.
- `docs/` sí se sube **solo** si usas la opción B.

## Comprobar que publicaste la compilación

Clic derecho en la página → *Ver código fuente*. Si aparece `<script type="module" src="/src/main.tsx">`, estás sirviendo el código fuente: revisa la configuración de Pages. La compilación correcta no contiene esa etiqueta. Si sigue en blanco tras corregirlo, fuerza la recarga (`Ctrl + Shift + R`) o borra los datos del sitio para descartar una caché vieja.

## Estructura

```
src/
  game/       lógica y puntuación del modo local, categorías y diccionario
  online/     estado de sala, transporte PeerJS y tipos del multijugador
  screens/    inicio, ajustes, reglas, juego local y pantallas en línea
  components/ UI compartida, hoja de respuestas, confeti
```
