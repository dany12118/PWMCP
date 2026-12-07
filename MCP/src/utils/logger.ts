import { appendFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

type LogLevel = "debug" | "info" | "warn" | "error";

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  data?: Record<string, unknown>;
  error?: string;
}

class Logger {
  private logDir: string;
  private isDev: boolean;

  constructor(logDir: string = "./logs") {
    this.logDir = logDir;
    this.isDev = process.env.NODE_ENV === "development";
    this.ensureLogDir();
  }

  private async ensureLogDir(): Promise<void> {
    try {
      await mkdir(this.logDir, { recursive: true });
    } catch {
      console.error("Failed to create log directory");
    }
  }

  private formatEntry(entry: LogEntry): string {
    return JSON.stringify(entry);
  }

  private getLogFile(level: LogLevel): string {
    return join(this.logDir, `${level}.log`);
  }

  private async write(level: LogLevel, message: string, data?: Record<string, unknown>, error?: Error): Promise<void> {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      ...(data && { data }),
      ...(error && { error: error.stack || error.message }),
    };

    const formatted = this.formatEntry(entry);

    // Log to console in development
    if (this.isDev) {
      const prefix = level.toUpperCase().padEnd(5);
      console.log(`[${prefix}] ${message}`, data || "");
    }

    // Log to file
    try {
      const logFile = this.getLogFile(level);
      await appendFile(logFile, formatted + "\n", "utf8");
    } catch (err) {
      console.error("Failed to write to log file:", err);
    }
  }

  debug(message: string, data?: Record<string, unknown>): void {
    this.write("debug", message, data);
  }

  info(message: string, data?: Record<string, unknown>): void {
    this.write("info", message, data);
  }

  warn(message: string, data?: Record<string, unknown>): void {
    this.write("warn", message, data);
  }

  error(message: string, error?: Error | unknown, data?: Record<string, unknown>): void {
    const err = error instanceof Error ? error : new Error(String(error));
    this.write("error", message, data, err);
  }
}

export const logger = new Logger();
