import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { sendNotification } from "../src/terminal.ts";
import type { NotifyConfig } from "../src/types.ts";

const ESC = "\x1b";
const ST = `${ESC}\\`;
const savedTmux = process.env.TMUX;

let originalWrite: typeof process.stdout.write;
let output = "";

beforeEach(() => {
  delete process.env.TMUX;
});

afterEach(() => {
  process.stdout.write = originalWrite;
  output = "";
  if (savedTmux === undefined) delete process.env.TMUX;
  else process.env.TMUX = savedTmux;
});

function captureStdout(): void {
  originalWrite = process.stdout.write;
  process.stdout.write = ((chunk: string | Uint8Array) => {
    output += chunk.toString();
    return true;
  }) as typeof process.stdout.write;
}

function config(title = "Title", body = "Body"): NotifyConfig {
  return { title, body };
}

describe("terminal notifications", () => {
  it("writes Kitty OSC 99 payloads", () => {
    captureStdout();
    sendNotification(config("π - pi-notify", "done\nnow"));

    const title = Buffer.from("π - pi-notify", "utf8").toString("base64");
    const body = Buffer.from("done\nnow", "utf8").toString("base64");
    assert.equal(output, `${ESC}]99;i=pi-${process.pid}:d=0:e=1;${title}${ST}${ESC}]99;i=pi-${process.pid}:p=body:e=1;${body}${ST}`);
  });

  it("wraps Kitty OSC 99 sequences for tmux passthrough", () => {
    process.env.TMUX = "/tmp/tmux";
    captureStdout();
    sendNotification(config("Pi", "done"));

    const title = Buffer.from("Pi", "utf8").toString("base64");
    const body = Buffer.from("done", "utf8").toString("base64");
    const titleSequence = `${ESC}]99;i=pi-${process.pid}:d=0:e=1;${title}${ST}`.replaceAll(ESC, ESC + ESC);
    const bodySequence = `${ESC}]99;i=pi-${process.pid}:p=body:e=1;${body}${ST}`.replaceAll(ESC, ESC + ESC);
    assert.equal(output, `${ESC}Ptmux;${titleSequence}${ST}${ESC}Ptmux;${bodySequence}${ST}`);
  });
});
