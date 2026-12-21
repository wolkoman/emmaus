export function Watermark() {
  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 9999,
        pointerEvents: "none",
        display: "grid",
        placeItems: "center",
        printColorAdjust: "exact",
        WebkitPrintColorAdjust: "exact",
      }}
    >
      <span
        style={{
          transform: "rotate(-32deg)",
          fontSize: "20mm",
          fontWeight: 700,
          color: "rgba(151,35,35,.28)",
          whiteSpace: "nowrap",
        }}
      >
        NICHT FREIGEGEBEN
      </span>
    </div>
  );
}
