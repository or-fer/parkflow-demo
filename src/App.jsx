import { useState } from "react";
import { Map as MapIcon, ParkingSquare, BarChart3, FlaskConical, Star, ShieldCheck, Ticket, Ruler, Car, Zap, RotateCcw, Plus, Minus, Users, TrendingUp, Play, Footprints, Wallet, Sparkles, Building2, ChevronLeft, ChevronRight } from "lucide-react";

const C = { mid: "#050E1D", blue: "#1D4ED8", cyan: "#06B6D4", ice: "#F0F7FF" };
const shadow = "0 10px 30px rgba(29,78,216,.15)";
// Dataset histórico (sábado 09:00-15:00): llegadas (L) y salidas (S) por hora
const LOTS = [
  { id: "plaza", name: "Plaza Central", cap: 120, price: 35, h: "2.10 m", veh: "Auto y SUV", rating: 4.6, d: 150, promo: "2x1 en café con tu ticket", rev: "Entrada rápida y siempre sé si hay lugar.", x: 110, y: 95, L: [30, 38, 46, 52, 48, 40, 34], S: [22, 30, 38, 46, 50, 46, 40] },
  { id: "jardin", name: "Jardín Sur", cap: 80, price: 28, h: "2.00 m", veh: "Auto compacto", rating: 4.3, d: 300, promo: "15% en farmacia aliada", rev: "Un poco más lejos, pero siempre hay lugar.", x: 240, y: 215, L: [18, 22, 26, 30, 28, 24, 20], S: [12, 18, 24, 30, 30, 28, 24] },
  { id: "torre", name: "Torre Norte", cap: 100, price: 45, h: "2.20 m", veh: "Auto, SUV y camioneta", rating: 4.7, d: 220, promo: "Validación en restaurante", rev: "Seguro y bien iluminado, algo caro.", x: 262, y: 80, L: [22, 28, 34, 40, 36, 30, 26], S: [16, 22, 30, 36, 38, 34, 30] },
];
const OCC0 = { plaza: 115, jardin: 52, torre: 78 };
const Z = { plaza: 0, jardin: 0, torre: 0 };
const ROUTE = { plaza: "M40,265 C40,180 110,170 110,95", jardin: "M40,265 C120,265 200,270 240,215", torre: "M40,265 C150,260 280,200 262,80" };
const BASE = [40, 62, 85, 93, 88, 66, 45], UP = [8, 9, 4, 2, 3, 9, 10], VALLE = [0, 1, 6];
const HRS = [9, 10, 11, 12, 13, 14, 15];

// Predicción: Ô(t+Δ) = O(t) + L̂ − Ŝ + R_virtual ; Puntaje = w1·P − w2·d − w3·p + w4·r
const calc = (l, occ, res, dm, hi) => {
  const o = Math.min(l.cap, occ[l.id]) + res[l.id];
  const proj = Math.max(0, Math.min(l.cap, Math.round(o + ((l.L[hi] - l.S[hi]) * dm) / 60)));
  const free = l.cap - proj, P = Math.min(1, free / 5);
  return { ...l, proj, free, P, score: 60 * P - 0.04 * l.d - 0.5 * l.price + 5 * l.rating };
};
const rank = (occ, res, dm, hi) => LOTS.map((l) => calc(l, occ, res, dm, hi)).sort((a, b) => b.score - a.score);
const st = (l) => (l.free <= 0 ? ["#EF4444", "Lleno"] : l.free / l.cap < 0.15 ? ["#F59E0B", "Pocos lugares"] : ["#10B981", "Holgado"]);
const lbl = (l) => (l.free >= 3 ? "Habrá lugar cuando llegues" : l.free >= 1 ? "Quedan pocos: reserva ya" : "Se llenará antes de que llegues");

const sim = (occ0, res0, hi, smart) => {
  const o = {}, acc = { ...Z };
  LOTS.forEach((l) => (o[l.id] = Math.min(l.cap, occ0[l.id] + res0[l.id])));
  const near = [...LOTS].sort((a, b) => a.d - b.d);
  let parked = 0, rej = 0, mins = 0;
  for (let m = 0; m < 60; m++) {
    LOTS.forEach((l) => { acc[l.id] += l.S[hi] / 60; while (acc[l.id] >= 1) { acc[l.id]--; if (o[l.id] > 0) o[l.id]--; } });
    for (let k = 0; k < 2; k++) {
      let tgt = null, att = 0;
      if (smart) tgt = rank(o, Z, 0, hi).find((l) => l.free > 0);
      else for (const l of near.slice(0, 2)) { if (o[l.id] < l.cap) { tgt = l; break; } att++; }
      if (tgt) { o[tgt.id]++; parked++; mins += att * 5; } else rej++;
    }
  }
  return { parked, rej, mins: mins + rej * 10, avg: parked ? mins / parked : 0 };
};

export default function App() {
  const [occ, setOcc] = useState(OCC0);
  const [res, setRes] = useState(Z);
  const [dm, setDm] = useState(0);
  const [hora, setHora] = useState(11);
  const [tab, setTab] = useState("mapa");
  const [sel, setSel] = useState(null);
  const [reservas, setReservas] = useState(0);
  const [toast, setToast] = useState(null);
  const [promo, setPromo] = useState(false);
  const [simRes, setSimRes] = useState(null);
  const [running, setRunning] = useState(false);
  const hi = hora - 9;
  const list = rank(occ, res, dm, hi);
  const top = list[0];
  const cur = list.find((l) => l.id === (sel || top.id));
  const say = (t) => { setToast(t); setTimeout(() => setToast(null), 3800); };
  const bump = (id, n) => setOcc((o) => ({ ...o, [id]: Math.max(0, Math.min(LOTS.find((l) => l.id === id).cap, o[id] + n)) }));
  const reset = () => { setOcc(OCC0); setRes(Z); setDm(0); setHora(11); setSel(null); setReservas(0); setToast(null); setPromo(false); setSimRes(null); setTab("mapa"); };
  const reservar = (l) => { setRes((r) => ({ ...r, [l.id]: r[l.id] + 1 })); setReservas((n) => n + 1); say(`Reserva confirmada en ${l.name}. Prepago $80 MXN`); };
  const second = () => {
    const a = top, r2 = { ...res, [a.id]: res[a.id] + 1 };
    const b = rank(occ, r2, dm, hi)[0];
    setRes(r2); setTab("mapa");
    say(`Conductor 1 aparta un cajón en ${a.name}. Conductor 2 recibe: ${b.name}${b.id === a.id ? "" : " (evita saturar)"}`);
  };
  const run = () => { setRunning(true); setSimRes(null); setTimeout(() => { setSimRes({ a: sim(occ, res, hi, false), b: sim(occ, res, hi, true) }); setRunning(false); }, 900); };
  const con = (i) => Math.min(100, BASE[i] + UP[i] + (promo && VALLE.includes(i) ? 12 : 0));
  const extra = HRS.reduce((s, _, i) => s + (con(i) - BASE[i]) * 42, 0);
  const picos = HRS.filter((_, i) => con(i) >= 90).map((h) => `${h}:00`);

  const Tab = ({ id, Icon, t }) => (
    <button onClick={() => setTab(id)} className="flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-full transition-all" style={{ background: tab === id ? C.blue : "transparent", color: tab === id ? "#fff" : "#64748B" }}>
      <Icon size={18} /><span className="text-xs font-semibold">{t}</span>
    </button>
  );
  const Chip = ({ children, bg, fg }) => <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: bg, color: fg }}>{children}</span>;
  const Ctl = ({ onClick, children, color = C.blue }) => <button onClick={onClick} className="px-3 py-1.5 rounded-full text-xs font-bold text-white active:scale-95 transition-transform" style={{ background: color }}>{children}</button>;

  return (
    <div className="min-h-screen p-4 flex flex-wrap justify-center items-start gap-8" style={{ background: C.ice, fontFamily: "ui-rounded, 'Segoe UI', system-ui, sans-serif", color: C.mid }}>
      <style>{`@keyframes flow{to{stroke-dashoffset:-24}}.flow{stroke-dasharray:8 6;animation:flow .8s linear infinite}@keyframes ping{0%{r:16;opacity:.6}100%{r:30;opacity:0}}.ping{animation:ping 1.6s ease-out infinite}@keyframes up{from{transform:translateY(-12px);opacity:0}to{transform:none;opacity:1}}.toast{animation:up .3s ease-out}`}</style>

      {/* ===== TELÉFONO ===== */}
      <div className="relative flex flex-col overflow-hidden w-full" style={{ maxWidth: 410, height: 800, background: C.ice, border: `10px solid ${C.mid}`, borderRadius: "3rem", boxShadow: "0 25px 60px rgba(5,14,29,.35)" }}>
        <div className="px-5 pt-5 pb-4" style={{ background: C.mid, color: "#fff" }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <svg width="34" height="22" viewBox="0 0 34 22"><path d="M2 6h14M0 11h20M4 16h12" stroke={C.cyan} strokeWidth="2.5" strokeLinecap="round" /><circle cx="26" cy="11" r="7" fill={C.blue} /><text x="26" y="15" textAnchor="middle" fontSize="10" fontWeight="800" fill="#fff">P</text></svg>
              <b className="text-lg">ParkFlow</b>
            </div>
            <Chip bg="rgba(6,182,212,.18)" fg={C.cyan}>Sáb {hora}:00</Chip>
          </div>
          <p className="text-sm mt-1" style={{ color: "#93C5FD" }}>Llega y estaciona. Sin dar vueltas.</p>
        </div>
        {toast && <div className="toast absolute left-3 right-3 z-20 rounded-3xl px-4 py-3 text-sm font-semibold text-white" style={{ top: 78, background: C.blue, boxShadow: shadow }}>{toast}</div>}

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {tab === "mapa" && (<>
            <div className="rounded-3xl overflow-hidden bg-white" style={{ boxShadow: shadow }}>
              <svg viewBox="0 0 360 300" className="w-full block">
                <rect width="360" height="300" fill="#E6F0FF" />
                {[70, 150, 230].map((y) => <rect key={y} x="0" y={y - 9} width="360" height="18" fill="#fff" />)}
                {[70, 180, 290].map((x) => <rect key={x} x={x - 9} y="0" width="18" height="300" fill="#fff" />)}
                <rect x="195" y="165" width="80" height="50" rx="14" fill="#CFF5E4" /><rect x="10" y="10" width="45" height="45" rx="14" fill="#CFF5E4" />
                {LOTS.map((l) => <path key={l.id + "w"} d={`M${l.x},${l.y} L180,150`} stroke="#93C5FD" strokeWidth="2" strokeDasharray="3 4" fill="none" />)}
                {list.map((l, i) => <path key={l.id} d={ROUTE[l.id]} fill="none" stroke={i === 0 ? C.blue : C.cyan} strokeWidth={i === 0 ? 5 : 2} strokeLinecap="round" opacity={i === 0 ? 1 : 0.4} className={i === 0 ? "flow" : ""} />)}
                <circle cx="40" cy="265" r="9" fill={C.mid} /><circle cx="40" cy="265" r="4" fill={C.cyan} />
                <circle cx="180" cy="150" r="14" fill={C.mid} /><circle cx="180" cy="150" r="5" fill="#fff" />
                <text x="180" y="178" textAnchor="middle" fontSize="11" fontWeight="700" fill={C.mid}>Destino congestionado</text>
                {list.map((l) => (
                  <g key={l.id} onClick={() => { setSel(l.id); setTab("ficha"); }} style={{ cursor: "pointer" }}>
                    <circle cx={l.x} cy={l.y} r="16" fill={st(l)[0]} className="ping" />
                    <circle cx={l.x} cy={l.y} r="16" fill={st(l)[0]} stroke="#fff" strokeWidth="3" />
                    <text x={l.x} y={l.y + 5} textAnchor="middle" fontSize="13" fontWeight="800" fill="#fff">{l.free}</text>
                    <text x={l.x} y={l.y - 22} textAnchor="middle" fontSize="10" fontWeight="700" fill={C.mid}>{l.name}</text>
                  </g>
                ))}
              </svg>
            </div>
            <div className="flex gap-2 justify-center">
              {[[0, "Ahora"], [15, "15 min"], [30, "30 min"]].map(([v, t]) => (
                <button key={v} onClick={() => setDm(v)} className="px-4 py-2 rounded-full text-sm font-bold transition-all" style={{ background: dm === v ? C.blue : "#fff", color: dm === v ? "#fff" : C.mid, boxShadow: shadow }}>{t}</button>
              ))}
            </div>
            <b className="text-sm block pt-1">Top 3 recomendados</b>
            {list.map((l, i) => (
              <button key={l.id} onClick={() => { setSel(l.id); setTab("ficha"); }} className="w-full text-left bg-white rounded-3xl p-4 transition-all" style={{ boxShadow: shadow, border: i === 0 ? `2px solid ${C.cyan}` : "2px solid transparent" }}>
                <div className="flex justify-between items-start">
                  <div><b>{i + 1}. {l.name}</b><div className="text-xs mt-0.5" style={{ color: "#64748B" }}><Footprints size={12} className="inline" /> {l.d} m · ${l.price}/h</div></div>
                  <div className="text-right"><div className="text-2xl font-extrabold" style={{ color: st(l)[0] }}>{l.free}</div><div className="text-xs" style={{ color: "#64748B" }}>lugares al llegar</div></div>
                </div>
                <div className="mt-2"><Chip bg={l.free >= 3 ? "#CFFAFE" : l.free >= 1 ? "#FEF3C7" : "#FEE2E2"} fg={l.free >= 3 ? "#0E7490" : l.free >= 1 ? "#92400E" : "#991B1B"}>{lbl(l)}</Chip></div>
              </button>
            ))}
          </>)}

          {tab === "ficha" && cur && (<>
            <div className="rounded-3xl p-5 text-white" style={{ background: `linear-gradient(135deg, ${C.mid}, ${C.blue})`, boxShadow: shadow }}>
              <div className="flex justify-between items-start"><b className="text-xl">{cur.name}</b><Chip bg="rgba(255,255,255,.15)" fg="#fff"><Star size={11} className="inline" /> {cur.rating}</Chip></div>
              <div className="mt-3 text-4xl font-extrabold">{cur.free} <span className="text-sm font-semibold" style={{ color: "#93C5FD" }}>lugares al llegar</span></div>
              <div className="mt-2"><Chip bg={C.cyan} fg={C.mid}>{lbl(cur)}</Chip></div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[[Wallet, `$${cur.price}/h`, "Tarifa"], [Ruler, cur.h, "Altura máx."], [Car, cur.veh, "Vehículo"]].map(([I, v, t]) => (
                <div key={t} className="bg-white rounded-3xl p-3" style={{ boxShadow: shadow }}><I size={18} className="mx-auto" style={{ color: C.blue }} /><b className="text-sm block mt-1">{v}</b><span className="text-xs" style={{ color: "#64748B" }}>{t}</span></div>
              ))}
            </div>
            <div className="bg-white rounded-3xl p-4 text-sm" style={{ boxShadow: shadow }}><b>Opiniones</b><p className="mt-1" style={{ color: "#475569" }}>“{cur.rev}”</p></div>
            <div className="rounded-3xl p-4 flex gap-3 items-start" style={{ background: "#CFFAFE" }}><ShieldCheck size={22} style={{ color: "#0E7490" }} className="shrink-0" /><div className="text-sm"><b>Garantía de lugar</b><br />Si el dato falla, la siguiente hora es gratis.</div></div>
            <div className="rounded-3xl p-4 flex gap-3 items-start border-2 border-dashed" style={{ borderColor: C.blue, background: "#fff" }}><Ticket size={22} style={{ color: C.blue }} className="shrink-0" /><div className="text-sm"><b>Cupón de la plaza</b><br />{cur.promo}</div></div>
            <button onClick={() => reservar(cur)} disabled={cur.free <= 0} className="w-full py-4 rounded-full font-extrabold text-white text-base active:scale-95 transition-transform" style={{ background: cur.free <= 0 ? "#94A3B8" : C.blue, boxShadow: shadow }}>{cur.free <= 0 ? "Sin lugar disponible" : "Reservar lugar (Prepago $80 MXN)"}</button>
            {res[cur.id] > 0 && <p className="text-center text-xs font-semibold" style={{ color: "#0E7490" }}>{res[cur.id]} conductor(es) en camino a este estacionamiento</p>}
          </>)}

          {tab === "b2b" && (<>
            <div className="rounded-3xl p-4 text-white flex items-center gap-3" style={{ background: C.mid }}><Building2 size={24} style={{ color: C.cyan }} /><div><b>Modo Estacionamiento</b><div className="text-xs" style={{ color: "#93C5FD" }}>Don Ricardo · Plaza Central</div></div></div>
            <div className="bg-white rounded-3xl p-4" style={{ boxShadow: shadow }}>
              <div className="flex justify-between text-xs font-semibold mb-2"><span><i className="inline-block w-2.5 h-2.5 rounded-full mr-1" style={{ background: "#CBD5E1" }} />Sin ParkFlow</span><span><i className="inline-block w-2.5 h-2.5 rounded-full mr-1" style={{ background: C.blue }} />Con ParkFlow</span></div>
              <div className="flex items-end gap-2 h-40">
                {HRS.map((h, i) => (
                  <div key={h} className="flex-1 flex flex-col items-center"><div className="flex items-end gap-0.5 h-32 w-full justify-center">
                    <div className="w-2.5 rounded-t-full" style={{ height: `${BASE[i]}%`, background: "#CBD5E1" }} />
                    <div className="w-2.5 rounded-t-full transition-all duration-500" style={{ height: `${con(i)}%`, background: con(i) >= 90 ? C.cyan : C.blue }} />
                  </div><span className="text-xs mt-1" style={{ color: "#64748B" }}>{h}</span></div>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-white rounded-3xl p-4" style={{ boxShadow: shadow }}><TrendingUp size={18} style={{ color: C.blue }} /><div className="text-2xl font-extrabold mt-1">${extra.toLocaleString("en-US")}</div><span className="text-xs" style={{ color: "#64748B" }}>Ingreso adicional hoy</span></div>
              <div className="bg-white rounded-3xl p-4" style={{ boxShadow: shadow }}><Users size={18} style={{ color: C.blue }} /><div className="text-2xl font-extrabold mt-1">{reservas}</div><span className="text-xs" style={{ color: "#64748B" }}>Reservas de ParkFlow</span></div>
            </div>
            <div className="rounded-3xl p-4 text-sm" style={{ background: "#FEF3C7", color: "#92400E" }}><b>Alerta de hora pico</b><br />{picos.length ? `Ocupación mayor a 90% a las ${picos.join(", ")}. Sube la tarifa o desvía autos.` : "Sin horas pico por encima de 90%."}</div>
            <button onClick={() => setPromo(!promo)} className="w-full bg-white rounded-3xl p-4 flex items-center justify-between text-left" style={{ boxShadow: shadow }}>
              <div><b className="text-sm">Activar promoción en hora valle</b><div className="text-xs" style={{ color: "#64748B" }}>{promo ? "+12 puntos de ocupación a las 9, 10 y 15 h" : "Llena las horas con poca ocupación"}</div></div>
              <span className="w-12 h-7 rounded-full p-1 transition-all shrink-0" style={{ background: promo ? C.cyan : "#CBD5E1" }}><span className="block w-5 h-5 rounded-full bg-white transition-all" style={{ transform: promo ? "translateX(20px)" : "none" }} /></span>
            </button>
          </>)}

          {tab === "sim" && (<>
            <div className="rounded-3xl p-4 text-white" style={{ background: C.mid }}><b>Simulador de redistribución</b><p className="text-xs mt-1" style={{ color: "#93C5FD" }}>120 autos llegan al mismo destino durante una hora pico.</p></div>
            <button onClick={run} disabled={running} className="w-full py-4 rounded-full font-extrabold text-white active:scale-95 transition-transform flex items-center justify-center gap-2" style={{ background: C.blue, boxShadow: shadow }}><Play size={18} />{running ? "Simulando..." : "Correr simulación (120 autos / hora pico)"}</button>
            {simRes && [["A. Todos al más cercano", simRes.a, "#EF4444", "#FEE2E2"], ["B. Reparto inteligente ParkFlow", simRes.b, C.blue, "#DBEAFE"]].map(([t, r, col, bg]) => (
              <div key={t} className="bg-white rounded-3xl p-4" style={{ boxShadow: shadow, border: `2px solid ${bg}` }}>
                <b className="text-sm">{t}</b>
                <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                  {[[r.avg.toFixed(1), "min buscando por auto"], [r.rej, "autos sin lugar"], [Math.round(r.mins), "minutos perdidos"]].map(([v, l]) => (<div key={l} className="rounded-2xl p-2" style={{ background: bg }}><div className="text-xl font-extrabold" style={{ color: col }}>{v}</div><div style={{ fontSize: 10, color: "#475569" }}>{l}</div></div>))}
                </div>
                <div className="mt-3 h-3 rounded-full overflow-hidden" style={{ background: "#E2E8F0" }}><div className="h-full rounded-full transition-all duration-700" style={{ width: `${(r.parked / 120) * 100}%`, background: col }} /></div>
                <div className="text-xs mt-1" style={{ color: "#64748B" }}>{r.parked} de 120 autos estacionados</div>
              </div>
            ))}
            {!simRes && !running && <p className="text-center text-sm" style={{ color: "#64748B" }}>Corre la simulación para comparar las dos reglas con la ocupación actual.</p>}
          </>)}
        </div>

        <div className="flex justify-around p-3 bg-white" style={{ boxShadow: "0 -6px 20px rgba(29,78,216,.1)", borderRadius: "1.75rem 1.75rem 0 0" }}>
          <Tab id="mapa" Icon={MapIcon} t="Mapa" /><Tab id="ficha" Icon={ParkingSquare} t="Ficha" /><Tab id="b2b" Icon={BarChart3} t="Panel" /><Tab id="sim" Icon={FlaskConical} t="Simulador" />
        </div>
      </div>

      {/* ===== PANEL DEL PRESENTADOR ===== */}
      <div className="w-full space-y-3" style={{ maxWidth: 380 }}>
        <div className="rounded-3xl p-5 text-white" style={{ background: C.mid, boxShadow: shadow }}>
          <div className="flex items-center gap-2"><Sparkles size={18} style={{ color: C.cyan }} /><b>Panel de control en vivo</b></div>
          <p className="text-xs mt-1" style={{ color: "#93C5FD" }}>Mago de Oz: solo lo ve el presentador.</p>
        </div>
        {LOTS.map((l) => (
          <div key={l.id} className="bg-white rounded-3xl p-4" style={{ boxShadow: shadow }}>
            <div className="flex justify-between items-center"><b>{l.name}</b><span className="text-sm font-bold" style={{ color: st(calc(l, occ, Z, 0, hi))[0] }}>{occ[l.id]}/{l.cap}</span></div>
            <div className="h-2 rounded-full my-2 overflow-hidden" style={{ background: "#E2E8F0" }}><div className="h-full rounded-full transition-all duration-500" style={{ width: `${(occ[l.id] / l.cap) * 100}%`, background: C.blue }} /></div>
            <div className="flex gap-2"><Ctl onClick={() => bump(l.id, 1)}><Plus size={12} className="inline" /> Auto entra</Ctl><Ctl onClick={() => bump(l.id, -1)} color={C.cyan}><Minus size={12} className="inline" /> Auto sale</Ctl><Ctl onClick={() => bump(l.id, l.cap)} color={C.mid}>Llenar</Ctl></div>
          </div>
        ))}
        <div className="bg-white rounded-3xl p-4 space-y-3" style={{ boxShadow: shadow }}>
          <button onClick={second} className="w-full py-3 rounded-full font-bold text-white flex items-center justify-center gap-2 active:scale-95 transition-transform" style={{ background: C.blue }}><Zap size={16} />Simular 2do conductor al mismo destino</button>
          <div className="flex items-center justify-between text-sm"><b>Hora del sábado</b><span className="flex items-center gap-2"><button onClick={() => setHora(Math.max(9, hora - 1))}><ChevronLeft size={20} /></button><b>{hora}:00</b><button onClick={() => setHora(Math.min(15, hora + 1))}><ChevronRight size={20} /></button></span></div>
          <button onClick={reset} className="w-full py-3 rounded-full font-bold flex items-center justify-center gap-2 active:scale-95 transition-transform" style={{ background: C.ice, color: C.mid }}><RotateCcw size={16} />Reiniciar demo</button>
        </div>
        {toast && <div className="toast rounded-3xl p-4 text-sm font-semibold" style={{ background: "#CFFAFE", color: "#0E7490" }}>{toast}</div>}
        <div className="rounded-3xl p-4 text-xs" style={{ background: "#fff", color: "#475569", boxShadow: shadow }}>
          <b>Ô(t+Δ) = O(t) + L̂ − Ŝ + R_virtual</b><br />Puntaje = w₁P − w₂d − w₃p + w₄r (w₁=60, w₂=0.04, w₃=0.5, w₄=5)<br />Reservas hoy: {reservas} · Prepago acumulado: ${reservas * 80} MXN
        </div>
      </div>
    </div>
  );
}
