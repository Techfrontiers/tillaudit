import { decisionShape, detect } from "./detect";
import { assertJournal, buildJournal, journalShape } from "./journal";
import { postingBlockers } from "./reconcile";
import { attempt, type ReviewDecision, type Revision, type ShiftInput, type ShiftRecord } from "./types";
import { assertShiftInput, choice, fields, identifier, instant, integer, isInstant, list, nonblank,
  nullable, positive, requireValue } from "./validate";

const acknowledgement = fields({ amount: integer, note: nonblank });
const revisionShape = fields({
  number: positive, input: assertShiftInput, decisions: list(decisionShape), residualReview: nullable(acknowledgement),
});
const recordShape = fields({
  id: identifier, source: choice("user", "sample"), status: choice("draft", "in_review", "verified", "signed_off"),
  revisions: list(revisionShape), journal: nullable(journalShape), signedAt: nullable(instant),
});

export function currentRevision(record: ShiftRecord): Revision {
  const revision = record.revisions.at(-1);
  requireValue(revision, "Add a shift count before reviewing it.");
  return revision;
}

function inspectRevision(revision: Revision) {
  revisionShape(revision, "revision");
  const report = detect(revision.input, revision.decisions);
  const blockers = postingBlockers(revision.input);
  const review = revision.residualReview;
  if (review) requireValue(report.cashDifference === review.amount, "Review the current cash difference.");
  if (report.cashDifference && !review) blockers.push("Add a note acknowledging the cash difference.");
  // Also check the journal for earlier, postable revisions during restore.
  const journal = blockers.length ? null : buildJournal(revision.input, revision.number);
  return { blockers, journal };
}

export function evaluateGates(revision: Revision): string[] {
  const result = attempt(() => inspectRevision(revision));
  return result.ok ? result.value.blockers : result.errors.map(e => e.message);
}

export function assertShiftRecord(value: unknown): asserts value is ShiftRecord {
  recordShape(value, "shift");
  const record = value as ShiftRecord;
  const latest = currentRevision(record);
  let blockers: readonly string[] = [];
  for (const [index, revision] of record.revisions.entries()) {
    requireValue(revision.number === index + 1 && revision.input.shiftId === record.id &&
      revision.input.currency === latest.input.currency, "Check the shift reference, currency and revision order.");
    blockers = inspectRevision(revision).blockers;
  }
  const closed = record.status === "verified" || record.status === "signed_off";
  if (closed) {
    requireValue(!blockers.length, blockers.join(" "));
    assertJournal(record.journal, latest.input, latest.number);
  } else {
    requireValue(record.journal === null, "Finish the review before saving a journal.");
  }
  if (record.status === "signed_off") {
    requireValue(isInstant(record.signedAt) && Date.parse(record.signedAt) >= Date.parse(latest.input.closedAt),
      "Sign off at or after the shift closing time.");
  } else {
    requireValue(record.signedAt === null, "Sign off only after the shift has been verified.");
  }
}

export function newShift(input: ShiftInput, source: ShiftRecord["source"] = "user"): ShiftRecord {
  assertShiftInput(input);
  return { id: input.shiftId, source, status: "draft", revisions: [{ number: 1, input: structuredClone(input),
    decisions: [], residualReview: null }], journal: null, signedAt: null };
}

function editable(record: ShiftRecord): Revision {
  assertShiftRecord(record);
  requireValue(record.status !== "signed_off", "This shift has already been signed off.");
  return currentRevision(record);
}
function inReview(record: ShiftRecord, revisions: readonly Revision[]): ShiftRecord {
  return { ...record, status: "in_review", revisions, journal: null, signedAt: null };
}

export function applyDecision(record: ShiftRecord, decision: ReviewDecision): ShiftRecord {
  const current = editable(record);
  const decisions = current.decisions.filter(previous => previous.candidateId !== decision.candidateId &&
    !(decision.action === "confirm" && previous.action === "confirm"));
  decisions.push(structuredClone(decision));
  detect(current.input, decisions);
  // Keep the verified snapshot when its review evidence changes.
  if (record.status === "verified") {
    return inReview(record, [...record.revisions, structuredClone({ ...current, number: current.number + 1, decisions, residualReview: null })]);
  }
  return inReview(record, [...record.revisions.slice(0, -1), { ...current, decisions }]);
}

export function reviseShift(record: ShiftRecord, input: ShiftInput): ShiftRecord {
  const current = editable(record);
  assertShiftInput(input);
  requireValue(input.shiftId === record.id && input.currency === current.input.currency, "Use the same shift and currency.");
  return inReview(record, [...record.revisions, { number: current.number + 1, input: structuredClone(input), decisions: [], residualReview: null }]);
}

export function verifyShift(record: ShiftRecord, review?: Revision["residualReview"]): ShiftRecord {
  const current = editable(record);
  const revision = { ...(record.status === "verified" ? structuredClone(current) : current),
    residualReview: review === undefined ? current.residualReview : structuredClone(review) };
  if (record.status === "verified" && review === undefined) return record;
  if (record.status === "verified") revision.number++;
  const earlier = record.status === "verified" ? record.revisions : record.revisions.slice(0, -1);
  const result = attempt(() => inspectRevision(revision));
  if (!result.ok) return inReview(record, [...earlier, { ...revision, residualReview: null }]);
  const updated = inReview(record, [...earlier, revision]);
  if (!result.value.journal) return updated;
  return { ...updated, status: "verified", journal: result.value.journal };
}

export function signOffShift(record: ShiftRecord, at: string): ShiftRecord {
  assertShiftRecord(record);
  if (record.status === "signed_off") return record;
  requireValue(record.status === "verified", "Verify the shift before signing off.");
  const signed: ShiftRecord = { ...record, status: "signed_off", signedAt: at };
  assertShiftRecord(signed);
  return signed;
}

export function isExportEligible(record: ShiftRecord): boolean {
  if (record.status !== "verified" && record.status !== "signed_off") return false;
  return attempt(() => assertShiftRecord(record)).ok;
}
