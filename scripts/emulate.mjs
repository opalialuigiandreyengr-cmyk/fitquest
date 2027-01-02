// Runs a command with the Firebase emulators: node scripts/emulate.mjs <services> "<command>"
// The emulators need Java 21+. Android Studio's bundled copy works if JAVA_HOME is older.
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { delimiter, join } from "node:path";

const [services, command] = process.argv.slice(2);
const javaMajor = (home) => {
  const release = home && join(home, "release");
  if (!release || !existsSync(release)) return 0;
  return Number(readFileSync(release, "utf8").match(/JAVA_VERSION="(\d+)/)?.[1] ?? 0);
};
const home = [
  process.env.JAVA_HOME,
  "C:/Program Files/Android/Android Studio/jbr",
  "/Applications/Android Studio.app/Contents/jbr/Contents/Home",
].find((h) => javaMajor(h) >= 21);

// Lets a finished build use the emulators on this computer. Vercel refuses it (lib/server.ts).
const env = { LOCAL_BUILD: `local-${Date.now()}`, ...process.env };
if (home) {
  const pathKey = Object.keys(env).find((k) => k.toUpperCase() === "PATH") ?? "PATH";
  env.JAVA_HOME = home;
  env[pathKey] = join(home, "bin") + delimiter + env[pathKey];
}
spawn(`firebase emulators:exec --project demo-fitquest --only ${services} "${command}"`, {
  shell: true,
  stdio: "inherit",
  env,
}).on("exit", (code) => process.exit(code ?? 1));
