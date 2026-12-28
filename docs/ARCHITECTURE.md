# Arquitectura

Documento de detalle del pipeline de [energiasolar.online](https://energiasolar.online). El código de producción es privado. Esta descripción sale de ese código, de las capturas de este repo y de las decisiones que el propio sistema deja escritas (cierre por WhatsApp, precios en USD, chat que no cotiza).

## Alcance

La aplicación es un monolito Next.js:

- Rutas públicas: home, catálogo, ficha, kits, carrito, checkout, cuenta.
- Route handlers: checkout, cotización, chat, leads, webhook de pagos, APIs de admin, redirección NFC.
- Panel `/admin` para la operación diaria.
- Supabase como base, autenticación y almacenamiento de sesión.

No hay un cotizador automático de instalaciones en el código actual. El pedido de presupuesto de un kit o de una instalación se deriva a WhatsApp. El chat informa precios de catálogo y no arma el presupuesto.

Tampoco hay, en este código, un flujo n8n ni una planilla de Google Sheets. El registro operativo de pedidos y leads está en Supabase. Si más adelante existe una automatización externa, hay que documentarla aparte: <!-- TODO Valentín: confirmar si hay un flujo n8n o Google Sheets fuera de este sitio -->.

## Contexto

```mermaid
flowchart TB
  subgraph clientes
    V[Visitante o cliente]
    A[Administrador]
  end

  subgraph app [Next.js en Netlify]
    UI[Paginas publicas y admin]
    API[Route handlers]
    PX[Proxy de sesion y rate limit]
  end

  subgraph datos
    PG[(Supabase Postgres)]
    AUTH[Supabase Auth]
  end

  subgraph externos
    FX[dolarapi.com]
    LLM[Groq]
    MAIL[Resend]
    WA[WhatsApp]
    ADS[GA4 y Meta Pixel]
  end

  V --> UI
  A --> PX --> UI
  UI --> API
  UI --> PG
  API --> PG
  API --> AUTH
  UI --> FX
  API --> FX
  API --> LLM
  API --> MAIL
  UI --> WA
  UI --> ADS
```

## Pipeline de catálogo y precios

1. El admin carga el producto con precio y costo en USD.
2. Las páginas públicas leen productos activos desde Supabase.
3. En el layout público, el servidor pide el dólar oficial a `dolarapi.com` (`/v1/dolares/oficial`, valor de venta). Next.js cachea esa lectura una hora. El handler `/api/exchange-rate` reutiliza la misma función.
4. `ExchangeRateProvider` recibe `rate` y `updatedAt`. Si `rate` es un número, `displayPrice` formatea ARS. Si la API falló, `rate` es `null` y se muestra USD.
5. El carrito guarda el producto con su precio en USD. La conversión ocurre al mostrar, no al agregar.

Esto resuelve el problema local de publicar un catálogo estable en dólares y un precio entendible en pesos, sin un job que reescriba cada fila cuando cambia la cotización.

## Pipeline de pedido

```mermaid
sequenceDiagram
  participant C as Cliente
  participant UI as Checkout
  participant API as POST /api/checkout
  participant DB as Supabase
  participant FX as Cotizacion
  participant M as Resend
  participant W as WhatsApp

  C->>UI: Confirma datos y entrega
  UI->>API: items y datos de envio
  API->>API: Valida honeypot y formulario
  API->>DB: Lee productos por id
  API->>FX: Obtiene cotizacion
  API->>API: Recalcula total en ARS
  API->>DB: Inserta order y order_items
  API->>M: Aviso al negocio y confirmacion si hay email
  API-->>UI: order_id
  UI->>W: Abre el chat con el detalle del pedido
```

Reglas del checkout:

- No hace falta estar logueado. Si hay sesión, el pedido queda asociado al usuario y aparece en "Mis pedidos".
- Obligatorios: nombre, teléfono y forma de entrega. El email es opcional.
- Entrega `retiro`: sin dirección. `entrega`: dirección y localidad. `otra_ciudad`: ciudad y provincia.
- El body puede traer ids y cantidades. Precio, stock y `active` salen de la base.
- Si un ítem no se puede guardar, se borra el pedido recién creado.
- El pedido nace en `pending`. El equipo lo pasa a pagado, enviado o entregado desde el admin.
- Un campo oculto completo se trata como spam: la API responde 200 y no guarda nada.
- Hay un tope de confirmaciones por email en 24 horas, para que el formulario público no sirva para mandar mails de la tienda a un tercero. El pedido se guarda igual.

Después del OK, el navegador abre WhatsApp con número de pedido, ítems, total y forma de entrega. El pago informado al cliente es efectivo o transferencia.

### Mercado Pago

El repo de producción todavía incluye el SDK de Mercado Pago y `POST /api/webhook`. Ese webhook, si recibe un pago, consulta el pago en Mercado Pago, y si está aprobado marca el pedido como `paid` y descuenta stock. El checkout que usa el cliente hoy no crea una preferencia de pago. La decisión de negocio documentada en el propio proyecto es no cobrar online y cerrar por WhatsApp.

## Pipeline del chat y de los leads

1. El widget pide, en el mismo input del chat: nombre, teléfono, zona e interés.
2. Al completar el perfil, el navegador lo guarda en `localStorage` y hace `POST /api/chat/lead`.
3. La API valida nombre y un teléfono con al menos 8 dígitos, recorta longitudes e inserta en `chat_leads` con service role.
4. RLS de `chat_leads`: no hay política de insert público. Solo un admin puede leer. El alta pasa por la API.
5. Las preguntas siguientes van a `POST /api/chat`. El servidor arma un system prompt con hasta 30 productos activos (nombre, precio, stock, descripción corta) y el perfil ya capturado.
6. Llama a Groq con streaming y reenvía solo el texto al widget. El modelo por defecto es `llama-3.1-8b-instant`, configurable por entorno.
7. El prompt prohíbe cotizar, dimensionar o inventar productos. Ante un presupuesto de instalación, indica derivar a un asesor.

El panel `/admin/contactos` lista esos leads y arma un enlace de WhatsApp a partir del teléfono cargado.

## Pipeline de administración

El proxy de Next.js corre en `/admin`, `/mi-cuenta`, `/api/checkout` y `/api/admin`:

- Sin sesión, `/mi-cuenta` y `/admin` redirigen al login.
- `/admin` además lee `profiles.is_admin` con service role. Si no es admin, redirige al inicio.
- Checkout y APIs de admin tienen un rate limit en memoria: 15 requests por minuto por IP. En serverless es best effort.

Módulos del panel:

| Módulo | Qué hace |
| --- | --- |
| Dashboard | Conteos de productos activos y pedidos, ingresos de pedidos `paid`, últimos pedidos |
| Productos | Alta, edición, baja, stock, precio y costo en USD |
| Pedidos | Listado, cambio de estado, borrado |
| Instalaciones | Carga de trabajos que se muestran en la home |
| Contactos | Leads del chat |
| Finanzas | Ingresos, costos, ganancia y margen |
| Llavero NFC | Destino del enlace fijo `/nfc` |

### Finanzas

Solo entran pedidos `paid`, `shipped` o `delivered`.

- Ingreso: suma de `unit_price * quantity`. Esos importes ya están en ARS, convertidos al checkout.
- Costo: usa `unit_cost` congelado en el ítem. Si falta, intenta el `cost_price` actual del producto por la cotización guardada en el pedido.
- Vista USD: divide por `orders.exchange_rate` de ese pedido, no por la cotización de hoy.
- Si faltan costos, el panel lo marca como dato parcial.

Así el margen de una venta vieja no cambia porque hoy el dólar o el costo del proveedor sean otros.

## Pipeline NFC

Los llaveros llevan siempre `https://energiasolar.online/nfc`.

1. `/nfc` lee la fila `enlaces.slug = nfc` con service role y un timeout corto.
2. Valida el destino: ruta interna o URL `https`, nunca `/nfc`.
3. Si el destino es del propio sitio, agrega `utm_source=nfc` y `utm_medium=llavero`.
4. Responde 307 con `Cache-Control: no-store`, para que el celular no recuerde un destino viejo.
5. Si la lectura falla, redirige al inicio.

La tabla `enlaces` tiene RLS activo y ninguna política. Solo la tocan el handler NFC y la API de admin.

## Modelo de datos

Tablas que el código usa de forma explícita:

| Tabla | Rol |
| --- | --- |
| `categories` | Categorías del catálogo |
| `products` | Catálogo. Precio y costo en USD. `active` controla la vidriera |
| `profiles` | Perfil ligado a `auth.users`, con `is_admin` |
| `orders` | Pedido, estado, total en ARS, cotización usada, datos de entrega |
| `order_items` | Ítems con precio y costo unitario congelados |
| `chat_leads` | Nombre, teléfono, zona e interés |
| `enlaces` | Destino editable de slugs fijos, hoy `nfc` |
| `installations` | Trabajos publicados. La usa el admin de instalaciones |

Al crear un usuario, un trigger inserta su fila en `profiles`.

Estados de pedido: `pending`, `paid`, `shipped`, `delivered`, `cancelled`.

## Auth y RLS

Políticas iniciales, según la migración del esquema:

- Categorías: lectura pública. Escritura admin.
- Productos: lectura pública solo si `active = true`. Escritura admin.
- Perfiles: cada usuario lee y actualiza el suyo. Un admin puede leer perfiles.
- Pedidos e ítems: el usuario autenticado lee e inserta los propios. Un admin opera todos.

El checkout de invitado no puede insertar con la sesión anónima, porque `orders` pide `auth.uid() = user_id`. Por eso el handler usa service role después de revalidar el carrito.

La service role no se manda al navegador. El cliente público usa la anon key y queda sujeto a RLS.

## Medición

Si existen `NEXT_PUBLIC_GA_ID` o `NEXT_PUBLIC_META_PIXEL_ID`, el layout carga GA4 y Meta Pixel. `track()` reenvía:

| Momento | Evento |
| --- | --- |
| Ficha de producto | vista de ítem |
| Agregar al carrito | alta al carrito |
| Entrar al checkout | inicio de checkout |
| Pedido guardado | purchase |
| Clic a WhatsApp | contact |

En esta tienda, `purchase` significa pedido enviado por WhatsApp, no pago acreditado. Los montos del evento van en USD, que es la moneda de lista.

Sin esos IDs, el sitio funciona igual y no dispara eventos.

## Email

Resend envía:

- Confirmación al cliente, solo si dejó email y no superó el tope diario.
- Aviso de nuevo pedido al email de administración.
- Reporte de error cargado desde el panel.

El remitente y el destinatario de avisos se configuran por entorno, con un fallback al email público del negocio. Los campos que vienen del formulario se escapan como HTML.

## Qué no cubre este sistema

- Cálculo de envíos a otras ciudades.
- Cobro online en el checkout actual.
- Cotización automática de una instalación según consumo.
- Un CRM aparte: el seguimiento comercial sigue en WhatsApp, con el pedido y el lead ya guardados.

## Mapa de este repo de muestra

| Path | Contenido |
| --- | --- |
| `README.md` | Lectura corta para recruiting |
| `docs/ARCHITECTURE.md` | Este detalle |
| `screenshots/` | Home, catálogo e instalaciones |
| `samples/cart.ts` | Carrito |
| `samples/ExchangeRateProvider.tsx` | Precio ARS o USD |
