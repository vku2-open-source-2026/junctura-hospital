// SPDX-FileCopyrightText: 2026 Junctura Contributors
// SPDX-License-Identifier: Apache-2.0
import { AlertBanner, Badge, Button, EmptyState, PatientBanner, Section, SelectField, Skeleton, SourceBadge, TextAreaField, TextField, formatDateTime } from "@junctura/health-ui";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ReferralFailure } from "./ReferralFailure";
import { AdmissionFailure, AdmissionForm } from "./Admissions";
import { ApiError, lookupReferral, getDemoCases, getIntakeLoad, decideReferral, type IntakeLoad, type DemoCase, type ReferralResult } from "./api";
import type { OidcSettings } from "./auth";

type State = { kind: "idle" } | { kind: "loading"; patientSubject: string } | { kind: "success"; value: ReferralResult } | { kind: "error"; code: string; patientSubject: string };
const urgency = { routine: "Thông thường", urgent: "Khẩn", emergency: "Cấp cứu" };
export function Intake({ settings, demoEnabled = false, onShowQueue = () => {} }: { settings: OidcSettings; demoEnabled?: boolean; onShowQueue?: () => void }) {
  const [patientSubject, setPatientSubject] = useState("");
  const [referralId, setReferralId] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });
  const [validation, setValidation] = useState(false);
  const [examples, setExamples] = useState<DemoCase[]>([]);
  const [suggested, setSuggested] = useState<DemoCase | null>(null);
  const [load, setLoad] = useState<IntakeLoad | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoadError(false);
    getIntakeLoad(settings, controller.signal).then(value => {
      if (!controller.signal.aborted) setLoad(value);
    }).catch(() => {
      if (!controller.signal.aborted) { setLoad(null); setLoadError(true); }
    });
    return () => controller.abort();
  }, [settings.issuer, settings.clientId, revision]);
  const refreshLoad = () => setRevision(value => value + 1);
  const [demoError, setDemoError] = useState(false);
  useEffect(() => { const controller = new AbortController(); if (demoEnabled) getDemoCases(settings, controller.signal).then(value => { if (!controller.signal.aborted) setExamples(value.items); }).catch(() => { if (!controller.signal.aborted) setDemoError(true); }); return () => controller.abort(); }, [demoEnabled, settings.issuer, settings.clientId]);
  const pending = useRef<AbortController | null>(null);
  const generation = useRef(0);
  useEffect(() => () => { generation.current++; pending.current?.abort(); }, []);
  const invalidate = () => { generation.current++; pending.current?.abort(); setState({ kind: "idle" }); setValidation(false); setSuggested(null); };
  async function submit(event: FormEvent) {
    event.preventDefault();
    const subject = patientSubject.trim().toLowerCase();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(subject) || !referralId.trim()) { setValidation(true); return; }
    pending.current?.abort();
    const controller = new AbortController(); pending.current = controller;
    const request = ++generation.current;
    setState({ kind: "loading", patientSubject: subject });
    try {
      const value = await lookupReferral(settings, { patientSubject: subject, referralId: referralId.trim() }, controller.signal);
      if (request !== generation.current) return;
      if (value.patientSubject !== subject || value.referralId !== referralId.trim()) throw new Error("context mismatch");
      setState({ kind: "success", value });
    } catch (error) {
      if (request !== generation.current || controller.signal.aborted) return;
      setState({ kind: "error", patientSubject: subject, code: error instanceof ApiError ? error.code : error instanceof DOMException && error.name === "TimeoutError" ? "referral_timeout" : "request_failed" });
    }
  }
  const activeSubject = state.kind === "loading" || state.kind === "error" ? state.patientSubject : state.kind === "success" ? state.value.patientSubject : null;
  return <div className="space-y-6">
    <Section title="Tải tiếp nhận · Bệnh viện A">
      {load ? <p>Số ca đang chờ: <strong>{load.waiting}</strong> · Ngưỡng quá tải: {load.threshold}</p>
        : loadError ? <p>Chưa đọc được số ca đang chờ.</p> : <p>Đang đọc số ca đang chờ…</p>}
      {load?.overloaded && <AlertBanner level="warning" title="Nhóm đang quá tải">Cân nhắc Chuyển viện sau khi đối chiếu phiếu.</AlertBanner>}
      <Button variant="secondary" onClick={refreshLoad}>Làm mới bảng tải</Button>
    </Section>
    {activeSubject && <>
      <PatientBanner name="Họ tên: Chưa rõ" recordId={activeSubject} allergy={{ state: "unavailable", reason: "Xem dị ứng trong kết quả hồ sơ." }}
        extra={<><span>Năm sinh: Chưa rõ</span><span>Giới: Chưa rõ</span></>} />
    </>}

    {demoEnabled && <Section title="Thử bằng dữ liệu giả lập" description="Chọn tình huống để điền mã mẫu, sau đó bấm Tra cứu phiếu. Việc chọn mẫu không cấp quyền truy cập.">
      <div className="flex flex-wrap gap-2">{examples.map(item => <Button key={item.patientSubject} variant="secondary" onClick={() => { invalidate(); setSuggested(item); setPatientSubject(item.patientSubject); setReferralId(item.referralId); }}>{item.label}</Button>)}</div>
      {demoError && <p className="text-sm text-muted">Chưa tải được ca mẫu. Kiểm tra đăng nhập và chuẩn bị demo trước.</p>}
    </Section>}
    <Section title="Tra cứu phiếu chuyển tuyến" description="Dùng mã định danh Junctura do người bệnh cung cấp cùng mã phiếu của trạm y tế.">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 lg:grid-cols-2">
          <TextField label="Mã định danh Junctura của người bệnh" hint="Mã định danh do người bệnh cung cấp; không phải họ tên hay mã BHYT." required autoComplete="off" spellCheck={false}
            value={patientSubject} onChange={event => { invalidate(); setPatientSubject(event.target.value.trim()); }} error={validation ? "Kiểm tra và nhập lại mã định danh Junctura do người bệnh cung cấp." : undefined} />
          <TextField label="Mã phiếu chuyển tuyến" hint="Ví dụ CT-2026-000123; nhập đúng mã do trạm cung cấp." required autoComplete="off" maxLength={64}
            value={referralId} onChange={event => { invalidate(); setReferralId(event.target.value); }} />
        </div>
        <p className="text-sm text-muted">Mục đích: tiếp nhận chuyển tuyến. Junctura kiểm tra quyền và đồng thuận, ghi nhật ký mỗi lần gọi. Phiếu này không cho phép truy cập cấp cứu.</p>
        <Button type="submit" loading={state.kind === "loading"} disabled={state.kind === "loading"}>{state.kind === "loading" ? "Đang tra cứu…" : "Tra cứu phiếu"}</Button>
      </form>
    </Section>
    {state.kind === "idle" && <EmptyState title="Chưa tra cứu phiếu">Nhập hai mã ở trên để xem phiếu qua Junctura. Chưa có hồ sơ nào được tiếp nhận vào hàng đợi.</EmptyState>}
    {state.kind === "loading" && <Skeleton lines={5} />}
    {state.kind === "error" && <ReferralFailure code={state.code} />}
    {state.kind === "success" && <><ReferralDetails value={state.value} />
      <IntakeDecision key={state.value.executionId} settings={settings} result={state.value} suggested={suggested}
        overloaded={load?.overloaded ?? false} refreshLoad={refreshLoad} onShowQueue={onShowQueue} /></>}
  </div>;
}
function IntakeDecision({ settings, result, suggested, overloaded, refreshLoad, onShowQueue }: {
  settings: OidcSettings; result: ReferralResult; suggested: DemoCase | null; overloaded: boolean;
  refreshLoad: () => void; onShowQueue: () => void;
}) {
  const [decision, setDecision] = useState<"tra-lai" | "chuyen-vien" | null>(null);
  const [reason, setReason] = useState("");
  const [destination, setDestination] = useState("");
  const [busy, setBusy] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [resolved, setResolved] = useState<{ transferId?: string } | null>(null);
  const [error, setError] = useState<unknown>(null);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);
  if (resolved) return <AlertBanner level="info" title={resolved.transferId ? "Đã chuyển viện" : "Đã trả lại"}>
    {resolved.transferId ? `Bệnh viện B · Phiếu ${resolved.transferId}` : "Phiếu đã được trả về đơn vị gửi."}
  </AlertBanner>;
  function choose(value: typeof decision) {
    setDecision(value); setReason(""); setDestination(""); setError(null);
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!decision) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true); setError(null);
    try {
      const outcome = await decideReferral(settings, { patientSubject: result.patientSubject, referralId: result.referralId,
        decision, reason: reason.trim(), ...(decision === "chuyen-vien" ? { destination } : {}) }, controller.signal);
      if (!controller.signal.aborted) { setResolved(outcome); refreshLoad(); }
    } catch (failure) { if (!controller.signal.aborted) setError(failure); }
    finally { if (!controller.signal.aborted) setBusy(false); }
  }
  return <>
    {!decision && <AdmissionForm settings={settings} result={result} suggested={suggested} onShowQueue={onShowQueue}
      onAccepted={result.bundle ? () => { setAccepted(true); refreshLoad(); } : undefined} />}
    {Boolean(result.bundle) && !accepted && <Section title="Quyết định chuyển tuyến">
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" disabled={busy} onClick={() => choose("tra-lai")}>Trả lại</Button>
        <Button variant={overloaded ? undefined : "secondary"} disabled={busy} onClick={() => choose("chuyen-vien")}>Chuyển viện</Button>
      </div>
      {decision && <form onSubmit={submit} className="space-y-4">
        {decision === "chuyen-vien" ? <>
          <SelectField label="Bệnh viện nhận" value={destination} onChange={event => setDestination(event.target.value)}
            disabled={busy} options={[{value:"", label:"Chọn bệnh viện"}, {value:"benh-vien-b", label:"Bệnh viện B"}]} />
          <SelectField label="Lý do chuyển viện" value={reason} onChange={event => setReason(event.target.value)}
            disabled={busy} options={[{value:"",label:"Chọn lý do"}, {value:"qua-tai",label:"Quá tải"},
              {value:"nguoi-benh-yeu-cau",label:"Người bệnh yêu cầu"}]} />
        </> : <TextAreaField label="Lý do trả lại" value={reason} required maxLength={200} disabled={busy}
          onChange={event => setReason(event.target.value)} />}
        <Button type="submit" loading={busy} disabled={busy || !reason.trim() || (decision === "chuyen-vien" && !destination)}>
          {decision === "chuyen-vien" ? "Xác nhận chuyển viện" : "Xác nhận trả lại"}
        </Button>
        <Button variant="secondary" disabled={busy} onClick={() => choose(null)}>Quay lại</Button>
      </form>}
      {error ? <AdmissionFailure error={error} /> : null}
    </Section>}
  </>;
}
export function ReferralDetails({ value }: { value: ReferralResult }) {
  const item = value.referral;
  const allergies = value.allergies?.entry.map(entry => entry.resource).filter(resource => resource.resourceType === "AllergyIntolerance");
  return <Section title={`Phiếu ${item.referralId}`} description="Kết quả tra cứu; chưa xác nhận tiếp nhận vào hàng đợi.">
    <div className="flex flex-wrap gap-2"><SourceBadge source="Clinic" unit={item.fromFacility} /><Badge>{value.bundle ? "Lượt khám nguồn" : "Phát hành"} {formatDateTime(item.issuedAt)}</Badge>
      <Badge tone={item.urgency === "routine" ? "neutral" : "warn"}>Mức khẩn: {urgency[item.urgency]}</Badge></div>
    <p className="text-sm text-muted">Nhận qua Junctura lúc {formatDateTime(value.receivedAt)}. Họ tên, năm sinh và giới trong phiếu do nơi chuyển cung cấp; vẫn cần đối chiếu định danh trực tiếp trước khi tiếp nhận.</p>
    <dl className="grid gap-4 rounded-lg border border-line bg-surface p-4 sm:grid-cols-2">
      {[ ["Người bệnh", [value.patient?.name, value.patient?.birthDate && `sinh ${value.patient.birthDate}`, value.patient?.gender && ({ male: "nam", female: "nữ" } as Record<string, string>)[value.patient.gender]].filter(Boolean).join(" · ")],
        ["Nơi chuyển", item.fromFacility], ["Nơi nhận", item.toFacility === "benh-vien-a" ? "Bệnh viện A" : item.toFacility], ["Lý do chuyển", item.reason],
        ["Chẩn đoán sơ bộ", item.provisionalDiagnosis.name],
        ["Bệnh lý đang theo dõi", value.chronicConditions?.map(c => c.since ? `${c.name} (từ ${c.since.slice(0, 4)})` : c.name).join("; ")],
        ["Xử trí đã làm", item.treatmentGiven],
        ["Dị ứng", allergies?.map(allergy => allergy.code?.text ?? allergy.code?.coding?.[0]?.code ?? "Chưa rõ").join(", ")] ].map(([label, text]) => <div key={label} className="min-w-0"><dt className="text-sm text-muted">{label}</dt><dd className="whitespace-pre-wrap break-words text-ink">{text || "Chưa rõ"}</dd></div>)}
    </dl>
    <AlertBanner level="info" title="Đối chiếu trước khi tiếp nhận">Mức khẩn trên phiếu do nơi chuyển cung cấp. Đối chiếu người bệnh và dùng mục Xác nhận tiếp nhận bên dưới để tạo lượt chờ khám.</AlertBanner>
  </Section>;
}
