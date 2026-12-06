<!-- SPDX-FileCopyrightText: 2026 Junctura Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->
# Cấu hình và vận hành Junctura Hospital

## Chuẩn bị môi trường

Chọn phiên bản Hospital và DX-OS theo manifest Suite. Đặt hai checkout `junctura-health` và `junctura-dxos` cạnh Hospital hoặc đặt đường dẫn tương ứng. Cần Docker và Docker Compose khi chạy Core, Hospital hoặc provider bằng container. [Phiên bản và kiểm checksum bản phát hành](WALKTHROUGHS.md#bắt-đầu-theo-vai)

Dùng hướng dẫn chạy thử để chuẩn bị tài khoản, đơn vị và dữ liệu giả lập. Luồng chuyển tuyến, khám, kê đơn và cấp cứu cần C4A với provider HTTPS của Clinic hoạt động. Hàng đợi cần đăng định nghĩa BPMN bằng phiên quản trị tenant và gắn policy đơn vị. [Chuẩn bị Core và Health](WALKTHROUGHS.md#chuẩn-bị-core-và-health) · [Điều kiện liên thông](WALKTHROUGHS.md#điều-kiện-chạy-liên-thông-local) · [Đăng BPMN và chuẩn bị tiếp nhận](WALKTHROUGHS.md#chuẩn-bị-quy-trình-và-thử-dễ-hiểu)

## Biến môi trường

Dùng bảng cấu hình trong hướng dẫn chạy thử cho các biến của Health, OIDC và HTTP. Phần đó cũng mô tả thứ tự ưu tiên và cách nạp tệp cục bộ khi chạy trực tiếp bằng Node. Issuer và client web là bắt buộc khi khởi động. Issuer dùng HTTPS hoặc HTTP loopback. `JUNCTURA_APP_ID` cần cho tiếp nhận, cấp cứu và cấu hình provider. Bật liên kết nguồn gốc bản ghi bằng cách đặt biến này cùng `JUNCTURA_CONSOLE_URL`. `PORT` ưu tiên hơn `WEB_PORT`. [Bảng cấu hình cơ bản](WALKTHROUGHS.md#cấu-hình) · [Mẫu cấu hình](../.env.example) · [Mã nạp cấu hình](../server/config.mjs)

| Biến | Khi dùng | Mặc định hoặc nguồn giá trị |
| --- | --- | --- |
| `JUNCTURA_URL`, `JUNCTURA_APP_CLIENT_ID`, `JUNCTURA_APP_CLIENT_SECRET` | Cần đủ cả ba để gọi Core. Client và secret chỉ dùng ở backend. | Cấu hình demo do Health tạo. |
| `JUNCTURA_REFERRAL_PROVIDER_APP_ID` | Xác định provider Clinic cho phiếu chuyển tuyến, tóm tắt trước khám và dị ứng. | ID trong cấu hình demo Clinic nếu có. |
| `JUNCTURA_INSURANCE_APP_ID` | Xác định bên gọi hợp lệ cho `claim-verify`. | ID trong cấu hình demo Insurance nếu có. |
| `JUNCTURA_UNIT` | Ngoài việc chọn `recipientUnit` trong helper, biến này xác định phạm vi đơn vị khi provider chạy cùng tiến trình web đọc bản ghi qua Core. | Runtime để trống. Demo Health đặt `benh-vien-x`. |
| `HOSPITAL_DEMO` | Đặt `true` để bật lựa chọn điền mẫu sau đăng nhập. | Tắt. |
| `HOSPITAL_API` | Đích proxy `/api` khi chạy Vite. | `http://127.0.0.1:5192`. |
| `JUNCTURA_DXOS_DIR` | Checkout Core cho helper vận hành và kiểm thử live. | `../junctura-dxos`. |

Cấu hình xác minh cho Pharmacy dùng `JUNCTURA_PHARMACY_APP_ID`. Để bật provider HTTPS, cần khai báo cả đường dẫn chứng chỉ lẫn đường dẫn khóa TLS. [Biến cấu hình và giá trị mặc định của provider](WALKTHROUGHS.md#provider-xác-minh-cho-pharmacy)

### Biến của Compose

| Biến | Tác dụng | Mặc định |
| --- | --- | --- |
| `HOSPITAL_PORT`, `HOSPITAL_ENV_FILE` | Cổng host và tệp cấu hình cục bộ mà Compose nạp nếu có. | `5182`, `.env`. |
| `JUNCTURA_URL_INTERNAL` | Giá trị Compose đặt cho `JUNCTURA_URL` trong container web. | `http://host.docker.internal:8080`. |
| `JUNCTURA_EDGE_NETWORK`, `JUNCTURA_PROVIDERS_NETWORK` | Mạng Core và mạng provider cho Compose provider demo. | `junctura_edge`, `junctura_providers`. |

## Cách chạy

Bản build tĩnh, Vite và Compose đều dùng cổng web `5182` theo cấu hình mặc định. Dừng tiến trình đang giữ cổng trước khi chuyển chế độ. Vite chuyển tiếp API sang backend phát triển. Compose mặc định phục vụ web và API, còn provider HTTPS chạy riêng ở `https://hospital.provider.internal:8443` trong mạng nội bộ. [Lệnh chạy Vite và Compose](WALKTHROUGHS.md#build-từ-mã-nguồn) · [Bật và dừng provider HTTPS](WALKTHROUGHS.md#provider-xác-minh-cho-pharmacy)

- Backend dùng Node.js 24, ES modules và `node:http` để phục vụ API và web tĩnh. Web dùng React, TypeScript, Vite, Tailwind CSS và thành phần của `@junctura/health-ui`. [Phụ thuộc backend](../package.json) · [Phụ thuộc web](../web/package.json)
- Ảnh container build nhiều giai đoạn và chạy bằng người dùng `node`. [Dockerfile](../Dockerfile) · [Compose web](../compose.yaml) · [Compose provider](../compose.provider-demo.yaml)
- Dùng `npm run demo:start` để bật điền mẫu. Quy trình chuẩn bị và thu hồi đồng thuận mẫu nằm trong hướng dẫn tiếp nhận. [Chạy demo tiếp nhận](WALKTHROUGHS.md#chuẩn-bị-quy-trình-và-thử-dễ-hiểu)
