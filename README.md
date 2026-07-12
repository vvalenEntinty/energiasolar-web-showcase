# Energía Solar La Plata — Showcase

E-commerce completo para una empresa de instalación de paneles solares en La Plata: catálogo de productos, carrito, checkout con MercadoPago, cuenta de usuario y un panel admin (finanzas, instalaciones, pedidos, productos).

Este repo es una **muestra**: el código completo es privado (es la web productiva de una empresa real), pero comparto capturas y algunos fragmentos representativos.

## Qué hace

- Catálogo público con 49+ productos (paneles, baterías, inversores, accesorios), búsqueda y categorías
- Carrito y checkout con **MercadoPago**
- Cuenta de usuario, historial de pedidos
- Panel admin: finanzas, instalaciones, pedidos, productos
- Precios en ARS con conversión automática a USD según cotización

## Mi rol

Desarrollo full stack completo: catálogo, carrito, checkout, panel admin y la integración de precios en tiempo real.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind v4 · Supabase · Zustand · MercadoPago SDK · Resend (email) · deploy en Netlify

## Capturas

<p float="left">
  <img src="screenshots/home.png" width="600" alt="Landing" />
</p>
<p float="left">
  <img src="screenshots/catalogo.png" width="290" alt="Catálogo de productos" />
  <img src="screenshots/instalaciones.png" width="290" alt="Últimas instalaciones" />
</p>

## Código de muestra

- [`samples/cart.ts`](samples/cart.ts) — store del carrito con Zustand + persistencia en `localStorage`.
- [`samples/ExchangeRateProvider.tsx`](samples/ExchangeRateProvider.tsx) — Context de React que resuelve un problema típico de Argentina: mostrar el precio en ARS convertido, con fallback a USD si la cotización no está disponible.

---

¿Querés ver más código o una demo en vivo? [Contactame](https://www.linkedin.com/in/valentin-gonzalo-fiaccola-b0ab92369/).
