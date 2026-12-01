import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type Lenis from "lenis";
import { registerGsap } from "@/lib/gsap";
import { MOTION_CHANGE_EVENT } from "@/lib/motionMode";
import {
  createSmoothScroll,
  defaultScrollEasing,
  type SmoothScrollHandle,
  type SmoothScrollToOptions,
} from "@/lib/smooth-scroll";
import { setRefreshLenis } from "@/lib/refreshScroll";

type SmoothScrollContextValue = {
  /** Whether Lenis is active (false on touch / reduced motion toggle). */
  enabled: boolean;
  lenis: Lenis | null;
  scrollTo: (target: string | number | HTMLElement, opts?: SmoothScrollToOptions) => void;
  /** Latest Lenis scroll velocity (px/s), 0 when Lenis is off. */
  getVelocity: () => number;
  /** 1 = down, -1 = up, 0 = idle. */
  getDirection: () => number;
};

const SmoothScrollContext = createContext<SmoothScrollContextValue>({
  enabled: false,
  lenis: null,
  scrollTo: () => undefined,
  getVelocity: () => 0,
  getDirection: () => 0,
});

export const useSmoothScroll = () => useContext(SmoothScrollContext);

export const SmoothScrollProvider = ({ children }: { children: ReactNode }) => {
  const handleRef = useRef<SmoothScrollHandle | null>(null);
  const [lenis, setLenis] = useState<Lenis | null>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    registerGsap();

    const boot = () => {
      handleRef.current?.destroy();
      const handle = createSmoothScroll();
      handleRef.current = handle;
      setLenis(handle.lenis);
      setEnabled(handle.enabled);
      setRefreshLenis(handle.lenis);
    };

    boot();

    // Recreate when pointer capability changes or motion toggle flips.
    const pointerMq = window.matchMedia("(pointer: fine)");
    const onPointer = () => boot();
    const onMotion = () => boot();
    pointerMq.addEventListener("change", onPointer);
    window.addEventListener(MOTION_CHANGE_EVENT, onMotion);

    return () => {
      pointerMq.removeEventListener("change", onPointer);
      window.removeEventListener(MOTION_CHANGE_EVENT, onMotion);
      handleRef.current?.destroy();
      handleRef.current = null;
      setRefreshLenis(null);
      setLenis(null);
      setEnabled(false);
    };
  }, []);

  const scrollTo = useCallback(
    (target: string | number | HTMLElement, opts?: SmoothScrollToOptions) => {
      handleRef.current?.scrollTo(target, opts);
    },
    []
  );

  const getVelocity = useCallback(() => handleRef.current?.lenis?.velocity ?? 0, []);
  const getDirection = useCallback(() => handleRef.current?.lenis?.direction ?? 0, []);

  const value = useMemo(
    () => ({ enabled, lenis, scrollTo, getVelocity, getDirection }),
    [enabled, lenis, scrollTo, getVelocity, getDirection]
  );

  return (
    <SmoothScrollContext.Provider value={value}>{children}</SmoothScrollContext.Provider>
  );
};

export { defaultScrollEasing };
export type { SmoothScrollToOptions };
