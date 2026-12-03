<div align="center">

# Pondus

**Tus récords del gimnasio, tu calendario y tu progreso. Autoalojado.**

![Pondus en el móvil](docs/screenshots/banner.png)

![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-arm64%20%7C%20amd64-2496ED?logo=docker&logoColor=white)
![Licencia MIT](https://img.shields.io/badge/licencia-MIT-c6ff3d)

</div>

Pondus sustituye al clásico bloc de notas del gimnasio (`Press banca - 70 kg x 8`) por una app web instalable en el móvil. Guarda tu **récord personal** de cada ejercicio, marca los **días que entrenas** y convierte todo en **estadísticas de progreso**. Funciona en una Raspberry Pi con un solo `docker compose up`.

## Funcionalidades

- **Bloc de récords:** ejercicios agrupados por grupo muscular, con su PR (`70 kg × 8`), tipo de material (barra, mancuernas, polea, máquina…) e historial completo. Cada marca se añade, nunca se sobrescribe.
- **Detección de PR:** si en una sesión superas tu marca, se guarda sola y te avisa con un 🔥.
- **1RM estimado** (fórmula de Epley) para comparar marcas con distinto número de repeticiones.
- **Calendario:** marca los días que vas al gimnasio y qué grupos entrenaste. La duración, las notas y la sesión completa (series × kg × reps) son opcionales.
- **Estadísticas:** racha de semanas, mapa de calor de constancia, días por semana con objetivo opcional, reparto por grupo muscular y los ejercicios que más han progresado.
- **Importador:** pega tu bloc de notas tal cual y Pondus reconoce grupos, ejercicios y récords, con vista previa.
- **Multiusuario:** cada persona tiene su cuenta y solo ve sus datos. Un único administrador puede abrir o cerrar los registros.
- **Instalable (PWA):** en el móvil se instala desde el navegador y abre a pantalla completa y sin conexión. En el ordenador tiene un diseño propio con menú lateral.
- **Personalizable:** tema claro, oscuro o automático y 5 colores de acento.
- **Exportación** de todos tus datos en JSON.

<p align="center">
  <img src="docs/screenshots/escritorio.png" alt="Versión de escritorio" width="860">
</p>

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | React 19 + Vite, sin librerías de UI; gráficas SVG hechas a mano |
| Backend | Node.js 22 + Express 5 |
| Base de datos | SQLite cifrado con SQLCipher (`better-sqlite3-multiple-ciphers`), un único fichero |
| Autenticación | Contraseñas con bcrypt, sesión con token en cookie `HttpOnly`; Google Sign‑In opcional |
| Despliegue | Docker multi-stage (arm64/amd64) + Cloudflare Tunnel |

## Arquitectura

```
Móvil / PC ──HTTPS──▶ Cloudflare ──túnel──▶ cloudflared ──▶ pondus (web + API) ──▶ data/pondus.db
                                            └────────── Raspberry Pi · Docker ──────────┘
```

No se abre ningún puerto del router: el contenedor `cloudflared` establece una conexión saliente con Cloudflare, que pone el HTTPS y filtra el tráfico.

## Instalación

Requisitos: Docker con Compose y un dominio en Cloudflare.

1. **Crea un túnel** en Cloudflare: *Zero Trust → Networks → Tunnels → Create a tunnel (Cloudflared)*. Copia el token y añade una ruta pública (por ejemplo `pondus.tudominio.com`) hacia el servicio `http://pondus:8080`.
2. **Configura y arranca:**
   ```bash
   git clone https://github.com/Alvarezz11/pondus.git
   cd pondus
   cp .env.example .env    # pon CLOUDFLARE_TUNNEL_TOKEN y PUBLIC_URL
   sed -i "s/^DB_ENCRYPTION_KEY=.*/DB_ENCRYPTION_KEY=$(openssl rand -hex 32)/" .env
   chmod 600 .env
   docker compose up -d --build
   ```
3. Abre tu URL. **La primera cuenta que se registra es la de administrador.**

Todos los datos viven en `./data/pondus.db`, **cifrada con AES-256 (SQLCipher)**. Copiar esa carpeta es hacer una copia de seguridad completa, pero solo sirve junto con `DB_ENCRYPTION_KEY`: guarda la clave en un gestor de contraseñas, porque sin ella los datos no se pueden recuperar.

<details>
<summary><b>Iniciar sesión con Google (opcional)</b></summary>

1. En [Google Cloud Console](https://console.cloud.google.com), crea un cliente OAuth de tipo *Web application*.
2. En *Authorized JavaScript origins* pon tu URL pública, y en *Authorized redirect URIs* pon `https://TU_URL/api/auth/google/redirect`.
3. Añade `GOOGLE_CLIENT_ID=...` al `.env` y ejecuta `docker compose up -d`.

Una cuenta existente se vincula desde *Ajustes → Vincular con Google*.
</details>

## Seguridad

- **Contraseñas:** bcrypt (coste 12), mínimo 8 caracteres y comparación en tiempo constante.
- **Sesiones:** token aleatorio de 256 bits en cookie `HttpOnly`/`SameSite`. En la base de datos solo se guarda su hash SHA‑256. Cambiar la contraseña cierra las demás sesiones.
- **Fuerza bruta:** límites por IP y bloqueo de una cuenta durante 15 minutos tras 5 fallos.
- **CSRF, XSS y clickjacking:** cabecera propia obligatoria y comprobación de `Origin`, CSP estricta y `frame-ancestors 'none'` (Helmet).
- **Datos:** consultas SQL parametrizadas, validación y límites en todas las entradas, aislamiento por usuario.
- **Base de datos cifrada:** SQLCipher (AES-256). Sin la clave, el fichero es ilegible, y una base de datos antigua sin cifrar se cifra automáticamente al arrancar.
- **Contenedor:** sistema de ficheros de solo lectura, proceso sin root y sin capacidades (`cap_drop: ALL`, `no-new-privileges`), base de datos con permisos `600` y sin puerto de red.

## Desarrollo

```bash
cd server && npm install && npm run dev   # API en :8080
cd web && npm install && npm run dev      # frontend en :5173 (proxy /api → :8080)
```

```
├── server/src/
│   ├── index.js     API REST, seguridad y lógica (récords, rachas, importador…)
│   └── db.js        Esquema SQLite, migraciones y reglas (PR, 1RM)
└── web/src/
    ├── App.jsx      Shell y router (menú lateral en escritorio, barra inferior en móvil)
    ├── pages/       Inicio, Ejercicios, Detalle, Calendario, Estadísticas, Ajustes, Login
    ├── components/  Hojas de registro, gráficas SVG, pantalla de instalación…
    ├── theme.js     Temas y colores de acento
    └── styles.css   Sistema de diseño
```

## Cómo se ha hecho

Pondus lo he ideado, diseñado y desplegado yo, desarrollándolo junto a [Claude](https://claude.ai) (Anthropic) como asistente de IA. Lo he usado para programar el frontend y el backend, iterar el diseño de la interfaz, endurecer la seguridad y preparar el despliegue en Docker y Cloudflare. Las decisiones de producto, las pruebas reales y la puesta en marcha en mi Raspberry Pi son mías.

## Licencia

[MIT](LICENSE) © Iker Álvarez Caballero

<sub>Desarrollado con la ayuda de <a href="https://claude.ai">Claude</a>.</sub>
