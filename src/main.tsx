import { createRoot } from "react-dom/client";
import { initMotionMode } from "@/lib/motionMode";
import App from "./App.tsx";
import "./index.css";

initMotionMode();

createRoot(document.getElementById("root")!).render(<App />);
