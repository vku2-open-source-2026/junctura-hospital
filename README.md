<!-- SPDX-FileCopyrightText: 2026 Junctura Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<div align="center">

<img src="docs/assets/logo.svg" alt="Junctura" width="88" height="88">

# Junctura Hospital

**Ứng dụng bệnh viện trong Junctura Health: xác minh phiếu chuyển tuyến từ Clinic, điều phối lượt khám, kê đơn có kiểm tra dị ứng và lập hồ sơ chi phí cho bảo hiểm.**

[![Checks](https://github.com/vku2-open-source-2026/junctura-hospital/actions/workflows/ci.yml/badge.svg)](https://github.com/vku2-open-source-2026/junctura-hospital/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![REUSE compliant](https://img.shields.io/badge/REUSE-compliant-18877A.svg)](REUSE.toml)
![Node.js 24](https://img.shields.io/badge/Node.js-24-5FA04E.svg)

[Tổng quan](#tổng-quan) · [Giao diện](#giao-diện) · [Kiến trúc](#kiến-trúc) · [Bắt đầu nhanh](#bắt-đầu-nhanh) · [Tài liệu](#tài-liệu) · [Đóng góp](#đóng-góp)

</div>

---

## Tổng quan

Khi người bệnh đến từ phòng khám, bác sĩ cần đối chiếu đúng phiếu và biết lượt nào đang chờ. Hospital tra phiếu qua DX-OS, đưa lượt đã xác nhận vào hàng đợi và lưu ghi nhận để bác sĩ dùng lại khi kê đơn hoặc lập hồ sơ chi phí.

Bản demo 0.6.0 dùng dữ liệu giả lập. Phạm vi gồm tiếp nhận, khám, kê đơn, lập hồ sơ chi phí và truy cập dữ liệu khi cấp cứu. Phát thuốc, quản lý điều trị cấp cứu, giám định và chi trả bảo hiểm nằm ngoài phạm vi.

| Ai dùng | Làm được gì |
| --- | --- |
| Bác sĩ bệnh viện | Tiếp nhận, gọi vào khám, lưu ghi nhận, kê đơn, lập hồ sơ chi phí và yêu cầu xem dữ liệu cấp cứu. |
| Người bệnh | Cấp đồng thuận cho Hospital và xem lịch sử truy cập qua MyHealth. |
| Pharmacy | Xác minh đơn do Hospital phát hành qua DX-OS. |
| Insurance | Đối chiếu mã hồ sơ chi phí và số tiền qua DX-OS. |

### Vị trí trong Junctura

Hospital là ứng dụng Tầng 3 của Junctura Health. Ứng dụng dùng giao diện và hợp đồng chung của Health, còn DX-OS (Core) ở Tầng 1 xử lý các lời gọi liên thông.

| Tầng | Gọi tới | Được gọi bởi |
| --- | --- | --- |
| Tầng 3, Junctura Health | DX-OS (Core, Tầng 1) để lưu bản ghi, chạy quy trình và gọi năng lực Clinic. | Pharmacy và Insurance gọi provider Hospital qua DX-OS. |

## Giao diện

Ảnh chụp từ bản demo, dữ liệu là dữ liệu giả lập.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/preview-1.png" alt="Trang chủ Hospital"><br><sub><b>Trang chủ Hospital</b></sub></td>
    <td width="50%"><img src="docs/screenshots/preview-2.png" alt="Một ca khám có đủ thông tin"><br><sub><b>Một ca khám có đủ thông tin</b></sub></td>
  </tr>
</table>

## Điểm nổi bật

- Tra phiếu Clinic theo mã người bệnh và mã phiếu, rồi kiểm tra lại đồng thuận khi xác nhận tiếp nhận.
- Điều phối hàng đợi bằng BPMN. Bác sĩ có thể hủy lượt đủ điều kiện kèm lý do.
- Tải tóm tắt trước khám theo yêu cầu và dùng ghi nhận đã lưu để kê đơn hoặc lập hồ sơ chi phí, kể cả sau khi kết thúc lượt.
- Kiểm tra dị ứng trước khi phát hành đơn. Pharmacy xác minh đơn qua năng lực `prescription-verify`.
- Mở tóm tắt trước khám hoặc danh sách dị ứng khi cấp cứu, với lý do, xác nhận hai bước và hậu kiểm.
- Tính tổng chi phí trên server. Insurance đối chiếu qua năng lực `claim-verify`.

## Kiến trúc

```mermaid
flowchart LR
    Web["Trình duyệt bác sĩ"] --> Hospital["Hospital"]
    Web -->|OIDC với PKCE| Core["DX-OS Core"]
    Hospital -->|Bản ghi, BPMN và gọi năng lực| Core
    Core -->|HTTPS| Clinic["Provider Clinic"]
    Pharmacy["Pharmacy"] -->|Xác minh đơn| Core
    Insurance["Insurance"] -->|Xác minh chi phí| Core
    Core -->|HTTPS với vé một lần| Provider["Provider Hospital"]
    Provider -->|Đổi vé và đọc bản ghi| Core
```

Hospital phục vụ giao diện và API nghiệp vụ. Core lưu bản ghi riêng của ứng dụng và vận hành hàng đợi BPMN. Các trao đổi liên thông tuân theo hợp đồng Health.

Luồng tiếp nhận bắt đầu khi bác sĩ đăng nhập và tra phiếu từ Clinic qua Core. Sau khi đối chiếu, bác sĩ xác nhận tiếp nhận, gọi người bệnh vào khám, lưu ghi nhận và kết thúc lượt.

- Backend xác minh token OIDC và vai trò `physician` trong danh mục Health.
- Core áp dụng phạm vi đơn vị cho bản ghi của bác sĩ. Các lần đọc từ Clinic dùng quyền ứng dụng và đồng thuận theo mục đích.
- Core kiểm tra quyền và ghi nhật ký truy cập cấp cứu để hậu kiểm. Provider xác minh đơn và chi phí bằng vé một lần. [Chi tiết API và phân quyền](docs/API.md)

Công nghệ chính gồm Node.js 24, React, TypeScript, Vite, Tailwind CSS và BPMN trên DX-OS.

## Bắt đầu nhanh

Cần Node.js 24, npm và Junctura DX-OS (Core) 0.6.0 đang chạy với tài khoản, đơn vị và dữ liệu giả lập đã chuẩn bị theo [hướng dẫn Suite 0.6.0](https://github.com/vku2-open-source-2026/junctura-health/blob/main/docs/SUITE.md) và [demo Health](https://github.com/vku2-open-source-2026/junctura-health/blob/main/demo/README.md).

1. Trong thư mục Hospital, cài phụ thuộc backend và web từ lockfile.

   ```bash
   npm ci
   npm run web:install
   ```

2. Dựng giao diện. Kết quả nằm trong `web/dist`.

   ```bash
   npm run build
   ```

3. Khởi động server rồi mở <http://localhost:5182>. Đăng nhập bằng tài khoản demo `bacsi.benhvien` để vào màn **Hàng đợi**. Mật khẩu do demo Health tạo trong `.junctura/demo/accounts.env` của Health.

   ```bash
   npm start
   ```

Chạy bộ kiểm thử backend từ gốc repo.

```bash
npm test
```

Bộ kiểm thử đọc danh mục tài khoản giả lập `seed/data/accounts.json` từ checkout Health. Mặc định checkout nằm tại `../junctura-health`. Nếu đặt ở nơi khác, trỏ `JUNCTURA_HEALTH_DIR` tới thư mục gốc của checkout Health. [Hướng dẫn kiểm thử](docs/TESTING.md#kiểm-tra-trên-checkout)

[Cấu hình checkout, chế độ phát triển và Compose](docs/CONFIGURATION.md) · [Chuẩn bị provider Clinic và dữ liệu liên thông](docs/WALKTHROUGHS.md#điều-kiện-chạy-liên-thông-local)

## Cấu trúc thư mục

```text
.                   # Repo Junctura Hospital
├── docs/           # Hướng dẫn, API, cấu hình và kiểm thử
├── scripts/        # Kiểm tra repo và trợ giúp vận hành demo
├── server/         # Backend HTTP, nghiệp vụ và provider HTTPS
├── tests/          # Kiểm thử backend và kiểm tra tích hợp tĩnh
├── web/            # Ứng dụng React
└── workflows/      # Định nghĩa BPMN tiếp nhận
```

## Tài liệu

| Tài liệu | Nội dung |
| --- | --- |
| [Cấu hình và vận hành](docs/CONFIGURATION.md) | Biến môi trường, cách chạy và thiết lập provider. |
| [API và hợp đồng](docs/API.md) | API Hospital theo nghiệp vụ, mô hình phân quyền và hợp đồng liên thông. |
| [Kiểm thử](docs/TESTING.md) | Phạm vi kiểm tra backend, web, build và liên thông. |
| [Hướng dẫn chạy thử](docs/WALKTHROUGHS.md) | Kịch bản tra phiếu, tiếp nhận, khám, kê đơn, cấp cứu và chi phí với dữ liệu giả lập. |
| [Đối chiếu nâng cấp DX-OS 0.3](docs/UPGRADE-0.3-CHECK.md) | Đối chiếu token ủy quyền, cách ly đơn vị, BPMN và API khi nâng cấp. |
| [Junctura Suite](https://github.com/vku2-open-source-2026/junctura-health/blob/main/docs/SUITE.md) | Phiên bản các thành phần và cách dựng cả bộ. |
| [Demo Junctura Health](https://github.com/vku2-open-source-2026/junctura-health/blob/main/demo/README.md) | Tài khoản, dữ liệu giả lập, OIDC và provider trong Suite. |
| [Năng lực DX-OS](https://github.com/vku2-open-source-2026/junctura-dxos/blob/main/docs/CAPABILITIES.md) | C4A, PKI, grant, đồng thuận và hậu kiểm. |
| [Lịch sử thay đổi](CHANGELOG.md) | Các thay đổi theo phiên bản. |
| [Giấy phép phụ thuộc](THIRD-PARTY.md) | Nguồn gốc mã dùng lại, giấy phép thư viện và font. |

## Đóng góp

Mở [issue trên repo Hospital](https://github.com/vku2-open-source-2026/junctura-hospital/issues) trước khi bắt đầu thay đổi.
Chạy các kiểm tra và gửi pull request theo [hướng dẫn đóng góp](CONTRIBUTING.md).
Xem [quy tắc ứng xử](CODE_OF_CONDUCT.md) và [chính sách bảo mật](SECURITY.md) để biết cách báo cáo riêng tư.

## Giấy phép

Apache-2.0. [LICENSE](LICENSE) · [NOTICE](NOTICE)
