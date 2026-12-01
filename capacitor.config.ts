import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.snapsplit.timer",
  appName: "SnapSplit",
  webDir: "dist-apk",
  server: {
    url: "https://snap-split.grok.me",
    cleartext: false,
    androidScheme: "https",
    allowNavigation: ["snap-split.grok.me"],
  },
  android: {
    backgroundColor: "#10140f",
  },
  plugins: {
    SystemBars: {
      insetsHandling: "css",
      style: "DARK",
    },
  },
};

export default config;
