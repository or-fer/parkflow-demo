import React, { useState, useMemo } from 'react';
import {
  MapPin,
  Navigation,
  Clock,
  ShieldCheck,
  Sparkles,
  Car,
  Star,
  Tag,
  QrCode,
  BarChart3,
  TrendingUp,
  Zap,
  RotateCcw,
  Plus,
  Minus,
  Users,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ArrowRight,
  ChevronLeft,
  Sliders,
  Layers,
  Award,
  Activity
} from 'lucide-react';

// ============================================================================
// DATASET INICIAL (Basado en el conteo de campo del documento: Sábado 10:00 AM)
// ============================================================================
const INITIAL_LOTS = [
  {
    id: 'A',
    code: 'Sitio A',
    name: 'Plaza Central',
    capacity: 80,
    occupied: 52,
    virtualReservations: 0,
    pricePerHour: 25,
    maxHeight: '2.10 m',
    vehicleTypes: 'Autos y SUVs',
    rating: 4.8,
    walkMinutes: 2,
    walkMeters: 150,
    promo: '20% dto. en café de la plaza',
    // Flujo base por cada bloque de 15 minutos
    arrivalsPer15: 10,
    departuresPer15: 4,
    // Coordenadas en el mapa SVG (viewBox 0 0 360 220)
    coords: { x: 185, y: 78 },
    reviews: [
      { user: 'Mariana G.', text: 'Entré directo sin hacer fila, el dato fue exacto.', rating: 5 },
      { user: 'Carlos R.', text: 'Muy cerca de la entrada principal, cajones amplios.', rating: 5 }
    ]
  },
  {
    id: 'B',
    code: 'Sitio B',
    name: 'Jardín Sur',
    capacity: 60,
    occupied: 30,
    virtualReservations: 0,
    pricePerHour: 20,
    maxHeight: '2.30 m',
    vehicleTypes: 'Todo vehículo',
    rating: 4.6,
    walkMinutes: 4,
    walkMeters: 320,
    promo: '1ra hora al 50% comprando en plaza',
    arrivalsPer15: 6,
    departuresPer15: 5,
    coords: { x: 96, y: 158 },
    reviews: [
      { user: 'Fernanda L.', text: 'Excelente tarifa y siempre tiene lugares disponibles.', rating: 5 },
      { user: 'Jorge M.', text: 'Caminas 4 minutos sombreados directo a la plaza.', rating: 4 }
    ]
  },
  {
    id: 'C',
    code: 'Sitio C',
    name: 'Torre Norte',
    capacity: 100,
    occupied: 45,
    virtualReservations: 0,
    pricePerHour: 30,
    maxHeight: '2.00 m',
    vehicleTypes: 'Sedán y compacto',
    rating: 4.9,
    walkMinutes: 3,
    walkMeters: 240,
    promo: 'Acceso rápido techado',
    arrivalsPer15: 8,
    departuresPer15: 6,
    coords: { x: 274, y: 142 },
    reviews: [
      { user: 'Sofía T.', text: 'Súper seguro, techado y con salida ágil.', rating: 5 },
      { user: 'Diego P.', text: 'Ideal si vas con el tiempo justo.', rating: 5 }
    ]
  }
];

// Historial horario para el Panel B2B (09:00 a 15:00)
const HOURLY_B2B_DATA = [
  { hour: '09:00', withoutPF: 38, withPF: 48 },
  { hour: '10:00', withoutPF: 55, withPF: 68 },
  { hour: '11:00', withoutPF: 84, withPF: 88, peak: true },
  { hour: '12:00', withoutPF: 96, withPF: 95, peak: true },
  { hour: '13:00', withoutPF: 94, withPF: 94, peak: true },
  { hour: '14:00', withoutPF: 62, withPF: 78 },
  { hour: '15:00', withoutPF: 45, withPF: 66 }
];

// Función auxiliar para acotar valores
const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

export default function App() {
  // Estado principal de estacionamientos
  const [lots, setLots] = useState(INITIAL_LOTS);
  // Horizonte de llegada en minutos: 0 (Ahora), 15, 30
  const [deltaMinutes, setDeltaMinutes] = useState(15);
  // Pestaña activa en la app móvil: 'explore' | 'detail' | 'b2b' | 'simulator'
  const [activeTab, setActiveTab] = useState('explore');
  // Estacionamiento seleccionado para la vista Ficha
  const [selectedLotId, setSelectedLotId] = useState('A');
  // Pase digital generado tras reserva prepago
  const [activeTicket, setActiveTicket] = useState(null);
  // Interruptor de promoción en hora valle (Panel B2B)
  const [valleyPromoActive, setValleyPromoActive] = useState(false);
  // Estado de simulación de redistribución (Cierre)
  const [simMetrics, setSimMetrics] = useState({
    runs: 1,
    totalCars: 120,
    tradSearchMin: 11.4,
    pfSearchMin: 1.8,
    tradRejected: 26,
    pfRejected: 0,
    savedHours: 19.2
  });
  // Alerta de reparto entre 2 conductores (Mago de Oz)
  const [splitBanner, setSplitBanner] = useState(null);
  // Registro de eventos en tiempo real en el panel lateral
  const [eventFeed, setEventFeed] = useState([
    { id: 1, time: '10:00:04', text: 'Sensores activos · Zona Piloto Plaza Central (3 sitios)' },
    { id: 2, time: '10:00:12', text: 'Modelo predictivo calibrado con histórico sábado' }
  ]);

  const pushLog = (text) => {
    const now = new Date();
    const stamp = now.toTimeString().slice(0, 8);
    setEventFeed((prev) => [{ id: Date.now() + Math.random(), time: stamp, text }, ...prev.slice(0, 5)]);
  };

  // ============================================================================
  // MOTOR DE PREDICCIÓN Y PUNTAJE EN TIEMPO REAL
  // O_pred(t + Δ) = clamp(O(t) + round(L * factor) - round(S * factor) + R_virtual, 0, cap)
  // Puntaje_i = w1*P_i - w2*d_i - w3*p_i + w4*(r_i*10)
  // ============================================================================
  const computedLots = useMemo(() => {
    const factorDelta = deltaMinutes / 15; // 0, 1 o 2 bloques de 15 min
    const w1 = 1.0; // peso probabilidad de lugar
    const w2 = 4.2; // penalización minutos caminando
    const w3 = 0.65; // penalización tarifa por hora
    const w4 = 0.55; // bono calificación

    const enriched = lots.map((lot) => {
      const currentFree = Math.max(0, lot.capacity - lot.occupied);
      const expectedArrivals = Math.round(lot.arrivalsPer15 * factorDelta);
      const expectedDepartures = Math.round(lot.departuresPer15 * factorDelta);

      const predictedOccupied = clamp(
        lot.occupied + expectedArrivals - expectedDepartures + lot.virtualReservations,
        0,
        lot.capacity
      );

      const predictedFree = Math.max(0, lot.capacity - predictedOccupied);
      const freeRatio = predictedFree / lot.capacity;

      // Probabilidad P_i (0 a 100%)
      const probability =
        predictedFree === 0
          ? 0
          : clamp(Math.round(45 + freeRatio * 125), 12, 99);

      // Puntaje compuesto
      const rawScore =
        w1 * probability -
        w2 * lot.walkMinutes -
        w3 * lot.pricePerHour +
        w4 * (lot.rating * 10);

      const score = predictedFree === 0 ? -999 : Math.round(rawScore * 10) / 10;

      // Estado visual dinámico
      let status = 'available'; // 'available' | 'low' | 'full'
      if (predictedFree === 0) status = 'full';
      else if (freeRatio <= 0.18 || predictedFree <= 10) status = 'low';

      return {
        ...lot,
        currentFree,
        predictedOccupied,
        predictedFree,
        probability,
        score,
        status
      };
    });

    // Ordenar de mayor a menor puntaje; si no hay cupo al llegar, va al final
    return [...enriched].sort((a, b) => {
      if (a.predictedFree === 0 && b.predictedFree > 0) return 1;
      if (b.predictedFree === 0 && a.predictedFree > 0) return -1;
      return b.score - a.score;
    });
  }, [lots, deltaMinutes]);

  const selectedLot = useMemo(
    () => computedLots.find((l) => l.id === selectedLotId) || computedLots[0],
    [computedLots, selectedLotId]
  );

  // ============================================================================
  // ACCIONES INTERACTIVAS (APP + PANEL MAGO DE OZ)
  // ============================================================================
  const handleAdjustOccupancy = (lotId, delta) => {
    setLots((prev) =>
      prev.map((lot) => {
        if (lot.id !== lotId) return lot;
        const nextOcc = clamp(lot.occupied + delta, 0, lot.capacity);
        const diff = nextOcc - lot.occupied;
        if (diff !== 0) {
          pushLog(
            `${lot.code} (${lot.name}): ${diff > 0 ? '+1 entrada' : '-1 salida'} → ${nextOcc}/${lot.capacity} ocupados`
          );
        }
        return { ...lot, occupied: nextOcc };
      })
    );
  };

  const handleFillLotA = () => {
    setLots((prev) =>
      prev.map((lot) =>
        lot.id === 'A' ? { ...lot, occupied: lot.capacity } : lot
      )
    );
    pushLog('ALERTA EN VIVO: Sitio A (Plaza Central) alcanzó 100% ocupación · Recalculando Top 3');
  };

  const handleSimulateSecondDriver = () => {
    const availableSorted = computedLots.filter((l) => l.predictedFree > 0);
    if (availableSorted.length < 2) {
      pushLog('Capacidad crítica en la zona: activando desvío extendido');
      return;
    }
    const firstChoice = availableSorted[0];
    const secondChoice = availableSorted[1];

    // Apartamos virtualmente 1 lugar para el Conductor 1 en la mejor opción
    setLots((prev) =>
      prev.map((lot) =>
        lot.id === firstChoice.id
          ? { ...lot, virtualReservations: lot.virtualReservations + 1 }
          : lot
      )
    );

    setSplitBanner({
      driver1Lot: `${firstChoice.code} · ${firstChoice.name}`,
      driver2Lot: `${secondChoice.code} · ${secondChoice.name}`,
      savedMin: 9
    });

    pushLog(
      `Reparto activo: Conductor 1 → ${firstChoice.code} (reserva virtual) | Conductor 2 → ${secondChoice.code}`
    );
  };

  const handleReserveSpot = (lot) => {
    if (lot.predictedFree <= 0) return;
    setLots((prev) =>
      prev.map((item) =>
        item.id === lot.id
          ? { ...item, virtualReservations: item.virtualReservations + 1 }
          : item
      )
    );
    const code = `PF-${lot.id}${Math.floor(1000 + Math.random() * 9000)}`;
    setActiveTicket({
      code,
      lotName: `${lot.code} · ${lot.name}`,
      amount: 80,
      commission: 9.6,
      eta: deltaMinutes === 0 ? 'Inmediata' : `En ${deltaMinutes} min`,
      promo: lot.promo
    });
    pushLog(`Reserva prepago $80 MXN confirmada en ${lot.code} (Folio ${code})`);
  };

  const handleRunNewSimulation = () => {
    const tradSearch = +(10.6 + Math.random() * 2.1).toFixed(1);
    const pfSearch = +(1.5 + Math.random() * 0.7).toFixed(1);
    const tradRej = Math.floor(22 + Math.random() * 9);
    const savedHrs = +(((tradSearch - pfSearch) * 120) / 60).toFixed(1);

    setSimMetrics((prev) => ({
      runs: prev.runs + 1,
      totalCars: 120,
      tradSearchMin: tradSearch,
      pfSearchMin: pfSearch,
      tradRejected: tradRej,
      pfRejected: 0,
      savedHours: savedHrs
    }));
    pushLog(`Simulación #${simMetrics.runs + 1}: ${savedHrs} hrs urbanas ahorradas en hora pico`);
  };

  const handleResetDemo = () => {
    setLots(INITIAL_LOTS);
    setDeltaMinutes(15);
    setActiveTab('explore');
    setSelectedLotId('A');
    setActiveTicket(null);
    setValleyPromoActive(false);
    setSplitBanner(null);
    setEventFeed([
      { id: Date.now(), time: '10:00:00', text: 'Demo reiniciada · Escenario Sábado 10:00 AM listo' }
    ]);
  };

  // Cálculos dinámicos para Panel B2B (Don Ricardo)
  const avgOccupancyB2B = useMemo(() => {
    const totalCap = lots.reduce((acc, l) => acc + l.capacity, 0);
    const totalOcc = lots.reduce((acc, l) => acc + l.occupied, 0);
    const basePct = Math.round((totalOcc / totalCap) * 100);
    return valleyPromoActive ? clamp(basePct + 14, 0, 98) : basePct;
  }, [lots, valleyPromoActive]);

  const extraMonthlyRevenue = valleyPromoActive ? 16800 : 11400;

  return (
    <div className="min-h-screen bg-[#F0F7FF] text-[#050E1D] font-sans antialiased selection:bg-[#06B6D4] selection:text-white">
      {/* BARRA SUPERIOR DE CONTEXTO HACKATHON */}
      <header className="bg-[#050E1D] text-white border-b border-blue-900/50 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#1D4ED8] to-[#06B6D4] flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Navigation className="w-5 h-5 text-white fill-white/20" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight">ParkFlow</span>
                <span className="text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-[#06B6D4] border border-cyan-400/30">
                  Demo Interactiva · Hackathon
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Estacionamiento sin vueltas · Predicción al llegar y reparto inteligente
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-slate-300">
              <span className="w-2 h-2 rounded-full bg-[#06B6D4] animate-pulse" />
              Motor predictivo activo (Δ = {deltaMinutes} min)
            </span>
            <button
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-blue-600/20 hover:bg-blue-600/35 text-cyan-300 border border-cyan-500/30 transition cursor-pointer font-medium"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reiniciar demo
            </button>
          </div>
        </div>
      </header>

      {/* CONTENIDO PRINCIPAL: SMARTPHONE A LA IZQUIERDA + PANEL MAGO DE OZ A LA DERECHA */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 lg:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* =====================================================================
              COLUMNA IZQUIERDA: MARCO DE SMARTPHONE CON LA APP MÓVIL INTERACTIVA
             ===================================================================== */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <div className="w-full max-w-[410px] bg-[#050E1D] rounded-[46px] p-3 shadow-2xl shadow-blue-950/25 border-[3px] border-slate-800 relative">
              {/* Notch / Isla dinámica */}
              <div className="w-28 h-5 bg-[#050E1D] rounded-b-2xl mx-auto absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center justify-center">
                <div className="w-12 h-1.5 rounded-full bg-slate-800" />
              </div>

              {/* PANTALLA INTERNA DEL TELÉFONO */}
              <div className="bg-[#F0F7FF] rounded-[36px] overflow-hidden flex flex-col h-[750px] relative">
                {/* STATUS BAR + HEADER DE APP */}
                <div className="bg-[#050E1D] text-white pt-7 pb-4 px-5 rounded-b-3xl shadow-md relative overflow-hidden">
                  {/* Estelas de velocidad SVG decorativas */}
                  <svg
                    className="absolute right-0 top-0 h-full w-48 opacity-25 pointer-events-none"
                    viewBox="0 0 200 110"
                    fill="none"
                  >
                    <path
                      d="M10 25 Q 90 15, 195 45"
                      stroke="#06B6D4"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M35 55 Q 115 45, 200 75"
                      stroke="#1D4ED8"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    <path
                      d="M0 85 Q 95 75, 190 98"
                      stroke="#38BDF8"
                      strokeWidth="1.5"
                      strokeDasharray="6 6"
                    />
                  </svg>

                  <div className="flex items-center justify-between relative z-10">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-[#06B6D4] font-semibold flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> Destino activo
                      </p>
                      <h1 className="text-base font-bold tracking-tight text-white">
                        Plaza Central · Sábado 10:00 AM
                      </h1>
                    </div>
                    <div className="px-2.5 py-1 rounded-full bg-white/10 backdrop-blur-sm border border-white/10 text-[11px] font-semibold text-cyan-300">
                      Gratis B2C
                    </div>
                  </div>

                  {/* SELECTOR DE HORIZONTE DE LLEGADA (Δ) */}
                  {activeTab === 'explore' && (
                    <div className="mt-3.5 relative z-10">
                      <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1.5">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#06B6D4]" /> ¿Cuándo llegas?
                        </span>
                        <span className="text-cyan-300 font-medium">
                          Predicción Ō(t + {deltaMinutes}m)
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 bg-slate-900/90 p-1 rounded-full border border-slate-800">
                        {[
                          { label: 'Ahora', val: 0 },
                          { label: 'En 15 min', val: 15 },
                          { label: 'En 30 min', val: 30 }
                        ].map((opt) => (
                          <button
                            key={opt.val}
                            onClick={() => setDeltaMinutes(opt.val)}
                            className={`py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                              deltaMinutes === opt.val
                                ? 'bg-gradient-to-r from-[#1D4ED8] to-[#06B6D4] text-white shadow-sm'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* CONTENIDO SCROLLEABLE DE CADA PESTAÑA */}
                <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3.5">
                  {/* ==========================================================
                      PANTALLA 1: EXPLORAR (MAPA VECTORIAL + TOP 3 RECOMENDADOS)
                     ========================================================== */}
                  {activeTab === 'explore' && (
                    <>
                      {/* Alerta cuando se activa el reparto de 2 conductores */}
                      {splitBanner && (
                        <div className="bg-gradient-to-r from-[#1D4ED8] to-[#0284C7] text-white p-3 rounded-3xl shadow-md shadow-blue-500/20 text-xs relative">
                          <button
                            onClick={() => setSplitBanner(null)}
                            className="absolute top-2.5 right-3 text-white/70 hover:text-white cursor-pointer"
                            aria-label="Cerrar alerta"
                          >
                            ✕
                          </button>
                          <div className="flex items-center gap-1.5 font-bold mb-1">
                            <Zap className="w-3.5 h-3.5 text-cyan-200" />
                            Reparto Inteligente Activado
                          </div>
                          <p className="text-blue-50 leading-snug">
                            <b>Conductor 1</b> apartó cajón en <b>{splitBanner.driver1Lot}</b>. Para evitar saturación, asignamos <b>{splitBanner.driver2Lot}</b> al <b>Conductor 2</b>.
                          </p>
                        </div>
                      )}

                      {/* MAPA VECTORIAL INTERACTIVO DE LA ZONA PILOTO */}
                      <div className="bg-white rounded-3xl p-2.5 shadow-sm shadow-blue-900/5 border border-blue-100">
                        <div className="flex items-center justify-between px-1.5 mb-1.5">
                          <span className="text-[11px] font-bold text-[#050E1D] flex items-center gap-1">
                            <Layers className="w-3.5 h-3.5 text-[#1D4ED8]" />
                            Mapa predictivo en vivo
                          </span>
                          <div className="flex items-center gap-2 text-[10px] font-medium text-slate-500">
                            <span className="flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-emerald-500" /> Libre
                            </span>
                            <span className="flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-amber-500" /> Poco
                            </span>
                            <span className="flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-rose-500" /> Lleno
                            </span>
                          </div>
                        </div>

                        <div className="rounded-2xl overflow-hidden bg-[#07142B] relative border border-slate-800">
                          <svg viewBox="0 0 360 205" className="w-full h-44 block">
                            {/* Cuadrícula urbana sutil */}
                            <defs>
                              <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
                                <path
                                  d="M 30 0 L 0 0 0 30"
                                  fill="none"
                                  stroke="#1E293B"
                                  strokeWidth="0.8"
                                />
                              </pattern>
                              <linearGradient id="speedTrail" x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.1" />
                                <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.95" />
                              </linearGradient>
                            </defs>
                            <rect width="360" height="205" fill="url(#grid)" />

                            {/* Manzanas / Zonas urbanas */}
                            <rect x="24" y="20" width="95" height="58" rx="12" fill="#0F2142" />
                            <rect x="235" y="18" width="102" height="54" rx="12" fill="#0F2142" />
                            <rect x="145" y="122" width="84" height="65" rx="12" fill="#0F2142" />

                            {/* Avenidas principales */}
                            <path
                              d="M 0 104 Q 180 96, 360 108"
                              stroke="#1E3A8A"
                              strokeWidth="12"
                              fill="none"
                            />
                            <path
                              d="M 134 0 L 134 205"
                              stroke="#1E3A8A"
                              strokeWidth="10"
                              fill="none"
                            />
                            <path
                              d="M 228 0 Q 222 105, 240 205"
                              stroke="#172554"
                              strokeWidth="8"
                              fill="none"
                            />

                            {/* Estelas de flujo rápido hacia la mejor opción disponible */}
                            {computedLots[0] && computedLots[0].predictedFree > 0 && (
                              <path
                                d={`M 18 104 Q 110 100, ${computedLots[0].coords.x} ${computedLots[0].coords.y}`}
                                stroke="url(#speedTrail)"
                                strokeWidth="3.5"
                                strokeLinecap="round"
                                strokeDasharray="8 5"
                                fill="none"
                              />
                            )}

                            {/* Pin Destino: Plaza Central */}
                            <g transform="translate(178, 134)">
                              <circle r="16" fill="#1D4ED8" opacity="0.28" />
                              <circle r="7" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="2" />
                              <rect
                                x="-34"
                                y="11"
                                width="68"
                                height="16"
                                rx="8"
                                fill="#050E1D"
                                stroke="#38BDF8"
                                strokeWidth="0.8"
                              />
                              <text
                                x="0"
                                y="22"
                                textAnchor="middle"
                                fill="#E0F2FE"
                                fontSize="8.5"
                                fontWeight="700"
                              >
                                Destino
                              </text>
                            </g>

                            {/* Pines interactivos de los 3 estacionamientos */}
                            {computedLots.map((lot, idx) => {
                              const pinColor =
                                lot.status === 'full'
                                  ? '#F43F5E'
                                  : lot.status === 'low'
                                  ? '#F59E0B'
                                  : '#10B981';
                              const isBest = idx === 0 && lot.predictedFree > 0;

                              return (
                                <g
                                  key={lot.id}
                                  transform={`translate(${lot.coords.x}, ${lot.coords.y})`}
                                  onClick={() => {
                                    setSelectedLotId(lot.id);
                                    setActiveTab('detail');
                                  }}
                                  className="cursor-pointer"
                                >
                                  {isBest && (
                                    <circle
                                      r="23"
                                      fill="none"
                                      stroke="#06B6D4"
                                      strokeWidth="2"
                                      strokeDasharray="4 3"
                                    />
                                  )}
                                  <circle
                                    r="16"
                                    fill={pinColor}
                                    stroke="#FFFFFF"
                                    strokeWidth="2.5"
                                  />
                                  <text
                                    x="0"
                                    y="4"
                                    textAnchor="middle"
                                    fill="#FFFFFF"
                                    fontSize="11"
                                    fontWeight="800"
                                  >
                                    {lot.predictedFree}
                                  </text>
                                  <rect
                                    x="-32"
                                    y="-31"
                                    width="64"
                                    height="15"
                                    rx="7.5"
                                    fill="#050E1D"
                                  />
                                  <text
                                    x="0"
                                    y="-21"
                                    textAnchor="middle"
                                    fill="#FFFFFF"
                                    fontSize="8.5"
                                    fontWeight="700"
                                  >
                                    {lot.code} · ${lot.pricePerHour}
                                  </text>
                                </g>
                              );
                            })}
                          </svg>
                        </div>
                      </div>

                      {/* LISTA TOP 3 RECOMENDADOS ORDENADOS POR PUNTAJE */}
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between px-1">
                          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                            Top 3 recomendados al llegar
                          </h2>
                          <span className="text-[11px] font-semibold text-[#1D4ED8]">
                            Ordenado por Puntajeᵢ
                          </span>
                        </div>

                        {computedLots.map((lot, index) => {
                          const isFull = lot.predictedFree === 0;
                          const isTop = index === 0 && !isFull;

                          return (
                            <div
                              key={lot.id}
                              onClick={() => {
                                setSelectedLotId(lot.id);
                                setActiveTab('detail');
                              }}
                              className={`rounded-3xl p-3.5 transition cursor-pointer border ${
                                isFull
                                  ? 'bg-slate-100/90 border-slate-200 opacity-75'
                                  : isTop
                                  ? 'bg-white border-[#06B6D4] shadow-md shadow-cyan-500/10'
                                  : 'bg-white border-blue-100 hover:border-blue-300 shadow-sm'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span
                                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                                        isFull
                                          ? 'bg-rose-100 text-rose-700'
                                          : isTop
                                          ? 'bg-[#050E1D] text-[#06B6D4]'
                                          : 'bg-blue-100 text-[#1D4ED8]'
                                      }`}
                                    >
                                      {isFull ? 'SIN CUPO' : `#${index + 1} MEJOR OPCIÓN`}
                                    </span>

                                    {!isFull && (
                                      <span
                                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                                          lot.status === 'low'
                                            ? 'bg-amber-100 text-amber-800'
                                            : 'bg-emerald-100 text-emerald-800'
                                        }`}
                                      >
                                        <CheckCircle2 className="w-2.5 h-2.5" />
                                        {lot.status === 'low'
                                          ? 'Últimos lugares'
                                          : 'Habrá lugar cuando llegues'}
                                      </span>
                                    )}
                                  </div>

                                  <h3 className="font-bold text-sm text-[#050E1D] mt-1">
                                    {lot.code} · {lot.name}
                                  </h3>
                                  <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                                    <span>🚶 {lot.walkMinutes} min ({lot.walkMeters} m)</span>
                                    <span>•</span>
                                    <span className="font-semibold text-slate-700">
                                      ${lot.pricePerHour}/h
                                    </span>
                                    <span>•</span>
                                    <span className="inline-flex items-center gap-0.5 text-amber-600 font-semibold">
                                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                      {lot.rating}
                                    </span>
                                  </p>
                                </div>

                                <div className="text-right shrink-0">
                                  <div
                                    className={`text-xl font-extrabold leading-none ${
                                      isFull
                                        ? 'text-rose-600'
                                        : lot.status === 'low'
                                        ? 'text-amber-600'
                                        : 'text-[#1D4ED8]'
                                    }`}
                                  >
                                    {lot.predictedFree}
                                  </div>
                                  <span className="text-[10px] font-medium text-slate-500">
                                    libres est.
                                  </span>
                                  {!isFull && (
                                    <div className="text-[10px] font-bold text-cyan-700 mt-0.5">
                                      {lot.probability}% prob.
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Barra de ocupación proyectada */}
                              <div className="mt-2.5 flex items-center gap-2">
                                <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all duration-300 ${
                                      isFull
                                        ? 'bg-rose-500'
                                        : lot.status === 'low'
                                        ? 'bg-amber-500'
                                        : 'bg-gradient-to-r from-[#1D4ED8] to-[#06B6D4]'
                                    }`}
                                    style={{
                                      width: `${Math.round(
                                        (lot.predictedOccupied / lot.capacity) * 100
                                      )}%`
                                    }}
                                  />
                                </div>
                                <span className="text-[10px] font-semibold text-slate-500">
                                  {lot.predictedOccupied}/{lot.capacity}
                                </span>
                                <ArrowRight className="w-3.5 h-3.5 text-[#1D4ED8]" />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}

                  {/* ==========================================================
                      PANTALLA 2: FICHA DEL ESTACIONAMIENTO + RESERVA PREPAGO
                     ========================================================== */}
                  {activeTab === 'detail' && selectedLot && (
                    <div className="space-y-3">
                      <button
                        onClick={() => setActiveTab('explore')}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" /> Volver al mapa
                      </button>

                      {/* Selector rápido entre los 3 sitios */}
                      <div className="flex gap-1.5">
                        {computedLots.map((l) => (
                          <button
                            key={l.id}
                            onClick={() => setSelectedLotId(l.id)}
                            className={`flex-1 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                              l.id === selectedLot.id
                                ? 'bg-[#050E1D] text-[#06B6D4]'
                                : 'bg-white text-slate-600 border border-blue-100'
                            }`}
                          >
                            {l.code}
                          </button>
                        ))}
                      </div>

                      {/* Tarjeta principal de métricas */}
                      <div className="bg-white rounded-3xl p-4 shadow-sm border border-blue-100">
                        <div className="flex items-start justify-between">
                          <div>
                            <span className="text-[11px] font-bold text-[#06B6D4] uppercase">
                              {selectedLot.code} · {selectedLot.walkMinutes} min caminando
                            </span>
                            <h2 className="text-lg font-extrabold text-[#050E1D]">
                              {selectedLot.name}
                            </h2>
                          </div>
                          <div className="bg-blue-50 px-3 py-1.5 rounded-2xl text-right">
                            <span className="text-base font-extrabold text-[#1D4ED8]">
                              ${selectedLot.pricePerHour}
                            </span>
                            <span className="text-[10px] text-slate-500 block">MXN / hora</span>
                          </div>
                        </div>

                        {/* Comparativa Ocupación Actual vs Proyectada */}
                        <div className="grid grid-cols-2 gap-2.5 mt-3.5">
                          <div className="bg-[#F0F7FF] rounded-2xl p-2.5">
                            <span className="text-[10px] font-semibold text-slate-500 block">
                              Libres ahora
                            </span>
                            <span className="text-lg font-extrabold text-[#050E1D]">
                              {selectedLot.currentFree}{' '}
                              <span className="text-xs font-normal text-slate-500">
                                / {selectedLot.capacity}
                              </span>
                            </span>
                          </div>
                          <div className="bg-cyan-50 border border-cyan-200 rounded-2xl p-2.5">
                            <span className="text-[10px] font-semibold text-cyan-800 block">
                              Proyectado (+{deltaMinutes} min)
                            </span>
                            <span className="text-lg font-extrabold text-[#1D4ED8]">
                              {selectedLot.predictedFree} libres{' '}
                              <span className="text-xs font-bold text-cyan-700">
                                ({selectedLot.probability}%)
                              </span>
                            </span>
                          </div>
                        </div>

                        {/* Especificaciones físicas */}
                        <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                          <div className="p-2 rounded-2xl bg-slate-50">
                            <span className="text-[10px] text-slate-400 block">Altura máx.</span>
                            <span className="text-xs font-bold text-slate-800">
                              {selectedLot.maxHeight}
                            </span>
                          </div>
                          <div className="p-2 rounded-2xl bg-slate-50">
                            <span className="text-[10px] text-slate-400 block">Vehículos</span>
                            <span className="text-xs font-bold text-slate-800">
                              {selectedLot.vehicleTypes}
                            </span>
                          </div>
                          <div className="p-2 rounded-2xl bg-slate-50">
                            <span className="text-[10px] text-slate-400 block">Opiniones</span>
                            <span className="text-xs font-bold text-amber-600">
                              ★ {selectedLot.rating} (124)
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* SELLO DE GARANTÍA DE LUGAR */}
                      <div className="bg-gradient-to-r from-[#050E1D] to-[#0F2952] text-white rounded-3xl p-3.5 flex items-center gap-3 shadow-sm">
                        <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center shrink-0">
                          <ShieldCheck className="w-5 h-5 text-[#06B6D4]" />
                        </div>
                        <div className="text-xs">
                          <p className="font-bold text-cyan-300">Garantía de lugar ParkFlow</p>
                          <p className="text-slate-300 leading-snug mt-0.5">
                            Si llegas y el dato falla, <b>tu siguiente hora es gratis</b> (respaldada por el estacionamiento).
                          </p>
                        </div>
                      </div>

                      {/* CUPÓN DE PROMOCIÓN DE TIENDA EN PLAZA */}
                      <div className="bg-white rounded-3xl p-3 border border-dashed border-[#06B6D4] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-cyan-100 text-[#0891B2] flex items-center justify-center shrink-0">
                            <Tag className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase text-[#0891B2]">
                              Beneficio aliado en plaza
                            </span>
                            <p className="text-xs font-bold text-[#050E1D]">{selectedLot.promo}</p>
                          </div>
                        </div>
                        <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-cyan-50 text-[#1D4ED8]">
                          Incluido
                        </span>
                      </div>

                      {/* BOTÓN DE RESERVA PREPAGO O PASE DIGITAL QR */}
                      {activeTicket && activeTicket.lotName.startsWith(selectedLot.code) ? (
                        <div className="bg-white rounded-3xl p-4 border-2 border-[#1D4ED8] shadow-md text-center space-y-2">
                          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Cajón apartado virtualmente
                          </div>
                          <div className="flex items-center justify-center gap-4 py-1">
                            <div className="p-2.5 bg-[#050E1D] rounded-2xl text-white">
                              <QrCode className="w-14 h-14 text-[#06B6D4]" />
                            </div>
                            <div className="text-left text-xs space-y-0.5">
                              <p className="font-extrabold text-sm text-[#050E1D]">
                                {activeTicket.code}
                              </p>
                              <p className="text-slate-600">{activeTicket.lotName}</p>
                              <p className="text-slate-500">Arribo: {activeTicket.eta}</p>
                              <p className="font-bold text-[#1D4ED8]">
                                Prepago: ${activeTicket.amount} MXN
                              </p>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <button
                          disabled={selectedLot.predictedFree <= 0}
                          onClick={() => handleReserveSpot(selectedLot)}
                          className={`w-full py-3.5 rounded-full font-bold text-sm flex items-center justify-center gap-2 transition shadow-lg cursor-pointer ${
                            selectedLot.predictedFree <= 0
                              ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
                              : 'bg-gradient-to-r from-[#1D4ED8] to-[#06B6D4] hover:opacity-95 text-white shadow-blue-600/25'
                          }`}
                        >
                          <Sparkles className="w-4 h-4" />
                          {selectedLot.predictedFree <= 0
                            ? 'Sin lugares disponibles al llegar'
                            : 'Reservar lugar (Prepago $80 MXN)'}
                        </button>
                      )}

                      {/* Opiniones recientes */}
                      <div className="bg-white rounded-3xl p-3.5 border border-blue-100 space-y-2">
                        <p className="text-xs font-bold text-[#050E1D]">
                          Opiniones verificadas de conductores
                        </p>
                        {selectedLot.reviews.map((rev, i) => (
                          <div key={i} className="text-xs border-t border-slate-100 pt-2">
                            <div className="flex justify-between font-semibold text-slate-700">
                              <span>{rev.user}</span>
                              <span className="text-amber-500">{'★'.repeat(rev.rating)}</span>
                            </div>
                            <p className="text-slate-500 mt-0.5">{rev.text}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* ==========================================================
                      PANTALLA 3: PANEL B2B ("MODO ESTACIONAMIENTO · DON RICARDO")
                     ========================================================== */}
                  {activeTab === 'b2b' && (
                    <div className="space-y-3.5">
                      <div className="bg-white rounded-3xl p-4 border border-blue-100 shadow-sm">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                              Panel Operador B2B
                            </span>
                            <h2 className="text-base font-extrabold text-[#050E1D]">
                              Admin: Don Ricardo (Zona Piloto)
                            </h2>
                          </div>
                          <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            SaaS Activo
                          </span>
                        </div>

                        {/* KPIs principales */}
                        <div className="grid grid-cols-2 gap-2.5 mt-3">
                          <div className="bg-[#F0F7FF] rounded-2xl p-3">
                            <span className="text-[10px] font-semibold text-slate-500 block">
                              Ocupación promedio
                            </span>
                            <span className="text-2xl font-extrabold text-[#1D4ED8]">
                              {avgOccupancyB2B}%
                            </span>
                            <span className="text-[10px] text-emerald-600 font-bold block mt-0.5">
                              {valleyPromoActive ? '+14% por promo valle' : '+8% vs mes pasado'}
                            </span>
                          </div>
                          <div className="bg-[#F0F7FF] rounded-2xl p-3">
                            <span className="text-[10px] font-semibold text-slate-500 block">
                              Ingreso extra estimado
                            </span>
                            <span className="text-2xl font-extrabold text-[#050E1D]">
                              ${extraMonthlyRevenue.toLocaleString()}
                            </span>
                            <span className="text-[10px] text-cyan-700 font-bold block mt-0.5">
                              MXN / mes por rotación
                            </span>
                          </div>
                        </div>

                        {/* Alerta Horas Pico */}
                        <div className="mt-3 px-3 py-2 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between text-xs">
                          <span className="font-semibold text-amber-900 flex items-center gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                            Horas pico: 11:00 – 14:00
                          </span>
                          <span className="font-bold text-amber-700">95% cap.</span>
                        </div>
                      </div>

                      {/* Gráfica comparativa por hora */}
                      <div className="bg-white rounded-3xl p-4 border border-blue-100 shadow-sm">
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="text-xs font-extrabold text-[#050E1D]">
                            Ocupación horaria (%)
                          </h3>
                          <div className="flex items-center gap-2 text-[10px]">
                            <span className="flex items-center gap-1 text-slate-500">
                              <span className="w-2 h-2 rounded-full bg-slate-300" /> Sin app
                            </span>
                            <span className="flex items-center gap-1 text-[#1D4ED8] font-bold">
                              <span className="w-2 h-2 rounded-full bg-[#06B6D4]" /> Con ParkFlow
                            </span>
                          </div>
                        </div>

                        <div className="space-y-2.5">
                          {HOURLY_B2B_DATA.map((row) => {
                            const boosted =
                              valleyPromoActive && !row.peak
                                ? clamp(row.withPF + 12, 0, 98)
                                : row.withPF;
                            return (
                              <div key={row.hour} className="space-y-1">
                                <div className="flex justify-between text-[11px]">
                                  <span className="font-bold text-slate-700">
                                    {row.hour}{' '}
                                    {row.peak && (
                                      <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-800">
                                        Pico
                                      </span>
                                    )}
                                  </span>
                                  <span className="font-bold text-[#1D4ED8]">{boosted}%</span>
                                </div>
                                <div className="h-2 bg-slate-100 rounded-full overflow-hidden relative">
                                  <div
                                    className="h-full bg-slate-300 rounded-full absolute top-0 left-0"
                                    style={{ width: `${row.withoutPF}%` }}
                                  />
                                  <div
                                    className="h-full bg-gradient-to-r from-[#1D4ED8] to-[#06B6D4] rounded-full relative transition-all duration-300"
                                    style={{ width: `${boosted}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Interruptor interactivo de promoción en hora valle */}
                      <div className="bg-[#050E1D] text-white rounded-3xl p-4 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-bold text-cyan-300">
                            Activar promoción en hora valle
                          </p>
                          <p className="text-[11px] text-slate-300 mt-0.5">
                            Atrae autos de 14:00 a 17:00 con cupón de plaza.
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            const next = !valleyPromoActive;
                            setValleyPromoActive(next);
                            pushLog(
                              next
                                ? 'Don Ricardo activó promoción hora valle (+14% ocupación proyectada)'
                                : 'Promoción hora valle pausada'
                            );
                          }}
                          className={`w-12 h-7 rounded-full p-1 transition cursor-pointer shrink-0 ${
                            valleyPromoActive ? 'bg-[#06B6D4]' : 'bg-slate-700'
                          }`}
                        >
                          <div
                            className={`w-5 h-5 rounded-full bg-white transition-transform ${
                              valleyPromoActive ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* ==========================================================
                      PANTALLA 4: SIMULADOR DE REDISTRIBUCIÓN (CIERRE PITCH)
                     ========================================================== */}
                  {activeTab === 'simulator' && (
                    <div className="space-y-3.5">
                      <div className="bg-white rounded-3xl p-4 border border-blue-100 shadow-sm">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#0891B2]">
                          Validación cuantitativa · {simMetrics.totalCars} autos en hora pico
                        </span>
                        <h2 className="text-base font-extrabold text-[#050E1D] mt-0.5">
                          Impacto del reparto inteligente
                        </h2>
                        <p className="text-xs text-slate-500 mt-1">
                          Comparativa de llegadas simultáneas hacia Plaza Central entre ir todos al más cercano vs. asignación por puntaje.
                        </p>

                        {/* Tarjetas comparativas lado a lado */}
                        <div className="grid grid-cols-2 gap-2.5 mt-3.5">
                          {/* Regla Tradicional */}
                          <div className="rounded-3xl bg-rose-50/80 border border-rose-200 p-3 space-y-2">
                            <div className="flex items-center gap-1 text-rose-700 font-extrabold text-xs">
                              <XCircle className="w-3.5 h-3.5 shrink-0" />
                              Todos al cercano
                            </div>
                            <div>
                              <span className="text-[10px] text-rose-700/80 block">
                                Tiempo búsqueda
                              </span>
                              <span className="text-xl font-extrabold text-rose-700">
                                {simMetrics.tradSearchMin} min
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] text-rose-700/80 block">
                                Autos sin lugar
                              </span>
                              <span className="text-lg font-extrabold text-rose-700">
                                {simMetrics.tradRejected} autos
                              </span>
                            </div>
                          </div>

                          {/* Con ParkFlow */}
                          <div className="rounded-3xl bg-cyan-50/90 border border-cyan-300 p-3 space-y-2">
                            <div className="flex items-center gap-1 text-[#1D4ED8] font-extrabold text-xs">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#06B6D4] shrink-0" />
                              Con ParkFlow
                            </div>
                            <div>
                              <span className="text-[10px] text-cyan-900/80 block">
                                Tiempo búsqueda
                              </span>
                              <span className="text-xl font-extrabold text-[#1D4ED8]">
                                {simMetrics.pfSearchMin} min
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] text-cyan-900/80 block">
                                Autos sin lugar
                              </span>
                              <span className="text-lg font-extrabold text-emerald-700">
                                {simMetrics.pfRejected} autos
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Resultado resumen */}
                        <div className="mt-3.5 bg-[#050E1D] text-white rounded-2xl p-3 flex items-center justify-between">
                          <div>
                            <span className="text-[10px] uppercase text-[#06B6D4] font-bold block">
                              Ahorro urbano acumulado
                            </span>
                            <span className="text-lg font-extrabold">
                              {simMetrics.savedHours} horas menos de tráfico
                            </span>
                          </div>
                          <Award className="w-7 h-7 text-[#06B6D4]" />
                        </div>

                        <button
                          onClick={handleRunNewSimulation}
                          className="w-full mt-3.5 py-3 rounded-full bg-gradient-to-r from-[#1D4ED8] to-[#06B6D4] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 hover:opacity-95 transition cursor-pointer"
                        >
                          <TrendingUp className="w-4 h-4" />
                          Ejecutar nueva simulación (120 autos)
                        </button>
                      </div>

                      <div className="bg-white rounded-3xl p-3.5 border border-blue-100 text-xs text-slate-600 leading-relaxed">
                        <b className="text-[#050E1D]">Conclusión para jurado:</b> Al reservar virtualmente cada auto asignado en trayecto, evitamos el efecto manada y aprovechamos la capacidad instalada sin construir nuevos cajones.
                      </div>
                    </div>
                  )}
                </div>

                {/* BARRA DE NAVEGACIÓN INFERIOR REDONDEADA */}
                <nav className="bg-white border-t border-blue-100 px-3 py-2 grid grid-cols-4 gap-1 rounded-t-3xl shadow-inner">
                  {[
                    { id: 'explore', label: 'Explorar', icon: MapPin },
                    { id: 'detail', label: 'Ficha', icon: ShieldCheck },
                    { id: 'b2b', label: 'Panel B2B', icon: BarChart3 },
                    { id: 'simulator', label: 'Simulador', icon: Activity }
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex flex-col items-center justify-center py-1.5 rounded-2xl transition cursor-pointer ${
                          active
                            ? 'bg-blue-50 text-[#1D4ED8] font-bold'
                            : 'text-slate-400 hover:text-slate-700 font-medium'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 mb-0.5 ${
                            active ? 'text-[#1D4ED8]' : 'text-slate-400'
                          }`}
                        />
                        <span className="text-[10px]">{tab.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </div>
          </div>

          {/* =====================================================================
              COLUMNA DERECHA: PANEL DE CONTROL EN VIVO ("MAGO DE OZ" PARA PITCH)
             ===================================================================== */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-[#050E1D] text-white rounded-3xl p-6 shadow-xl shadow-blue-950/15 border border-slate-800 relative overflow-hidden">
              {/* Líneas aerodinámicas decorativas */}
              <svg
                className="absolute right-0 bottom-0 w-72 h-32 opacity-15 pointer-events-none"
                viewBox="0 0 300 120"
                fill="none"
              >
                <path
                  d="M20 100 C 110 80, 190 40, 295 15"
                  stroke="#06B6D4"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <path
                  d="M60 115 C 145 95, 220 65, 300 45"
                  stroke="#1D4ED8"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>

              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-800">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#06B6D4]">
                    <Sliders className="w-3.5 h-3.5" /> Consola del Presentador (Mago de Oz)
                  </span>
                  <h2 className="text-xl font-extrabold mt-0.5">
                    Control de sensores y flujo en tiempo real
                  </h2>
                </div>
                <span className="text-xs px-3 py-1 rounded-full bg-slate-900 text-slate-300 border border-slate-700">
                  Guion 5 min · Hackathon
                </span>
              </div>

              {/* ACCIONES RÁPIDAS DEL GUION EN VIVO */}
              <div className="mt-4">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2.5">
                  1. Eventos rápidos para demostrar en vivo
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    onClick={handleFillLotA}
                    className="p-3.5 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-left transition cursor-pointer group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-rose-300">
                        Paso 3 del guion · Saturación
                      </span>
                      <Car className="w-4 h-4 text-rose-400 group-hover:translate-x-0.5 transition" />
                    </div>
                    <p className="text-sm font-bold text-white mt-1">
                      Llenar Sitio A (Plaza Central)
                    </p>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      Cambia el #1 a lleno y reordena automáticamente el Top 3.
                    </p>
                  </button>

                  <button
                    onClick={handleSimulateSecondDriver}
                    className="p-3.5 rounded-2xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-left transition cursor-pointer group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-[#06B6D4]">
                        Paso 4 del guion · Reparto
                      </span>
                      <Users className="w-4 h-4 text-[#06B6D4] group-hover:translate-x-0.5 transition" />
                    </div>
                    <p className="text-sm font-bold text-white mt-1">
                      Simular 2do conductor al destino
                    </p>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      Reserva virtual al Conductor 1 y desvía al Conductor 2.
                    </p>
                  </button>
                </div>
              </div>

              {/* CONTADORES INDIVIDUALES POR ESTACIONAMIENTO */}
              <div className="mt-5">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2.5">
                  2. Contador de accesos (Simulación de sensores / reportes)
                </p>
                <div className="space-y-2.5">
                  {lots.map((lot) => {
                    const comp = computedLots.find((c) => c.id === lot.id);
                    const pct = Math.round((lot.occupied / lot.capacity) * 100);
                    return (
                      <div
                        key={lot.id}
                        className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-white">
                              {lot.code} · {lot.name}
                            </span>
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-cyan-300 font-semibold">
                              Puntaje: {comp?.score === -999 ? 'N/A' : comp?.score}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5">
                            Físicos: <b className="text-white">{lot.occupied}/{lot.capacity}</b> ({pct}%) ·
                            Reservas virtuales: <b className="text-[#06B6D4]">{lot.virtualReservations}</b> ·
                            Libres al llegar: <b className="text-emerald-400">{comp?.predictedFree}</b>
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleAdjustOccupancy(lot.id, -1)}
                            className="px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold inline-flex items-center gap-1 transition cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" /> 1 Sale
                          </button>
                          <button
                            onClick={() => handleAdjustOccupancy(lot.id, 1)}
                            className="px-3 py-1.5 rounded-full bg-[#1D4ED8] hover:bg-blue-600 text-white text-xs font-bold inline-flex items-center gap-1 transition cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" /> 1 Entra
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* FEED DE TELEMETRÍA EN VIVO */}
              <div className="mt-5 pt-4 border-t border-slate-800">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  3. Log de eventos API en tiempo real
                </p>
                <div className="bg-slate-950/80 rounded-2xl p-3 space-y-1.5 font-mono text-[11px]">
                  {eventFeed.map((ev) => (
                    <div key={ev.id} className="flex items-start gap-2 text-slate-300">
                      <span className="text-[#06B6D4] shrink-0">[{ev.time}]</span>
                      <span>{ev.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* GUÍA RÁPIDA DE 5 MINUTOS PARA EL EQUIPO */}
            <div className="bg-white rounded-3xl p-5 border border-blue-100 shadow-sm">
              <h3 className="text-sm font-extrabold text-[#050E1D] mb-2">
                Guion sugerido de 5 minutos con esta pantalla
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-600">
                <div className="p-2.5 rounded-2xl bg-[#F0F7FF]">
                  <b className="text-[#1D4ED8]">1. Mapa y Predicción (90s):</b> Cambia entre <i>Ahora</i>, <i>15 min</i> y <i>30 min</i> para mostrar cómo cambia el cupo estimado.
                </div>
                <div className="p-2.5 rounded-2xl bg-[#F0F7FF]">
                  <b className="text-[#1D4ED8]">2. Saturación en vivo (45s):</b> Pulsa <i>Llenar Sitio A</i> y muestra cómo la app redirige al Sitio B o C.
                </div>
                <div className="p-2.5 rounded-2xl bg-[#F0F7FF]">
                  <b className="text-[#1D4ED8]">3. Reparto y Ficha (60s):</b> Pulsa <i>Simular 2do conductor</i> y abre la Ficha con Garantía de lugar y QR.
                </div>
                <div className="p-2.5 rounded-2xl bg-[#F0F7FF]">
                  <b className="text-[#1D4ED8]">4. Panel B2B y Simulador (60s):</b> Cambia a las pestañas inferiores <i>Panel B2B</i> y <i>Simulador</i> para cerrar con métricas.
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}