import { spawn } from "node:child_process";
import type { NotifyConfig } from "./types.ts";

const ESC = "\x1b";
const ST = `${ESC}\\`;

export function sendNotification(config: NotifyConfig): void {
  try {
    notifyKitty(config.title, config.body);
    runSoundHook(config.soundCommand);
  } catch {}
}

function notifyKitty(title: string, body: string): void {
  const safeTitle = Buffer.from(title, "utf8").toString("base64");
  const safeBody = Buffer.from(body, "utf8").toString("base64");
  const id = `pi-${process.pid}`;
  writeSequence(`${ESC}]99;i=${id}:d=0:e=1;${safeTitle}${ST}`);
  writeSequence(`${ESC}]99;i=${id}:p=body:e=1;${safeBody}${ST}`);
}

function writeSequence(sequence: string): void {
  process.stdout.write(wrapForTmux(sequence));
}

function wrapForTmux(sequence: string): string {
  if (!process.env.TMUX) return sequence;
  return `${ESC}Ptmux;${sequence.replaceAll(ESC, ESC + ESC)}${ST}`;
}

function runSoundHook(command: string | undefined): void {
  if (!command) return;

  spawn(command, {
    shell: true,
    detached: true,
    stdio: "ignore",
  }).unref();
}
