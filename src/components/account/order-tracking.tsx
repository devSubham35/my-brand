import "@fontsource/anton/latin-400.css";

import { OrderProgress, type StageAction } from "./order-progress";
import { OrderScene } from "./order-scene";
import { OrderStatus } from "./order-status";

type TrackingProps = {
  status: string;
  paymentStatus: string;
  stageAction?: StageAction;
  preview?: string;
  showPlaybackControl?: boolean;
};

export function OrderTracking({ status, paymentStatus, stageAction, preview, showPlaybackControl }: TrackingProps) {
  const scene = preview || status;
  return (
    <section className="rounded-2xl border border-primary/10 bg-card py-1" aria-label="Order tracking">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/10 px-4 py-3 text-sm font-bold">
        <h2>Order tracking</h2>
        <span className="flex items-center gap-2">
          Payment <OrderStatus value={paymentStatus} />
        </span>
      </div>
      <OrderProgress status={status} stageAction={stageAction} />
      {preview && (
        <p role="status" className="mb-2 text-center text-xs font-medium text-muted-foreground">
          Preview · {preview} · Unsaved
        </p>
      )}
      <OrderScene key={scene} status={scene} showPlaybackControl={showPlaybackControl} />
    </section>
  );
}
