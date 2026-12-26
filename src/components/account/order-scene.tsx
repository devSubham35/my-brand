"use client";

import { Pause, Play } from "lucide-react";
import { useState } from "react";

const scenes = {
  confirmed: ["You’re on the list!", "#ffebc6"],
  processing: ["Prepping your crunch", "#ffdfc7"],
  packed: ["Packed and ready!", "#e9e0ff"],
  shipped: ["Snacks on the move", "#d8efff"],
  delivered: ["Enjoy the crunch!", "#def4cb"],
} as const;

function Parcel() {
  return (
    <g fill="#ff9736">
      <path d="M39 27h42v31H39z" />
      <path d="M39 27l7-9h28l7 9z" fill="#ffd58a" />
      <path d="M56 39V27l1-9h6l1 9v12l-4-3z" fill="#fff7dc" strokeWidth="1.6" />
      <path d="M46 51h8" />
    </g>
  );
}

function SceneArt({ status }: { status: string }) {
  switch (status) {
    case "shipped":
      return (
        <>
          <path className="snack-road" d="M-30 62H150" strokeDasharray="16 8" />
          <path d="M5 35h11M10 44h9" />
          <g className="snack-ride">
            <path fill="#ff9736" d="M25 53V18h48v35z" />
            <path fill="#fff6dc" d="M73 53V27h15l12 14v12z" />
            <path fill="#91daf4" d="M80 32h6l8 10H80z" strokeWidth="2" />
            <path fill="#fff6dc" d="M51 23 38 37h9l-2 10 14-15h-9z" strokeWidth="2" />
          </g>
          {[40, 86].map((x) => (
            <g key={x} className="snack-wheel">
              <circle cx={x} cy="53" r="8" fill="#34221a" />
              <path d={`M${x} 49v8m-4-4h8`} stroke="white" strokeWidth="2" />
            </g>
          ))}
        </>
      );
    case "processing":
      return (
        <>
          {[42, 59, 76].map((x, i) => (
            <path
              key={x}
              className="snack-steam"
              style={{ animationDelay: `-${i * 0.42}s` }}
              d={`M${x} 29c8-6-8-9 0-16`}
              fill="none"
            />
          ))}
          <g className="snack-lid">
            <path d="M31 32Q60 10 89 32Z" fill="#fff7dc" />
            <rect x="54" y="17" width="12" height="6" rx="3" fill="#ff9736" />
          </g>
          <path d="M34 39h-9m60 0h9" />
          <path d="M34 34h51l-4 18q-1 6-8 6H46q-7 0-8-6z" fill="#ff9736" />
          <path d="M45 43l1 6" stroke="white" />
        </>
      );
    case "packed":
      return (
        <g className="snack-pack">
          <Parcel />
        </g>
      );
    case "delivered":
      return (
        <>
          <path fill="#fff7dc" d="M32 58V31l25-20 25 20v27z" />
          <path d="M25 34 57 8l32 26" fill="none" strokeWidth="5" />
          <path fill="#95dfc2" d="M46 58V35h19v23z" />
          <g transform="translate(43 23) scale(.65)">
            <Parcel />
          </g>
        </>
      );
    default:
      return (
        <g transform="rotate(-9 60 36)">
          <rect x="39" y="13" width="42" height="46" rx="6" fill="#ff9736" />
          <rect x="44" y="19" width="32" height="35" rx="3" fill="#fff8e8" strokeWidth="2" />
          <rect x="51" y="9" width="18" height="12" rx="4" fill="#ffcc63" />
          <path className="snack-tick" d="m51 37 6 6 12-14" stroke="#087854" fill="none" strokeWidth="5" />
        </g>
      );
  }
}

export function OrderScene({ status, showPlaybackControl = true }: { status: string; showPlaybackControl?: boolean }) {
  const [paused, setPaused] = useState(false);
  if (!Object.hasOwn(scenes, status)) return null;
  const [caption, background] = scenes[status as keyof typeof scenes];
  return (
    <div className="order-scene" style={{ background }} data-paused={paused}>
      <svg
        viewBox="0 0 120 72"
        aria-hidden="true"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <ellipse cx="60" cy="60" rx="36" ry="4" stroke="none" fill="currentColor" opacity=".12" />
        <SceneArt status={status} />
        <path className="snack-spark" fill="white" strokeWidth="2" d="m20 15 2 6 6 2-6 2-2 6-2-6-6-2 6-2z" />
        <path className="snack-spark" fill="#ffcc46" strokeWidth="2" d="m98 8 3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />
      </svg>
      <p>{caption}</p>
      {showPlaybackControl && (
        <button
          type="button"
          aria-label={paused ? "Play order animation" : "Pause order animation"}
          onClick={() => setPaused(!paused)}
        >
          {paused ? <Play size={15} /> : <Pause size={15} />}
        </button>
      )}
    </div>
  );
}
