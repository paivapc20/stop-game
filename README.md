# ¡Stop! · El juego de la letra

PWA del clásico juego de la letra (*Stop*, *Basta*, *Tutti Frutti*). React + Vite + Tailwind. Todo se empaqueta en un único `dist/index.html` (fuentes, iconos e ilustración incrustados), funciona sin conexión y se puede instalar.

## Desarrollo

```bash
npm install
npm run dev
```

## Publicar en GitHub Pages

> **Nunca publiques el `index.html` de la raíz del repositorio.** Ese archivo es la versión de desarrollo: carga `/src/main.tsx` y el navegador no puede ejecutarlo, por eso se ve una página en blanco. Hay que publicar la **compilación**.

### Opción A · Automática con GitHub Actions (recomendada)

1. Sube el proyecto completo (incluida la carpeta oculta `.github/` y `package-lock.json`).
2. En GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Pestaña **Actions** → workflow «Publicar en GitHub Pages» → espera el check verde.
4. Abre `https://TU_USUARIO.github.io/TU_REPO/`.

Cada `git push` a `main` recompila y republica solo.

### Opción B · Sin Actions, con la carpeta `docs/`

```bash
npm run build
node scripts/publish-docs.mjs
git add docs
git commit -m "publicar app"
git push
```

En GitHub: **Settings → Pages → Source: Deploy from a branch → Branch: `main` → Folder: `/docs` → Save**. Espera 1–2 minutos.

Cada vez que cambies el juego tendrás que repetir `npm run build` y `node scripts/publish-docs.mjs` antes de hacer `push`.

## Archivos que no se suben

- `node_modules/` → se reinstala con `npm ci`.
- `dist/` → se genera con `npm run build`.
- `docs/` sí se sube **solo** si usas la opción B.

## Comprobar que publicaste la compilación

En la página publicada, clic derecho → *Ver código fuente*. Si aparece `<script type="module" src="/src/main.tsx">`, estás sirviendo el código fuente: revisa la configuración de Pages. La compilación correcta tiene un `<style>` grande y rutas `data:`.

Si la página se queda en blanco tras corregirlo, fuerza la recarga (`Ctrl + Shift + R`) o borra los datos del sitio para descartar una caché vieja.
