import { createFileRoute } from "@tanstack/react-router";
import { ShotTimer } from "@/components/shot-timer";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <ShotTimer />;
}
