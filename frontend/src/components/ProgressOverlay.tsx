/** A percentage readout over a photo mid-upload or mid-render — dims the image, not a spinner. */
export function ProgressOverlay({ percent, label }: { percent: number; label: string }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-parchment/85">
      <p className="font-display text-[40px] italic leading-none text-oxblood">{percent}%</p>
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft">{label}</p>
      <div className="mt-1 h-1 w-24 overflow-hidden border border-ink">
        <div
          className="h-full bg-oxblood transition-[width] duration-200 ease-out"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}
