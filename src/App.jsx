import React, { useState, useMemo } from 'react';
import {
  MapPin,
  Navigation,
  Clock,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  QrCode,
  RotateCcw,
  CheckCircle2,
  ArrowRight,
  ChevronLeft,
  Sun,
  CloudRain,
  Footprints,
  Car,
  Info,
  Compass,
  Building2,
  Users,
  Plus,
  Minus,
  TrendingUp,
  BarChart3,
  Check,
  LogOut,
  AlertCircle,
  Zap
} from 'lucide-react';

// ============================================================================
// DATOS INICIALES COMPARTIDOS: CENTRO COMERCIAL GRAN SUR (CDMX)
// ============================================================================
const INITIAL_PARKINGS = [
  {
    id: 'periferico',
    title: 'Gran Sur · Acceso Periférico',
    shortLabel: 'Periférico',
    walkMinutes: 1,
    walkMeters: 80,
    pricePerHour: 25,
    maxHeight: '2.15 m',
    vehicleSize: 'Autos y SUVs',
    rating: 4.6,
    reviewCount: 340,
    capacity: 120,
    occupied: 104, // Ocupados físicos actuales
    // Variación neta esperada (llegadas - salidas) según minutos de llegada
    netFlowByDelta: { 0: 0, 15: 6, 30: 11 },
    promoActive: true,
    promoText: '15% dto. en cafetería de planta baja',
    coords: { x: 96, y: 112 },
    hourlyOccupancy: [
      { hour: '08:00', pct: 34 },
      { hour: '09:00', pct: 46 },
      { hour: '10:00', pct: 52 },
      { hour: '11:00', pct: 68 },
      { hour: '12:00', pct: 82 },
      { hour: '13:00', pct: 91 },
      { hour: '14:00', pct: 95 },
      { hour: '15:00', pct: 50 },
      { hour: '16:00', pct: 48 },
      { hour: '17:00', pct: 64 },
      { hour: '18:00', pct: 85 },
      { hour: '19:00', pct: 92 },
      { hour: '20:00', pct: 76 },
      { hour: '21:00', pct: 44 },
      { hour: '22:00', pct: 25 }
    ],
    reviews: [
      { user: 'Carlos M.', text: 'Acceso inmediato desde Periférico Sur, ideal si vas con prisa.', rating: 5 },
      { user: 'Sofía R.', text: 'Se llena rápido en hora pico, conviene apartar antes.', rating: 4 }
    ]
  },
  {
    id: 'iman',
    title: 'Gran Sur · Acceso Av. del Imán',
    shortLabel: 'Av. del Imán',
    walkMinutes: 2,
    walkMeters: 160,
    pricePerHour: 22,
    maxHeight: '2.20 m',
    vehicleSize: 'Autos, SUVs y Pickups',
    rating: 4.8,
    reviewCount: 214,
    capacity: 95,
    occupied: 58,
    netFlowByDelta: { 0: 0, 15: 4, 30: 8 },
    promoActive: true,
    promoText: '2da hora al 50% antes de las 13:00',
    coords: { x: 256, y: 122 },
    hourlyOccupancy: [
      { hour: '08:00', pct: 28 },
      { hour: '09:00', pct: 40 },
      { hour: '10:00', pct: 49 },
      { hour: '11:00', pct: 61 },
      { hour: '12:00', pct: 74 },
      { hour: '13:00', pct: 84 },
      { hour: '14:00', pct: 86 },
      { hour: '15:00', pct: 45 },
      { hour: '16:00', pct: 42 },
      { hour: '17:00', pct: 58 },
      { hour: '18:00', pct: 79 },
      { hour: '19:00', pct: 83 },
      { hour: '20:00', pct: 65 },
      { hour: '21:00', pct: 38 },
      { hour: '22:00', pct: 20 }
    ],
    reviews: [
      { user: 'Mariana L.', text: 'Entré directo por Av. del Imán sin hacer fila en Periférico.', rating: 5 },
      { user: 'Alejandro V.', text: 'Muy cerca de las escaleras principales y cajones amplios.', rating: 5 }
    ]
  },
  {
    id: 'anexo',
    title: 'Anexo Comercial Gran Sur',
    shortLabel: 'Anexo Gran Sur',
    walkMinutes: 4,
    walkMeters: 320,
    pricePerHour: 18,
    maxHeight: '2.40 m',
    vehicleSize: 'Todo tipo de vehículo',
    rating: 4.7,
    reviewCount: 98,
    capacity: 80,
    occupied: 28,
    netFlowByDelta: { 0: 0, 15: 3, 30: 6 },
    promoActive: true,
    promoText: 'Café americano gratis al validar boleto',
    coords: { x: 235, y: 174 },
    hourlyOccupancy: [
      { hour: '08:00', pct: 18 },
      { hour: '09:00', pct: 26 },
      { hour: '10:00', pct: 35 },
      { hour: '11:00', pct: 44 },
      { hour: '12:00', pct: 54 },
      { hour: '13:00', pct: 65 },
      { hour: '14:00', pct: 68 },
      { hour: '15:00', pct: 32 },
      { hour: '16:00', pct: 30 },
      { hour: '17:00', pct: 41 },
      { hour: '18:00', pct: 59 },
      { hour: '19:00', pct: 63 },
      { hour: '20:00', pct: 48 },
      { hour: '21:00', pct: 24 },
      { hour: '22:00', pct: 12 }
    ],
    reviews: [
      { user: 'Diego T.', text: 'Caminas 4 minutos, pagas menos y te regalan café en la plaza.', rating: 5 },
      { user: 'Roberto C.', text: 'Siempre hay lugar disponible incluso en fines de semana.', rating: 5 }
    ]
  }
];

const INITIAL_RESERVATIONS = [
  {
    id: 'res-1',
    folio: 'PF-4821',
    driverName: 'Mariana López',
    plate: 'NVA-482-B',
    parkingId: 'iman',
    arrivalTime: '15:30',
    status: 'En camino', // 'En camino' | 'En sitio' | 'Completado'
    prepaid: true
  },
  {
    id: 'res-2',
    folio: 'PF-9104',
    driverName: 'Carlos Mendoza',
    plate: 'PJK-910-A',
    parkingId: 'periferico',
    arrivalTime: '15:10',
    status: 'En sitio',
    prepaid: true
  },
  {
    id: 'res-3',
    folio: 'PF-3319',
    driverName: 'Sofía Ramírez',
    plate: 'MTR-331-C',
    parkingId: 'periferico',
    arrivalTime: '15:45',
    status: 'En camino',
    prepaid: true
  },
  {
    id: 'res-4',
    folio: 'PF-7042',
    driverName: 'Diego Torres',
    plate: 'LXY-704-B',
    parkingId: 'anexo',
    arrivalTime: '16:00',
    status: 'En camino',
    prepaid: false
  }
];

const PROMO_PRESETS = [
  '15% dto. en cafetería de planta baja',
  '2da hora al 50% antes de las 13:00',
  'Café americano gratis al validar boleto',
  '30 min gratis en compras mayores a $300'
];

export default function App() {
  // Selector global de vista: 'driver' | 'admin'
  const [activeView, setActiveView] = useState('driver');

  // Estado compartido en tiempo real
  const [parkings, setParkings] = useState(INITIAL_PARKINGS);
  const [reservations, setReservations] = useState(INITIAL_RESERVATIONS);

  // Estados Vista Conductor
  const [driverScreen, setDriverScreen] = useState('home'); // 'home' | 'detail' | 'pass'
  const [etaMinutes, setEtaMinutes] = useState(15);
  const [maxWalkMinutes, setMaxWalkMinutes] = useState(5);
  const [travelMode, setTravelMode] = useState('day'); // 'day' | 'night_rain'
  const [selectedParkingId, setSelectedParkingId] = useState('iman');
  const [driverNameInput, setDriverNameInput] = useState('Fernanda Ortega');
  const [plateInput, setPlateInput] = useState('RGT-519-D');
  const [activePassId, setActivePassId] = useState(null);

  // Estados Vista Administrador
  const [adminParkingId, setAdminParkingId] = useState('periferico');
  const [resFilter, setResFilter] = useState('Todos'); // 'Todos' | 'En camino' | 'En sitio'
  const [hoveredHour, setHoveredHour] = useState({ hour: '15:00', pct: 50 });

  // ============================================================================
  // CÁLCULO EN TIEMPO REAL DE DISPONIBILIDAD, PROBABILIDAD Y PUNTAJE
  // ============================================================================
  const enrichedParkings = useMemo(() => {
    return parkings.map((p) => {
      const enCaminoCount = reservations.filter(
        (r) => r.parkingId === p.id && r.status === 'En camino'
      ).length;
      const enSitioCount = reservations.filter(
        (r) => r.parkingId === p.id && r.status === 'En sitio'
      ).length;

      // Lugares libres físicos hoy (descontando los que vienen en camino)
      const realFreeNow = Math.max(0, p.capacity - p.occupied - enCaminoCount);

      // Predicción al llegar: O_hat(t + delta) = O(t) + flujo_neto(delta) + R_virtual
      const netFlow = p.netFlowByDelta[etaMinutes] ?? 0;
      const predictedOccupied = Math.min(
        p.capacity,
        Math.max(0, p.occupied + netFlow + enCaminoCount)
      );
      const predictedFree = Math.max(0, p.capacity - predictedOccupied);

      // Probabilidad estimada de encontrar cajón al llegar (%)
      const freeRatio = predictedFree / p.capacity;
      const probability =
        predictedFree === 0
          ? 8
          : Math.min(99, Math.max(35, Math.round(55 + freeRatio * 110)));

      // Puntaje de recomendación: S_i = w1*P - w2*d - w3*p + w4*r
      const walkWeight = travelMode === 'night_rain' ? 14 : 6;
      const priceWeight = travelMode === 'night_rain' ? 0.3 : 1.1;
      const promoBonus = p.promoActive ? 6 : 0;

      const score =
        predictedFree === 0
          ? -999
          : probability * 0.9 -
            p.walkMinutes * walkWeight -
            p.pricePerHour * priceWeight +
            p.rating * 4 +
            promoBonus;

      return {
        ...p,
        enCaminoCount,
        enSitioCount,
        realFreeNow,
        predictedFree,
        probability,
        score,
        isFull: predictedFree === 0,
        isLow: predictedFree > 0 && predictedFree <= 6
      };
    });
  }, [parkings, reservations, etaMinutes, travelMode]);

  // Opciones filtradas por geocerca peatonal para el conductor
  const { visibleDriverOptions, hiddenByWalkCount } = useMemo(() => {
    const withinLimit = enrichedParkings.filter(
      (p) => p.walkMinutes <= maxWalkMinutes
    );
    const hidden = enrichedParkings.length - withinLimit.length;
    const sorted = [...withinLimit].sort((a, b) => b.score - a.score);
    return { visibleDriverOptions: sorted, hiddenByWalkCount: hidden };
  }, [enrichedParkings, maxWalkMinutes]);

  const selectedDriverParking = useMemo(() => {
    return (
      enrichedParkings.find((p) => p.id === selectedParkingId) ||
      enrichedParkings[0]
    );
  }, [enrichedParkings, selectedParkingId]);

  const currentPass = useMemo(() => {
    if (!activePassId) return null;
    const found = reservations.find((r) => r.id === activePassId);
    if (!found) return null;
    const parking = enrichedParkings.find((p) => p.id === found.parkingId);
    return { ...found, parking };
  }, [activePassId, reservations, enrichedParkings]);

  // Datos específicos del estacionamiento activo en Vista Administrador
  const adminParking = useMemo(() => {
    return (
      enrichedParkings.find((p) => p.id === adminParkingId) ||
      enrichedParkings[0]
    );
  }, [enrichedParkings, adminParkingId]);

  const adminReservations = useMemo(() => {
    return reservations.filter((r) => {
      if (r.parkingId !== adminParking.id) return false;
      if (r.status === 'Completado') return false;
      if (resFilter === 'Todos') return true;
      return r.status === resFilter;
    });
  }, [reservations, adminParking.id, resFilter]);

  // ============================================================================
  // ACCIONES SINCRONIZADAS ENTRE AMBAS VISTAS
  // ============================================================================

  // Conductor aparta lugar -> suma reserva 'En camino' y aparece en Admin
  const handleBookSpot = (prepaid) => {
    if (!selectedDriverParking || selectedDriverParking.isFull) return;

    const cleanName = driverNameInput.trim() || 'Conductor ParkFlow';
    const cleanPlate = plateInput.trim().toUpperCase() || 'CDMX-001';

    const now = new Date();
    now.setMinutes(now.getMinutes() + etaMinutes);
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');

    const newRes = {
      id: `res-${Date.now()}`,
      folio: `PF-${Math.floor(1000 + Math.random() * 9000)}`,
      driverName: cleanName,
      plate: cleanPlate,
      parkingId: selectedDriverParking.id,
      arrivalTime: etaMinutes === 0 ? 'Ahora' : `${hh}:${mm}`,
      status: 'En camino',
      prepaid
    };

    setReservations((prev) => [newRes, ...prev]);
    setActivePassId(newRes.id);
    setDriverScreen('pass');
  };

  // Conductor cancela su reserva activa
  const handleCancelPass = (resId) => {
    setReservations((prev) => prev.filter((r) => r.id !== resId));
    setActivePassId(null);
    setDriverScreen('home');
  };

  // Administrador registra +1 entrada o -1 salida física en puerta
  const handleAdjustOccupancy = (parkingId, delta) => {
    setParkings((prev) =>
      prev.map((p) => {
        if (p.id !== parkingId) return p;
        const nextOccupied = Math.min(p.capacity, Math.max(0, p.occupied + delta));
        return { ...p, occupied: nextOccupied };
      })
    );
  };

  // Administrador confirma llegada ('En camino' -> 'En sitio' y suma +1 físico sin duplicar)
  const handleConfirmArrival = (resId) => {
    const target = reservations.find((r) => r.id === resId);
    if (!target || target.status !== 'En camino') return;

    setReservations((prev) =>
      prev.map((r) => (r.id === resId ? { ...r, status: 'En sitio' } : r))
    );
    handleAdjustOccupancy(target.parkingId, 1);
  };

  // Administrador registra salida de auto apartado ('En sitio' -> 'Completado' y -1 físico)
  const handleCheckoutReservation = (resId) => {
    const target = reservations.find((r) => r.id === resId);
    if (!target || target.status !== 'En sitio') return;

    setReservations((prev) =>
      prev.map((r) => (r.id === resId ? { ...r, status: 'Completado' } : r))
    );
    handleAdjustOccupancy(target.parkingId, -1);
  };

  // Administrador activa/desactiva promoción o cambia el texto
  const handleTogglePromo = (parkingId) => {
    setParkings((prev) =>
      prev.map((p) =>
        p.id === parkingId ? { ...p, promoActive: !p.promoActive } : p
      )
    );
  };

  const handleChangePromoText = (parkingId, newText) => {
    setParkings((prev) =>
      prev.map((p) => (p.id === parkingId ? { ...p, promoText: newText } : p))
    );
  };

  const handleResetAll = () => {
    setParkings(INITIAL_PARKINGS);
    setReservations(INITIAL_RESERVATIONS);
    setDriverScreen('home');
    setEtaMinutes(15);
    setMaxWalkMinutes(5);
    setTravelMode('day');
    setActivePassId(null);
  };

  const activeBookingsCount = reservations.filter(
    (r) => r.status !== 'Completado'
  ).length;

  return (
    <div className="min-h-screen bg-[#F0F7FF] text-[#050E1D] font-sans antialiased selection:bg-[#06B6D4] selection:text-white">
      {/* ======================================================================
          BARRA SUPERIOR GLOBAL CON SELECTOR DE VISTA EN TIEMPO REAL
         ====================================================================== */}
      <nav className="sticky top-0 z-40 bg-[#050E1D]/95 backdrop-blur-md border-b border-blue-950/60 text-white px-4 py-3 shadow-lg">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Marca */}
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-[#1D4ED8] to-[#06B6D4] flex items-center justify-center shadow-md shadow-cyan-500/25">
              <Navigation className="w-4 h-4 text-white fill-white/20" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight leading-none">
                  ParkFlow
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/15 text-[#06B6D4] border border-cyan-400/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#06B6D4] animate-pulse" />
                  Sincronizado en vivo
                </span>
              </div>
              <span className="text-[11px] text-slate-300 block">
                Zona Piloto · Centro Comercial Gran Sur
              </span>
            </div>
          </div>

          {/* Selector elegante entre Vista Conductor y Vista Administrador */}
          <div className="flex items-center gap-1.5 bg-white/10 p-1 rounded-full border border-white/15">
            <button
              onClick={() => setActiveView('driver')}
              className={`px-4 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                activeView === 'driver'
                  ? 'bg-gradient-to-r from-[#1D4ED8] to-[#06B6D4] text-white shadow-md shadow-cyan-500/20'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Car className="w-3.5 h-3.5" />
              Vista Conductor
            </button>
            <button
              onClick={() => setActiveView('admin')}
              className={`px-4 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                activeView === 'admin'
                  ? 'bg-gradient-to-r from-[#1D4ED8] to-[#06B6D4] text-white shadow-md shadow-cyan-500/20'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              Vista Administrador
              <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] bg-[#050E1D]/70 text-[#06B6D4]">
                {activeBookingsCount}
              </span>
            </button>
          </div>

          {/* Botón Reiniciar */}
          <button
            onClick={handleResetAll}
            title="Reiniciar datos iniciales"
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-cyan-300 border border-white/10 transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </nav>

      {/* ======================================================================
          VISTA 1: CONDUCTOR (EXPERIENCIA DE USUARIO FINAL)
         ====================================================================== */}
      {activeView === 'driver' && (
        <div className="py-5 px-3 sm:px-6 flex justify-center">
          <div className="w-full max-w-md bg-[#F0F7FF] sm:bg-white/60 sm:backdrop-blur-sm sm:rounded-[40px] sm:border sm:border-blue-200/80 sm:shadow-2xl sm:shadow-blue-950/10 overflow-hidden flex flex-col">
            {/* Encabezado de Destino */}
            <header className="bg-[#050E1D] text-white pt-5 pb-5 px-5 rounded-b-[32px] shadow-md relative overflow-hidden">
              <svg
                className="absolute right-0 top-0 h-full w-56 opacity-25 pointer-events-none"
                viewBox="0 0 220 130"
                fill="none"
              >
                <path
                  d="M20 22 Q 110 12, 215 44"
                  stroke="#06B6D4"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <path
                  d="M45 58 Q 130 48, 220 80"
                  stroke="#1D4ED8"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <path
                  d="M10 96 Q 105 86, 205 112"
                  stroke="#38BDF8"
                  strokeWidth="1.5"
                  strokeDasharray="6 6"
                />
              </svg>

              <div className="flex items-center justify-between relative z-10">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#06B6D4]/20 border border-cyan-400/30 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4 text-[#06B6D4]" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-cyan-300 font-extrabold block">
                      Predicción activa al llegar
                    </span>
                    <h1 className="text-base font-extrabold text-white leading-tight">
                      Centro Comercial Gran Sur
                    </h1>
                  </div>
                </div>

                {currentPass && driverScreen !== 'pass' && (
                  <button
                    onClick={() => setDriverScreen('pass')}
                    className="px-3 py-1.5 rounded-full bg-[#06B6D4] text-[#050E1D] text-xs font-extrabold flex items-center gap-1 shadow-md cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5" /> Mi Pase
                  </button>
                )}
              </div>

              {/* Selector rápido de llegada */}
              {driverScreen === 'home' && (
                <div className="mt-4 bg-white/10 border border-white/15 rounded-3xl p-3 relative z-10">
                  <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1.5 px-1">
                    <span className="flex items-center gap-1 font-semibold">
                      <Clock className="w-3 h-3 text-[#06B6D4]" /> ¿Cuándo llegas?
                    </span>
                    <span className="text-cyan-300 font-bold">
                      Cajones proyectados
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 bg-[#050E1D]/75 p-1 rounded-full">
                    {[
                      { label: 'Ahora', value: 0 },
                      { label: 'En 15 min', value: 15 },
                      { label: 'En 30 min', value: 30 }
                    ].map((item) => (
                      <button
                        key={item.value}
                        onClick={() => setEtaMinutes(item.value)}
                        className={`py-1.5 rounded-full text-xs font-extrabold transition cursor-pointer ${
                          etaMinutes === item.value
                            ? 'bg-gradient-to-r from-[#1D4ED8] to-[#06B6D4] text-white shadow-sm'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </header>

            {/* PANTALLA CONDUCTOR 1: MAPA Y OPCIONES RECOMENDADAS */}
            {driverScreen === 'home' && (
              <div className="p-4 space-y-4">
                {/* Filtros rápidos: Geocerca peatonal + Contexto Día/Noche */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[11px] font-extrabold text-slate-600 flex items-center gap-1 shrink-0">
                      <Footprints className="w-3.5 h-3.5 text-[#1D4ED8]" /> Caminata:
                    </span>
                    <div className="flex items-center gap-1.5">
                      {[
                        { label: 'Máx. 3 min', value: 3 },
                        { label: 'Máx. 5 min', value: 5 },
                        { label: 'Máx. 10 min', value: 10 }
                      ].map((pill) => (
                        <button
                          key={pill.value}
                          onClick={() => setMaxWalkMinutes(pill.value)}
                          className={`px-3 py-1 rounded-full text-xs font-extrabold transition cursor-pointer ${
                            maxWalkMinutes === pill.value
                              ? 'bg-[#1D4ED8] text-white shadow-sm shadow-blue-600/25'
                              : 'bg-white text-slate-600 border border-blue-100 hover:border-blue-300'
                          }`}
                        >
                          {pill.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold text-slate-600 shrink-0">
                      Contexto:
                    </span>
                    <div className="grid grid-cols-2 gap-1.5 flex-1">
                      <button
                        onClick={() => setTravelMode('day')}
                        className={`py-1.5 px-3 rounded-full text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                          travelMode === 'day'
                            ? 'bg-[#050E1D] text-white shadow-sm'
                            : 'bg-white text-slate-600 border border-blue-100'
                        }`}
                      >
                        <Sun className="w-3.5 h-3.5 text-amber-400" />
                        Día
                      </button>
                      <button
                        onClick={() => setTravelMode('night_rain')}
                        className={`py-1.5 px-3 rounded-full text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                          travelMode === 'night_rain'
                            ? 'bg-[#050E1D] text-[#06B6D4] shadow-sm'
                            : 'bg-white text-slate-600 border border-blue-100'
                        }`}
                      >
                        <CloudRain className="w-3.5 h-3.5 text-[#06B6D4]" />
                        Noche / Lluvia
                      </button>
                    </div>
                  </div>
                </div>

                {/* Mapa Vectorial Interactivo */}
                <section className="bg-white rounded-3xl p-3 shadow-sm border border-blue-100">
                  <div className="flex items-center justify-between px-1 mb-2">
                    <span className="text-xs font-extrabold text-[#050E1D]">
                      Mapa de accesos Gran Sur
                    </span>
                    <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500">
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-[#06B6D4]" /> Holgado
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-amber-500" /> Pocos
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-rose-500" /> Lleno/Lejos
                      </span>
                    </div>
                  </div>

                  <div className="rounded-2xl overflow-hidden bg-[#07142B] border border-slate-800">
                    <svg viewBox="0 0 360 215" className="w-full h-48 block">
                      <defs>
                        <linearGradient id="flowTrail" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.25" />
                          <stop offset="100%" stopColor="#06B6D4" stopOpacity="1" />
                        </linearGradient>
                      </defs>

                      {/* Vialidades */}
                      <path d="M 48 0 L 48 215" stroke="#1E3A8A" strokeWidth="16" />
                      <text
                        x="32"
                        y="165"
                        fill="#93C5FD"
                        fontSize="8.5"
                        fontWeight="700"
                        transform="rotate(-90 32 165)"
                      >
                        PERIFÉRICO SUR
                      </text>

                      <path d="M 312 0 L 312 215" stroke="#1E3A8A" strokeWidth="14" />
                      <text
                        x="328"
                        y="158"
                        fill="#93C5FD"
                        fontSize="8.5"
                        fontWeight="700"
                        transform="rotate(-90 328 158)"
                      >
                        AV. DEL IMÁN
                      </text>

                      <path d="M 0 42 L 360 42" stroke="#172554" strokeWidth="10" />

                      {/* Geocerca peatonal */}
                      <circle
                        cx="178"
                        cy="112"
                        r="86"
                        fill="none"
                        stroke="#06B6D4"
                        strokeWidth="1.2"
                        strokeDasharray="4 4"
                        opacity="0.4"
                      />

                      {/* Edificio Central */}
                      <rect
                        x="118"
                        y="72"
                        width="120"
                        height="76"
                        rx="20"
                        fill="#0F2952"
                        stroke="#38BDF8"
                        strokeWidth="1.5"
                      />
                      <text
                        x="178"
                        y="107"
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="11"
                        fontWeight="800"
                      >
                        GRAN SUR
                      </text>
                      <text
                        x="178"
                        y="121"
                        textAnchor="middle"
                        fill="#7DD3FC"
                        fontSize="8"
                        fontWeight="600"
                      >
                        Centro Comercial
                      </text>

                      {/* Estela hacia la mejor opción disponible */}
                      {visibleDriverOptions[0] && !visibleDriverOptions[0].isFull && (
                        <path
                          d={`M 180 18 Q 225 55, ${visibleDriverOptions[0].coords.x} ${visibleDriverOptions[0].coords.y}`}
                          stroke="url(#flowTrail)"
                          strokeWidth="3.5"
                          strokeLinecap="round"
                          strokeDasharray="7 4"
                          fill="none"
                        />
                      )}

                      {/* Todos los pines (atenúa los que rebasan la caminata máxima) */}
                      {enrichedParkings.map((opt) => {
                        const exceedsWalk = opt.walkMinutes > maxWalkMinutes;
                        const pinColor =
                          exceedsWalk || opt.isFull
                            ? '#F43F5E'
                            : opt.isLow
                            ? '#F59E0B'
                            : '#06B6D4';

                        return (
                          <g
                            key={opt.id}
                            transform={`translate(${opt.coords.x}, ${opt.coords.y})`}
                            onClick={() => {
                              setSelectedParkingId(opt.id);
                              setDriverScreen('detail');
                            }}
                            opacity={exceedsWalk ? 0.45 : 1}
                            className="cursor-pointer transition-opacity"
                          >
                            <circle
                              r="15"
                              fill={pinColor}
                              stroke="#FFFFFF"
                              strokeWidth="2.5"
                            />
                            <text
                              x="0"
                              y="4"
                              textAnchor="middle"
                              fill="#050E1D"
                              fontSize="10.5"
                              fontWeight="900"
                            >
                              {opt.predictedFree}
                            </text>

                            <rect
                              x="-46"
                              y="-33"
                              width="92"
                              height="15"
                              rx="7.5"
                              fill="#050E1D"
                              stroke="#1E293B"
                              strokeWidth="1"
                            />
                            <text
                              x="0"
                              y="-22.5"
                              textAnchor="middle"
                              fill="#F8FAFC"
                              fontSize="8"
                              fontWeight="700"
                            >
                              {opt.shortLabel} · {opt.walkMinutes}m
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </section>

                {/* Aviso si la geocerca peatonal filtró opciones */}
                {hiddenByWalkCount > 0 && (
                  <div className="bg-blue-100/90 border border-blue-200 text-[#1D4ED8] px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <Info className="w-4 h-4 shrink-0" />
                      {hiddenByWalkCount} opción oculta por superar {maxWalkMinutes} min a pie.
                    </span>
                    <button
                      onClick={() => setMaxWalkMinutes(5)}
                      className="font-extrabold underline shrink-0 cursor-pointer"
                    >
                      Mostrar
                    </button>
                  </div>
                )}

                {/* Lista de Opciones Recomendadas */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <h2 className="text-sm font-extrabold text-[#050E1D]">
                      Opciones recomendadas
                    </h2>
                    {travelMode === 'night_rain' && (
                      <span className="text-[11px] font-extrabold text-[#0891B2] bg-cyan-100 px-2.5 py-0.5 rounded-full">
                        Prioridad cercanía
                      </span>
                    )}
                  </div>

                  {visibleDriverOptions.map((opt, idx) => {
                    const isBest = idx === 0 && !opt.isFull;

                    return (
                      <article
                        key={opt.id}
                        onClick={() => {
                          setSelectedParkingId(opt.id);
                          setDriverScreen('detail');
                        }}
                        className={`bg-white rounded-3xl p-4 transition cursor-pointer border ${
                          opt.isFull
                            ? 'border-slate-200 opacity-75'
                            : isBest
                            ? 'border-[#06B6D4] shadow-md shadow-cyan-500/10'
                            : 'border-blue-100 hover:border-blue-300 shadow-sm'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {isBest && (
                              <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#050E1D] text-[#06B6D4]">
                                MEJOR OPCIÓN
                              </span>
                            )}

                            {opt.isFull ? (
                              <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700">
                                Sin lugar previsto ({opt.probability}% prob.)
                              </span>
                            ) : opt.isLow ? (
                              <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                Pocos lugares · {opt.predictedFree} libres ({opt.probability}%)
                              </span>
                            ) : (
                              <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-cyan-100 text-[#0891B2] inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" />
                                {opt.predictedFree} libres al llegar · {opt.probability}% prob.
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-start justify-between gap-3 mt-2">
                          <div>
                            <h3 className="font-extrabold text-[15px] text-[#050E1D]">
                              {opt.title}
                            </h3>
                            <p className="text-xs text-slate-600 font-semibold mt-1 flex items-center gap-2 flex-wrap">
                              <span className="text-[#1D4ED8] font-extrabold">
                                {opt.walkMinutes} min a pie
                              </span>
                              <span>·</span>
                              <span>${opt.pricePerHour}/h</span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-0.5 text-amber-600 font-bold">
                                {opt.rating}
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              </span>
                            </p>
                          </div>

                          <div className="w-9 h-9 rounded-full bg-[#F0F7FF] flex items-center justify-center shrink-0 text-[#1D4ED8]">
                            <ArrowRight className="w-4 h-4" />
                          </div>
                        </div>

                        {/* Sello Garantía + Promo activa del Admin */}
                        <div className="mt-2.5 flex items-center gap-2 flex-wrap">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1D4ED8] text-[11px] font-bold">
                            <ShieldCheck className="w-3 h-3" /> Garantía 1h gratis
                          </span>

                          {opt.promoActive && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cyan-50 border border-cyan-200 text-[#0891B2] text-[11px] font-extrabold">
                              <Tag className="w-3 h-3" /> {opt.promoText}
                            </span>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </section>
              </div>
            )}

            {/* PANTALLA CONDUCTOR 2: FICHA DE DETALLE Y APARTADO EN 1 CLIC */}
            {driverScreen === 'detail' && selectedDriverParking && (
              <div className="p-4 space-y-3.5">
                <button
                  onClick={() => setDriverScreen('home')}
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" /> Volver a opciones
                </button>

                <section className="bg-white rounded-3xl p-5 shadow-sm border border-blue-100 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0891B2]">
                        <Footprints className="w-3.5 h-3.5" />
                        {selectedDriverParking.walkMinutes} min a pie ({selectedDriverParking.walkMeters} m)
                      </span>
                      <h2 className="text-lg font-extrabold text-[#050E1D] mt-0.5 leading-snug">
                        {selectedDriverParking.title}
                      </h2>
                    </div>
                    <div className="bg-[#F0F7FF] px-3 py-2 rounded-2xl text-right shrink-0">
                      <span className="text-lg font-extrabold text-[#1D4ED8]">
                        ${selectedDriverParking.pricePerHour}
                      </span>
                      <span className="text-[10px] font-bold text-slate-500 block">
                        MXN / h
                      </span>
                    </div>
                  </div>

                  {/* Disponibilidad proyectada y apartados en curso */}
                  <div
                    className={`rounded-2xl p-3 flex items-center justify-between ${
                      selectedDriverParking.isFull
                        ? 'bg-rose-50 border border-rose-200 text-rose-800'
                        : 'bg-cyan-50 border border-cyan-200 text-[#050E1D]'
                    }`}
                  >
                    <div>
                      <span className="text-xs font-extrabold block">
                        {selectedDriverParking.isFull
                          ? 'Sin cajones libres proyectados'
                          : `Disponibilidad prevista (${etaMinutes === 0 ? 'ahora' : `en ${etaMinutes} min`})`}
                      </span>
                      <span className="text-[11px] text-slate-600">
                        {selectedDriverParking.enCaminoCount} autos apartados en camino
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-base font-extrabold text-[#1D4ED8] block">
                        {selectedDriverParking.predictedFree} libres
                      </span>
                      <span className="text-[11px] font-bold text-[#0891B2]">
                        {selectedDriverParking.probability}% prob.
                      </span>
                    </div>
                  </div>

                  {/* Detalles técnicos */}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-[#F0F7FF] rounded-2xl p-2.5">
                      <span className="text-[10px] font-semibold text-slate-500 block">
                        Altura máx.
                      </span>
                      <span className="text-xs font-extrabold text-[#050E1D] mt-0.5 block">
                        {selectedDriverParking.maxHeight}
                      </span>
                    </div>
                    <div className="bg-[#F0F7FF] rounded-2xl p-2.5">
                      <span className="text-[10px] font-semibold text-slate-500 block">
                        Vehículo
                      </span>
                      <span className="text-xs font-extrabold text-[#050E1D] mt-0.5 block">
                        {selectedDriverParking.vehicleSize}
                      </span>
                    </div>
                    <div className="bg-[#F0F7FF] rounded-2xl p-2.5">
                      <span className="text-[10px] font-semibold text-slate-500 block">
                        Reseñas
                      </span>
                      <span className="text-xs font-extrabold text-amber-600 mt-0.5 block">
                        {selectedDriverParking.rating} ★ ({selectedDriverParking.reviewCount})
                      </span>
                    </div>
                  </div>
                </section>

                {/* Garantía y Promoción Activa */}
                <section className="bg-[#050E1D] text-white rounded-3xl p-4 flex items-center gap-3 shadow-md">
                  <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5 text-[#06B6D4]" />
                  </div>
                  <div className="text-xs">
                    <p className="font-extrabold text-[#06B6D4]">
                      Garantía de lugar ParkFlow
                    </p>
                    <p className="text-slate-200 mt-0.5">
                      Si el dato falla al llegar, tu <b>siguiente hora es gratis</b>.
                    </p>
                  </div>
                </section>

                {selectedDriverParking.promoActive && (
                  <section className="bg-white rounded-3xl p-3.5 border-2 border-dashed border-[#06B6D4] flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-cyan-100 text-[#0891B2] flex items-center justify-center shrink-0">
                      <Tag className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0891B2] block">
                        Promoción activa
                      </span>
                      <p className="text-xs font-extrabold text-[#050E1D]">
                        {selectedDriverParking.promoText}
                      </p>
                    </div>
                  </section>
                )}

                {/* Formulario rápido prellenado para apartar en 1 clic */}
                <section className="bg-white rounded-3xl p-4 border border-blue-100 space-y-3">
                  <h3 className="text-xs font-extrabold text-[#050E1D]">
                    Datos para tu pase de acceso rápido
                  </h3>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-1">
                        Conductor
                      </label>
                      <input
                        type="text"
                        value={driverNameInput}
                        onChange={(e) => setDriverNameInput(e.target.value)}
                        className="w-full px-3 py-2 rounded-2xl bg-[#F0F7FF] border border-blue-100 text-xs font-bold text-[#050E1D] focus:outline-none focus:border-[#1D4ED8]"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-1">
                        Placas del auto
                      </label>
                      <input
                        type="text"
                        value={plateInput}
                        onChange={(e) => setPlateInput(e.target.value)}
                        className="w-full px-3 py-2 rounded-2xl bg-[#F0F7FF] border border-blue-100 text-xs font-extrabold uppercase text-[#050E1D] focus:outline-none focus:border-[#1D4ED8]"
                      />
                    </div>
                  </div>

                  <button
                    disabled={selectedDriverParking.isFull}
                    onClick={() => handleBookSpot(true)}
                    className={`w-full py-3.5 rounded-full font-extrabold text-sm flex items-center justify-center gap-2 transition shadow-lg cursor-pointer ${
                      selectedDriverParking.isFull
                        ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
                        : 'bg-gradient-to-r from-[#1D4ED8] to-[#06B6D4] hover:opacity-95 text-white shadow-blue-600/25'
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                    Apartar lugar ahora
                  </button>
                </section>

                {/* Opiniones */}
                <section className="bg-white rounded-3xl p-4 border border-blue-100 space-y-2">
                  <h3 className="text-xs font-extrabold text-[#050E1D]">
                    Opiniones recientes
                  </h3>
                  {selectedDriverParking.reviews.map((rev, i) => (
                    <div key={i} className="text-xs border-t border-slate-100 pt-2">
                      <div className="flex justify-between font-bold text-slate-700">
                        <span>{rev.user}</span>
                        <span className="text-amber-500">{'★'.repeat(rev.rating)}</span>
                      </div>
                      <p className="text-slate-500 mt-0.5">{rev.text}</p>
                    </div>
                  ))}
                </section>
              </div>
            )}

            {/* PANTALLA CONDUCTOR 3: PASE DIGITAL QR CONFIRMADO */}
            {driverScreen === 'pass' && currentPass && (
              <div className="p-4 space-y-4">
                <div className="bg-white rounded-3xl p-5 shadow-md border border-blue-100 text-center space-y-4">
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-cyan-100 text-[#0891B2] text-xs font-extrabold">
                    <CheckCircle2 className="w-4 h-4" />
                    Lugar apartado · Sincronizado con caseta
                  </div>

                  <div>
                    <h2 className="text-lg font-extrabold text-[#050E1D]">
                      {currentPass.parking?.title}
                    </h2>
                    <p className="text-xs font-bold text-[#1D4ED8] mt-1">
                      {currentPass.driverName} · Placas {currentPass.plate}
                    </p>
                  </div>

                  <div className="bg-[#050E1D] rounded-3xl p-5 inline-flex flex-col items-center mx-auto">
                    <div className="bg-white p-3 rounded-2xl">
                      <QrCode className="w-28 h-28 text-[#050E1D]" />
                    </div>
                    <span className="text-xs font-mono font-extrabold text-[#06B6D4] mt-3 tracking-widest">
                      FOLIO {currentPass.folio}
                    </span>
                    <span className="text-[11px] text-slate-300 mt-0.5">
                      Estado actual: <b>{currentPass.status}</b>
                    </span>
                  </div>

                  {currentPass.parking?.promoActive && (
                    <div className="bg-cyan-50 border border-cyan-200 rounded-2xl p-3 text-xs font-extrabold text-[#0891B2] flex items-center justify-center gap-1.5">
                      <Tag className="w-4 h-4 shrink-0" />
                      <span>{currentPass.parking.promoText}</span>
                    </div>
                  )}

                  <div className="bg-[#F0F7FF] rounded-2xl p-3 text-[11px] text-slate-600 flex items-center gap-2 text-left">
                    <ShieldCheck className="w-5 h-5 text-[#1D4ED8] shrink-0" />
                    <span>
                      Tu cajón ya aparece en el panel del estacionamiento. Cuentas con <b>Garantía ParkFlow</b>.
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <a
                    href="https://www.google.com/maps/search/?api=1&query=Centro+Comercial+Gran+Sur+CDMX"
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#1D4ED8] to-[#06B6D4] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 hover:opacity-95 transition"
                  >
                    <Compass className="w-4 h-4" />
                    Abrir navegación al acceso
                  </a>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setDriverScreen('home')}
                      className="py-3 rounded-full bg-white hover:bg-blue-50 text-[#050E1D] border border-blue-200 font-extrabold text-xs transition cursor-pointer"
                    >
                      Volver al mapa
                    </button>
                    <button
                      onClick={() => handleCancelPass(currentPass.id)}
                      className="py-3 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-extrabold text-xs transition cursor-pointer"
                    >
                      Cancelar apartado
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================================
          VISTA 2: ADMINISTRADOR (PANEL OPERATIVO DEL ESTACIONAMIENTO)
         ====================================================================== */}
      {activeView === 'admin' && (
        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          {/* Encabezado y Selector de Estacionamiento */}
          <header className="bg-[#050E1D] text-white rounded-3xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
            <svg
              className="absolute right-0 top-0 h-full w-80 opacity-20 pointer-events-none"
              viewBox="0 0 320 140"
              fill="none"
            >
              <path
                d="M10 30 Q 150 10, 315 55"
                stroke="#06B6D4"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <path
                d="M40 75 Q 180 55, 320 105"
                stroke="#1D4ED8"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </svg>

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#06B6D4] block">
                  Panel Operativo B2B · Tiempo Real
                </span>
                <h1 className="text-2xl font-extrabold tracking-tight mt-0.5">
                  {adminParking.title}
                </h1>
                <p className="text-xs text-slate-300 mt-1">
                  Capacidad total: <b>{adminParking.capacity} cajones</b> · Tarifa base:{' '}
                  <b>${adminParking.pricePerHour} MXN/h</b>
                </p>
              </div>

              {/* Selector de los 3 estacionamientos de Gran Sur */}
              <div className="flex flex-wrap gap-2">
                {enrichedParkings.map((p) => {
                  const isSelected = p.id === adminParking.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => {
                        setAdminParkingId(p.id);
                        setHoveredHour(p.hourlyOccupancy[7]); // 15:00 por defecto
                      }}
                      className={`px-4 py-2 rounded-full text-xs font-extrabold transition cursor-pointer flex items-center gap-2 ${
                        isSelected
                          ? 'bg-gradient-to-r from-[#1D4ED8] to-[#06B6D4] text-white shadow-md shadow-cyan-500/20'
                          : 'bg-white/10 hover:bg-white/20 text-slate-200 border border-white/10'
                      }`}
                    >
                      <span>{p.shortLabel}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-[#050E1D]/60 text-cyan-300">
                        {p.occupied}/{p.capacity}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </header>

          {/* 4 TARJETAS KPI SUPERIORES */}
          {(() => {
            const occPct = Math.round(
              (adminParking.occupied / adminParking.capacity) * 100
            );
            const isValleyNow = occPct < 55;
            const isPeakNow = occPct >= 80;
            const extraRevenue =
              (adminParking.enCaminoCount + adminParking.enSitioCount) * 80 +
              (adminParking.promoActive ? 640 : 0);

            return (
              <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* KPI 1: Lugares Ocupados + Botones +1 / -1 */}
                <div className="bg-white rounded-3xl p-5 shadow-sm border border-blue-100 flex flex-col justify-between space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-500">
                      Lugares Ocupados
                    </span>
                    <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1D4ED8]">
                      {occPct}% lleno
                    </span>
                  </div>

                  <div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-3xl font-extrabold text-[#050E1D]">
                        {adminParking.occupied}
                      </span>
                      <span className="text-sm font-bold text-slate-400">
                        / {adminParking.capacity}
                      </span>
                    </div>

                    {/* Barra orgánica */}
                    <div className="w-full h-2.5 bg-[#F0F7FF] rounded-full overflow-hidden mt-2.5">
                      <div
                        style={{ width: `${occPct}%` }}
                        className={`h-full rounded-full transition-all duration-300 ${
                          isPeakNow
                            ? 'bg-[#050E1D]'
                            : isValleyNow
                            ? 'bg-[#06B6D4]'
                            : 'bg-[#1D4ED8]'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Controles de puerta en vivo */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      onClick={() => handleAdjustOccupancy(adminParking.id, 1)}
                      className="py-2 px-3 rounded-full bg-[#1D4ED8] hover:bg-blue-800 text-white text-xs font-extrabold flex items-center justify-center gap-1 transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Entrada
                    </button>
                    <button
                      onClick={() => handleAdjustOccupancy(adminParking.id, -1)}
                      className="py-2 px-3 rounded-full bg-[#F0F7FF] hover:bg-blue-100 text-[#050E1D] border border-blue-200 text-xs font-extrabold flex items-center justify-center gap-1 transition cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" /> Salida
                    </button>
                  </div>
                </div>

                {/* KPI 2: Lugares Apartados */}
                <div className="bg-white rounded-3xl p-5 shadow-sm border border-blue-100 flex flex-col justify-between space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-500">
                      Lugares Apartados
                    </span>
                    <div className="w-8 h-8 rounded-2xl bg-cyan-50 text-[#0891B2] flex items-center justify-center">
                      <Users className="w-4 h-4" />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-extrabold text-[#0891B2]">
                        {adminParking.enCaminoCount}
                      </span>
                      <span className="text-xs font-extrabold text-slate-600">
                        autos en camino
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1.5">
                      Disponibles reales libres:{' '}
                      <b className="text-[#050E1D]">
                        {adminParking.realFreeNow} cajones
                      </b>
                    </p>
                  </div>

                  <div className="bg-[#F0F7FF] rounded-2xl px-3 py-2 text-[11px] font-bold text-[#1D4ED8]">
                    + {adminParking.enSitioCount} reservas ya ingresadas hoy
                  </div>
                </div>

                {/* KPI 3: Estado de Demanda Actual */}
                <div className="bg-white rounded-3xl p-5 shadow-sm border border-blue-100 flex flex-col justify-between space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-500">
                      Demanda Actual
                    </span>
                    <div className="w-8 h-8 rounded-2xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center">
                      <Zap className="w-4 h-4" />
                    </div>
                  </div>

                  <div>
                    {isValleyNow ? (
                      <>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-100 text-[#0891B2] text-sm font-extrabold">
                          Hora Valle Activa
                        </span>
                        <p className="text-xs text-slate-600 mt-2">
                          Oportunidad alta para atraer flujo con promociones.
                        </p>
                      </>
                    ) : isPeakNow ? (
                      <>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#050E1D] text-white text-sm font-extrabold">
                          Hora Pico
                        </span>
                        <p className="text-xs text-slate-600 mt-2">
                          Alta saturación; ParkFlow equilibra excedentes.
                        </p>
                      </>
                    ) : (
                      <>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-[#1D4ED8] text-sm font-extrabold">
                          Demanda Media
                        </span>
                        <p className="text-xs text-slate-600 mt-2">
                          Flujo estable con cajones libres disponibles.
                        </p>
                      </>
                    )}
                  </div>

                  <div className="text-[11px] font-bold text-slate-500">
                    Franja valle clave: <b className="text-[#0891B2]">15:00 – 17:00</b>
                  </div>
                </div>

                {/* KPI 4: Ingresos Extra Generados */}
                <div className="bg-white rounded-3xl p-5 shadow-sm border border-blue-100 flex flex-col justify-between space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-500">
                      Ingresos Extra Hoy
                    </span>
                    <div className="w-8 h-8 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <TrendingUp className="w-4 h-4" />
                    </div>
                  </div>

                  <div>
                    <span className="text-3xl font-extrabold text-[#050E1D]">
                      ${extraRevenue.toLocaleString('es-MX')}
                    </span>
                    <span className="text-xs font-extrabold text-emerald-600 ml-1">
                      MXN
                    </span>
                    <p className="text-xs text-slate-500 mt-1.5">
                      Por apartados prepago y ocupación captada en hora valle.
                    </p>
                  </div>

                  <div className="bg-emerald-50 rounded-2xl px-3 py-2 text-[11px] font-extrabold text-emerald-800">
                    +18% rotación estimada vs. mes pasado
                  </div>
                </div>
              </section>
            );
          })()}

          {/* SECCIÓN CENTRAL: ANÁLISIS DE HORAS VALLE + CONTROL DE PROMOCIÓN */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Gráfica de Barras Interactiva (08:00 a 22:00) */}
            <div className="lg:col-span-2 bg-white rounded-3xl p-5 sm:p-6 shadow-sm border border-blue-100 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-[#050E1D] flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-[#1D4ED8]" />
                    Ocupación por hora y detección de Horas Valle
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Toca o pasa el cursor sobre cada barra para ver cajones vacíos promedio.
                  </p>
                </div>

                {/* Leyenda de colores */}
                <div className="flex items-center gap-3 text-[11px] font-extrabold">
                  <span className="flex items-center gap-1.5 text-[#0891B2]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#06B6D4]" /> Hora Valle (&lt;55%)
                  </span>
                  <span className="flex items-center gap-1.5 text-[#1D4ED8]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#1D4ED8]" /> Media
                  </span>
                  <span className="flex items-center gap-1.5 text-[#050E1D]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#050E1D]" /> Hora Pico (&gt;80%)
                  </span>
                </div>
              </div>

              {/* Detalle interactivo de la barra seleccionada */}
              {(() => {
                const activeSlot =
                  adminParking.hourlyOccupancy.find(
                    (h) => h.hour === hoveredHour?.hour
                  ) || adminParking.hourlyOccupancy[7];
                const avgEmpty = Math.round(
                  adminParking.capacity * (1 - activeSlot.pct / 100)
                );
                const slotIsValley = activeSlot.pct < 55;

                return (
                  <div className="bg-[#F0F7FF] rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 border border-blue-100">
                    <div className="flex items-center gap-3">
                      <span className="px-3 py-1 rounded-full bg-[#050E1D] text-white text-xs font-extrabold">
                        {activeSlot.hour} hrs
                      </span>
                      <span className="text-xs font-bold text-slate-700">
                        Ocupación histórica: <b>{activeSlot.pct}%</b> ({avgEmpty} cajones vacíos)
                      </span>
                    </div>
                    <span
                      className={`text-xs font-extrabold px-3 py-1 rounded-full ${
                        slotIsValley
                          ? 'bg-cyan-100 text-[#0891B2]'
                          : 'bg-blue-100 text-[#1D4ED8]'
                      }`}
                    >
                      {slotIsValley
                        ? 'Hora Valle · Ideal para activar promoción'
                        : 'Demanda regular / alta'}
                    </span>
                  </div>
                );
              })()}

              {/* Contenedor de Barras */}
              <div className="pt-4 pb-1 overflow-x-auto">
                <div className="min-w-[560px] h-48 flex items-end justify-between gap-2 px-2 border-b border-slate-200">
                  {adminParking.hourlyOccupancy.map((slot) => {
                    const isValley = slot.pct < 55;
                    const isPeak = slot.pct >= 80;
                    const isHovered = hoveredHour?.hour === slot.hour;

                    return (
                      <div
                        key={slot.hour}
                        onMouseEnter={() => setHoveredHour(slot)}
                        onClick={() => setHoveredHour(slot)}
                        className="flex-1 flex flex-col items-center gap-1.5 cursor-pointer group"
                      >
                        {isValley && (
                          <span className="text-[9px] font-extrabold text-[#0891B2] bg-cyan-50 px-1.5 py-0.5 rounded-full">
                            Valle
                          </span>
                        )}
                        <div className="w-full h-36 flex items-end justify-center">
                          <div
                            style={{ height: `${slot.pct}%` }}
                            className={`w-full max-w-[26px] rounded-t-xl transition-all duration-200 ${
                              isValley
                                ? 'bg-[#06B6D4] group-hover:bg-cyan-400'
                                : isPeak
                                ? 'bg-[#050E1D] group-hover:bg-slate-800'
                                : 'bg-[#1D4ED8] group-hover:bg-blue-600'
                            } ${isHovered ? 'ring-2 ring-offset-2 ring-[#06B6D4]' : ''}`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="min-w-[560px] flex justify-between gap-2 px-2 pt-2">
                  {adminParking.hourlyOccupancy.map((slot) => (
                    <span
                      key={slot.hour}
                      className="flex-1 text-center text-[10px] font-bold text-slate-500"
                    >
                      {slot.hour.slice(0, 2)}h
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Tarjeta de Control de Promoción en Hora Valle (Sincronizada) */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm border border-blue-100 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#0891B2]">
                    Incentivo Hora Valle
                  </span>
                  <button
                    onClick={() => handleTogglePromo(adminParking.id)}
                    className={`w-12 h-6 rounded-full p-1 transition cursor-pointer flex items-center ${
                      adminParking.promoActive
                        ? 'bg-[#06B6D4] justify-end'
                        : 'bg-slate-300 justify-start'
                    }`}
                    aria-label="Activar o pausar promoción"
                  >
                    <span className="w-4 h-4 rounded-full bg-white shadow-sm block" />
                  </button>
                </div>

                <h3 className="text-base font-extrabold text-[#050E1D]">
                  Promoción visible para conductores
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Al activarla, ParkFlow destaca este incentivo en la app del conductor para llenar tus cajones vacíos en horas valle.
                </p>

                <div className="space-y-2 pt-1">
                  <label className="text-[11px] font-bold text-slate-600 block">
                    Beneficio activo en {adminParking.shortLabel}:
                  </label>
                  <input
                    type="text"
                    value={adminParking.promoText}
                    onChange={(e) =>
                      handleChangePromoText(adminParking.id, e.target.value)
                    }
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F0F7FF] border border-blue-200 text-xs font-extrabold text-[#050E1D] focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>

                {/* Sugerencias rápidas */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-[10px] font-bold text-slate-400 block">
                    Plantillas rápidas:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {PROMO_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        onClick={() =>
                          handleChangePromoText(adminParking.id, preset)
                        }
                        className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#F0F7FF] hover:bg-blue-100 text-[#1D4ED8] transition cursor-pointer text-left"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div
                className={`rounded-2xl p-3 text-xs font-bold flex items-center gap-2 ${
                  adminParking.promoActive
                    ? 'bg-cyan-50 text-[#0891B2] border border-cyan-200'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                <Tag className="w-4 h-4 shrink-0" />
                <span>
                  {adminParking.promoActive
                    ? 'Activa y visible ahora en Vista Conductor'
                    : 'Promoción pausada actualmente'}
                </span>
              </div>
            </div>
          </section>

          {/* PANEL DE "GENTE QUE APARTÓ" (GESTIÓN EN VIVO EN CASETA) */}
          <section className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm border border-blue-100 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-[#050E1D]">
                  Gente que apartó en {adminParking.title}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Valida llegadas en puerta para convertir el apartado virtual en ocupación física real.
                </p>
              </div>

              {/* Filtro de estado */}
              <div className="flex items-center gap-1.5 bg-[#F0F7FF] p-1 rounded-full border border-blue-100">
                {['Todos', 'En camino', 'En sitio'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setResFilter(tab)}
                    className={`px-3.5 py-1 rounded-full text-xs font-extrabold transition cursor-pointer ${
                      resFilter === tab
                        ? 'bg-[#050E1D] text-white'
                        : 'text-slate-600 hover:text-[#050E1D]'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {adminReservations.length === 0 ? (
              <div className="bg-[#F0F7FF] rounded-2xl p-6 text-center text-xs font-semibold text-slate-500">
                No hay reservaciones activas en esta categoría para este estacionamiento.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {adminReservations.map((res) => {
                  const isEnCamino = res.status === 'En camino';

                  return (
                    <div
                      key={res.id}
                      className="bg-[#F0F7FF]/70 rounded-3xl p-4 border border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-extrabold text-sm text-[#050E1D]">
                            {res.driverName}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-white border border-blue-200 text-[11px] font-mono font-extrabold text-[#1D4ED8]">
                            {res.plate}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-xs text-slate-600 font-semibold flex-wrap">
                          <span>Folio {res.folio}</span>
                          <span>·</span>
                          <span>Llegada: {res.arrivalTime}</span>
                          <span>·</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                              isEnCamino
                                ? 'bg-cyan-100 text-[#0891B2]'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {res.status}
                          </span>
                        </div>
                      </div>

                      {/* Botones operativos de caseta */}
                      <div className="shrink-0">
                        {isEnCamino ? (
                          <button
                            onClick={() => handleConfirmArrival(res.id)}
                            className="w-full sm:w-auto px-4 py-2 rounded-full bg-gradient-to-r from-[#1D4ED8] to-[#06B6D4] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm hover:opacity-95 transition cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Confirmar llegada
                          </button>
                        ) : (
                          <button
                            onClick={() => handleCheckoutReservation(res.id)}
                            className="w-full sm:w-auto px-4 py-2 rounded-full bg-white hover:bg-slate-100 text-[#050E1D] border border-slate-300 text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            Registrar salida
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      )}
    </div>
  );
}