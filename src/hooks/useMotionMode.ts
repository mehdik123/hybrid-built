import { useCallback, useEffect, useState } from "react";
import {
  applyMotionMode,
  getMotionMode,
  MOTION_CHANGE_EVENT,
  toggleMotionMode,
  type MotionMode,
} from "@/lib/motionMode";

export const useMotionMode = () => {
  const [mode, setMode] = useState<MotionMode>(() =>
    typeof window !== "undefined" ? getMotionMode() : "full"
  );

  useEffect(() => {
    const sync = () => setMode(getMotionMode());
    sync();
    window.addEventListener(MOTION_CHANGE_EVENT, sync);
    return () => window.removeEventListener(MOTION_CHANGE_EVENT, sync);
  }, []);

  const setMotionMode = useCallback((next: MotionMode) => {
    applyMotionMode(next);
    setMode(next);
  }, []);

  const toggle = useCallback(() => {
    const next = toggleMotionMode();
    setMode(next);
    return next;
  }, []);

  return {
    mode,
    reduced: mode === "reduced",
    setMotionMode,
    toggleMotionMode: toggle,
  };
};
