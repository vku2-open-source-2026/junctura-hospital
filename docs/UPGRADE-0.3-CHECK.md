<!-- SPDX-FileCopyrightText: 2026 Junctura Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

# Đối chiếu nâng cấp Junctura DX-OS 0.3.0

Ứng dụng: `junctura-hospital` (Hospital). Đối chiếu với checkout `ref-dxos` 0.3.0
(`docs/UPGRADE-0.3.md`, `docs/contracts/foundation-api.openapi.json`,
`docs/contracts/capability-api-v1.openapi.json`, `docs/CORE_API.md`); không chép
tài liệu tham chiếu vào repo.

## Tóm tắt

| Hạng mục 0.3 | Trạng thái trong Hospital |
| --- | --- |
| Token exchange cho thao tác người dùng | Đã thêm `server/core.mjs`; `/api/*` đã xác thực chạy trong ngữ cảnh bearer ủy quyền. Mọi từ chối đổi token (`not_assigned_to_app`, `unit_mismatch`, `delegation_not_allowed`, …) trả nguyên trạng cho người gọi, không hạ cấp sang token backend. SDK backend chỉ dùng cho tác vụ thuần backend (đọc định nghĩa BPMN, provider, helper). |
| Cách ly theo `resource_unit` | Bản ghi đọc/ghi bằng bearer ủy quyền nên Core gắn/giới hạn đơn vị; app không gửi đơn vị trong body/header. Tạo bản ghi gửi `Idempotency-Key`; sửa bản ghi gửi `If-Match` lấy từ `ETag`. |
| Đồng thuận theo đơn vị nhận | Helper demo dùng `recipientUnit` khi có `JUNCTURA_UNIT`; vẫn chấp nhận `consumerAppId` cũ cho môi trường chưa phân vùng. |
| BPMN do tenant đăng | `npm run workflow:setup` đăng qua `POST /v1/workflows/definitions`; bỏ gọi thẳng Flowable/engine. XML có `flowable:candidateGroups`. Policy đơn vị vẫn là bước vận hành riêng. |
| Hoàn thành tác vụ có `taskId` | `admissions.call` đọc inbox `/v1/workflows/tasks`, hoàn thành bằng `{taskId}` + `Idempotency-Key`, chờ xác nhận bất đồng bộ (`202`). |
| Route đổi tên | Dùng `/v1/exceptional-accesses`; hỗ trợ cả hình dạng mới `{tasks}` và cũ `{reviews}` khi đọc. |
| Mã lỗi mới | Lớp lỗi Core 0.3 được giữ nguyên HTTP status + `error` thay vì gộp thành lỗi 503 chung. |

## Bảng lời gọi DX-OS

### Xác thực, ủy quyền và dịch vụ nền

| Lời gọi | file:dòng | Trạng thái | Lý do |
| --- | --- | --- | --- |
| `POST /identity/realms/junctura/protocol/openid-connect/token` (client credentials, SDK) | `node_modules/@junctura/server-client/index.mjs` (`token`), dùng qua `server/core.mjs:58` | giữ | Token dịch vụ backend vẫn cần cho tác vụ không có người dùng và làm actor của token exchange. |
| `POST /v1/token-exchange` với `Authorization: Bearer <service>` và `{"subjectToken": ...}` | `server/core.mjs:65` | sửa/mới | 0.3 bắt buộc đổi token đăng nhập thành bearer ≤60 giây khi gọi Core thay mặt người dùng. Bearer mới dùng cho `/v2/*`, capability execution và workflow execution; lỗi đổi token được trả nguyên mã và fail closed. |
| `GET /protocol/openid-connect/certs` (JWKS) | `server/jwt.mjs:37` | giữ | Xác minh chữ ký token đăng nhập; không đổi hợp đồng. |
| `GET /identity/realms/junctura/protocol/openid-connect/auth|token|logout` (PKCE) | `web/src/auth.ts:46` và các hàm cùng tệp | giữ | Đăng nhập/refresh/luồng đăng xuất trình duyệt không đổi ở 0.3. |
| `POST /v1/capability-authorizations/introspect` (`redeemTicket`) | `server/prescription-provider.mjs:112` | giữ | Provider xác minh vé một lần bằng danh tính backend của Hospital, không phải thao tác người dùng. |

### Bản ghi và tệp `/v2`

| Lời gọi | file:dòng | Trạng thái | Lý do |
| --- | --- | --- | --- |
| `GET /v2/data/{collection}?limit=100` (admissions) | `server/admissions.mjs:49` | giữ | Bearer ủy quyền tự giới hạn theo `resource_unit`; hàng cũ `resource_unit = NULL` sẽ không hiện. |
| `GET /v2/data/{collection}?limit=100` (emergency) | `server/emergency.mjs:107` | giữ | Như trên; dữ liệu đọc theo đơn vị của bác sĩ. |
| `GET /v2/data/{collection}?limit=100` (examinations) | `server/examinations.mjs:109` | giữ | Như trên. |
| `GET /v2/data/{collection}?limit=100` (prescriptions) | `server/prescriptions.mjs:222` | giữ | Như trên. |
| `GET /v2/data/{collection}?limit=100` (costs) | `server/costs.mjs:145` | giữ | Như trên. |
| `GET /v2/data/{collection}?limit=100` (kiểm thử live) | `scripts/check-emergency-live.mjs:34` | giữ | Script chỉ đọc, chạy bằng token backend; không tạo quyền hay bản ghi. |
| `GET /v2/data/{collection}/{id}` (`getRecord`) | `server/admissions.mjs:81`, `server/emergency.mjs:136`, `server/emergency.mjs:156` | giữ | Đọc một bản ghi; 404 là hợp lệ khi bản ghi legacy `NULL` hoặc khác đơn vị. |
| `GET /v2/data/{collection}/{id}` lấy `ETag` trước khi sửa | `server/emergency.mjs:133` | sửa/mới | 0.3 trả `ETag` mạnh; PATCH cần `If-Match`. |
| `POST /v2/data/{collection}` (`createRecord`) | `server/admissions.mjs:117`, `server/examinations.mjs:212`, `server/prescriptions.mjs:385`, `server/costs.mjs:258`, `server/emergency.mjs:200` | sửa | Thêm `Idempotency-Key` (khóa nghiệp vụ UUID đã có) để an toàn khi Core bật `STRICT_RECORD_WRITES` và để replay không tạo bản ghi mới. |
| `PATCH /v2/data/{collection}/{id}` với `If-Match` | `server/emergency.mjs:146` | sửa | Thay PATCH không điều kiện; đọc lại `ETag` và thử lại một lần khi `412 precondition_failed` / `428 precondition_required`. |
| Object `/v2/objects` | không có | giữ (không dùng) | App chưa tải tệp lên Core; không cần đổi. |

### Workflow và BPMN

| Lời gọi | file:dòng | Trạng thái | Lý do |
| --- | --- | --- | --- |
| `GET /v1/workflows/definitions` | `server/admissions.mjs:107` | giữ | Đọc định nghĩa tenant bằng bearer backend; không có quyền publish. |
| `POST /v1/workflows/definitions` với `Idempotency-Key`, body `{xml}` | `scripts/setup-admission-workflow.mjs:94` | sửa/mới | 0.3 chỉ cho tenant tự đăng BPMN; bỏ `docker compose exec` gọi thẳng Flowable. Key ổn định theo XML. |
| `POST /v1/workflows/executions` với `{definitionId,input}` + `Idempotency-Key` | `server/admissions.mjs:111` (`startWorkflow`) | sửa | Chạy bằng bearer ủy quyền; Core chọn đơn vị gửi từ assignment/policy, app không gửi tenant/đơn vị. |
| `GET /v1/workflows/executions/{id}` | `server/admissions.mjs:62` | giữ | Đọc trạng thái execution; với bearer ủy quyền phải là người tham gia (đúng người đã start). |
| `GET /v1/workflows/tasks?definitionKey=...&limit=100` | `server/admissions.mjs:67` | mới | 0.3 bắt buộc `taskId` khi hoàn thành tác vụ nghiệp vụ; inbox trả task của đúng nhóm/đơn vị. Dùng token đăng nhập trực tiếp theo bảng route 0.3. |
| `POST /v1/workflows/executions/{id}/complete` với `{taskId}` + `Idempotency-Key` | `server/admissions.mjs:133` | sửa | Thay `{}` chỉ còn dùng cho checkpoint kỹ thuật; xử lý `202` chờ xác nhận và đọc lại execution. |
| `GET /v1/workflows/executions` (danh sách quản trị) | không có | giữ (không dùng) | App đọc từng execution và inbox; không dùng danh sách quản trị tenant cho người dùng cuối. |
| `DELETE /v1/workflows/executions/{id}` | không có | giữ (không dùng) | Không có chức năng hủy. |
| Gọi thẳng Flowable (`repository/deployments`, `repository/process-definitions`, Basic auth engine) | đã bỏ khỏi `scripts/setup-admission-workflow.mjs` | bỏ | 0.3 cấm đường tắt engine; thay bằng API tenant publish. |

### Năng lực và provider

| Lời gọi | file:dòng | Trạng thái | Lý do |
| --- | --- | --- | --- |
| `GET /v1/capabilities?limit&cursor` (`discover`) | `server/referrals.mjs:34`, `server/previsit.mjs:76` | giữ | Danh mục công khai có grant discover; dùng bearer backend vì không phải route người dùng ủy quyền. |
| `POST /v1/capability-executions` (`execute` với context purpose/dataSubject) | `server/referrals.mjs:45`, `server/previsit.mjs:102`, `scripts/check-costs-live.mjs:71`, `scripts/check-costs-live.mjs:95`, `scripts/check-prescriptions-live.mjs:72` | giữ | Bearer ủy quyền được 0.3 cho phép cho route thực thi năng lực; context giữ nguyên; script live dùng token backend. |
| `GET /v1/capability-executions/{id}` (`execution`, `waitForExecution`) | `server/referrals.mjs:49`, `server/previsit.mjs:118`, `server/emergency.mjs:289`, `scripts/check-costs-live.mjs:77`, `scripts/check-prescriptions-live.mjs:78`, `scripts/check-emergency-live.mjs:47` | giữ | Đọc kết quả execution; 0.3 cho phép bearer ủy quyền đọc execution đã tạo; script live dùng token backend. |
| `POST /v1/capability-authorizations/introspect` | `server/prescription-provider.mjs:112` | giữ | Provider backend đổi vé; không đổi hình dạng. |

### Helper vận hành local

| Lời gọi | file:dòng | Trạng thái | Lý do |
| --- | --- | --- | --- |
| `connectDemoStack` (Keycloak Admin API, OIDC password login của helper DX-OS) | `scripts/prepare-referral-demo.mjs:15`, `scripts/check-referral-live.mjs:16`, `scripts/check-emergency-live.mjs:25`, `scripts/setup-admission-workflow.mjs:39` | giữ | Chỉ dùng cho stack local/demo để đăng nhập tài khoản giả lập và lấy token; app runtime không dùng. Không thay đổi hợp đồng 0.3. |
| `GET/POST/DELETE` Keycloak Admin API để tạo phiên console-admin local kèm TOTP | `scripts/setup-admission-workflow.mjs:35-76` | mới | Helper publish BPMN cần phiên `console-admin` đúng tenant và MFA 0.3; chỉ chạy khi Core là loopback, dùng mật khẩu/OTP ngẫu nhiên và không in token/bí mật. |

### Đồng thuận, hậu kiểm và helper demo

| Lời gọi | file:dòng | Trạng thái | Lý do |
| --- | --- | --- | --- |
| `GET /v1/me/consents` | `scripts/prepare-referral-demo.mjs:47`, `scripts/prepare-referral-demo.mjs:49`, `scripts/check-emergency-live.mjs:61` | giữ | Người bệnh đọc đồng thuận của mình; `recipientUnit` được thêm vào bộ lọc/kiểm tra. |
| `POST /v1/me/consents` với `recipientUnit` (thay/bổ sung `consumerAppId`) | `scripts/prepare-referral-demo.mjs:53`, `scripts/check-referral-live.mjs:31` | sửa | 0.3 hướng đồng thuận mới theo đơn vị nhận; helper dùng `JUNCTURA_UNIT` của đơn vị tiêu thụ (Hospital cho referral/treatment, env Pharmacy/Insurance cho hai luồng kia), fallback `consumerAppId` khi chưa có. |
| `POST /v1/me/consents/{id}/revoke` | `scripts/prepare-referral-demo.mjs:40`, `scripts/check-referral-live.mjs:40` | giữ | Không đổi. |
| `GET /v1/me/data-access` | `scripts/check-emergency-live.mjs:74` | giữ | Kiểm tra nhật ký truy cập của chủ thể; không đổi. |
| `GET /v1/exceptional-accesses` | `server/emergency.mjs:268` | sửa | Thay route deprecated `/v1/emergency-accesses`; đọc `{tasks}` 0.3 và ánh xạ `valid/invalid/pending` về `justified/unjustified/pending`. |
| `GET /v1/emergency-accesses` | đã bỏ | bỏ | Alias deprecated; không còn dùng trong mã. |
| `POST /v1/emergency-accesses/{executionId}/review` | không có | giữ (không dùng) | App không tự duyệt hậu kiểm. |
| `GET /v1/me/emergency-accesses/{id}/feedback` | không có | giữ (không dùng) | Không có chức năng phản hồi của chủ thể trong app. |
| `POST /v1/me/resource-consents` / `POST /v1/resource-consent-requests` | không có | giữ (không dùng) | App chưa đọc bản ghi bằng đồng thuận tài nguyên. |

## Mã lỗi 0.3

`server/core.mjs` giữ nguyên `{error, requestId}` của Core cho các mã dưới đây và
`server/app.mjs` trả lại đúng HTTP status + `error` (thay vì đổi thành 503):

`not_assigned_to_app`, `unit_mismatch`, `capability_not_granted`,
`delegation_not_allowed`, `verified_subject_required`, `consent_missing`,
`consent_revoked`, `consent_expired`, `workflow_unit_required`,
`task_group_required`, `task_claimed`, `task_already_completed`,
`execution_pending_reconciliation`, `precondition_failed`,
`precondition_required`, `record_archived`, `unique_key_conflict`,
`resource_conflict`, `task_conflict`, `limit_exceeded`, `schema_violation`,
`idempotency_key_reused`, `invalid_cursor`, `invalid_query`, `rate_limited`,
`quota_exceeded`, `operator_required`, `write_forbidden`, `not_found`,
`workflow_unavailable`, `app_access_unavailable`, `identity_unavailable`,
`tenant_required`, `insufficient_role`, `invalid_token`.

Các mã nghiệp vụ nội bộ của app (`invalid_admission`, `emergency_request_conflict`,
`allergy_review_required`, …) giữ nguyên.

## Checklist theo UPGRADE-0.3

| Mục | Đã làm trong repo | Còn phụ thuộc stack thật |
| --- | --- | --- |
| 1. Token exchange | Có lớp trao đổi token, cache theo token đăng nhập, làm mới trước hạn; route dữ liệu/workflow dùng bearer ủy quyền; mọi từ chối fail closed. | Cần Keycloak bật Standard Token Exchange; token đăng nhập cùng client/tenant với enrollment; app có `deploymentUnits`, assignment; kiểm `expires_in`, `act`, `unit`. |
| 2. `resource_unit` | Không gửi đơn vị trong body/header; đọc/ghi bằng bearer ủy quyền; create có `Idempotency-Key`; PATCH có `If-Match`/retry. | Cần gán `resource_unit` cho dữ liệu cũ hoặc chấp nhận hàng `NULL` vô hình; kiểm 404 chéo đơn vị và `409 unique_key_conflict`. |
| 3. Đồng thuận theo đơn vị nhận | Helper dùng `recipientUnit` khi có `JUNCTURA_UNIT`; kiểm tra đồng thuận cũ theo `consumerAppId` khi chưa có đơn vị. | Cần subject binding đã xác minh và đơn vị tồn tại; kiểm `consent_missing`/`consent_revoked`. |
| 4. BPMN tenant tự đăng | `workflow:setup` gọi API publish với `Idempotency-Key`; XML có nhóm ứng viên; không gọi engine. | Cần phiên console-admin đúng tenant; cần policy `default_unit`/`allowed_units` và nhóm `hospital-physicians`; kiểm `observer`/`operator_required`. |
| 5. Hoàn thành task | Inbox + `taskId` + `202` + đọc lại execution; không dùng `{}` cho nghiệp vụ. | Cần user thuộc nhóm ứng viên và policy; kiểm `task_claimed`, `task_already_completed`. |
| 6. Route/hình dạng | `/v1/exceptional-accesses`; đọc được `{tasks}` mới và `{reviews}` cũ; operationId không ảnh hưởng vì gọi HTTP trực tiếp. | Kiểm response 0.3 thật; `404` khi execution không còn là của người đọc. |
| 7. Mã lỗi | Danh sách trên được giữ status/code; lỗi nội bộ vẫn fail-closed. | Thử một 403 (`unit_mismatch`), một 409 (`task_claimed`/`idempotency_key_reused`), một 422 (`schema_violation`). |
| 8. Migration 030–078 | Không có thay đổi schema riêng của app; dùng collection hiện có. | Chạy backup/migrate/check:schema-drift trên stack; xác nhận 078. |
| 10. Smoke test | Test tĩnh và unit test đã chạy. | Các mục còn lại trong checklist 0.3 cần stack DX-OS thật (xem `RESULT.md`). |

## Ghi chú

- App không gọi `/v1/applications`, `/v1/approvals`, `/v1/directory/*`, `/v1/audit-events` hay
  `/v1/queues/*`; các route này không cần đổi.
- `GET /v1/identity` không còn dùng trong helper workflow; danh tính backend do SDK tự lấy khi cần.
- Hợp đồng Health (`@junctura/health-contracts` 1.1.0) không đổi; input/output năng lực giữ nguyên.
- Trình duyệt không gọi thẳng DX-OS (trừ OIDC login/refresh/logout); mọi thao tác nghiệp vụ đi qua `/api/*` của Hospital.
