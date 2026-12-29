import React, { useMemo } from "react";

/**
 * Renders the face bounding box aligned to an `object-fit: contain` media element.
 * `faceBox` is [left, top, width, height] in source media pixel coordinates.
 */
export function BoundingBoxOverlay({
  faceBox,
  sourceWidth,
  sourceHeight,
  containerWidth,
  containerHeight,
  label,
  color = "#2563eb",
}) {
  const rect = useMemo(() => {
    if (
      !faceBox ||
      !Array.isArray(faceBox) ||
      faceBox.length !== 4 ||
      !sourceWidth ||
      !sourceHeight ||
      !containerWidth ||
      !containerHeight
    ) {
      return null;
    }

    const [bx, by, bw, bh] = faceBox;
    const scale = Math.min(containerWidth / sourceWidth, containerHeight / sourceHeight);
    const renderedW = sourceWidth * scale;
    const renderedH = sourceHeight * scale;
    const offsetX = (containerWidth - renderedW) / 2;
    const offsetY = (containerHeight - renderedH) / 2;

    return {
      x: offsetX + bx * scale,
      y: offsetY + by * scale,
      w: bw * scale,
      h: bh * scale,
    };
  }, [faceBox, sourceWidth, sourceHeight, containerWidth, containerHeight]);

  if (!rect) return null;

  const badgeY = Math.max(8, rect.y - 28);

  return (
    <svg
      className="bbox-overlay"
      viewBox={`0 0 ${containerWidth} ${containerHeight}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <rect
        x={rect.x}
        y={rect.y}
        width={rect.w}
        height={rect.h}
        rx="10"
        fill="rgba(37, 99, 235, 0.08)"
        stroke={color}
        strokeWidth="2.8"
      />
      {label ? (
        <g>
          <rect
            x={rect.x}
            y={badgeY}
            width={Math.max(84, label.length * 8 + 18)}
            height="24"
            rx="12"
            fill={color}
          />
          <text
            x={rect.x + 10}
            y={badgeY + 16}
            fill="#ffffff"
            fontSize="12"
            fontWeight="700"
            fontFamily="Inter, system-ui, sans-serif"
          >
            {label}
          </text>
        </g>
      ) : null}
    </svg>
  );
}
