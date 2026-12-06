"use client";

import { useRef, useState } from "react";
import {
  Maximize2,
  RotateCcw,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export interface InspectedImage {
  src: string;
  title: string;
  subtitle?: string;
}

interface ImageInspectorDialogProps {
  image: InspectedImage | null;
  onClose: () => void;
}

const MIN_SCALE = 0.5;
const MAX_SCALE = 4;
const SCALE_STEP = 0.25;

function clampScale(value: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, Number(value.toFixed(2))));
}

export function ImageInspectorDialog({
  image,
  onClose,
}: ImageInspectorDialogProps) {
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    originX: number;
    originY: number;
  } | null>(null);

  function resetTransform() {
    setScale(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
    setIsDragging(false);
    dragStartRef.current = null;
  }

  function handleOpenChange(open: boolean) {
    if (!open) {
      resetTransform();
      onClose();
    }
  }

  function zoomIn() {
    setScale((prev) => clampScale(prev + SCALE_STEP));
  }

  function zoomOut() {
    setScale((prev) => clampScale(prev - SCALE_STEP));
  }

  function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
    e.preventDefault();
    const delta = e.deltaY < 0 ? SCALE_STEP : -SCALE_STEP;
    setScale((prev) => clampScale(prev + delta));
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const start = dragStartRef.current;
    if (!start) return;
    setOffset({
      x: start.originX + (e.clientX - start.pointerX),
      y: start.originY + (e.clientY - start.pointerY),
    });
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragStartRef.current = null;
    setIsDragging(false);
  }

  function handleDoubleClick() {
    if (scale > 1.05 || offset.x !== 0 || offset.y !== 0) {
      resetTransform();
    } else {
      setScale(2);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      zoomIn();
    } else if (e.key === "-") {
      e.preventDefault();
      zoomOut();
    } else if (e.key === "0") {
      e.preventDefault();
      resetTransform();
    }
  }

  return (
    <Dialog open={Boolean(image)} onOpenChange={handleOpenChange}>
      <DialogPopup
        onKeyDown={handleKeyDown}
        className="flex h-[88vh] w-[95vw] max-w-5xl flex-col overflow-hidden rounded-2xl border border-border bg-card p-0 shadow-2xl"
      >
        {/* Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <DialogTitle className="truncate font-heading text-base font-bold text-foreground">
              {image?.title || "Image Inspector"}
            </DialogTitle>
            {image?.subtitle && (
              <DialogDescription className="truncate font-sans text-xs text-muted-foreground">
                {image.subtitle}
              </DialogDescription>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-1 rounded-xl border border-border bg-muted/40 p-1">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={zoomOut}
                disabled={scale <= MIN_SCALE}
                aria-label="Zoom out"
                title="Zoom out (-)"
                className="size-7 rounded-lg"
              >
                <ZoomOut className="size-3.5" />
              </Button>
              <span className="min-w-[46px] text-center font-mono text-xs font-semibold text-foreground">
                {Math.round(scale * 100)}%
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={zoomIn}
                disabled={scale >= MAX_SCALE}
                aria-label="Zoom in"
                title="Zoom in (+)"
                className="size-7 rounded-lg"
              >
                <ZoomIn className="size-3.5" />
              </Button>
            </div>

            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() => setRotation((prev) => (prev + 90) % 360)}
              aria-label="Rotate 90 degrees"
              title="Rotate 90°"
              className="size-8 rounded-xl"
            >
              <RotateCw className="size-3.5" />
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetTransform}
              title="Reset zoom and position (0)"
              className="h-8 gap-1.5 rounded-xl px-2.5 font-sans text-xs font-medium"
            >
              <RotateCcw className="size-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </Button>

            <DialogClose
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Close image inspector"
                  className="ml-1 size-8 rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="size-4" />
                </Button>
              }
            />
          </div>
        </div>

        {/* Interactive Drag & Zoom Stage */}
        <div
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onDoubleClick={handleDoubleClick}
          className={`relative flex flex-1 select-none items-center justify-center overflow-hidden bg-[#0D1B2E] touch-none ${
            isDragging ? "cursor-grabbing" : "cursor-grab"
          }`}
        >
          {image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image.src}
              alt={image.title}
              draggable={false}
              style={{
                transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale}) rotate(${rotation}deg)`,
                transition: isDragging ? "none" : "transform 120ms ease-out",
              }}
              className="max-h-[74vh] max-w-[88vw] object-contain shadow-2xl"
            />
          )}
        </div>

        {/* Bottom Hint Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-4 py-2.5 font-sans text-[11px] text-muted-foreground sm:px-6">
          <span className="inline-flex items-center gap-1.5">
            <Maximize2 className="size-3 text-primary" />
            Drag to move around · Scroll or use +/- to zoom · Double-click to toggle 2x zoom
          </span>
          <span>Press Esc or X to close</span>
        </div>
      </DialogPopup>
    </Dialog>
  );
}
