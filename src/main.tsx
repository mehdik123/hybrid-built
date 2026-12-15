import { createRoot } from "react-dom/client";
import { initMotionMode } from "@/lib/motionMode";
import { bindAudioUnlock } from "@/lib/audioUnlock";
import App from "./App.tsx";
import "./index.css";

if (typeof history !== "undefined" && "scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}
if (typeof window !== "undefined") {
  window.scrollTo(0, 0);
}

initMotionMode();
bindAudioUnlock();

createRoot(document.getElementById("root")!).render(<App />);
