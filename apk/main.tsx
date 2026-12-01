import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ShotTimer } from "@/components/shot-timer";
import "./fonts.css";
import "../src/styles.css";

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <ShotTimer />
    </StrictMode>,
  );
}
