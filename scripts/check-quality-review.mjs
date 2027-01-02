import fs from "node:fs";
import { pathToFileURL } from "node:url";

export const gates = ["G-MATH","G-OVERLAP","G-FIRST","G-UI","G-READ","G-MOTION","G-PERF","G-HANDOFF"];
// 共通フィードバックの承認済み・条件付き検査。個別の造形は登録しない。
export const feedbackChecks = Object.freeze({
  "FC-SELECT": {gate:"G-UI", strength:"required", context:"interactive surface or controls"},
  "FC-FOCUS": {gate:"G-FIRST", strength:"required", context:"linked, zoomed, or focused views"},
  "FC-PREMISE": {gate:"G-READ", strength:"conditional", context:"understanding depends on an unfamiliar source object or operation"},
  "FC-CONTEXT": {gate:"G-READ", strength:"conditional", context:"meaningful objects, viewpoint, measures, terms or headings"},
  "FC-ATTENTION": {gate:"G-READ", strength:"conditional", context:"essential reading or simultaneous observation"},
  "FC-SEQUENCE": {gate:"G-READ", strength:"conditional", context:"comparison, staged discovery, chapter or question"}
});
const narrowRequired = new Set(["G-MATH","G-OVERLAP","G-READ","G-HANDOFF"]);
const statuses = new Set(["pass","fail","unverified","not_applicable"]);
const causes = new Set(["not_retrieved","not_applied","implementation","review_missed","unknown"]);
const hasText = v => typeof v === "string" && v.trim().length > 0;
const validCount = v => v === null || (Number.isInteger(v) && v >= 0);

export function checkReview(record) {
  const errors = [];
  if (!record || typeof record !== "object" || Array.isArray(record)) return ["record must be an object"];
  for (const k of ["work","revision","producer","scopeReason","knowledgeStatus"]) {
    if (!hasText(record[k])) errors.push("missing "+k);
  }
  if (!["visual","narrow"].includes(record.scope)) errors.push("invalid scope");
  if (!["ready","held"].includes(record.status)) errors.push("invalid status");
  if (!["retrieved","unavailable","no_applicable_matches"].includes(record.knowledgeStatus)) errors.push("invalid knowledgeStatus");
  if (!Array.isArray(record.references) || record.references.some(x=>!hasText(x))) errors.push("references must be an array of public references");
  const list = Array.isArray(record.gates) ? record.gates : [];
  if (list.length !== gates.length) errors.push("all gate IDs must be assessed exactly once");
  for (const id of gates) {
    const rows = list.filter(x=>x?.id===id);
    if (rows.length !== 1) { errors.push("missing or duplicate "+id); continue; }
    const row = rows[0];
    if (!statuses.has(row.status)) errors.push("invalid status "+id);
    if (!hasText(row.evidence)) errors.push("missing evidence/reason "+id);
    if (!hasText(row.reviewer)) errors.push("missing reviewer "+id);
    const mandatory = record.scope==="visual" || narrowRequired.has(id);
    if (mandatory && row.status==="not_applicable") errors.push("mandatory gate marked non-applicable "+id);
    if (record.status==="ready" && !["pass","not_applicable"].includes(row.status)) errors.push("unresolved gate "+id);
    if (record.status==="ready" && record.scope==="visual" && row.reviewer===record.producer) errors.push("independent gate reviewer needed "+id);
  }
  // 全件の適用判断を残すことで、検索漏れで新しい共通原則を落とさない。
  const checks = Array.isArray(record.feedbackChecks) ? record.feedbackChecks : [];
  const checkIds = Object.keys(feedbackChecks);
  if (checks.length !== checkIds.length) errors.push("all feedback check IDs must be assessed exactly once");
  for (const id of checkIds) {
    const rows = checks.filter(x=>x?.id===id);
    if (rows.length !== 1) { errors.push("missing or duplicate feedback check "+id); continue; }
    const row = rows[0];
    const rule = feedbackChecks[id];
    const parent = list.find(x=>x?.id===rule.gate);
    if (![true,false,null].includes(row.applies)) errors.push("invalid applicability "+id);
    if (!statuses.has(row.status)) errors.push("invalid feedback status "+id);
    if (!hasText(row.scopeReason)) errors.push("missing applicability reason "+id);
    if (!hasText(row.evidence)) errors.push("missing feedback evidence "+id);
    if (!hasText(row.reviewer)) errors.push("missing feedback reviewer "+id);
    if (row.applies===false && row.status!=="not_applicable") errors.push("non-applicable feedback must be marked "+id);
    if (row.applies===true && row.status==="not_applicable") errors.push("applicable feedback cannot be skipped "+id);
    if (row.applies===null && row.status!=="unverified") errors.push("unknown applicability must be unverified "+id);
    if (row.applies===true && parent?.status==="not_applicable") errors.push("applicable feedback contradicts parent gate "+id);
    if ((row.status==="fail" || row.status==="unverified") && parent?.status==="pass") errors.push("unresolved feedback contradicts passing parent "+id);
    if (record.status==="ready" && (row.applies===null || !["pass","not_applicable"].includes(row.status))) errors.push("unresolved feedback "+id);
    if (record.status==="ready" && record.scope==="visual" && row.applies===true && row.reviewer===record.producer) errors.push("independent feedback reviewer needed "+id);
  }
  if (record.scope==="visual" && record.status==="ready") {
    const ids = [];
    for (const axis of ["experience","art"]) {
      const a = record.axes?.[axis];
      if (!a || a.status!=="pass" || !hasText(a.evidence) || !hasText(a.reviewer) || a.reviewer===record.producer) errors.push("independent passing "+axis+" assessment required");
      ids.push(a?.reviewer);
    }
    if (ids[0]===ids[1]) errors.push("separate experience and art reviewers required");
  }
  if (!Array.isArray(record.recurrences)) errors.push("recurrences array required (empty if none found)");
  else for (const r of record.recurrences) {
    if (!gates.includes(r?.id) || !causes.has(r?.cause) || !hasText(r?.evidence) || !hasText(r?.prior)) errors.push("invalid recurrence");
    if (r?.checkId !== undefined && (!Object.hasOwn(feedbackChecks,r.checkId) || feedbackChecks[r.checkId].gate!==r?.id)) errors.push("invalid recurrence feedback check");
  }
  for (const key of ["initialDefects","authorDefects","authorRevisionRequests","activeMinutes","authorWaitMinutes","otherPausedMinutes"]) {
    if (!validCount(record.metrics?.[key])) errors.push("metric required (nonnegative integer or null): "+key);
  }
  if (Number.isInteger(record.metrics?.initialDefects) && Array.isArray(record.recurrences) && record.recurrences.length>record.metrics.initialDefects) errors.push("recurrences exceed initial defects");
  return errors;
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.length!==3) throw new Error("usage: node scripts/check-quality-review.mjs review.json");
    const record = JSON.parse(fs.readFileSync(process.argv[2],"utf8"));
    const errors = checkReview(record);
    for (const error of errors) console.error(error);
    if (errors.length) process.exitCode=1;
    else if (record.status==="held") { console.error("HELD: valid record; not ready"); process.exitCode=2; }
    else console.log("READY: complete review record (evidence authenticity not verified)");
  } catch (e) { console.error(e.message); process.exitCode=1; }
}
