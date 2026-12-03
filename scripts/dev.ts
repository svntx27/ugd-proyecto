import { spawn, type Subprocess } from "bun";
import { resolve } from "node:path";
import killPort from "kill-port";

const ROOT_DIR = resolve(import.meta.dir, "..");

interface ServiceConfig {
  id: string;
  label: string;
  name: string;
  cwd: string;
  port: number;
  url: string;
  color: string;
  readyPattern: RegExp;
  onlyFull?: boolean;
}

const RESET = "\x1b[0m";
const BOLD = "\x1b[1m";
const DIM = "\x1b[2m";
const GREEN = "\x1b[32m";
const RED = "\x1b[31m";
const YELLOW = "\x1b[33m";
const CYAN = "\x1b[36m";
const MAGENTA = "\x1b[35m";
const BLUE = "\x1b[34m";

const SERVICES: ServiceConfig[] = [
  {
    id: "backend",
    label: "API  ",
    name: "Backend API",
    cwd: "express-backend-api",
    port: 3000,
    url: "http://localhost:3000",
    color: CYAN,
    readyPattern: /ejecutándose en|localhost:3000/i,
    onlyFull: true,
  },
  {
    id: "users",
    label: "USERS",
    name: "Frontend Users",
    cwd: "astro-frontend-users",
    port: 4321,
    url: "http://localhost:4321",
    color: MAGENTA,
    readyPattern: /localhost:4321|ready in/i,
  },
  {
    id: "admin",
    label: "ADMIN",
    name: "Frontend Admin",
    cwd: "next-frontend-admin",
    port: 3001,
    url: "http://localhost:3001",
    color: GREEN,
    readyPattern: /ready in/i,
  },
  {
    id: "docs",
    label: "DOCS ",
    name: "Documentación",
    cwd: "fumadocs-documentation/fumadocs-ugd-tecnical-docs",
    port: 3002,
    url: "http://localhost:3002",
    color: YELLOW,
    readyPattern: /ready in/i,
  },
];

// Patrones de ruido de arranque que se ocultan porque ya se informa el estado limpio
const STARTUP_NOISE_PATTERNS: RegExp[] = [
  /^\s*$/,
  /^\$\s+/,
  /^▲\s*Next\.js/i,
  /^-\s*(Local|Network|Environments|Experiments):/i,
  /^[✓✔]\s*(Starting|Ready in|Running\s+next\.config)/i,
  /^○\s*Compiling/i,
  /astro\s+v\d/i,
  /^┃\s*(Local|Network|watching for file changes)/i,
  /^Network\s+use\s+--host/i,
  /^https?:\/\/\d{1,3}(\.\d{1,3}){3}:\d+\/?$/,
  /watching for file changes/i,
  /🚀\s*API Express UGD/i,
  /^\[?(fumadocs-)?mdx\]/i,
];

function stripAnsi(text: string): string {
  return text.replace(/\x1b\[[0-9;]*[a-zA-Z]/g, "").replace(/\r/g, "");
}

function isStartupNoise(cleanLine: string): boolean {
  return STARTUP_NOISE_PATTERNS.some((pattern) => pattern.test(cleanLine.trim()));
}

const args = new Set(process.argv.slice(2));
const frontendsOnly = args.has("--frontends");
const verbose = args.has("--verbose");

const activeServices = frontendsOnly
  ? SERVICES.filter((s) => !s.onlyFull)
  : SERVICES;

const procs: Subprocess[] = [];
const readySet = new Set<string>();
let shuttingDown = false;
let allReadyPrinted = false;

const maxNameLen = Math.max(...activeServices.map((s) => s.name.length));

console.log(`\n${BOLD}${BLUE}Iniciando servicios de desarrollo...${RESET}\n`);

// Liberar puertos silenciosamente antes de iniciar
await Promise.allSettled(activeServices.map((s) => killPort(s.port)));

function checkAllReady() {
  if (!allReadyPrinted && readySet.size === activeServices.length) {
    allReadyPrinted = true;
    console.log(
      `\n${DIM}Todos los servicios están activos. Presiona Ctrl+C para detener.${RESET}\n`
    );
  }
}

function printLog(service: ServiceConfig, line: string, isError = false) {
  const prefix = `${service.color}${service.label}${RESET} ${DIM}|${RESET}`;
  if (isError) {
    console.error(`${prefix} ${RED}${line}${RESET}`);
  } else {
    console.log(`${prefix} ${line}`);
  }
}

async function consumeStream(
  stream: ReadableStream<Uint8Array> | null,
  service: ServiceConfig,
  isStderr: boolean
) {
  if (!stream) return;

  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const rawLine of lines) {
        const cleanLine = stripAnsi(rawLine).trim();
        if (!cleanLine) continue;

        if (!readySet.has(service.id) && service.readyPattern.test(cleanLine)) {
          readySet.add(service.id);
          const paddedName = service.name.padEnd(maxNameLen, " ");
          console.log(
            `  ${GREEN}✔${RESET} ${BOLD}${paddedName}${RESET}  ${CYAN}${service.url}${RESET}`
          );
          checkAllReady();
          if (!verbose) continue;
        }

        if (verbose) {
          printLog(service, cleanLine, isStderr);
          continue;
        }

        if (isStartupNoise(cleanLine)) {
          continue;
        }

        // Mostrar advertencias o errores reales y logs relevantes de ejecución
        const isRealError = /error|exception|failed|fatal|eaddrinuse/i.test(cleanLine);
        if (isStderr || isRealError) {
          printLog(service, cleanLine, isRealError);
        } else if (readySet.has(service.id)) {
          // Logs en tiempo de ejecución (peticiones, recargas, etc.)
          printLog(service, cleanLine, false);
        }
      }
    }
  } catch {
    // El stream se cerró al detener los procesos
  }
}

function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\n${DIM}Deteniendo servicios...${RESET}`);
  for (const proc of procs) {
    try {
      if (process.platform === "win32" && proc.pid) {
        spawn(["taskkill", "/PID", String(proc.pid), "/T", "/F"], {
          stdout: "ignore",
          stderr: "ignore",
        });
      } else {
        proc.kill();
      }
    } catch {
      // Proceso ya finalizado
    }
  }
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

for (const service of activeServices) {
  const proc = spawn(["bun", "--silent", "run", "dev"], {
    cwd: resolve(ROOT_DIR, service.cwd),
    stdout: "pipe",
    stderr: "pipe",
    env: {
      ...process.env,
      FORCE_COLOR: "0",
    },
  });

  procs.push(proc);

  consumeStream(proc.stdout, service, false);
  consumeStream(proc.stderr, service, true);

  proc.exited.then((code) => {
    if (!shuttingDown && code !== 0) {
      console.error(
        `  ${RED}✖${RESET} ${BOLD}${service.name}${RESET} se detuvo inesperadamente (código ${code})`
      );
    }
  });
}

// Mantener vivo mientras haya procesos activos
await Promise.all(procs.map((p) => p.exited));
