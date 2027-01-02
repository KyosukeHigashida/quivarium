import test from "node:test";
import assert from "node:assert/strict";
import {checkReview,gates,feedbackChecks} from "../scripts/check-quality-review.mjs";
const fixture = ()=>({
  work:"fixture",revision:"test-rev",producer:"maker",
  scope:"visual",scopeReason:"new display",status:"ready",knowledgeStatus:"retrieved",
  references:["public fixture"],
  gates:gates.map(id=>({id,status:"pass",evidence:"fixture observation",reviewer:"checker"})),
  feedbackChecks:Object.keys(feedbackChecks).map(id=>({id,applies:true,status:"pass",scopeReason:"fixture relevant context",evidence:"fixture observation",reviewer:"checker"})),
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
test("narrow scope can omit unrelated axes",()=>{const r=fixture();r.scope="narrow";delete r.axes;for(const g of r.gates)if(!["G-MATH","G-OVERLAP","G-READ","G-HANDOFF"].includes(g.id))g.status="not_applicable";for(const c of r.feedbackChecks){c.applies=false;c.status="not_applicable";c.scopeReason="copy-only change unrelated to interactive surface or premise";}assert.deepEqual(checkReview(r),[]);});
test("unknown metric not coerced to zero",()=>{const r=fixture();delete r.metrics.authorDefects;assert.match(checkReview(r).join(),/authorDefects/);});
test("invalid recurrence",()=>{const r=fixture();r.recurrences=[{id:"G-UI",cause:"bad"}];assert.match(checkReview(r).join(),/invalid recurrence/);});

test("timing requires separate active and waiting fields",()=>{const r=fixture();delete r.metrics.activeMinutes;r.metrics.elapsedMinutes=732;assert.match(checkReview(r).join(),/activeMinutes/);});
test("author wait is recorded separately and does not block readiness",()=>{const r=fixture();r.metrics.authorWaitMinutes=10080;assert.deepEqual(checkReview(r),[]);});
test("unknown timing is not zero; negative timing is invalid",()=>{const r=fixture();r.metrics.activeMinutes=null;r.metrics.otherPausedMinutes=null;assert.deepEqual(checkReview(r),[]);r.metrics.authorWaitMinutes=-1;assert.match(checkReview(r).join(),/authorWaitMinutes/);});

const fc=(r,id)=>r.feedbackChecks.find(x=>x.id===id);
const gate=(r,id)=>r.gates.find(x=>x.id===id);
test("author feedback checks cannot be omitted",()=>{const r=fixture();delete r.feedbackChecks;assert.match(checkReview(r).join(),/missing or duplicate feedback check FC-SELECT/);});
test("duplicate feedback cannot substitute for missing rule",()=>{const r=fixture();r.feedbackChecks[1]=r.feedbackChecks[0];assert.match(checkReview(r).join(),/duplicate feedback check FC-SELECT/);});
test("selection defect blocks readiness, even if the main gate claims pass",()=>{const r=fixture();fc(r,"FC-SELECT").status="fail";assert.match(checkReview(r).join(),/unresolved feedback FC-SELECT/);assert.match(checkReview(r).join(),/contradicts passing parent FC-SELECT/);});
test("focus rule is not blanket requirement for a single unlinked view",()=>{const r=fixture();Object.assign(fc(r,"FC-FOCUS"),{applies:false,status:"not_applicable",scopeReason:"single view, no zoom or linked region",evidence:"inspection confirms single view"});assert.deepEqual(checkReview(r),[]);});
test("applicable linked view cannot evade focus check",()=>{const r=fixture();fc(r,"FC-FOCUS").status="not_applicable";assert.match(checkReview(r).join(),/applicable feedback cannot be skipped/);});
test("unfamiliar prerequisite cannot be silently treated as pass",()=>{const r=fixture();Object.assign(fc(r,"FC-PREMISE"),{applies:null,status:"unverified"});gate(r,"G-READ").status="unverified";assert.match(checkReview(r).join(),/unresolved feedback FC-PREMISE/);});
test("held record can retain uncertain applicability",()=>{const r=fixture();r.status="held";Object.assign(fc(r,"FC-PREMISE"),{applies:null,status:"unverified"});gate(r,"G-READ").status="unverified";assert.deepEqual(checkReview(r),[]);});
test("no mandatory derivation when the premise is already self-evident",()=>{const r=fixture();Object.assign(fc(r,"FC-PREMISE"),{applies:false,status:"not_applicable",scopeReason:"initial visible object and action make the relationship evident",evidence:"unprompted walkthrough"});assert.deepEqual(checkReview(r),[]);});
test("non-applicable decision requires reasons",()=>{const r=fixture();Object.assign(fc(r,"FC-PREMISE"),{applies:false,status:"not_applicable",scopeReason:""});assert.match(checkReview(r).join(),/missing applicability reason/);});
test("applicable narrow feedback cannot be skipped via parent gate",()=>{const r=fixture();r.scope="narrow";gate(r,"G-UI").status="not_applicable";assert.match(checkReview(r).join(),/contradicts parent gate FC-SELECT/);});
test("visual feedback must be independently reviewed",()=>{const r=fixture();fc(r,"FC-FOCUS").reviewer=r.producer;assert.match(checkReview(r).join(),/independent feedback reviewer needed/);});
test("recurrence subcheck belongs to its parent, not a new double-counted gate",()=>{const r=fixture();r.metrics.initialDefects=1;r.recurrences=[{id:"G-UI",checkId:"FC-SELECT",cause:"review_missed",prior:"earlier finding",evidence:"same symptom"}];assert.deepEqual(checkReview(r),[]);r.recurrences[0].checkId="FC-FOCUS";assert.match(checkReview(r).join(),/invalid recurrence feedback check/);});

for (const id of ["FC-CONTEXT","FC-ATTENTION","FC-SEQUENCE"]) {
  test(id+" missing from new review is rejected",()=>{const r=fixture();r.feedbackChecks=r.feedbackChecks.filter(x=>x.id!==id);assert.match(checkReview(r).join(),new RegExp("missing or duplicate feedback check "+id));});
  test(id+" failed observation cannot be offset by a passing parent",()=>{const r=fixture();fc(r,id).status="fail";assert.match(checkReview(r).join(),new RegExp("unresolved feedback contradicts passing parent "+id));});
  test(id+" unverified observation cannot be ready",()=>{const r=fixture();fc(r,id).status="unverified";gate(r,"G-READ").status="unverified";assert.match(checkReview(r).join(),new RegExp("unresolved feedback "+id));r.status="held";assert.deepEqual(checkReview(r),[]);});
  test(id+" conditional non-applicability is valid with evidence",()=>{const r=fixture();Object.assign(fc(r,id),{applies:false,status:"not_applicable",scopeReason:"unrelated simple display or local edit",evidence:"fixture contains no relevant feature"});assert.deepEqual(checkReview(r),[]);});
}
