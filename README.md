# 🏠 ATIRA

App compartida para dos personas. Notas, lista de la compra, eventos, mensajes y recuerdos.

---

## 🚀 Cómo desplegarlo en Railway (gratis)

### Paso 1 — Sube el código a GitHub

1. Ve a [github.com](https://github.com) y crea una cuenta si no tienes.
2. Haz clic en **"New repository"** → ponle nombre (ej: `atira`) → **Create repository**.
3. Descarga e instala [GitHub Desktop](https://desktop.github.com/) (es lo más fácil).
4. En GitHub Desktop: **File → Add local repository** → selecciona la carpeta `atira`.
5. Escribe un mensaje ("primera versión") y haz clic en **Commit** y luego **Publish repository**.

### Paso 2 — Despliega en Railway

1. Ve a [railway.app](https://railway.app) y entra con tu cuenta de GitHub.
2. Haz clic en **"New Project"** → **"Deploy from GitHub repo"**.
3. Selecciona tu repositorio `atira`.
4. Railway lo detectará automáticamente y empezará a desplegarlo.
5. Cuando termine, ve a **Settings → Networking → Generate Domain** para obtener tu URL pública.

### Paso 3 — Añade la variable de entorno (seguridad)

1. En Railway, ve a tu proyecto → pestaña **Variables**.
2. Añade: `SESSION_SECRET` = (una frase larga y aleatoria, ej: `mi-familia-secreta-2024-xyz`)
3. Railway reiniciará la app automáticamente.

### Paso 4 — Registraos los dos

1. Abre la URL de tu app.
2. Haz clic en **"Registrarse"** y crea tu cuenta (solo se permiten 2 cuentas).
3. Comparte la URL con tu pareja para que cree la suya.
4. ¡Listo! Los dos podéis entrar desde el móvil o el PC.

---

## 📱 Instalarla como app en el móvil

**iPhone (Safari):**
1. Abre la URL en Safari.
2. Toca el botón compartir (□↑) → **"Añadir a pantalla de inicio"**.

**Android (Chrome):**
1. Abre la URL en Chrome.
2. Toca los tres puntos → **"Añadir a pantalla de inicio"**.

Aparecerá como una app normal, sin barra del navegador.

---

## 🔧 Estructura del proyecto

```
atira/
├── server.js          ← Backend (Node.js + Express)
├── package.json       ← Dependencias
├── railway.toml       ← Configuración Railway
└── public/
    ├── index.html     ← App principal
    ├── manifest.json  ← Para instalar como app móvil
    ├── css/
    │   └── style.css  ← Estilos (modo oscuro incluido)
    └── js/
        └── app.js     ← Lógica del frontend
```

---

## ℹ️ Notas

- Los datos se guardan en una base de datos SQLite en el servidor.
- Railway guarda los datos de forma persistente.
- La app funciona en modo oscuro automáticamente según el sistema.
- Los mensajes se actualizan cada 10 segundos automáticamente.
