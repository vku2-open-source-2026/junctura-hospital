<!-- SPDX-FileCopyrightText: 2026 Junctura Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->
# Kiểm thử Junctura Hospital

## Kiểm tra trên checkout

Chạy từ gốc Hospital với Node.js 24 và Git. Cài phụ thuộc backend bằng `npm ci` và phụ thuộc web bằng `npm run web:install`. Đặt `JUNCTURA_HEALTH_DIR` nếu checkout Health nằm ở vị trí khác mặc định. [Cấu hình checkout](CONFIGURATION.md#chuẩn-bị-môi-trường)

| Lệnh | Phạm vi |
| --- | --- |
| `npm run check` | Kiểm tra SPDX, tệp giấy phép, cú pháp JavaScript và quy tắc phụ thuộc. |
| `npm test` | Kiểm thử server, quyền, adapter Core, các luồng nghiệp vụ và provider. |
| `npm run web:test` | Kiểm thử đăng nhập, phiên và các màn hình bằng Vitest. |
| `npm run build` | Biên dịch TypeScript, dựng giao diện và sao chép thông báo giấy phép vào `web/dist/notices/`. |

Cài công cụ REUSE theo danh sách phụ thuộc và chạy kiểm tra SPDX/REUSE. Hướng dẫn cung cấp lệnh cho cả pip và `uv`. [Lệnh kiểm tra REUSE](WALKTHROUGHS.md#kiểm-thử-và-giấy-phép)

## Kiểm thử liên thông

Các lệnh live cần Core local, dữ liệu giả lập và điều kiện đồng thuận của từng ca. Chuẩn bị môi trường trước khi chạy. [Điều kiện chạy liên thông](WALKTHROUGHS.md#điều-kiện-chạy-liên-thông-local)

| Luồng | Lệnh, dữ liệu và kết quả mong đợi |
| --- | --- |
| Tra phiếu | [Kiểm thử trước và sau khi cấp đồng thuận cho ca An](WALKTHROUGHS.md#kiểm-thử-end-to-end-có-chủ-đích) |
| Xác minh đơn | [Kiểm thử Pharmacy, provider TLS và đơn còn hạn của An](WALKTHROUGHS.md#provider-xác-minh-cho-pharmacy) |
| Cấp cứu | [Đối chiếu yêu cầu đã tạo của Bình và nhật ký Core](WALKTHROUGHS.md#thử-với-bình-giả-lập) |
| Xác minh chi phí | [Kiểm thử Insurance, provider TLS và hồ sơ chi phí của An](WALKTHROUGHS.md#chi-phí-và-xác-minh-cho-bảo-hiểm-issue-14) |
