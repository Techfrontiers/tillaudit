import { absMinor, addMinor, minor, mulMinor, negateMinor, subMinor } from "./money";
import { ordinal, reconcile } from "./reconcile";
import type { MinorUnits, ReviewDecision, RuleId, ShiftInput, VarianceCandidate, VarianceReport } from "./types";
import { choice, fields, identifier, list, nonblank, nonCashMethods, requireValue, textValue, unique } from "./validate";

const rules: readonly RuleId[] = ["transposition", "tender", "receipt", "float", "rounding"];
export const decisionShape = fields({
  candidateId: nonblank, action: choice("confirm", "dismiss"), receiptIds: list(identifier), note: textValue,
});

function swapped(a: MinorUnits, b: MinorUnits): boolean {
  const left = String(a);
  const right = String(b);
  if (left.length !== right.length) return false;
  const changed: number[] = [];
  for (let index = 0; index < left.length; index++) {
    if (left[index] !== right[index]) changed.push(index);
  }
  if (changed.length !== 2) return false;
  const [first, second] = changed as [number, number];
  return left[first] === right[second] && left[second] === right[first];
}

function hypotheses(input: ShiftInput, totals: ReturnType<typeof reconcile>, difference: MinorUnits) {
  const candidates = new Map<string, VarianceCandidate>();
  const receipts = new Map(input.receipts.map(r => [r.id, r]));
  const magnitude = absMinor(difference);
  function emit(rule: RuleId, variant: string, suffix: string, explained: MinorUnits,
    operands: Record<string, MinorUnits>, receiptIds: readonly string[] = []) {
    const id = rule + ":" + suffix;
    candidates.set(id, { id, rule, variant, explained, operands, receiptIds: [...receiptIds].sort(ordinal),
      residual: subMinor(difference, explained) });
  }
  if (magnitude % 9 === 0) {
    for (const pair of input.comparisons) {
      const recorded = receipts.get(pair.recordedId)!.amount;
      const source = receipts.get(pair.sourceId)!.amount;
      if (!swapped(recorded, source)) continue;
      const effect = mulMinor(subMinor(source, recorded), pair.effectOnExpectedCash);
      if (effect === difference) emit("transposition", "digit_swap", [pair.id, pair.recordedId, pair.sourceId].join(":"),
        effect, { recorded, source }, [pair.recordedId, pair.sourceId]);
    }
  }
  for (const key of nonCashMethods) {
    const other = totals.methods[key].difference;
    if (!other || Math.sign(other) === Math.sign(difference)) continue;
    if (absMinor(addMinor(difference, other)) <= input.policy.tenderTolerance)
      emit("tender", key, key, negateMinor(other), { cash: difference, other }, input.observed[key]!.receiptIds);
  }
  for (const lead of input.receiptLeads) {
    const amount = receipts.get(lead.receiptId)!.amount;
    for (const multiplier of [1, 2]) {
      const scaled = mulMinor(amount, multiplier);
      const effect = mulMinor(scaled, lead.cashEffect * (lead.error === "missing" ? 1 : -1));
      if (effect === difference) emit("receipt", lead.error,
        [lead.receiptId, lead.error, lead.cashEffect, multiplier].join(":"), effect,
        { amount, multiplier: minor(multiplier) }, [lead.receiptId]);
    }
  }
  if (input.openingFloat > 0) {
    const changes = { omission: input.openingFloat, double_count: negateMinor(input.openingFloat),
      sign_flip: mulMinor(input.openingFloat, 2) };
    for (const [operation, change] of Object.entries(changes)) {
      for (const side of ["expected", "counted"]) {
        const effect = side === "expected" ? change : negateMinor(change);
        if (effect === difference) emit("float", operation, side + ":" + operation, effect,
          { openingFloat: input.openingFloat, change, difference });
      }
    }
  }
  if (magnitude <= input.policy.smallLimit) {
    const increment = input.policy.roundingIncrement;
    for (const receipt of input.receipts) {
      if (receipt.kind !== "rounding") continue;
      const remainder = minor(receipt.amount % increment);
      const up = subMinor(increment, remainder);
      const change = remainder < up ? negateMinor(remainder) : up;
      if (change === difference) emit("rounding", "receipt", "receipt:" + receipt.id, change,
        { original: receipt.amount, rounded: addMinor(receipt.amount, change), increment }, [receipt.id]);
    }
    if (input.policy.denominations.includes(magnitude))
      emit("rounding", difference > 0 ? "extra_piece" : "missing_piece", "piece:" + magnitude,
        difference, { face: magnitude });
  }
  return [...candidates.values()].sort((a, b) => absMinor(a.residual) - absMinor(b.residual)
    || rules.indexOf(a.rule) - rules.indexOf(b.rule) || ordinal(a.id, b.id));
}

export function detect(input: ShiftInput, decisions: readonly ReviewDecision[] = []): VarianceReport {
  const totals = reconcile(input);
  const difference = totals.cashDifference;
  const candidates = difference ? hypotheses(input, totals, difference) : [];
  list(decisionShape)(decisions, "decisions");
  unique(decisions.map(d => d.candidateId), "Choose one decision per cause.");
  const byId = new Map(candidates.map(c => [c.id, c]));
  const receipts = new Set(input.receipts.map(r => r.id));
  let confirmed: VarianceCandidate | undefined;
  for (const decision of decisions) {
    const candidate = byId.get(decision.candidateId);
    requireValue(candidate, "Review the suggested cause against the current count.");
    unique(decision.receiptIds, "List each supporting receipt only once.");
    requireValue(decision.receiptIds.every(id => receipts.has(id)), "Choose an existing supporting receipt.");
    if (decision.action === "confirm") {
      requireValue(!confirmed, "Confirm one cause at a time.");
      requireValue(decision.note.trim() && decision.receiptIds.length, "Add a note and a receipt to confirm the cause.");
      confirmed = candidate;
    }
  }
  return { methods: totals.methods, cashDifference: difference, candidates, unexplained: confirmed?.residual ?? difference };
}
