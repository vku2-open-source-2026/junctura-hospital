// SPDX-FileCopyrightText: 2026 Junctura Contributors
// SPDX-License-Identifier: Apache-2.0
import { setTimeout as delay } from "node:timers/promises";
import { buildBundle, buildEncounter, buildServiceRequest, readBundle, readServiceRequest } from "@junctura/health-contracts/fhir";
import { AdmissionError, admissionKey } from "./admissions.mjs";
import { validateLookup } from "./referrals.mjs";
import { HOSPITAL_A, HOSPITAL_B, HL7, entriesFor, ref, storedTextConcept } from "./fhir.mjs";

const WORKFLOW = "junctura_chuyen_tuyen";
const COLLECTION = "hospital_fhir_transfers";
const RECEIVE = "tiep-nhan-a";
const TRANSFER = "chuyen-vien-a";
const reasons = new Set(["qua-tai", "nguoi-benh-yeu-cau"]);
function referralIdOf(input) {
  if (input?.serviceRequest) {
    const request = readServiceRequest(input.serviceRequest);
    if (request.status !== "active" ||
        !request.performer?.some(item => item.reference === ref("Organization", HOSPITAL_A).reference)) return undefined;
    return request.id;
  }
  return input?.referralId ?? input?.ma_ho_so;
}
const taskStep = task => task.stepKey ?? task.taskDefinitionKey ?? task.stepId ?? task.activityId ?? task.nodeId;
const unavailable = () => new AdmissionError(503, "referral_workflow_unavailable");
const notFound = () => new AdmissionError(404, "referral_not_found");

const readStoredTransfer = bundle => readBundle({
  ...bundle,
  entry: bundle.entry.map(entry => entry.resource.code &&
    ["Condition", "AllergyIntolerance"].includes(entry.resource.resourceType)
    ? { ...entry, resource: { ...entry.resource, code: storedTextConcept(entry.resource.code) } }
    : entry),
}, "transfer-summary");

export function createIntake({ junctura, appId, lookupReferral, threshold, now = () => new Date() }) {
  const json = async (path, options) => (await junctura.request(path, options)).json();
  const executionPath = id => `/v1/workflows/executions/${encodeURIComponent(id)}`;
  let writes = Promise.resolve();
  function serialize(work) {
    const result = writes.then(work);
    writes = result.catch(() => {});
    return result;
  }
  async function tasks() {
    const items = [];
    const seen = new Set();
    let cursor;
    do {
      const query = new URLSearchParams({ definitionKey: WORKFLOW, limit: "100" });
      if (cursor) query.set("cursor", cursor);
      const page = await json(`/v1/workflows/tasks?${query}`);
      if (!Array.isArray(page.items)) throw unavailable();
      items.push(...page.items.filter(task => [RECEIVE, TRANSFER].includes(taskStep(task)) &&
        typeof task.taskId === "string" && typeof task.executionId === "string"));
      cursor = page.nextCursor;
      if (cursor && (typeof cursor !== "string" || seen.has(cursor))) throw unavailable();
      seen.add(cursor);
    } while (cursor);
    return items;
  }
  async function waiting() {
    const tasksById = new Map();
    for (const task of await tasks()) tasksById.set(task.executionId, task);
    const pending = [...tasksById.values()];
    const result = [];
    for (let i = 0; i < pending.length; i += 5) {
      result.push(...await Promise.all(pending.slice(i, i + 5).map(async task => {
        const flow = await json(executionPath(task.executionId));
        return { task, flow, referralId: referralIdOf(flow.input) };
      })));
    }
    return result.filter(({ flow, referralId }) => flow.status === "running" &&
      typeof referralId === "string" &&
      (flow.variables?.donViNhan ?? flow.input?.donViNhan) === HOSPITAL_A);
  }
  async function find(result) {
    const [patient] = entriesFor(result.bundle, "Patient");
    const matches = (await waiting()).filter(({ flow, referralId }) =>
      referralId === result.referralId &&
      (!flow.input.patientSubject || flow.input.patientSubject === result.patientSubject) &&
      (!flow.input.ma_benh_nhan || flow.input.ma_benh_nhan === patient.id));
    if (matches.length !== 1) throw notFound();
    return matches[0].task;
  }
  async function complete(task, decision, fields = {}) {
    const idempotencyKey = admissionKey(appId, task.taskId, decision);
    try {
      await json(`${executionPath(task.executionId)}/complete`,
        { method: "POST", json: { taskId: task.taskId, decision, ...(fields.reason ? { reason: fields.reason } : {}),
          ...(fields.donViNhan ? { variables: fields } : {}) }, idempotencyKey });
    } catch (error) {
      if (error.code !== "task_already_completed") throw error;
      const flow = await json(executionPath(task.executionId));
      if (flow.variables?.decision !== decision ||
          Object.entries(fields).some(([key, value]) => flow.variables?.[key] !== value)) throw error;
    }
    for (let i = 0; i < 10; i++) {
      if (!(await tasks()).some(item => item.taskId === task.taskId)) return;
      await delay(200);
    }
    throw unavailable();
  }
  async function transferRecord(transferId) {
    const query = new URLSearchParams({ limit: "2", "where[transferId]": `eq:${JSON.stringify(transferId)}` });
    const page = await json(`/v2/data/${COLLECTION}?${query}`);
    if (!Array.isArray(page.items) || page.items.length > 1) throw unavailable();
    return page.items[0];
  }
  return {
    load: async () => {
      const referrals = await waiting();
      const waitingCount = new Set(referrals.map(item => item.referralId)).size;
      return { waiting: waitingCount, threshold, overloaded: waitingCount > threshold };
    },
    receiveTask: async result => {
      const task = await find(result);
      if (taskStep(task) !== RECEIVE) throw new AdmissionError(409, "admission_status_conflict");
      return { taskId: task.taskId, executionId: task.executionId };
    },
    accept: async task => {
      await complete(task, "nhan");
    },
    decide: (body, signal) => serialize(async () => {
      const input = validateLookup({ patientSubject: body?.patientSubject, referralId: body?.referralId });
      const reason = typeof body?.reason === "string" ? body.reason.trim() : "";
      const transfer = body?.decision === "chuyen-vien";
      if (transfer ? body.destination !== HOSPITAL_B || !reasons.has(reason)
        : body?.decision !== "tra-lai" || body.destination !== undefined || !reason ||
          reason.length > 200 || !reason.isWellFormed() || /[\u0000-\u001f\u007f]/u.test(reason))
        throw new AdmissionError(400, "invalid_referral_decision");
      const result = await lookupReferral(input, signal);
      const [original] = entriesFor(result.bundle, "ServiceRequest");
      if (!original.performer?.some(item => item.reference === ref("Organization", HOSPITAL_A).reference))
        throw new AdmissionError(409, "wrong_destination");
      if (!transfer) {
        const task = await find(result);
        if (taskStep(task) !== RECEIVE) throw notFound();
        await complete(task, "tra-lai", { reason });
        return { decision: "tra-lai" };
      }
      const transferId = admissionKey(appId, input.patientSubject, `transfer:${input.referralId}`);
      let row = await transferRecord(transferId);
      if (row?.data.patientSubject !== undefined && row.data.patientSubject !== input.patientSubject) throw notFound();
      if (row?.data.reason !== undefined && row.data.reason !== reason)
        throw new AdmissionError(409, "referral_decision_conflict");
      if (row?.data.completed) return { decision: "chuyen-vien", transferId };
      if (!row) {
        const closedAt = now().toISOString();
        const encounter = buildEncounter({
          id: transferId, status: "finished", class: { system: HL7 + "v3-ActCode", code: "AMB" },
          subject: original.subject, serviceProvider: ref("Organization", HOSPITAL_A),
          period: { start: closedAt, end: closedAt },
          hospitalization: { dischargeDisposition: { coding: [{ system: HL7 + "discharge-disposition", code: "other-hcf" }] } },
        }, "transfer-summary");
        const request = buildServiceRequest({
          id: transferId, status: "active", intent: "order", subject: original.subject,
          ...(original.priority ? { priority: original.priority } : {}),
          requester: ref("Organization", HOSPITAL_A), performer: [ref("Organization", HOSPITAL_B)],
          basedOn: [ref("ServiceRequest", original.id)], reasonCode: [{ text: reason }],
        }, "transfer-summary");
        const summary = buildBundle([
          ...entriesFor(result.bundle, "Patient"), encounter,
          ...entriesFor(result.bundle, "Condition"),
          ...entriesFor(result.allergies, "AllergyIntolerance"), request,
        ], "transfer-summary");
        let task = await find(result);
        if (taskStep(task) === RECEIVE) {
          await complete(task, "chuyen-vien");
          task = await find(result);
        }
        if (taskStep(task) !== TRANSFER) throw notFound();
        const { taskId, executionId } = task;
        row = await junctura.createRecord(COLLECTION,
          { transferId, patientSubject: input.patientSubject, reason, task: { taskId, executionId }, summary }, transferId);
      }
      const path = `/v2/data/${COLLECTION}/${encodeURIComponent(row.id)}`;
      const response = await junctura.request(path);
      const etag = response.headers.get("etag");
      if (!etag) throw unavailable();
      const current = (await response.json()).data;
      if (!current.completed) {
        const summary = readStoredTransfer(current.summary);
        await complete(current.task, reason, { donViNhan: HOSPITAL_B, transferId });
        await json(path, { method: "PATCH", ifMatch: etag,
          json: { data: { ...current, summary, completed: true } } });
      }
      return { decision: "chuyen-vien", transferId };
    }),
    summary: async (subject, transferId) => {
      const row = await transferRecord(transferId);
      if (!row?.data.completed || row.data.patientSubject !== subject) throw notFound();
      return readStoredTransfer(row.data.summary);
    },
  };
}
