# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Dueños de una Suzuki V-Strom 250 SX** (comunidad de moteros, no solo el autor): buscan una pieza para comprarla o entienden cómo va armada la moto para hacerle mantenimiento ellos mismos.
- **Mecánicos y talleres / almacenes de repuestos**: identifican la referencia exacta o usan el diagrama para señalar la pieza con el dueño.

Se usa mucho en el celular, en el taller o en la carretera, a veces con las manos sucias y sin señal.

## Product Purpose

Un catálogo interactivo de despieces y partes de la V-Strom 250 SX (`DS250RLM3`) que reemplaza al PDF oficial de 19 MB. Resuelve tres trabajos:

1. **Sacar la referencia para comprar**: encontrar el número de parte exacto y pedirlo en el concesionario, en Mercado Libre o en un almacén.
2. **Entender cómo va armada la moto**: ver el despiece para desarmar, armar o hacer mantenimiento.
3. **Mostrarle al mecánico**: señalar en el diagrama qué pieza es.

Se considera un éxito cuando alguien pasa de "necesito esa pieza" a tener el número de parte copiado o la pieza señalada en el diagrama en segundos, desde el celular y aunque no haya señal.

## Positioning

Está hecho solo para un modelo y funciona por completo sin conexión. Los 74 despieces oficiales se pueden buscar por número de parte (con o sin guiones) o por nombre en español o en inglés. Los diagramas tienen zoom táctil y el número de parte se copia con un toque. Todo queda precacheado como PWA, sin depender del PDF ni de la señal.

## Operating Context

- Se consulta en el taller, en el almacén de repuestos y en la carretera: celular primero, a menudo sin conexión.
- Se comparte entre dos personas (el dueño y el mecánico) mirando la misma pantalla.
- Los números de parte se copian y se pegan en una búsqueda de Mercado Libre o se le dictan al almacén o al concesionario.

## Capabilities and Constraints

- **Contenido:** 74 figuras (diagramas WebP), 6 grupos (Motor; Transmisión; Sistema eléctrico; Chasis y carrocería; Suspensión, ruedas y frenos; Accesorios) y 1.083 referencias. Los datos están en `public/data/catalogo-partes.parts.json`.
- **100% offline: requisito obligatorio.** Todo el catálogo y todos los diagramas se precachean, y ninguna función nueva puede depender de la red para consultar.
- **Bilingüe ES / EN**, con temas oscuro y claro.
- **Stack:** Vite + React + TypeScript + `vite-plugin-pwa`, desplegado como sitio estático en GitHub Pages (`/despiece-vstrom-250/`).
- **Origen:** se extrajo del visor de piezas de Tramo y hoy es independiente.
- **Sin plan actual:** extenderlo a otros modelos o integrarlo con Tramo. No se pidió; no hay que suponerlo.

## Evidence on Hand

- Catálogo oficial de partes de Suzuki convertido a JSON, más 74 diagramas WebP en `public/data/`.
- No hay testimonios, métricas de uso ni avales de Suzuki o de concesionarios. No hay que inventarlos.

## Product Principles

1. **Primero la referencia**: el número de parte tiene que ser lo más fácil de encontrar, leer y copiar.
2. **Funciona sin señal o no sirve**: offline no es un extra.
3. **Un diagrama para dos personas**: debe leerse bien en un celular que se comparte con el mecánico.
4. **Fiel al catálogo oficial**: no se alteran números de parte, nombres ni figuras.

## Accessibility & Inclusion

Se usa con una mano y en exteriores, con luz fuerte: los objetivos táctiles tienen que ser amplios, los números de parte deben leerse bien en los dos temas y el zoom tiene que responder sin gestos de precisión.
