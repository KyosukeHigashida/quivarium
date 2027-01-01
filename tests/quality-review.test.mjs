import test from "node:test";
import assert from "node:assert/strict";
import {checkReview,gates} from "../scripts/check-quality-review.mjs";
const fixture = ()=>({
  work:"fixture",revision:"test-rev",producer:"maker",
  scope:"visual",scopeReason:"new display",status:"ready",knowledgeStatus:"retrieved",
  references:["public fixture"],
  gates:gates.map(id=>({id,status:"pass",evidence:"fixture observation",reviewer:"checker"})),
  axes:{experience:{status:"pass",evidence:"fixture first action",reviewer:"ux"},art:{status:"pass",evidence:"fixture frames",reviewer:"art"}},
  recurrences:[],metrics:{initialDefects:0,authorDefects:null,authorRevisionRequests:null,activeMinutes:12,authorWaitMinutes:720,otherPausedMinutes:0}
});
test("complete record",()=>assert.deepEqual(checkReview(fixture()),[]));
test("missing cross-work gate",()=>{const r=fixture();r.gates.pop();assert.match(checkReview(r).join(),/G-HANDOFF/);});
test("duplicate gate",()=>{const r=fixture();r.gates[7]=r.gates[0];assert.match(checkReview(r).join(),/duplicate G-MATH/);});
test("aesthetic score cannot compensate for overlap",()=>{const r=fixture();r.gates[1].status="fail";assert.match(checkReview(r).join(),/unresolved gate G-OVERLAP/);});
test("unverified cannot pass",()=>{const r=fixture();r.gates[1].status="unverified";assert.match(checkReview(r).join(),/unresolved/);});
test("mandatory cannot be skipped",()=>{const r=fixture();r.gates[1].status="not_applicable";assert.match(checkReview(r).join(),/mandatory/);});
test("missing evidence",()=>{const r=fixture();r.gates[1].evidence="";assert.match(checkReview(r).join(),/missing evidence/);});
test("self review not independent",()=>{const r=fixture();r.gates[0].reviewer=r.producer;assert.match(checkReview(r).join(),/independent gate/);});
test("separate axis reviewers",()=>{const r=fixture();r.axes.art.reviewer=r.axes.experience.reviewer;assert.match(checkReview(r).join(),/separate experience/);});
test("weak art cannot be offset by UX",()=>{const r=fixture();r.axes.art.status="fail";assert.match(checkReview(r).join(),/passing art/);});
test("held incomplete work can be truthfully recorded",()=>{const r=fixture();r.status="held";r.gates[0].status="unverified";delete r.axes;assert.deepEqual(checkReview(r),[]);});
test("narrow scope can omit unrelated axes",()=>{const r=fixture();r.scope="narrow";delete r.axes;for(const g of r.gates)if(!["G-MATH","G-OVERLAP","G-READ","G-HANDOFF"].includes(g.id))g.status="not_applicable";assert.deepEqual(checkReview(r),[]);});
test("unknown metric not coerced to zero",()=>{const r=fixture();delete r.metrics.authorDefects;assert.match(checkReview(r).join(),/authorDefects/);});
test("invalid recurrence",()=>{const r=fixture();r.recurrences=[{id:"G-UI",cause:"bad"}];assert.match(checkReview(r).join(),/invalid recurrence/);});

test("timing requires separate active and waiting fields",()=>{const r=fixture();delete r.metrics.activeMinutes;r.metrics.elapsedMinutes=732;assert.match(checkReview(r).join(),/activeMinutes/);});
test("author wait is recorded separately and does not block readiness",()=>{const r=fixture();r.metrics.authorWaitMinutes=10080;assert.deepEqual(checkReview(r),[]);});
test("unknown timing is not zero; negative timing is invalid",()=>{const r=fixture();r.metrics.activeMinutes=null;r.metrics.otherPausedMinutes=null;assert.deepEqual(checkReview(r),[]);r.metrics.authorWaitMinutes=-1;assert.match(checkReview(r).join(),/authorWaitMinutes/);});
