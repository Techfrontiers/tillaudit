import { assertShiftRecord } from "./review";
import { attempt, DomainError, type BackupPayloadV1, type Result, type ShiftRecord } from "./types";
import { choice, fields, instant, list, requireValue, unique } from "./validate";

// Read integer tokens before narrowing. A JSON.parse reviver may see an already rounded number.
function readBackupJson(text: string): unknown {
  let offset = 0;
  const whitespace = /[\x20\t\r\n]*/y;
  const stringToken = /"(?:[^"\\\x00-\x1f]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"/y;
  const integerToken = /-?(?:0|[1-9][0-9]*)/y;
  function invalid(): never { throw new DomainError("Choose a valid TillAudit backup file."); }
  function space() {
    whitespace.lastIndex = offset;
    whitespace.exec(text);
    offset = whitespace.lastIndex;
  }
  function readString(): string {
    stringToken.lastIndex = offset;
    const token = stringToken.exec(text);
    if (!token) return invalid();
    offset = stringToken.lastIndex;
    return JSON.parse(token[0]) as string;
  }
  function readValue(depth: number): unknown {
    space();
    if (depth > 64) return invalid();
    const first = text[offset];
    if (first === '"') return readString();
    if (text.startsWith("null", offset)) { offset += 4; return null; }
    if (first === "[" || first === "{") {
      const array: unknown[] = [];
      const object: Record<string, unknown> = Object.create(null);
      const isArray = first === "[";
      const end = isArray ? "]" : "}";
      offset++;
      space();
      if (text[offset] !== end) {
        while (true) {
          if (isArray) array.push(readValue(depth + 1));
          else {
            space();
            const key = readString();
            requireValue(!Object.hasOwn(object, key), "A backup field appears more than once.");
            space();
            if (text[offset++] !== ":") return invalid();
            object[key] = readValue(depth + 1);
          }
          space();
          if (text[offset] !== ",") break;
          offset++;
        }
      }
      if (text[offset++] !== end) return invalid();
      return isArray ? array : { ...object };
    }
    integerToken.lastIndex = offset;
    const token = integerToken.exec(text);
    if (!token) return invalid();
    offset = integerToken.lastIndex;
    if (/[.eE0-9]/.test(text[offset] ?? ";")) return invalid();
    if (token[0].replace("-", "").length > 16) return invalid();
    const value = BigInt(token[0]);
    if (value > BigInt(Number.MAX_SAFE_INTEGER) || value < BigInt(Number.MIN_SAFE_INTEGER)) return invalid();
    return Number(value);
  }
  const result = readValue(0);
  space();
  if (offset !== text.length) return invalid();
  return result;
}

function validatePayload(value: unknown): BackupPayloadV1 {
  fields({ schemaVersion: choice(1), exportedAt: instant, shifts: list(assertShiftRecord) })(value, "backup");
  const payload = value as BackupPayloadV1;
  unique(payload.shifts.map(shift => shift.id), "Each saved shift needs a different reference.");
  requireValue(payload.shifts.every(shift => shift.source === "user"), "Keep sample shifts separate from saved shifts.");
  return payload;
}

export function exportBackupV1(shifts: readonly ShiftRecord[], exportedAt: string): string {
  return JSON.stringify(validatePayload({ schemaVersion: 1, exportedAt, shifts }));
}

export function parseAndValidateBackupV1(text: string): Result<BackupPayloadV1> {
  return attempt(() => validatePayload(readBackupJson(text)));
}
