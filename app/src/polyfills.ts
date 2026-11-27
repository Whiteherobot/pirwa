// Anchor y web3.js usan Buffer de Node. Este archivo se importa primero en main.tsx.
import { Buffer } from "buffer";

const global = globalThis as unknown as { Buffer?: typeof Buffer };
global.Buffer ??= Buffer;
