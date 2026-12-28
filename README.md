# Energía Solar La Plata

**Tienda y sitio productivo** de una empresa de instalación de paneles solares en La Plata: catálogo, carrito, pedido con cierre por WhatsApp, captura de leads y panel interno de operación.

Sitio en producción: [https://energiasolar.online](https://energiasolar.online)

Este repositorio es una **muestra pública**. El código completo vive en un repo privado porque es la web de un negocio real. Acá hay capturas, dos fragmentos representativos y la documentación de arquitectura.

## English summary

Public showcase of a production Next.js store for a solar installer in La Plata, Argentina. Visitors browse a catalog priced in USD and displayed in ARS using the official BNA rate, place an order without creating an account, and finish the sale on WhatsApp. A site chat captures leads and answers catalog questions with an LLM that is not allowed to invent quotes. Staff manage products, orders, installations, chat contacts, margins and an NFC keychain redirect from an admin panel backed by Supabase. Full source is private; this repo documents the pipeline and includes screenshots plus two code samples.

## El problema

El sistema está armado para una operación comercial que, sin esta web, queda partida entre el mostrador y WhatsApp:

- El precio de lista se piensa en dólares y el cliente pregunta en pesos. Sin una cotización central, cada consulta obliga a recalcular el catálogo.
- Un pedido armado solo por chat no queda como orden con ítems, entrega, total y estado.
- Las preguntas de precio y los datos de contacto (nombre, zona, interés) no quedan en un listado que el equipo pueda retomar.
- Productos, stock, instalaciones publicadas y margen de las ventas necesitan un panel propio, con el costo fuera de la vista pública.

## La solución

Una aplicación web en producción que cubre el ciclo comercial local:

1. El visitante ve el catálogo, busca y filtra por categoría, y arma un carrito.
2. Los precios se guardan en USD y se muestran en ARS con el dólar oficial (BNA). Si la cotización no está disponible, el sitio muestra USD.
3. El checkout no exige cuenta. El servidor relee precio, stock y estado del producto, guarda el pedido y abre WhatsApp con el detalle para coordinar pago y entrega.
4. Un chat del sitio pide nombre, teléfono, zona e interés, guarda el lead y responde con un modelo de lenguaje limitado al catálogo. Las cotizaciones de instalación las deriva a un asesor.
5. El equipo opera desde un panel admin: productos, pedidos, instalaciones, contactos del chat, finanzas y el destino de los llaveros NFC.

El pago online no es el cierre actual. La decisión de negocio vigente es cobrar por efectivo o transferencia y coordinar por WhatsApp. En el código queda una integración previa con Mercado Pago (SDK y webhook) que no forma parte del checkout que usa el cliente hoy.

## Impacto

No hay métricas de negocio publicadas en este repo. Completar con números reales:

- <!-- TODO Valentín: horas ahorradas por semana al dejar de recalcular precios y anotar pedidos a mano -->
- <!-- TODO Valentín: pedidos registrados por mes desde el checkout -->
- <!-- TODO Valentín: leads capturados por el chat -->
- <!-- TODO Valentín: tiempo típico desde la consulta hasta el primer contacto comercial -->
- <!-- TODO Valentín: qué dejó de hacerse a mano (planillas, mensajes sueltos, recálculo de precios) -->

Lo que sí se puede afirmar con el código y el sitio:

- El catálogo público muestra precios en pesos y dólares, con la cotización y su fecha.
- Cada pedido confirmado queda guardado, dispara aviso por email al negocio y abre WhatsApp con el detalle.
- Los contactos del chat quedan listados en el panel, con enlace para retomar por WhatsApp.
- El panel de finanzas calcula ingresos, costos, ganancia bruta y margen sobre pedidos pagados, enviados o entregados.

## Arquitectura

```mermaid
flowchart LR
  Visitante[Visitante]
  Staff[Equipo admin]
  Next[Next.js en Netlify]
  SB[(Supabase Postgres y Auth)]
  Dolar[dolarapi.com]
  Groq[Groq LLM]
  Resend[Resend]
  WA[WhatsApp]
  GA[GA4 y Meta Pixel]

  Visitante --> Next
  Staff --> Next
  Next --> SB
  Next --> Dolar
  Next --> Groq
  Next --> Resend
  Next --> WA
  Next --> GA
```

Detalle del pipeline, tablas y decisiones: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

### Recorrido de un pedido

```mermaid
flowchart TD
  A[Catalogo y ficha] --> B[Carrito en el navegador]
  B --> C[Checkout sin cuenta]
  C --> D[API de checkout]
  D --> E[Relee precio stock y estado en Supabase]
  E --> F[Convierte USD a ARS con la cotizacion]
  F --> G[Guarda pedido e items]
  G --> H[Email al negocio y al cliente si dejo email]
  G --> I[Abre WhatsApp con el pedido]
  I --> J[El equipo coordina pago y entrega]
  J --> K[Cambia el estado en el panel]
```

### Recorrido de un lead del chat

```mermaid
flowchart TD
  A[Abre el chat] --> B[Onboarding: nombre telefono zona interes]
  B --> C[API de leads]
  C --> D[Guarda el contacto en Supabase]
  B --> E[Pregunta sobre un producto]
  E --> F[API de chat]
  F --> G[Arma el prompt con el catalogo activo]
  G --> H[Groq responde en streaming]
  H --> I[Si piden cotizacion o instalacion deriva a un asesor]
  D --> J[Panel admin de contactos]
```

## Stack

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres_Auth-3FCF8E?logo=supabase&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-carrito-443E38)
![Netlify](https://img.shields.io/badge/Netlify-deploy-00C7B7?logo=netlify&logoColor=white)
![Groq](https://img.shields.io/badge/Groq-chat-F55036)

| Capa | Tecnología | Para qué |
| --- | --- | --- |
| App | Next.js 16 App Router, React 19, TypeScript | Sitio público, checkout, APIs y panel admin |
| UI | Tailwind CSS v4, shadcn/ui | Catálogo, carrito, formularios y admin |
| Estado local | Zustand con persistencia en `localStorage` | Carrito entre visitas |
| Datos y auth | Supabase (Postgres, Auth, RLS) | Catálogo, pedidos, leads, perfiles |
| Precios | dolarapi.com, dólar oficial BNA | Mostrar ARS y congelar la cotización del pedido |
| Chat | Groq, modelo Llama 3.1 8B Instant por defecto | Respuestas de catálogo en streaming |
| Email | Resend | Confirmación de pedido y aviso al negocio |
| Cierre comercial | WhatsApp | Coordinar pago y entrega |
| Medición | GA4 y Meta Pixel, si hay IDs configurados | Embudo de producto, carrito, checkout y contacto |
| Hosting | Netlify con plugin de Next.js | Deploy de la web productiva |

## Funcionalidades

**Sitio público**

- Landing con servicios, instalaciones realizadas y contacto por WhatsApp.
- Catálogo con búsqueda, categorías y paginación. En la captura de este repo figuran 49 productos.
- Ficha de producto, carrito y checkout como invitado o con sesión.
- Tres formas de entrega: retiro en La Plata, entrega o instalación en la zona, o consulta de envío a otra ciudad.
- Página de kits con instalación, pensada como destino de anuncios, con preguntas frecuentes en JSON-LD.
- Cuenta de usuario: registro, login, recupero de contraseña e historial de pedidos.
- Chat de catálogo con captura previa del lead.
- Enlace fijo `/nfc` para llaveros: el destino se cambia desde el admin, sin regrabar el chip.

**Panel admin**

- Dashboard de productos activos, pedidos e ingresos de pedidos pagados.
- Alta y edición de productos, incluido el costo en USD, que no se muestra al público.
- Pedidos y cambio de estado.
- Instalaciones publicadas en la home.
- Contactos capturados por el chat.
- Finanzas: ingresos, costos, ganancia y margen, con filtro de fechas y vista ARS o USD.
- Destino editable del llavero NFC.
- Reporte de errores del panel por email.

## Capturas

Landing:

![Landing de Energía Solar La Plata](screenshots/home.png)

Catálogo, con precio en pesos, equivalente en dólares y alta al carrito:

![Catálogo de productos](screenshots/catalogo.png)

Instalaciones publicadas desde el panel:

![Últimas instalaciones](screenshots/instalaciones.png)

## Decisiones técnicas

- **Precio de lista en USD, precio visible en ARS.** Evita reescribir el catálogo cuando cambia el dólar. La cotización se cachea una hora. Si la API falla, el sitio no inventa un tipo de cambio: muestra USD.
- **El servidor no confía en el carrito.** El checkout vuelve a leer precio, stock y si el producto sigue activo. El total y el costo unitario se calculan en el servidor y se guardan como foto del momento, junto con la cotización usada.
- **Checkout sin cuenta y cierre por WhatsApp.** Bajar la fricción importaba más que cobrar online. El email es opcional: sin email el pedido igual se guarda y el aviso al negocio sale lo mismo.
- **El chat no cotiza instalaciones.** El prompt le prohíbe armar presupuestos, sumar combos o dimensionar paneles. Solo puede informar productos del catálogo y derivar el resto a un asesor.
- **Costo y margen solo en admin.** `cost_price` no se expone en rutas públicas. El dashboard de finanzas usa el costo congelado en el ítem del pedido.
- **Llavero NFC con redirección temporal.** El chip guarda siempre la misma URL. Un fallo de lectura manda al inicio, para que un toque nunca muestre un error.

## Seguridad

- Row Level Security en las tablas de Supabase. El catálogo activo es de lectura pública. Pedidos y perfil: cada usuario ve lo suyo. Contactos del chat: solo un admin puede leerlos.
- `/admin` y `/mi-cuenta` exigen sesión. El panel además exige `is_admin`.
- Las escrituras sensibles (pedido de invitado, lead del chat, webhook, lectura del enlace NFC) usan la service role solo en el servidor.
- Rate limit en checkout y APIs de admin. Campo trampa en el checkout. Tope de emails de confirmación por destinatario.
- Los datos del cliente se escapan antes de armar el HTML de los emails.
- Las claves de Groq, Resend, Supabase service role y Mercado Pago viven en variables de entorno, no en este repo.

## Código de muestra

- [`samples/cart.ts`](samples/cart.ts): store del carrito con Zustand y persistencia en `localStorage`.
- [`samples/ExchangeRateProvider.tsx`](samples/ExchangeRateProvider.tsx): contexto de React que muestra ARS si hay cotización y USD si no.

## Rol

Diseñé y desarrollé el sitio, el catálogo, el checkout, el panel admin, la conversión de precios y las integraciones de chat, email y WhatsApp. Es un proyecto propio sobre la operación real de Energía Solar La Plata.

## Contacto

¿Querés ver más código o una demo guiada? [LinkedIn de Valentín Fiaccola](https://www.linkedin.com/in/valentin-gonzalo-fiaccola-b0ab92369/).
