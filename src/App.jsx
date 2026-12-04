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
  Compass
} from 'lucide-react';

// ============================================================================
// DATOS DE ESTACIONAMIENTOS EN ZONA GRAN SUR
// ============================================================================
const GRAN_SUR_PARKING_OPTIONS = [
  {
    id: 'iman',
    title: 'Gran Sur · Acceso Av. del Imán',
    shortLabel: 'Av. del Imán',
    walkMinutes: 2,
    walkMeters: 140,
    pricePerHour: 28,
    maxHeight: '2.20 m',
    vehicleSize: 'Autos, SUVs y Pickups',
    rating: 4.8,
    reviewCount: 214,
    // Disponibilidad proyectada según tiempo de llegada
    freeByDelta: { 0: 26, 15: 18, 30: 14 },
    capacity: 120,
    promo: null,
    coords: { x: 256, y: 122 },
    reviews: [
      { user: 'Mariana G.', text: 'Entré directo por Av. del Imán sin hacer fila en Periférico.', rating: 5 },
      { user: 'Alejandro V.', text: 'Súper cerca de las escaleras principales y bien iluminado.', rating: 5 }
    ]
  },
  {
    id: 'periferico',
    title: 'Gran Sur · Acceso Periférico',
    shortLabel: 'Periférico',
    walkMinutes: 1,
    walkMeters: 80,
    pricePerHour: 28,
    maxHeight: '2.10 m',
    vehicleSize: 'Autos y SUVs',
    rating: 4.6,
    reviewCount: 340,
    freeByDelta: { 0: 2, 15: 0, 30: 0 },
    capacity: 150,
    promo: null,
    coords: { x: 96, y: 112 },
    reviews: [
      { user: 'Sofía M.', text: 'Es la entrada más cercana, pero se llena muy rápido los fines de semana.', rating: 4 },
      { user: 'Diego R.', text: 'Buen acceso si llegas temprano.', rating: 5 }
    ]
  },
  {
    id: 'aliado',
    title: 'Estacionamiento Aliado Imán Sur',
    shortLabel: 'Aliado Imán Sur',
    walkMinutes: 4,
    walkMeters: 310,
    pricePerHour: 20,
    maxHeight: '2.40 m',
    vehicleSize: 'Todo tipo de vehículo',
    rating: 4.7,
    reviewCount: 98,
    freeByDelta: { 0: 34, 15: 29, 30: 24 },
    capacity: 80,
    promo: 'Cupón: Café gratis en Gran Sur',
    coords: { x: 235, y: 174 },
    reviews: [
      { user: 'Fernanda L.', text: 'Caminas 4 minutos y el café gratis de la plaza vale totalmente la pena.', rating: 5 },
      { user: 'Roberto C.', text: 'Más barato que la plaza y siempre encuentro lugar techado.', rating: 5 }
    ]
  }
];

export default function App() {
  // Pantalla actual: 'home' | 'detail' | 'pass'
  const [screen, setScreen] = useState('home');
  // Tiempo estimado de llegada: 0 ('Ahora'), 15 ('En 15 min'), 30 ('En 30 min')
  const [etaMinutes, setEtaMinutes] = useState(15);
  // Geocerca peatonal máxima en minutos: 3 | 5 | 10
  const [maxWalkMinutes, setMaxWalkMinutes] = useState(5);
  // Modo de trayecto: 'day' | 'night_rain'
  const [travelMode, setTravelMode] = useState('day');
  // Opción seleccionada para detalle o pase
  const [selectedId, setSelectedId] = useState('iman');
  // Datos del pase activo confirmado
  const [activePass, setActivePass] = useState(null);

  // ============================================================================
  // FILTRADO POR GEOCERCA PEATONAL Y ORDENAMIENTO INTELIGENTE PARA EL CONDUCTOR
  // ============================================================================
  const { visibleOptions, hiddenByDistanceCount } = useMemo(() => {
    const withinWalkLimit = GRAN_SUR_PARKING_OPTIONS.filter(
      (opt) => opt.walkMinutes <= maxWalkMinutes
    );
    const hiddenCount = GRAN_SUR_PARKING_OPTIONS.length - withinWalkLimit.length;

    const enriched = withinWalkLimit.map((opt) => {
      const predictedFree = opt.freeByDelta[etaMinutes] ?? 0;
      const isFull = predictedFree === 0;
      const isLow = predictedFree > 0 && predictedFree <= 4;

      // Prioridad interna para ordenar las tarjetas de forma natural para el usuario
      let priority = 0;
      if (isFull) {
        priority = -100;
      } else {
        // Base por disponibilidad asegurada
        priority += predictedFree >= 10 ? 50 : 20;
        // En modo Noche / Lluvia priorizamos fuertemente menor caminata
        const walkWeight = travelMode === 'night_rain' ? 14 : 6;
        priority -= opt.walkMinutes * walkWeight;
        // Ligero bono por tarifa más económica en modo día
        if (travelMode === 'day') {
          priority += (30 - opt.pricePerHour) * 1.2;
        }
      }

      return {
        ...opt,
        predictedFree,
        isFull,
        isLow,
        priority
      };
    });

    const sorted = [...enriched].sort((a, b) => b.priority - a.priority);
    return { visibleOptions: sorted, hiddenByDistanceCount: hiddenCount };
  }, [etaMinutes, maxWalkMinutes, travelMode]);

  const selectedOption = useMemo(() => {
    const found = visibleOptions.find((o) => o.id === selectedId);
    if (found) return found;
    const raw = GRAN_SUR_PARKING_OPTIONS.find((o) => o.id === selectedId) || GRAN_SUR_PARKING_OPTIONS[0];
    const predictedFree = raw.freeByDelta[etaMinutes] ?? 0;
    return {
      ...raw,
      predictedFree,
      isFull: predictedFree === 0,
      isLow: predictedFree > 0 && predictedFree <= 4
    };
  }, [visibleOptions, selectedId, etaMinutes]);

  const handleOpenDetail = (id) => {
    setSelectedId(id);
    setScreen('detail');
  };

  const handleConfirmTrip = (option, type) => {
    const folio = `PF-${Math.floor(1000 + Math.random() * 9000)}`;
    setActivePass({
      folio,
      option,
      type, // 'free' | 'prepaid'
      etaLabel: etaMinutes === 0 ? 'Llegada inmediata' : `Llegada en ${etaMinutes} min`
    });
    setScreen('pass');
  };

  const handleReset = () => {
    setScreen('home');
    setEtaMinutes(15);
    setMaxWalkMinutes(5);
    setTravelMode('day');
    setSelectedId('iman');
    setActivePass(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex justify-center items-start sm:py-6 font-sans antialiased selection:bg-[#06B6D4] selection:text-white">
      {/* CONTENEDOR MÓVIL CENTRADO */}
      <div className="w-full max-w-md min-h-screen sm:min-h-[820px] sm:rounded-[40px] bg-[#F0F7FF] text-[#050E1D] shadow-2xl shadow-blue-950/50 overflow-hidden flex flex-col relative">
        {/* ====================================================================
            ENCABEZADO SUPERIOR
           ==================================================================== */}
        <header className="bg-[#050E1D] text-white pt-6 pb-5 px-5 rounded-b-[32px] shadow-lg relative overflow-hidden shrink-0">
          {/* Estelas de velocidad SVG */}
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

          {/* Fila Logo + Botón discreto de reinicio */}
          <div className="flex items-center justify-between relative z-10">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-[#1D4ED8] to-[#06B6D4] flex items-center justify-center shadow-md shadow-cyan-500/25">
                <Navigation className="w-4 h-4 text-white fill-white/20" />
              </div>
              <div>
                <span className="font-extrabold text-lg tracking-tight leading-none block">
                  ParkFlow
                </span>
                <span className="text-[11px] text-cyan-300/90 font-medium">
                  Estacionamiento sin vueltas
                </span>
              </div>
            </div>

            <button
              onClick={handleReset}
              title="Reiniciar estado"
              aria-label="Reiniciar estado"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 flex items-center justify-center text-cyan-300 transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* Barra de destino fija + Selector rápido de llegada */}
          {screen === 'home' && (
            <div className="mt-4 bg-white/10 backdrop-blur-md border border-white/15 rounded-3xl p-3.5 relative z-10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#06B6D4]/20 flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4 text-[#06B6D4]" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] uppercase tracking-wider text-cyan-300 font-bold block">
                    Tu destino
                  </span>
                  <h1 className="text-sm font-bold text-white truncate">
                    Centro Comercial Gran Sur
                  </h1>
                </div>
              </div>

              {/* Selector rápido de llegada */}
              <div className="mt-3 pt-2.5 border-t border-white/10">
                <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1.5 px-1">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[#06B6D4]" /> ¿Cuándo llegas?
                  </span>
                  <span className="text-cyan-300 font-semibold">Disponibilidad prevista</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 bg-[#050E1D]/70 p-1 rounded-full">
                  {[
                    { label: 'Ahora', value: 0 },
                    { label: 'En 15 min', value: 15 },
                    { label: 'En 30 min', value: 30 }
                  ].map((item) => (
                    <button
                      key={item.value}
                      onClick={() => setEtaMinutes(item.value)}
                      className={`py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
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
            </div>
          )}
        </header>

        {/* ====================================================================
            PANTALLA 1: EXPLORAR OPCIONES EN GRAN SUR
           ==================================================================== */}
        {screen === 'home' && (
          <main className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {/* FILTROS RÁPIDOS DEL CONDUCTOR */}
            <section className="space-y-2.5">
              {/* Geocerca peatonal */}
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1 shrink-0">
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
                      className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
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

              {/* Modo de trayecto: Día vs Noche / Lluvia */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-500 shrink-0">
                  Trayecto:
                </span>
                <div className="grid grid-cols-2 gap-1.5 flex-1">
                  <button
                    onClick={() => setTravelMode('day')}
                    className={`py-1.5 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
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
                    className={`py-1.5 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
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
            </section>

            {/* MAPA INTERACTIVO LIMPIO DE GRAN SUR */}
            <section className="bg-white rounded-3xl p-3 shadow-sm shadow-blue-900/5 border border-blue-100">
              <div className="flex items-center justify-between px-1 mb-2">
                <span className="text-xs font-extrabold text-[#050E1D]">
                  Accesos y alrededores de Gran Sur
                </span>
                <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-500">
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" /> Seguro
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-amber-500" /> Poco
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-rose-500" /> Lleno
                  </span>
                </div>
              </div>

              <div className="rounded-2xl overflow-hidden bg-[#07142B] border border-slate-800 relative">
                <svg viewBox="0 0 360 215" className="w-full h-48 block">
                  <defs>
                    <linearGradient id="routeGlow" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.2" />
                      <stop offset="100%" stopColor="#06B6D4" stopOpacity="1" />
                    </linearGradient>
                  </defs>

                  {/* Vialidades principales: Periférico Sur y Av. del Imán */}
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

                  {/* Vialidad transversal */}
                  <path d="M 0 42 L 360 42" stroke="#172554" strokeWidth="10" />

                  {/* Anillo peatonal de cercanía alrededor de Gran Sur */}
                  <circle
                    cx="178"
                    cy="112"
                    r="86"
                    fill="none"
                    stroke="#06B6D4"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                    opacity="0.35"
                  />

                  {/* Edificio Central: Centro Comercial Gran Sur */}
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

                  {/* Estela de llegada hacia la mejor opción disponible */}
                  {visibleOptions[0] && !visibleOptions[0].isFull && (
                    <path
                      d={`M 180 18 Q 225 55, ${visibleOptions[0].coords.x} ${visibleOptions[0].coords.y}`}
                      stroke="url(#routeGlow)"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeDasharray="7 4"
                      fill="none"
                    />
                  )}

                  {/* Pines interactivos de estacionamientos dentro del filtro */}
                  {visibleOptions.map((opt) => {
                    const isSelected = opt.id === selectedId;
                    const pinColor = opt.isFull
                      ? '#F43F5E'
                      : opt.isLow
                      ? '#F59E0B'
                      : '#10B981';

                    return (
                      <g
                        key={opt.id}
                        transform={`translate(${opt.coords.x}, ${opt.coords.y})`}
                        onClick={() => handleOpenDetail(opt.id)}
                        className="cursor-pointer"
                      >
                        {isSelected && (
                          <circle
                            r="22"
                            fill="none"
                            stroke="#06B6D4"
                            strokeWidth="2"
                          />
                        )}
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
                          fill="#FFFFFF"
                          fontSize="10.5"
                          fontWeight="800"
                        >
                          {opt.predictedFree}
                        </text>

                        {/* Etiqueta con nombre y minutos caminando */}
                        <rect
                          x="-44"
                          y="-33"
                          width="88"
                          height="15"
                          rx="7.5"
                          fill="#050E1D"
                          stroke={isSelected ? '#06B6D4' : '#1E293B'}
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

            {/* AVISO AMIGABLE SI SE OCULTARON OPCIONES LEJANAS */}
            {hiddenByDistanceCount > 0 && (
              <div className="bg-blue-100/80 border border-blue-200 text-[#1D4ED8] px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1.5 font-medium">
                  <Info className="w-4 h-4 shrink-0" />
                  Ocultamos {hiddenByDistanceCount} opción a más de {maxWalkMinutes} min a pie.
                </span>
                <button
                  onClick={() => setMaxWalkMinutes(5)}
                  className="font-extrabold underline shrink-0 cursor-pointer"
                >
                  Ver todas
                </button>
              </div>
            )}

            {/* LISTA: MEJORES OPCIONES PARA TI */}
            <section className="space-y-3 pb-4">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-sm font-extrabold text-[#050E1D]">
                  Mejores opciones para ti
                </h2>
                {travelMode === 'night_rain' && (
                  <span className="text-[11px] font-bold text-[#0891B2] bg-cyan-100 px-2.5 py-0.5 rounded-full">
                    Priorizando menor caminata
                  </span>
                )}
              </div>

              {visibleOptions.map((opt, idx) => {
                const isBest = idx === 0 && !opt.isFull;

                return (
                  <article
                    key={opt.id}
                    onClick={() => handleOpenDetail(opt.id)}
                    className={`bg-white rounded-3xl p-4 transition cursor-pointer border ${
                      opt.isFull
                        ? 'border-slate-200 opacity-75'
                        : isBest
                        ? 'border-[#06B6D4] shadow-md shadow-cyan-500/10'
                        : 'border-blue-100 hover:border-blue-300 shadow-sm'
                    }`}
                  >
                    {/* Etiquetas superiores de estado y beneficio */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {isBest && (
                          <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#050E1D] text-[#06B6D4]">
                            RECOMENDADO
                          </span>
                        )}

                        {opt.isFull ? (
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700">
                            Casi lleno al llegar · 0 libres en {etaMinutes} min
                          </span>
                        ) : opt.isLow ? (
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                            Últimos lugares ({opt.predictedFree} libres)
                          </span>
                        ) : (
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            Habrá lugar al llegar ({opt.predictedFree} libres)
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Título y métrica de lugares */}
                    <div className="flex items-start justify-between gap-3 mt-2">
                      <div>
                        <h3 className="font-extrabold text-[15px] text-[#050E1D] leading-snug">
                          {opt.title}
                        </h3>
                        <p className="text-xs text-slate-600 font-medium mt-1 flex items-center gap-2 flex-wrap">
                          <span className="text-[#1D4ED8] font-bold">
                            {opt.walkMinutes} min a pie
                          </span>
                          <span>·</span>
                          <span>${opt.pricePerHour}/h</span>
                          <span>·</span>
                          <span>Altura {opt.maxHeight}</span>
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

                    {/* Etiqueta Cian de Cupón cuando aplica */}
                    {opt.promo && (
                      <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-50 border border-cyan-200 text-[#0891B2] text-xs font-bold">
                        <Tag className="w-3.5 h-3.5" />
                        {opt.promo}
                      </div>
                    )}
                  </article>
                );
              })}
            </section>
          </main>
        )}

        {/* ====================================================================
            PANTALLA 2: FICHA DEL ESTACIONAMIENTO Y RESERVA
           ==================================================================== */}
        {screen === 'detail' && selectedOption && (
          <main className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 flex flex-col">
            <button
              onClick={() => setScreen('home')}
              className="inline-flex items-center gap-1 text-xs font-extrabold text-[#1D4ED8] hover:underline cursor-pointer self-start"
            >
              <ChevronLeft className="w-4 h-4" /> Volver a opciones en Gran Sur
            </button>

            {/* Tarjeta principal de datos */}
            <section className="bg-white rounded-3xl p-5 shadow-sm border border-blue-100 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0891B2]">
                    <Footprints className="w-3.5 h-3.5" />
                    A {selectedOption.walkMinutes} min caminando ({selectedOption.walkMeters} m)
                  </span>
                  <h2 className="text-xl font-extrabold text-[#050E1D] mt-0.5 leading-tight">
                    {selectedOption.title}
                  </h2>
                </div>
                <div className="bg-[#F0F7FF] px-3.5 py-2 rounded-2xl text-right shrink-0">
                  <span className="text-lg font-extrabold text-[#1D4ED8]">
                    ${selectedOption.pricePerHour}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-500 block">
                    MXN / hora
                  </span>
                </div>
              </div>

              {/* Estado de disponibilidad al llegar */}
              <div
                className={`rounded-2xl p-3 flex items-center justify-between ${
                  selectedOption.isFull
                    ? 'bg-rose-50 border border-rose-200 text-rose-800'
                    : 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                }`}
              >
                <span className="text-xs font-bold">
                  {selectedOption.isFull
                    ? `Sin disponibilidad prevista (${etaMinutes === 0 ? 'ahora' : `en ${etaMinutes} min`})`
                    : `Disponibilidad prevista (${etaMinutes === 0 ? 'ahora' : `en ${etaMinutes} min`})`}
                </span>
                <span className="text-base font-extrabold">
                  {selectedOption.predictedFree} lugares
                </span>
              </div>

              {/* Especificaciones del vehículo */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-[#F0F7FF] rounded-2xl p-2.5">
                  <span className="text-[10px] font-semibold text-slate-500 block">
                    Altura máxima
                  </span>
                  <span className="text-xs font-extrabold text-[#050E1D] mt-0.5 block">
                    {selectedOption.maxHeight}
                  </span>
                </div>
                <div className="bg-[#F0F7FF] rounded-2xl p-2.5">
                  <span className="text-[10px] font-semibold text-slate-500 block">
                    Vehículos
                  </span>
                  <span className="text-xs font-extrabold text-[#050E1D] mt-0.5 block">
                    {selectedOption.vehicleSize}
                  </span>
                </div>
                <div className="bg-[#F0F7FF] rounded-2xl p-2.5">
                  <span className="text-[10px] font-semibold text-slate-500 block">
                    Calificación
                  </span>
                  <span className="text-xs font-extrabold text-amber-600 mt-0.5 block">
                    {selectedOption.rating} ★ ({selectedOption.reviewCount})
                  </span>
                </div>
              </div>
            </section>

            {/* Sello destacado de Garantía ParkFlow */}
            <section className="bg-[#050E1D] text-white rounded-3xl p-4 flex items-center gap-3.5 shadow-md">
              <div className="w-11 h-11 rounded-2xl bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-6 h-6 text-[#06B6D4]" />
              </div>
              <div className="text-xs">
                <p className="font-extrabold text-[#06B6D4] text-sm">
                  Garantía ParkFlow
                </p>
                <p className="text-slate-200 leading-snug mt-0.5">
                  Si llegas y no hay lugar, <b>tu siguiente hora es gratis</b>.
                </p>
              </div>
            </section>

            {/* Tarjeta de beneficio / cupón de plaza si aplica */}
            {selectedOption.promo && (
              <section className="bg-white rounded-3xl p-3.5 border-2 border-dashed border-[#06B6D4] flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-cyan-100 text-[#0891B2] flex items-center justify-center shrink-0">
                  <Tag className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0891B2] block">
                    Beneficio por caminar 4 min
                  </span>
                  <p className="text-xs font-extrabold text-[#050E1D]">
                    {selectedOption.promo}
                  </p>
                </div>
              </section>
            )}

            {/* Opiniones recientes breves */}
            <section className="bg-white rounded-3xl p-4 border border-blue-100 space-y-2.5">
              <h3 className="text-xs font-extrabold text-[#050E1D]">
                Opiniones recientes de conductores
              </h3>
              {selectedOption.reviews.map((rev, index) => (
                <div key={index} className="text-xs border-t border-slate-100 pt-2">
                  <div className="flex items-center justify-between font-bold text-slate-700">
                    <span>{rev.user}</span>
                    <span className="text-amber-500">{'★'.repeat(rev.rating)}</span>
                  </div>
                  <p className="text-slate-500 mt-0.5 leading-relaxed">{rev.text}</p>
                </div>
              ))}
            </section>

            {/* Botones de acción inferiores */}
            <div className="pt-1 pb-4 space-y-2.5 mt-auto">
              <button
                disabled={selectedOption.isFull}
                onClick={() => handleConfirmTrip(selectedOption, 'prepaid')}
                className={`w-full py-3.5 rounded-full font-extrabold text-sm flex items-center justify-center gap-2 transition shadow-lg cursor-pointer ${
                  selectedOption.isFull
                    ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
                    : 'bg-gradient-to-r from-[#1D4ED8] to-[#06B6D4] hover:opacity-95 text-white shadow-blue-600/25'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                Apartar lugar ($80 MXN prepago)
              </button>

              <button
                disabled={selectedOption.isFull}
                onClick={() => handleConfirmTrip(selectedOption, 'free')}
                className={`w-full py-3.5 rounded-full font-extrabold text-sm flex items-center justify-center gap-2 transition cursor-pointer ${
                  selectedOption.isFull
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    : 'bg-white hover:bg-blue-50 text-[#1D4ED8] border-2 border-[#1D4ED8]'
                }`}
              >
                <Car className="w-4 h-4" />
                Ir sin apartar (Gratis)
              </button>
            </div>
          </main>
        )}

        {/* ====================================================================
            PANTALLA 3: PASE DIGITAL Y NAVEGACIÓN ACTIVA
           ==================================================================== */}
        {screen === 'pass' && activePass && (
          <main className="flex-1 overflow-y-auto px-4 py-5 flex flex-col justify-between space-y-4">
            <div className="bg-white rounded-3xl p-5 shadow-md border border-blue-100 text-center space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">
                <CheckCircle2 className="w-4 h-4" />
                {activePass.type === 'prepaid'
                  ? 'Lugar apartado con éxito'
                  : 'Ruta activa · Lugar monitoreado'}
              </div>

              <div>
                <h2 className="text-lg font-extrabold text-[#050E1D]">
                  {activePass.option.title}
                </h2>
                <p className="text-xs font-semibold text-[#1D4ED8] mt-1">
                  {activePass.etaLabel} · {activePass.option.walkMinutes} min a pie a Gran Sur
                </p>
              </div>

              {/* Código QR Simulado */}
              <div className="bg-[#050E1D] rounded-3xl p-5 inline-flex flex-col items-center mx-auto shadow-inner">
                <div className="bg-white p-3 rounded-2xl">
                  <QrCode className="w-28 h-28 text-[#050E1D]" />
                </div>
                <span className="text-xs font-mono font-bold text-[#06B6D4] mt-3 tracking-widest">
                  FOLIO {activePass.folio}
                </span>
                <span className="text-[11px] text-slate-300 mt-0.5">
                  {activePass.type === 'prepaid'
                    ? 'Prepago acreditado ($80 MXN)'
                    : 'Pase gratuito con Garantía ParkFlow'}
                </span>
              </div>

              {/* Cupón incluido si el sitio lo tiene */}
              {activePass.option.promo && (
                <div className="bg-cyan-50 border border-cyan-200 rounded-2xl p-3 text-xs font-bold text-[#0891B2] flex items-center justify-center gap-1.5">
                  <Tag className="w-4 h-4 shrink-0" />
                  <span>{activePass.option.promo} desbloqueado</span>
                </div>
              )}

              <div className="bg-[#F0F7FF] rounded-2xl p-3 text-[11px] text-slate-600 flex items-center gap-2 text-left">
                <ShieldCheck className="w-5 h-5 text-[#1D4ED8] shrink-0" />
                <span>
                  Recuerda: cuentas con <b>Garantía ParkFlow</b>. Si al llegar el acceso está cerrado o lleno, tu siguiente hora es gratis.
                </span>
              </div>
            </div>

            {/* Botones de cierre */}
            <div className="space-y-2.5 pb-4">
              <a
                href="https://www.google.com/maps/search/?api=1&query=Centro+Comercial+Gran+Sur+CDMX"
                target="_blank"
                rel="noreferrer"
                className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#1D4ED8] to-[#06B6D4] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 hover:opacity-95 transition"
              >
                <Compass className="w-4 h-4" />
                Abrir ruta en el navegador
              </a>

              <button
                onClick={() => setScreen('home')}
                className="w-full py-3.5 rounded-full bg-white hover:bg-blue-50 text-[#050E1D] border border-blue-200 font-bold text-sm transition cursor-pointer"
              >
                Volver al inicio
              </button>
            </div>
          </main>
        )}
      </div>
    </div>
  );
}