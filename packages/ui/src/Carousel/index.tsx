import * as React from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import type { MotionValue, PanInfo } from "motion/react";
import { cn } from "../utils";
import styles from "./Carousel.module.css";

const snapTransition = { type: "spring", stiffness: 320, damping: 36, velocity: 0 } as const;
const swipeDistance = 0.22;
const swipeVelocity = 500;
const minimumFlickDistance = 12;
const adjacentDimming = 0.55;

interface CarouselProps {
  children: React.ReactNode;
  render: (api: CarouselAPI) => React.ReactNode;
  renderInactiveSlide?: (index: number) => React.ReactNode;
  controlsPlacement?: "overlay" | "below";
  initialPage?: number;
  onPageChange?: (page: number) => void;
  /** Pointer shortcut for an action that is also available through a focusable control. */
  onSlideTap?: () => void;
  loop?: boolean;
  draggable?: boolean;
}

export interface CarouselAPI {
  page: number;
  direction: number;
  totalPages: number;
  goTo: (page: number) => void;
  goNext: () => void;
  goPrev: () => void;
}

interface Selection {
  page: number;
  slot: number;
  direction: number;
  outgoingPage?: number;
}

function CarouselSlide({ children, isActive, slot, position }: {
  children: React.ReactNode;
  isActive: boolean;
  slot: number;
  position: MotionValue<number>;
}) {
  const brightness = useTransform(position, value => {
    const distance = Math.min(Math.abs(value - slot), 1);
    return `brightness(${1 - distance * adjacentDimming})`;
  });

  return (
    <motion.div
      className={styles.slide}
      style={{ left: `${slot * 100}%`, filter: brightness }}
      aria-hidden={isActive ? undefined : true}
      inert={!isActive}
    >
      {children}
    </motion.div>
  );
}

export function Carousel({
  children,
  render,
  renderInactiveSlide,
  controlsPlacement = "overlay",
  initialPage = 0,
  onPageChange,
  onSlideTap,
  loop = false,
  draggable = true,
}: CarouselProps) {
  const items = React.Children.toArray(children);
  const totalPages = items.length;
  const canLoop = loop && totalPages > 1;
  const getPageIndex = (value: number) => canLoop
    ? ((value % totalPages) + totalPages) % totalPages
    : Math.max(0, Math.min(value, totalPages - 1));

  const [selection, setSelection] = React.useState<Selection>(() => ({
    page: getPageIndex(initialPage),
    slot: 0,
    direction: 0,
  }));
  const { slot, direction, outgoingPage } = selection;
  const page = getPageIndex(selection.page);
  const currentPage = canLoop ? selection.page : page;
  const canGoPrev = canLoop || page > 0;
  const canGoNext = canLoop || page < totalPages - 1;
  const canDrag = draggable && totalPages > 1;

  const viewportRef = React.useRef<HTMLDivElement>(null);
  const pan = React.useRef<{ width: number; slot: number } | null>(null);
  const didPan = React.useRef(false);
  const [isPanning, setIsPanning] = React.useState(false);
  const reduceMotion = useReducedMotion();
  const position = useMotionValue(0);
  const trackX = useTransform(position, value => `${-value * 100}%`);

  React.useLayoutEffect(() => {
    if (reduceMotion) {
      position.jump(slot);
      return;
    }
    if (position.get() === slot) return;

    const animation = animate(position, slot, {
      ...snapTransition,
      onComplete: () => setSelection(current => current.slot !== slot || current.outgoingPage === undefined
        ? current
        : { ...current, outgoingPage: undefined }),
    });
    return () => animation.stop();
  }, [position, reduceMotion, slot]);

  React.useEffect(() => () => position.stop(), [position]);

  const selectPage = (requestedPage: number, fromPan = false) => {
    const nextPage = canLoop ? requestedPage : getPageIndex(requestedPage);
    if (getPageIndex(nextPage) === page) return;

    const nextDirection = Math.sign(nextPage - currentPage);
    if (!fromPan) position.jump(slot);
    setIsPanning(false);
    setSelection({
      page: nextPage,
      slot: slot + nextDirection,
      direction: nextDirection,
      // A pagination dot can skip slides. Animate straight to its destination.
      outgoingPage: Math.abs(nextPage - currentPage) > 1 ? page : undefined,
    });
    onPageChange?.(getPageIndex(nextPage));
  };

  const api: CarouselAPI = {
    page,
    direction,
    totalPages,
    goTo: selectPage,
    goNext: () => selectPage(currentPage + 1),
    goPrev: () => selectPage(currentPage - 1),
  };

  const startPan = (_event: PointerEvent, { offset }: PanInfo) => {
    didPan.current = true;
    if (Math.abs(offset.x) <= Math.abs(offset.y)) return;

    const width = viewportRef.current?.clientWidth;
    if (!width) return;

    pan.current = { width, slot };
    position.jump(slot);
    setSelection(current => current.outgoingPage === undefined
      ? current
      : { ...current, outgoingPage: undefined });
    setIsPanning(true);
  };

  const updatePan = (_event: PointerEvent, { offset }: PanInfo) => {
    const currentPan = pan.current;
    if (!currentPan || currentPan.slot !== slot) return;

    const progress = -offset.x / currentPan.width;
    const firstSlot = canGoPrev ? -1 : 0;
    const lastSlot = canGoNext ? 1 : 0;
    position.set(slot + Math.max(firstSlot, Math.min(progress, lastSlot)));
  };

  const endPan = (event: PointerEvent, info: PanInfo) => {
    const currentPan = pan.current;
    if (!currentPan || currentPan.slot !== slot) return;

    const wasCancelled = event.type === "pointercancel";
    if (!wasCancelled) updatePan(event, info);
    pan.current = null;
    setIsPanning(false);

    const { offset, velocity } = info;
    const distance = Math.abs(offset.x);
    const isFlick = distance >= minimumFlickDistance && Math.abs(velocity.x) >= swipeVelocity
      && Math.sign(velocity.x) === Math.sign(offset.x);
    if (!wasCancelled && (distance >= currentPan.width * swipeDistance || isFlick)) {
      if (offset.x < 0 && canGoNext) {
        selectPage(currentPage + 1, true);
        return;
      }
      if (offset.x > 0 && canGoPrev) {
        selectPage(currentPage - 1, true);
        return;
      }
    }

    if (reduceMotion) position.jump(slot);
    else animate(position, slot, snapTransition);
  };

  const controls = render(api);
  const controlsBelow = controlsPlacement === "below";
  const slides = [-1, 0, 1].map(offset => {
    const isActive = offset === 0;
    const index = offset === -direction && outgoingPage !== undefined
      ? outgoingPage
      : getPageIndex(page + offset);
    if (!totalPages || (!isActive && index === page)) return null;

    return (
      <CarouselSlide
        key={slot + offset}
        slot={slot + offset}
        isActive={isActive}
        position={position}
      >
        {!isActive && renderInactiveSlide ? renderInactiveSlide(index) : items[index]}
      </CarouselSlide>
    );
  });

  return (
    <div className={cn(styles.root, controlsBelow && styles.controlsBelow)}>
      <motion.div
        ref={viewportRef}
        className={styles.viewport}
        data-draggable={canDrag || undefined}
        style={{ cursor: isPanning ? "grabbing" : onSlideTap ? "zoom-in" : canDrag ? "grab" : undefined }}
        onPointerDown={() => { didPan.current = false; }}
        onDragStartCapture={event => { if (canDrag) event.preventDefault(); }}
        onPanStart={canDrag ? startPan : undefined}
        onPan={canDrag ? updatePan : undefined}
        onPanEnd={canDrag ? endPan : undefined}
        onTap={onSlideTap ? () => { if (!didPan.current) onSlideTap(); } : undefined}
        tabIndex={onSlideTap ? -1 : undefined}
      >
        <motion.div className={styles.track} style={{ x: trackX }}>
          {slides}
        </motion.div>
      </motion.div>
      {controlsBelow ? <div className={styles.controls}>{controls}</div> : controls}
    </div>
  );
}
