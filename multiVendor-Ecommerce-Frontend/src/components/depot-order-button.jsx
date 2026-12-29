/**
 * Depot — Animated Order Button with a Delivery Van, a free piece by Code and Chill.
 * Full version: https://codeandchill.store/components/depot?utm_source=21st&utm_medium=code
 *
 * Adapted for COD "Confirm Order": waits for the order API, resets on failure,
 * and cannot place a second order after success.
 */
import { useEffect, useId, useRef, useState } from "react";

/* positions in viewBox units. OFF_* are far out so wide buttons never show a parked van */
const OFF_LEFT = -300;
const PARKED = 50;
const OFF_RIGHT = 640;
const BAY_X = PARKED + 46;
const ROAD_X = 89;
const ROAD_Y = 36.5;
const FLOOR_Y = 24.5;
const PARCEL_START_Y = -12;
const WHEEL_DEG = 7.639;
const PITCH_OX = 77.5;
const PITCH_OY = 34.5;
const SHUTTER_TOP = 8;
const BAY_H = 24;

/* CSS cubic-bezier(), solved for x then sampled for y */
function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t) => ((ax * t + bx) * t + cx) * t;
  const sy = (t) => ((ay * t + by) * t + cy) * t;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 24; i++) {
      const v = sx(t);
      if (Math.abs(v - x) < 1e-5) break;
      if (v < x) lo = t; else hi = t;
      t = (lo + hi) / 2;
    }
    return sy(t);
  };
}

const LINEAR = (t) => t;
const EASE_OUT = bezier(0, 0, 0.58, 1);
const BRAKE = bezier(0.24, 0.62, 0.3, 1);
const LAUNCH = bezier(0.5, 0, 0.74, 0.52);
const SETTLE = bezier(0.22, 1, 0.36, 1);
const DROP = bezier(0.42, 0, 0.72, 1);
const SHUTTER_UP = bezier(0.3, 0.85, 0.35, 1);
const SHUTTER_DOWN = bezier(0.45, 0, 0.4, 1);
const HOP_RISE = bezier(0.2, 0.72, 0.4, 1);
const HOP_FALL = bezier(0.5, 0, 0.85, 0.6);

/* one animatable number */
class Channel {
  constructor(v) { this.set(v); this.d = 0; this.e = LINEAR; }
  to(b, d, e) { this.a = this.v; this.b = b; this.d = d; this.e = e; this.t = 0; }
  set(v) { this.v = this.a = this.b = v; this.t = 1; }
  tick(dt) {
    if (this.t >= 1) return false;
    this.t = Math.min(1, this.t + dt / this.d);
    this.v = this.a + (this.b - this.a) * this.e(this.t);
    return true;
  }
}

const STYLES = `
.dp-root{
  --dp-brand:#d4af37; --dp-ink:#1f1a0e; --dp-cream:#f6f1e7; --dp-lamp:#ffd08a;
  --dp-shell:#f4eee2; --dp-glass:#2a2622; --dp-tyre:#17140f;
  --dp-ease-out:cubic-bezier(.22,1,.36,1);
  position:relative; width:100%;
}
.dp-cta{
  position:relative; display:grid; place-items:center; width:100%; height:62px;
  padding:0; border:0; border-radius:8px; overflow:hidden; isolation:isolate;
  font:inherit; color:var(--dp-ink); cursor:pointer;
  background:linear-gradient(90deg,#d4af37,#c9a227);
}
.dp-cta:focus-visible{ outline:2px solid var(--dp-ink); outline-offset:3px; }
.dp-cta[aria-disabled="true"]{ cursor:default; }
.dp-root[data-phase="idle"] .dp-cta:disabled{ opacity:.5; cursor:not-allowed; }
.dp-cta::after{
  content:""; position:absolute; inset:0; z-index:2; opacity:0;
  background:linear-gradient(180deg,#14402f,#0b2a1e); transition:opacity 320ms var(--dp-ease-out);
}
.dp-labels{ position:relative; z-index:3; display:grid; grid-template-areas:"l"; place-items:center; }
.dp-label{
  grid-area:l; display:flex; align-items:center; gap:9px; white-space:nowrap;
  font-size:14px; font-weight:700; letter-spacing:.05em; text-transform:uppercase;
  opacity:0; visibility:hidden; transition:opacity 180ms linear, visibility 180ms linear;
}
.dp-root[data-phase="idle"] .dp-label--go{ opacity:1; visibility:visible; }
.dp-root[data-phase="waiting"] .dp-label--wait{ opacity:1; visibility:visible; color:var(--dp-cream); }
.dp-root[data-phase="done"] .dp-label--done{ opacity:1; visibility:visible; color:var(--dp-cream); }
.dp-root[data-phase="done"] .dp-cta::after{ opacity:1; }
.dp-tick{ width:19px; height:19px; fill:none; stroke:#5be9a8; stroke-width:2.6; stroke-linecap:round; stroke-linejoin:round; }

.dp-scene{
  position:absolute; inset:0; z-index:1; opacity:0; transition:opacity 240ms linear;
  background:linear-gradient(180deg,#2c2723,#191512);
}
.dp-scene svg{ display:block; width:100%; height:100%; overflow:visible; }
.dp-root[data-phase="running"] .dp-scene,
.dp-root[data-phase="waiting"] .dp-scene{ opacity:1; }

.dp-road{ stroke:rgb(255 255 255 / .17); stroke-width:1; }
.dp-tyre{ fill:var(--dp-tyre); }
.dp-rim{ fill:var(--dp-shell); }
.dp-spokes{ stroke:var(--dp-tyre); stroke-width:1.1; stroke-linecap:round; fill:none; }
.dp-shell{ fill:var(--dp-shell); }
.dp-stripe{ fill:var(--dp-brand); }
.dp-glass{ fill:var(--dp-glass); }
.dp-seam{ stroke:rgb(23 20 15 / .22); stroke-width:.8; }
.dp-mark{ fill:#3a332c; font-size:5.4px; font-weight:800; letter-spacing:.5px; }
.dp-bay{ fill:#100d0b; }
.dp-slat{ fill:#cfc6b4; }
.dp-slat-line{ fill:#a99e8b; }
.dp-lamp{ fill:var(--dp-lamp); }
.dp-parcel-box{ fill:#c98a4b; }
.dp-parcel-tape{ stroke:var(--dp-brand); stroke-width:1.5; }

.dp-sr{ position:absolute; width:1px; height:1px; margin:-1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }
@media (prefers-reduced-motion:reduce){ .dp-scene svg{ display:none; } }
`;

const BODY = "M4 34 L4 9 Q4 4 9 4 L80 4 L80 12 L97 12 L107 22 L112 22 Q117 22 117 28 L117 34 Z";

function Wheel({ x, wheelRef }) {
  return (
    <g transform={`translate(${x} 36.5)`}>
      <g ref={wheelRef}>
        <circle className="dp-tyre" r="7.5" />
        <circle className="dp-rim" r="4.2" />
        <path className="dp-spokes" d="M0 -4.2 L0 4.2 M-3.64 -2.1 L3.64 2.1 M-3.64 2.1 L3.64 -2.1" />
        <circle className="dp-tyre" r="1.5" />
      </g>
    </g>
  );
}

/**
 * onOrder   : async. Resolve = order placed. Throw (or resolve false) = failed.
 * onSuccess : runs about 1s after "Order Placed" is shown. Redirect / clear cart here.
 */
export default function DepotOrderButton({
  label = "Confirm Order",
  doneLabel = "Order Placed",
  waitingLabel = "Placing order...",
  vanText = "SHOP",
  disabled = false,
  autoPlay = false,
  onOrder,
  onSuccess,
  className = "",
}) {
  const [phase, setPhase] = useState("idle");
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (s) => `dp${uid}-${s}`;

  const vanRef = useRef(null);
  const liftRef = useRef(null);
  const pitchRef = useRef(null);
  const curtainRef = useRef(null);
  const wheelARef = useRef(null);
  const wheelBRef = useRef(null);
  const parcelRef = useRef(null);
  const cutRef = useRef(null);

  const opts = useRef({});
  opts.current = { onOrder, onSuccess };
  const api = useRef(null);

  useEffect(() => {
    const vx = new Channel(OFF_LEFT);
    const shutter = new Channel(1);
    const pitch = new Channel(0);
    const bob = new Channel(0);
    const px = new Channel(ROAD_X);
    const py = new Channel(PARCEL_START_Y);
    const all = [vx, shutter, pitch, bob, px, py];

    let busy = false;
    let aboard = false;
    let raf = 0, last = 0, alive = true;
    let timers = [];

    const later = (ms, fn) => timers.push(window.setTimeout(() => { if (alive) fn(); }, ms));
    const clear = () => { timers.forEach(clearTimeout); timers = []; };

    const draw = () => {
      const x = vx.v;
      const s = shutter.v;
      vanRef.current?.setAttribute("transform", `translate(${x} 3.5)`);
      wheelARef.current?.setAttribute("transform", `rotate(${x * WHEEL_DEG})`);
      wheelBRef.current?.setAttribute("transform", `rotate(${x * WHEEL_DEG})`);
      liftRef.current?.setAttribute("transform", `translate(0 ${bob.v})`);
      pitchRef.current?.setAttribute("transform", `rotate(${pitch.v} ${PITCH_OX} ${PITCH_OY})`);
      curtainRef.current?.setAttribute(
        "transform",
        `translate(0 ${SHUTTER_TOP}) scale(1 ${s}) translate(0 ${-SHUTTER_TOP})`,
      );
      parcelRef.current?.setAttribute("transform", `translate(${px.v - x} ${py.v})`);
      cutRef.current?.setAttribute("y", -7.5 + (aboard ? Math.max(0, s * BAY_H - 9) : -40));
    };

    const loop = (t) => {
      const dt = last ? Math.min(64, t - last) : 16.7;
      last = t;
      let moving = false;
      for (const c of all) moving = c.tick(dt) || moving;
      draw();
      if (moving) raf = requestAnimationFrame(loop);
      else { raf = 0; last = 0; }
    };
    const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } };

    const reset = () => {
      aboard = false;
      vx.set(OFF_LEFT); shutter.set(1); pitch.set(0); bob.set(0);
      px.set(ROAD_X); py.set(PARCEL_START_Y);
      draw();
    };

    /* timings in ms from the press */
    const SCORE = [
      [80, () => py.to(ROAD_Y, 300, DROP)],
      [260, () => vx.to(PARKED, 880, BRAKE)],
      [1140, () => pitch.to(1.8, 150, EASE_OUT)],
      [1300, () => pitch.to(0, 360, SETTLE)],
      [1380, () => shutter.to(0, 300, SHUTTER_UP)],
      [1810, () => { px.to(93, 210, LINEAR); py.to(17.5, 210, HOP_RISE); }],
      [2020, () => { px.to(BAY_X, 160, LINEAR); py.to(FLOOR_Y, 160, HOP_FALL); }],
      [2180, () => { aboard = true; bob.to(1.5, 90, EASE_OUT); }],
      [2270, () => bob.to(0, 320, SETTLE)],
      [2420, () => shutter.to(1, 280, SHUTTER_DOWN)],
      [2760, () => pitch.to(-2, 160, EASE_OUT)],
      [2920, () => { vx.to(OFF_RIGHT, 760, LAUNCH); pitch.to(0.5, 340, SETTLE); }],
      [3260, () => pitch.to(0, 300, EASE_OUT)],
    ];
    const DURATION = 3700;

    const press = () => {
      if (busy) return; // blocks double clicks and any second order
      busy = true;
      reset();
      setPhase("running");

      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let animationDone = false;
      let result = null; // null = pending, true = success

      const finish = () => {
        setPhase("done");
        later(1000, () => opts.current.onSuccess?.());
      };

      if (still) {
        animationDone = true;
        setPhase("waiting");
      } else {
        SCORE.forEach(([at, beat]) => later(at, () => { beat(); kick(); }));
        later(DURATION, () => {
          animationDone = true;
          if (result) finish();
          else setPhase("waiting");
        });
      }

      const fail = () => {
        if (!alive) return;
        clear();
        reset();
        busy = false;
        setPhase("idle");
      };

      new Promise((resolve) => resolve(opts.current.onOrder?.())).then(
        (value) => {
          if (!alive) return;
          if (value === false) return fail();
          result = true;
          if (animationDone) finish();
        },
        fail,
      );
    };

    api.current = press;
    if (autoPlay) later(300, press);
    reset();

    return () => {
      alive = false;
      clear();
      cancelAnimationFrame(raf);
      api.current = null;
    };
  }, []);

  const busy = phase !== "idle";

  return (
    <div className={`dp-root ${className}`} data-phase={phase}>
      <style>{STYLES}</style>
      <button
        type="button"
        className="dp-cta"
        disabled={disabled && !busy}
        aria-disabled={busy || undefined}
        aria-busy={phase === "running" || phase === "waiting" || undefined}
        onClick={() => api.current?.()}
      >
        <span className="dp-scene" aria-hidden="true">
          <svg viewBox="0 0 332 62" preserveAspectRatio="xMidYMid meet" focusable="false">
            <defs>
              <clipPath id={id("body")} clipPathUnits="userSpaceOnUse">
                <path d={BODY} />
              </clipPath>
              <pattern id={id("slats")} width="4" height="3.4" patternUnits="userSpaceOnUse">
                <rect className="dp-slat" width="4" height="3.4" />
                <rect className="dp-slat-line" width="4" height="1.1" y="2.3" />
              </pattern>
              <clipPath id={id("cut")} clipPathUnits="userSpaceOnUse">
                <rect ref={cutRef} x="-20" y="-47.5" width="40" height="60" />
              </clipPath>
            </defs>

            <line className="dp-road" x1="-300" y1="47.5" x2="640" y2="47.5" />

            <g ref={vanRef} transform={`translate(${OFF_LEFT} 3.5)`}>
              <g ref={liftRef}>
                <g ref={pitchRef}>
                  <path className="dp-shell" d={BODY} />
                  <rect className="dp-stripe" x="4" y="26.5" width="113" height="4" clipPath={`url(#${id("body")})`} />
                  <rect className="dp-bay" x="30" y="8" width="32" height="24" rx="1.2" />
                  <rect ref={curtainRef} x="30" y="8" width="32" height="24" fill={`url(#${id("slats")})`} />
                  <path className="dp-glass" d="M82.5 14 L89.4 14 L89.4 21 L82.5 21 Z" />
                  <path className="dp-glass" d="M91 14 L96 14 L103.6 21 L91 21 Z" />
                  <line className="dp-seam" x1="80.8" y1="12.4" x2="80.8" y2="33" />
                  <text className="dp-mark" x="7.5" y="19.4">{vanText}</text>
                  <rect className="dp-lamp" x="113.6" y="23.8" width="3.4" height="3.6" rx="1.4" />
                </g>
              </g>

              <Wheel x={22} wheelRef={wheelARef} />
              <Wheel x={99} wheelRef={wheelBRef} />

              <g ref={parcelRef} transform={`translate(${ROAD_X - OFF_LEFT} ${PARCEL_START_Y})`}>
                <g clipPath={`url(#${id("cut")})`}>
                  <rect className="dp-parcel-box" x="-7.5" y="-7.5" width="15" height="15" rx="1.4" />
                  <path className="dp-parcel-tape" d="M-7.5 -1.4 L7.5 -1.4 M1.2 -7.5 L1.2 7.5" />
                </g>
              </g>
            </g>
          </svg>
        </span>

        <span className="dp-labels">
          <span className="dp-label dp-label--go">{label}</span>
          <span className="dp-label dp-label--wait">{waitingLabel}</span>
          <span className="dp-label dp-label--done">
            <svg className="dp-tick" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4.6 12.7 L9.6 17.6 L19.4 7.2" />
            </svg>
            {doneLabel}
          </span>
        </span>
      </button>
      <p className="dp-sr" role="status">
        {phase === "done" ? doneLabel : busy ? waitingLabel : ""}
      </p>
    </div>
  );
}
