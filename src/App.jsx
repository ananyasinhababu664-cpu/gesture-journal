import { useState, useRef, useCallback, useEffect } from "react";

const INITIAL_PHOTOS = [
  { id: 1, x: 400, y: 300, url: "https://picsum.photos/seed/nature1/160/120", label: "mountains", date: "apr 2024" },
  { id: 2, x: 650, y: 180, url: "https://picsum.photos/seed/city2/160/120", label: "tokyo", date: "nov 2023" },
  { id: 3, x: 200, y: 420, url: "https://picsum.photos/seed/forest3/160/120", label: "golden hour", date: "mar 2024" },
  { id: 4, x: 700, y: 420, url: "https://picsum.photos/seed/ocean4/160/120", label: "sea", date: "jan 2024" },
  { id: 5, x: 350, y: 560, url: "https://picsum.photos/seed/travel5/160/120", label: "roads", date: "feb 2024" },
  { id: 6, x: 580, y: 540, url: "https://picsum.photos/seed/flower6/160/120", label: "bloom", date: "apr 2024" },
  { id: 7, x: 150, y: 220, url: "https://picsum.photos/seed/sky7/160/120", label: "clouds", date: "dec 2023" },
  { id: 8, x: 820, y: 300, url: "https://picsum.photos/seed/desert8/160/120", label: "dunes", date: "oct 2023" },
];

const INITIAL_CONNECTIONS = [
  [1, 2], [1, 3], [2, 4], [3, 5], [4, 6], [5, 6], [1, 7], [2, 8], [3, 7], [4, 8], [6, 8], [5, 3]
];

export default function GestureJournal() {
  const [photos, setPhotos] = useState(INITIAL_PHOTOS);
  const [connections, setConnections] = useState(INITIAL_CONNECTIONS);
  const [dragging, setDragging] = useState(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [connecting, setConnecting] = useState(null); // photo id being connected from
  const [selected, setSelected] = useState(null);
  const [mode, setMode] = useState("drag"); // drag | connect | delete
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [tooltip, setTooltip] = useState(null);
  const canvasRef = useRef(null);
  const fileRef = useRef(null);

  // Convert screen coords to canvas coords
  const toCanvas = useCallback((sx, sy) => ({
    x: (sx - pan.x) / zoom,
    y: (sy - pan.y) / zoom,
  }), [pan, zoom]);

  const handleMouseDown = useCallback((e) => {
    if (e.target === canvasRef.current || e.target.tagName === "svg") {
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  }, [pan]);

  const handleMouseMove = useCallback((e) => {
    if (isPanning) {
      setPan({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
    }
    if (dragging !== null) {
      const c = toCanvas(e.clientX, e.clientY);
      setPhotos(ps => ps.map(p => p.id === dragging ? { ...p, x: c.x - offset.x, y: c.y - offset.y } : p));
    }
  }, [isPanning, panStart, dragging, toCanvas, offset]);

  const handleMouseUp = useCallback(() => {
    setIsPanning(false);
    setDragging(null);
  }, []);

  const handleWheel = useCallback((e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    setZoom(z => Math.min(3, Math.max(0.3, z * factor)));
  }, []);

  const handlePhotoMouseDown = useCallback((e, id) => {
    e.stopPropagation();
    if (mode === "drag") {
      const c = toCanvas(e.clientX, e.clientY);
      const photo = photos.find(p => p.id === id);
      setDragging(id);
      setOffset({ x: c.x - photo.x, y: c.y - photo.y });
    } else if (mode === "connect") {
      if (connecting === null) {
        setConnecting(id);
      } else if (connecting !== id) {
        const exists = connections.some(([a, b]) => (a === connecting && b === id) || (a === id && b === connecting));
        if (!exists) setConnections(cs => [...cs, [connecting, id]]);
        setConnecting(null);
      } else {
        setConnecting(null);
      }
    } else if (mode === "delete") {
      setPhotos(ps => ps.filter(p => p.id !== id));
      setConnections(cs => cs.filter(([a, b]) => a !== id && b !== id));
    }
  }, [mode, connecting, connections, photos, toCanvas]);

  const handleAddPhoto = useCallback((e) => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const newId = Date.now();
    setPhotos(ps => [...ps, {
      id: newId,
      x: (400 - pan.x) / zoom + Math.random() * 100,
      y: (300 - pan.y) / zoom + Math.random() * 100,
      url,
      label: file.name.replace(/\.[^.]+$/, ""),
      date: new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" }).toLowerCase(),
    }]);
  }, [pan, zoom]);

  const modeColors = { drag: "#7ee8a2", connect: "#f6d365", delete: "#ff6b6b" };

  return (
    <div
      style={{
        width: "100vw", height: "100vh", overflow: "hidden",
        background: "#e8e4dc",
        fontFamily: "'Georgia', serif",
        position: "relative",
        cursor: isPanning ? "grabbing" : mode === "connect" ? "crosshair" : mode === "delete" ? "not-allowed" : "grab",
      }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onWheel={handleWheel}
      ref={canvasRef}
    >
      {/* Grain overlay */}
      <div style={{
        position: "absolute", inset: 0, pointerEvents: "none", zIndex: 10,
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.04'/%3E%3C/svg%3E")`,
        opacity: 0.4,
      }} />

      {/* Toolbar */}
      <div style={{
        position: "fixed", top: 20, left: "50%", transform: "translateX(-50%)",
        zIndex: 100, display: "flex", gap: 8, alignItems: "center",
        background: "rgba(30,28,26,0.92)", borderRadius: 40,
        padding: "8px 16px", boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
        border: "1px solid rgba(255,255,255,0.08)",
      }}>
        <span style={{ color: "#c9b99a", fontSize: 13, letterSpacing: 2, textTransform: "uppercase", marginRight: 8, fontFamily: "monospace" }}>journal</span>
        {[
          { m: "drag", icon: "✦", label: "Move" },
          { m: "connect", icon: "⌁", label: "Connect" },
          { m: "delete", icon: "✕", label: "Delete" },
        ].map(({ m, icon, label }) => (
          <button key={m} onClick={() => { setMode(m); setConnecting(null); }}
            title={label}
            style={{
              background: mode === m ? modeColors[m] : "rgba(255,255,255,0.07)",
              color: mode === m ? "#1e1c1a" : "#aaa",
              border: "none", borderRadius: 20, padding: "6px 14px",
              fontSize: 15, cursor: "pointer", fontWeight: mode === m ? 700 : 400,
              transition: "all 0.2s", letterSpacing: 1,
            }}>{icon} {label}</button>
        ))}
        <div style={{ width: 1, height: 20, background: "rgba(255,255,255,0.1)", margin: "0 4px" }} />
        <button onClick={() => fileRef.current.click()} title="Add Photo"
          style={{ background: "rgba(255,255,255,0.07)", color: "#c9b99a", border: "none", borderRadius: 20, padding: "6px 14px", fontSize: 13, cursor: "pointer", letterSpacing: 1 }}>
          + Add
        </button>
        <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleAddPhoto} />
        <div style={{ width: 1, height: 20, background: "rgba(255,255,255,0.1)", margin: "0 4px" }} />
        <span style={{ color: "#666", fontSize: 12, fontFamily: "monospace" }}>{Math.round(zoom * 100)}%</span>
        <button onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}
          style={{ background: "transparent", color: "#666", border: "none", cursor: "pointer", fontSize: 12, padding: "4px 8px" }}>reset</button>
      </div>

      {/* Connect mode hint */}
      {mode === "connect" && (
        <div style={{
          position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)",
          background: "rgba(246,211,101,0.15)", border: "1px solid #f6d365",
          color: "#f6d365", borderRadius: 20, padding: "8px 20px", fontSize: 13,
          fontFamily: "monospace", letterSpacing: 1, zIndex: 100,
        }}>
          {connecting ? `click another photo to connect` : `click a photo to start a connection`}
        </div>
      )}

      {/* SVG canvas */}
      <svg
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
      >
        <g transform={`translate(${pan.x},${pan.y}) scale(${zoom})`}>
          {/* Connections */}
          {connections.map(([aid, bid], i) => {
            const a = photos.find(p => p.id === aid);
            const b = photos.find(p => p.id === bid);
            if (!a || !b) return null;
            const ax = a.x + 80, ay = a.y + 60;
            const bx = b.x + 80, by = b.y + 60;
            return (
              <line key={i}
                x1={ax} y1={ay} x2={bx} y2={by}
                stroke="rgba(60,50,40,0.18)" strokeWidth={1 / zoom}
                strokeDasharray={`${4 / zoom},${3 / zoom}`}
              />
            );
          })}
          {/* Active connection line follows... shown via state only */}
        </g>
      </svg>

      {/* Photos */}
      <div style={{
        position: "absolute", inset: 0,
        transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})`,
        transformOrigin: "0 0",
      }}>
        {photos.map(photo => (
          <div
            key={photo.id}
            onMouseDown={(e) => handlePhotoMouseDown(e, photo.id)}
            style={{
              position: "absolute",
              left: photo.x,
              top: photo.y,
              width: 160,
              cursor: mode === "drag" ? "grab" : mode === "connect" ? "crosshair" : "not-allowed",
              userSelect: "none",
              transform: connecting === photo.id ? "scale(1.08)" : "scale(1)",
              transition: "transform 0.15s",
              zIndex: dragging === photo.id ? 50 : 1,
            }}
          >
            {/* Photo frame */}
            <div style={{
              background: "#fff",
              padding: "6px 6px 28px 6px",
              boxShadow: dragging === photo.id
                ? "0 20px 60px rgba(0,0,0,0.35)"
                : "0 4px 16px rgba(0,0,0,0.18), 0 1px 3px rgba(0,0,0,0.1)",
              transform: `rotate(${((photo.id * 7) % 9) - 4}deg)`,
              transition: "box-shadow 0.2s",
              border: connecting === photo.id ? "2px solid #f6d365" : "2px solid transparent",
            }}>
              <img
                src={photo.url}
                alt={photo.label}
                draggable={false}
                style={{ width: "100%", height: 120, objectFit: "cover", display: "block" }}
              />
              <div style={{
                position: "absolute", bottom: 5, left: 6, right: 6,
                display: "flex", justifyContent: "space-between", alignItems: "flex-end",
              }}>
                <span style={{ fontSize: 11, color: "#555", fontFamily: "monospace", letterSpacing: 0.5 }}>{photo.label}</span>
                <span style={{ fontSize: 10, color: "#aaa", fontFamily: "monospace" }}>{photo.date}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Corner watermark */}
      <div style={{
        position: "fixed", bottom: 20, right: 24, zIndex: 100,
        color: "rgba(100,85,70,0.3)", fontSize: 11, fontFamily: "monospace", letterSpacing: 2,
        textTransform: "uppercase",
      }}>
        scroll to zoom · drag to pan
      </div>
    </div>
  );
}