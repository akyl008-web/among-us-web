import { useRef, useState } from 'react';
import { sfx } from '../sfx';

const WIRES = [
  { id: 'red', color: '#ef4444', symbol: 'circle' },
  { id: 'blue', color: '#3b82f6', symbol: 'triangle' },
  { id: 'yellow', color: '#facc15', symbol: 'square' },
  { id: 'pink', color: '#f472b6', symbol: 'diamond' },
] as const;
type WireId = (typeof WIRES)[number]['id'];

const W = 420;
const H = 280;
const LX = 52;
const RX = 368;
const yAt = (i: number) => 50 + i * 60;

const wirePath = (x1: number, y1: number, x2: number, y2: number) =>
  `M ${x1} ${y1} C ${x1 + 100} ${y1}, ${x2 - 100} ${y2}, ${x2} ${y2}`;

function Symbol({ kind, x, y, color }: { kind: string; x: number; y: number; color: string }) {
  switch (kind) {
    case 'circle':
      return <circle cx={x} cy={y} r={6} fill={color} />;
    case 'triangle':
      return <path d={`M ${x} ${y - 7} L ${x + 7} ${y + 6} L ${x - 7} ${y + 6} Z`} fill={color} />;
    case 'square':
      return <rect x={x - 6} y={y - 6} width={12} height={12} fill={color} />;
    default:
      return (
        <path
          d={`M ${x} ${y - 8} L ${x + 8} ${y} L ${x} ${y + 8} L ${x - 8} ${y} Z`}
          fill={color}
        />
      );
  }
}

/** Drag each wire to the socket with the same color and symbol (click-click also works). */
export function WiresTask({ onDone }: { onDone: () => void }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [right] = useState(() => [...WIRES].sort(() => Math.random() - 0.5));
  const [connected, setConnected] = useState<WireId[]>([]);
  const [drag, setDrag] = useState<{ id: WireId; x: number; y: number; moved: boolean } | null>(
    null,
  );
  const [selected, setSelected] = useState<WireId | null>(null);
  const [wrong, setWrong] = useState<WireId | null>(null);
  const [sparks, setSparks] = useState<{ key: number; y: number }[]>([]);
  const sparkId = useRef(0);

  const toSvg = (e: React.PointerEvent) => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return { x: 0, y: 0 };
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  };

  const tryConnect = (from: WireId, to: WireId) => {
    if (from !== to) {
      setWrong(to);
      sfx.error();
      window.setTimeout(() => setWrong(null), 350);
      return;
    }
    const next = [...connected, from];
    setConnected(next);
    setSelected(null);
    sfx.connect();
    const key = ++sparkId.current;
    setSparks((s) => [...s, { key, y: yAt(right.findIndex((w) => w.id === to)) }]);
    window.setTimeout(() => setSparks((s) => s.filter((sp) => sp.key !== key)), 600);
    if (next.length === WIRES.length) window.setTimeout(onDone, 400);
  };

  const socketAt = (x: number, y: number): WireId | null => {
    if (x < RX - 50) return null;
    const i = right.findIndex((_, idx) => Math.abs(yAt(idx) - y) < 26);
    return i >= 0 ? right[i]!.id : null;
  };

  const startDrag = (id: WireId) => (e: React.PointerEvent) => {
    if (connected.includes(id)) return;
    svgRef.current?.setPointerCapture(e.pointerId);
    setDrag({ id, ...toSvg(e), moved: false });
    sfx.click();
  };

  const onMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const p = toSvg(e);
    setDrag({ ...drag, ...p, moved: drag.moved || Math.abs(p.x - LX) > 20 });
  };

  const onUp = (e: React.PointerEvent) => {
    if (!drag) return;
    const p = toSvg(e);
    const target = socketAt(p.x, p.y);
    if (target && !connected.includes(target)) tryConnect(drag.id, target);
    else if (!drag.moved) setSelected(drag.id); // click-click mode
    setDrag(null);
  };

  const clickSocket = (id: WireId) => {
    if (selected && !connected.includes(id)) tryConnect(selected, id);
  };

  const renderWire = (key: string, d: string, color: string) => (
    <g key={key} className="wire-path">
      <path d={d} stroke="#0b0e1a" strokeWidth={15} fill="none" strokeLinecap="round" />
      <path d={d} stroke={color} strokeWidth={10} fill="none" strokeLinecap="round" />
      <path
        d={d}
        stroke="#fff"
        strokeOpacity={0.35}
        strokeWidth={3}
        fill="none"
        strokeLinecap="round"
        transform="translate(0,-2)"
      />
    </g>
  );

  return (
    <svg
      ref={svgRef}
      className="wires-board"
      viewBox={`0 0 ${W} ${H}`}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={() => setDrag(null)}
      role="application"
      aria-label="Панель проводки"
    >
      <defs>
        <linearGradient id="panel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a3358" />
          <stop offset="1" stopColor="#161c33" />
        </linearGradient>
      </defs>
      <rect
        x="4"
        y="4"
        width={W - 8}
        height={H - 8}
        rx="16"
        fill="url(#panel)"
        stroke="#3a4a80"
        strokeWidth="2"
      />
      {[
        [18, 18],
        [W - 18, 18],
        [18, H - 18],
        [W - 18, H - 18],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="4" fill="#4a5a90" />
      ))}

      {connected.map((id) => {
        const li = WIRES.findIndex((w) => w.id === id);
        const ri = right.findIndex((w) => w.id === id);
        return renderWire(id, wirePath(LX + 14, yAt(li), RX - 14, yAt(ri)), WIRES[li]!.color);
      })}
      {drag &&
        renderWire(
          'drag',
          wirePath(LX + 14, yAt(WIRES.findIndex((w) => w.id === drag.id)), drag.x, drag.y),
          WIRES.find((w) => w.id === drag.id)!.color,
        )}

      {WIRES.map((w, i) => (
        <g
          key={w.id}
          className={`wire-end${selected === w.id ? ' wire-end--selected' : ''}`}
          onPointerDown={startDrag(w.id)}
          style={{ cursor: connected.includes(w.id) ? 'default' : 'grab' }}
        >
          <rect
            x={LX - 34}
            y={yAt(i) - 18}
            width={44}
            height={36}
            rx={8}
            fill="#0f1426"
            stroke="#3a4a80"
          />
          <rect x={LX - 2} y={yAt(i) - 9} width={20} height={18} rx={5} fill={w.color} />
          <Symbol kind={w.symbol} x={LX - 16} y={yAt(i)} color={w.color} />
        </g>
      ))}

      {right.map((w, i) => {
        const done = connected.includes(w.id);
        return (
          <g
            key={w.id}
            className={`wire-socket${wrong === w.id ? ' wire-socket--wrong' : ''}`}
            onClick={() => clickSocket(w.id)}
          >
            <rect
              x={RX - 14}
              y={yAt(i) - 18}
              width={44}
              height={36}
              rx={8}
              fill="#0f1426"
              stroke={done ? w.color : '#3a4a80'}
              strokeWidth={done ? 3 : 1}
            />
            <circle
              cx={RX - 2}
              cy={yAt(i)}
              r={8}
              fill={done ? w.color : '#05070f'}
              stroke={w.color}
              strokeWidth={2}
            />
            <Symbol kind={w.symbol} x={RX + 18} y={yAt(i)} color={w.color} />
            {done && (
              <circle
                cx={RX - 2}
                cy={yAt(i)}
                r={14}
                fill={w.color}
                opacity={0.25}
                className="socket-glow"
              />
            )}
          </g>
        );
      })}

      {sparks.map((s) => (
        <g key={s.key} className="sparks" transform={`translate(${RX - 2} ${s.y})`}>
          {Array.from({ length: 8 }, (_, k) => (
            <line
              key={k}
              x1="0"
              y1="0"
              x2="0"
              y2="-16"
              stroke="#fde68a"
              strokeWidth="2"
              strokeLinecap="round"
              transform={`rotate(${k * 45})`}
            />
          ))}
        </g>
      ))}

      <text x={W / 2} y={H - 16} textAnchor="middle" className="wires-counter">
        {connected.length} / {WIRES.length}
      </text>
    </svg>
  );
}
