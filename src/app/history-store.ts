import { DomainError, exportBackupV1, parseAndValidateBackupV1, type ShiftRecord } from "@/domain";

const key = "tillaudit.history.v1";

export function previewBackup(text: string) {
  const result = parseAndValidateBackupV1(text);
  if (!result.ok) throw new DomainError(result.errors[0]!.message);
  return result.value.shifts;
}

export function readHistory() {
  const data = window.localStorage.getItem(key);
  return data === null ? [] : previewBackup(data);
}

export function writeHistory(records: readonly ShiftRecord[], previous: readonly ShiftRecord[]) {
  const data = exportBackupV1(records, new Date().toISOString());
  if (JSON.stringify(previous) !== JSON.stringify(readHistory())) {
    throw new DomainError("Your saved shifts have changed. Reopen this page before saving.");
  }
  window.localStorage.setItem(key, data);
}

export function downloadFile(text: string, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
