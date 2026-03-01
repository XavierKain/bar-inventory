import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
  Sequence,
} from "remotion";

/* ─── Colors ─── */
const BG_DARK = "#0f172a";
const BG_BLUE = "#1e293b";
const ACCENT = "#f59e0b";
const GREEN = "#22c55e";
const WHITE = "#f8fafc";
const RED = "#ef4444";
const MUTED = "#94a3b8";

/* ─── Scene 1: Paper chaos (0-8s = frames 0-239) ─── */
const Scene1: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleY = interpolate(frame, [0, 30], [80, 0], {
    extrapolateRight: "clamp",
  });
  const titleOpacity = interpolate(frame, [0, 20], [0, 1], {
    extrapolateRight: "clamp",
  });

  const papers = [
    { x: 120, y: 500, rot: -12, delay: 20, color: "#fef3c7" },
    { x: 450, y: 580, rot: 8, delay: 35, color: "#e2e8f0" },
    { x: 280, y: 700, rot: -5, delay: 50, color: "#fef3c7" },
    { x: 550, y: 450, rot: 15, delay: 65, color: "#e2e8f0" },
    { x: 180, y: 850, rot: -18, delay: 80, color: "#fef3c7" },
    { x: 400, y: 380, rot: 10, delay: 40, color: "#dbeafe" },
  ];

  const excelRow = (y: number, delay: number) => {
    const opacity = interpolate(frame, [delay, delay + 15], [0, 0.7], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    return (
      <div
        key={y}
        style={{
          position: "absolute",
          top: y,
          left: 140,
          width: 620,
          height: 36,
          display: "flex",
          opacity,
        }}
      >
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            style={{
              flex: i === 0 ? 2 : 1,
              border: "1px solid #64748b",
              backgroundColor: i === 0 ? "#1e3a5f" : "#0f2744",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 18,
              color: MUTED,
              fontFamily: "monospace",
            }}
          >
            {i === 0
              ? ["Vodka", "Rum", "Gin", "Whiskey"][y % 4]
              : "##.##"}
          </div>
        ))}
      </div>
    );
  };

  const stressShake =
    frame > 140
      ? Math.sin(frame * 0.8) * interpolate(frame, [140, 220], [0, 6], { extrapolateRight: "clamp" })
      : 0;

  const subtitleOpacity = interpolate(frame, [100, 130], [0, 1], {
    extrapolateRight: "clamp",
  });

  const crossOpacity = interpolate(frame, [180, 210], [0, 1], {
    extrapolateRight: "clamp",
  });
  const crossScale = spring({ frame: frame - 180, fps, config: { damping: 8 } });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: BG_DARK,
        transform: `translateX(${stressShake}px)`,
      }}
    >
      {/* Title */}
      <div
        style={{
          position: "absolute",
          top: 120,
          width: "100%",
          textAlign: "center",
          transform: `translateY(${titleY}px)`,
          opacity: titleOpacity,
        }}
      >
        <div
          style={{
            fontSize: 64,
            fontWeight: 800,
            color: WHITE,
            fontFamily: "sans-serif",
          }}
        >
          Still counting bottles
        </div>
        <div
          style={{
            fontSize: 64,
            fontWeight: 800,
            color: ACCENT,
            fontFamily: "sans-serif",
          }}
        >
          by hand?
        </div>
      </div>

      {/* Falling paper sheets */}
      {papers.map((p, i) => {
        const fallY = interpolate(frame, [p.delay, p.delay + 40], [-200, p.y], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const opacity = interpolate(frame, [p.delay, p.delay + 20], [0, 0.85], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: p.x,
              top: fallY,
              width: 180,
              height: 240,
              backgroundColor: p.color,
              borderRadius: 4,
              transform: `rotate(${p.rot + Math.sin(frame * 0.05 + i) * 3}deg)`,
              opacity,
              boxShadow: "0 4px 24px rgba(0,0,0,0.3)",
            }}
          >
            {/* Fake lines on paper */}
            {[30, 55, 80, 105, 130, 155, 180].map((ly) => (
              <div
                key={ly}
                style={{
                  position: "absolute",
                  top: ly,
                  left: 20,
                  width: 140,
                  height: 2,
                  backgroundColor: "#cbd5e1",
                  borderRadius: 1,
                }}
              />
            ))}
          </div>
        );
      })}

      {/* Excel-style rows */}
      {[400, 440, 480, 520].map((y, i) => excelRow(y, 90 + i * 10))}

      {/* Subtitle */}
      <div
        style={{
          position: "absolute",
          bottom: 280,
          width: "100%",
          textAlign: "center",
          opacity: subtitleOpacity,
          fontSize: 42,
          color: RED,
          fontWeight: 700,
          fontFamily: "sans-serif",
        }}
      >
        2+ hours every week wasted
      </div>

      {/* Red X overlay */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: `translate(-50%, -50%) scale(${crossScale})`,
          opacity: crossOpacity,
          fontSize: 300,
          color: RED,
          fontWeight: 900,
          lineHeight: 1,
          fontFamily: "sans-serif",
        }}
      >
        ✕
      </div>
    </AbsoluteFill>
  );
};

/* ─── Scene 2: App counting bottles (8-18s = frames 240-539) ─── */
const Scene2: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const phoneScale = spring({ frame, fps, config: { damping: 12 } });

  const categories = [
    { label: "Spirits", target: 47, color: ACCENT, delay: 30 },
    { label: "Wines", target: 32, color: "#a855f7", delay: 60 },
    { label: "Beers", target: 85, color: GREEN, delay: 90 },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: BG_DARK }}>
      {/* Header */}
      <div
        style={{
          position: "absolute",
          top: 100,
          width: "100%",
          textAlign: "center",
          fontSize: 52,
          fontWeight: 800,
          color: WHITE,
          fontFamily: "sans-serif",
        }}
      >
        Tap. Count. Done.
      </div>

      {/* Phone frame */}
      <div
        style={{
          position: "absolute",
          top: 260,
          left: "50%",
          transform: `translateX(-50%) scale(${phoneScale})`,
          width: 520,
          height: 920,
          borderRadius: 40,
          border: `4px solid ${MUTED}`,
          backgroundColor: BG_BLUE,
          overflow: "hidden",
        }}
      >
        {/* Status bar */}
        <div
          style={{
            height: 60,
            backgroundColor: "#0f172a",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 20,
            color: MUTED,
            fontFamily: "monospace",
          }}
        >
          Bar Inventory
        </div>

        {/* Category cards */}
        {categories.map((cat, i) => {
          const cardSpring = spring({
            frame: frame - cat.delay,
            fps,
            config: { damping: 10 },
          });
          const slideX = interpolate(cardSpring, [0, 1], [300, 0]);

          const countProgress = interpolate(
            frame,
            [cat.delay + 20, cat.delay + 80],
            [0, cat.target],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          );

          const barWidth = interpolate(
            frame,
            [cat.delay + 20, cat.delay + 80],
            [0, 100],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          );

          return (
            <div
              key={cat.label}
              style={{
                margin: "24px 30px",
                padding: "28px 32px",
                borderRadius: 20,
                backgroundColor: "#1a2744",
                transform: `translateX(${slideX}px)`,
                opacity: cardSpring,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 16,
                }}
              >
                <span
                  style={{
                    fontSize: 32,
                    fontWeight: 700,
                    color: WHITE,
                    fontFamily: "sans-serif",
                  }}
                >
                  {cat.label}
                </span>
                <span
                  style={{
                    fontSize: 48,
                    fontWeight: 800,
                    color: cat.color,
                    fontFamily: "monospace",
                  }}
                >
                  {Math.round(countProgress)}
                </span>
              </div>
              {/* Progress bar */}
              <div
                style={{
                  width: "100%",
                  height: 12,
                  borderRadius: 6,
                  backgroundColor: "#0f172a",
                }}
              >
                <div
                  style={{
                    width: `${barWidth}%`,
                    height: "100%",
                    borderRadius: 6,
                    backgroundColor: cat.color,
                  }}
                />
              </div>
            </div>
          );
        })}

        {/* Total */}
        {(() => {
          const totalOpacity = interpolate(frame, [160, 190], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          const totalCount = interpolate(frame, [160, 220], [0, 164], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          return (
            <div
              style={{
                margin: "40px 30px 0",
                textAlign: "center",
                opacity: totalOpacity,
              }}
            >
              <div
                style={{
                  fontSize: 26,
                  color: MUTED,
                  fontFamily: "sans-serif",
                  marginBottom: 8,
                }}
              >
                Total Items
              </div>
              <div
                style={{
                  fontSize: 72,
                  fontWeight: 900,
                  color: GREEN,
                  fontFamily: "monospace",
                }}
              >
                {Math.round(totalCount)}
              </div>
            </div>
          );
        })()}
      </div>
    </AbsoluteFill>
  );
};

/* ─── Scene 3: CSV export + time saved (18-27s = frames 540-809) ─── */
const Scene3: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const csvScale = spring({ frame, fps, config: { damping: 12 } });

  const csvRows = [
    ["Item", "Qty", "Category", "Price"],
    ["Absolut Vodka", "12", "Spirits", "$24.99"],
    ["Merlot Reserve", "8", "Wines", "$18.50"],
    ["IPA Craft", "24", "Beers", "$9.99"],
    ["Tanqueray Gin", "6", "Spirits", "$28.00"],
    ["Chardonnay", "10", "Wines", "$15.75"],
  ];

  const badgeSpring = spring({
    frame: frame - 100,
    fps,
    config: { damping: 8, stiffness: 80 },
  });
  const badgeScale = interpolate(badgeSpring, [0, 1], [0, 1]);

  const checkmarks = [
    { text: "Export to CSV", delay: 40 },
    { text: "Share with team", delay: 70 },
    { text: "Track over time", delay: 100 },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: BG_DARK }}>
      {/* CSV Table */}
      <div
        style={{
          position: "absolute",
          top: 120,
          left: "50%",
          transform: `translateX(-50%) scale(${csvScale})`,
          width: 780,
          borderRadius: 16,
          overflow: "hidden",
          border: `2px solid ${ACCENT}`,
        }}
      >
        {csvRows.map((row, ri) => {
          const rowOpacity = interpolate(
            frame,
            [10 + ri * 12, 25 + ri * 12],
            [0, 1],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          );
          return (
            <div
              key={ri}
              style={{
                display: "flex",
                opacity: rowOpacity,
                backgroundColor: ri === 0 ? "#1e3a5f" : ri % 2 === 0 ? BG_BLUE : "#162032",
              }}
            >
              {row.map((cell, ci) => (
                <div
                  key={ci}
                  style={{
                    flex: ci === 0 ? 2 : 1,
                    padding: "16px 14px",
                    fontSize: ri === 0 ? 22 : 20,
                    fontWeight: ri === 0 ? 700 : 400,
                    color: ri === 0 ? ACCENT : WHITE,
                    fontFamily: "monospace",
                    borderRight: ci < 3 ? "1px solid #334155" : "none",
                  }}
                >
                  {cell}
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {/* Checkmarks */}
      {checkmarks.map((item, i) => {
        const checkSpring = spring({
          frame: frame - item.delay,
          fps,
          config: { damping: 10 },
        });
        return (
          <div
            key={item.text}
            style={{
              position: "absolute",
              top: 680 + i * 72,
              left: 120,
              display: "flex",
              alignItems: "center",
              gap: 20,
              opacity: checkSpring,
              transform: `translateX(${interpolate(checkSpring, [0, 1], [60, 0])}px)`,
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: GREEN,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 24,
                color: BG_DARK,
                fontWeight: 900,
              }}
            >
              ✓
            </div>
            <span
              style={{
                fontSize: 36,
                color: WHITE,
                fontWeight: 600,
                fontFamily: "sans-serif",
              }}
            >
              {item.text}
            </span>
          </div>
        );
      })}

      {/* Time saved badge */}
      <div
        style={{
          position: "absolute",
          bottom: 200,
          left: "50%",
          transform: `translateX(-50%) scale(${badgeScale})`,
          backgroundColor: GREEN,
          borderRadius: 24,
          padding: "32px 56px",
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontSize: 32,
            fontWeight: 700,
            color: BG_DARK,
            fontFamily: "sans-serif",
          }}
        >
          Time saved
        </div>
        <div
          style={{
            fontSize: 52,
            fontWeight: 900,
            color: BG_DARK,
            fontFamily: "sans-serif",
            marginTop: 8,
          }}
        >
          20 min instead of 2 hours
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ─── Scene 4: Logo + CTA (27-30s = frames 810-899) ─── */
const Scene4: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoSpring = spring({ frame, fps, config: { damping: 8, stiffness: 60 } });
  const logoScale = interpolate(logoSpring, [0, 1], [0.5, 1]);
  const logoOpacity = interpolate(logoSpring, [0, 1], [0, 1]);

  const priceSpring = spring({
    frame: frame - 25,
    fps,
    config: { damping: 10 },
  });

  const taglineOpacity = interpolate(frame, [40, 60], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const pulse = Math.sin(frame * 0.15) * 4;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: BG_DARK,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
      }}
    >
      {/* Logo mark */}
      <div
        style={{
          transform: `scale(${logoScale})`,
          opacity: logoOpacity,
          marginBottom: 40,
        }}
      >
        <div
          style={{
            width: 160,
            height: 160,
            borderRadius: 32,
            backgroundColor: ACCENT,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto",
          }}
        >
          <div
            style={{
              fontSize: 80,
              fontWeight: 900,
              color: BG_DARK,
              fontFamily: "sans-serif",
            }}
          >
            BI
          </div>
        </div>
      </div>

      {/* App name */}
      <div
        style={{
          fontSize: 72,
          fontWeight: 900,
          color: WHITE,
          fontFamily: "sans-serif",
          opacity: logoOpacity,
          textAlign: "center",
        }}
      >
        Bar Inventory
      </div>

      {/* Price badge */}
      <div
        style={{
          marginTop: 48,
          transform: `scale(${interpolate(priceSpring, [0, 1], [0, 1])}) translateY(${pulse}px)`,
          opacity: priceSpring,
          backgroundColor: ACCENT,
          borderRadius: 20,
          padding: "24px 60px",
        }}
      >
        <div
          style={{
            fontSize: 48,
            fontWeight: 900,
            color: BG_DARK,
            fontFamily: "sans-serif",
            textAlign: "center",
          }}
        >
          $25 one-time
        </div>
      </div>

      {/* No subscription tagline */}
      <div
        style={{
          marginTop: 32,
          opacity: taglineOpacity,
          fontSize: 38,
          color: GREEN,
          fontWeight: 700,
          fontFamily: "sans-serif",
          textAlign: "center",
        }}
      >
        No subscription. Ever.
      </div>
    </AbsoluteFill>
  );
};

/* ─── Main composition ─── */
export const BarInventoryVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: BG_DARK }}>
      {/* Scene 1: 0-8s (frames 0-239) */}
      <Sequence from={0} durationInFrames={240}>
        <Scene1 />
      </Sequence>

      {/* Scene 2: 8-18s (frames 240-539) */}
      <Sequence from={240} durationInFrames={300}>
        <Scene2 />
      </Sequence>

      {/* Scene 3: 18-27s (frames 540-809) */}
      <Sequence from={540} durationInFrames={270}>
        <Scene3 />
      </Sequence>

      {/* Scene 4: 27-30s (frames 810-899) */}
      <Sequence from={810} durationInFrames={90}>
        <Scene4 />
      </Sequence>
    </AbsoluteFill>
  );
};
