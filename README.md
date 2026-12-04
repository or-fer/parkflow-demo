# ParkFlow — Estacionamiento sin vueltas

**ParkFlow** es una plataforma de movilidad inteligente que muestra en tiempo real la disponibilidad de estacionamientos y predice si seguirá habiendo lugares libres cuando el conductor llegue a su destino.

A diferencia de los mapas tradicionales o las apps de pago en caseta, ParkFlow ofrece **certeza previa antes de salir**, reparte inteligentemente el flujo vehicular entre distintos accesos y estacionamientos cercanos (dentro de una geocerca peatonal cómoda), y brinda a los administradores herramientas analíticas para monetizar sus horas valle.

---

## Características principales

### 1. Vista Conductor (App Móvil)
- **Predicción al llegar ($\Delta$):** Estima los cajones disponibles al momento exacto de arribo (`Ahora`, `15 min`, `30 min`) combinando ocupación en vivo, historial por día/hora y conductores que ya van en camino.
- **Geocerca peatonal configurable:** Filtra opciones dentro de un radio máximo a pie (`3 min`, `5 min` o `10 min`) para evitar mandar al conductor lejos de su destino final.
- **Pesos contextuales (Día vs. Noche / Lluvia):** Ajusta automáticamente el algoritmo de recomendación para priorizar cercanía y seguridad sobre precio cuando las condiciones climáticas o de horario lo requieren.
- **Reparto inteligente por accesos:** Distribuye conductores entre distintas entradas de un mismo complejo (ej. *Gran Sur — Acceso Periférico*, *Acceso Av. del Imán* o *Estacionamiento Aliado*) evitando cuellos de botella.
- **Reserva con pase digital y garantía:** Apartado instantáneo con código QR, beneficios en tiendas aliadas y garantía de siguiente hora gratis si el dato falla.

### 2. Vista Administrador (Panel B2B)
- **Control operativo en vivo:** Monitoreo en tiempo real de lugares físicos ocupados, lugares apartados en trayecto y cajones libres, con registro rápido de entradas y salidas en caseta.
- **Gestión de apartados y check-in:** Lista en vivo de conductores que reservaron (nombre, vehículo, placas y hora de llegada) con validación de acceso en un clic.
- **Detección de horas valle y promociones dinámicas:** Curva de ocupación horaria del día con alertas automáticas de baja demanda y activación de descuentos para atraer conductores en horarios de baja ocupación.

---

## Arquitectura y Stack Tecnológico

- **Frontend:** React + Vite
- **Estilos e Iconografía:** Tailwind CSS + Lucide React
- **Visualización:** Mapa vectorial interactivo en SVG y gráficas de ocupación en tiempo real
- **Despliegue:** GitHub + Vercel

---

## Instalación y ejecución en local

1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/TU-USUARIO/parkflow-demo.git
   cd parkflow-demo
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Iniciar el servidor de desarrollo:**
   ```bash
   npm run dev
   ```
   La aplicación estará disponible en `http://localhost:5173`.

---

## Estructura del proyecto

```text
parkflow-demo/
├── public/              # Archivos estáticos
├── src/
│   ├── App.jsx          # Aplicación principal (Vista Conductor + Vista Administrador)
│   ├── index.css        # Configuración de Tailwind CSS
│   └── main.jsx         # Punto de entrada de React
├── index.html           # Documento HTML base
├── package.json         # Dependencias y scripts
└── vite.config.js       # Configuración de Vite
```

---

## Próximos pasos (Roadmap)

- [ ] Separar el motor de predicción y los pesos de recomendación en un backend privado (API REST).
- [ ] Integrar base de datos en tiempo real (Supabase / PostgreSQL) para persistencia de reservas y conteos históricos.
- [ ] Conectar módulo de conteo en accesos piloto y validación de pagos digitales.

---


Copyright (c) 2026 **ParkFlow**. Todos los derechos reservados.  
Este código fuente y su lógica de negocio son propiedad privada y confidencial; queda prohibida su reproducción, distribución o uso comercial sin autorización expresa de su autora.
