<!-- SPDX-FileCopyrightText: 2026 Junctura Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->
# API và hợp đồng Junctura Hospital

## API theo nghiệp vụ

Giao diện web mở tại `/`. Tra cứu đường dẫn, JSON, mã lỗi và ví dụ theo từng nghiệp vụ trong bảng dưới đây.

| Phạm vi | Tham chiếu |
| --- | --- |
| Khởi động, đăng nhập, tra phiếu, tiếp nhận và hàng đợi | [API hiện có](WALKTHROUGHS.md#api-hiện-có) |
| Khám | [Mở lượt khám, tải tóm tắt và lưu ghi nhận](WALKTHROUGHS.md#thử-phần-khám-với-an) |
| Đơn thuốc | [Danh sách đơn, mở căn cứ, kiểm tra dị ứng và phát hành](WALKTHROUGHS.md#provider-xác-minh-cho-pharmacy) |
| Cấp cứu | [Dữ liệu mẫu, lịch sử, mở và kết thúc truy cập](WALKTHROUGHS.md#thử-với-bình-giả-lập) |
| Chi phí | [Mở căn cứ, lập và xem hồ sơ chi phí](WALKTHROUGHS.md#chi-phí-và-xác-minh-cho-bảo-hiểm-issue-14) |
| Provider Hospital | [Xác minh đơn cho Pharmacy](WALKTHROUGHS.md#provider-xác-minh-cho-pharmacy) · [Xác minh mã hồ sơ và số tiền cho Insurance](WALKTHROUGHS.md#chi-phí-và-xác-minh-cho-bảo-hiểm-issue-14) |

`GET /health` và `GET /api/config` là công khai. Các API nghiệp vụ yêu cầu Bearer token hợp lệ của bác sĩ. POST nghiệp vụ chỉ nhận `application/json` và từ chối query string. Giới hạn thân yêu cầu là 4 KiB, riêng khám và chi phí là 16 KiB, kê đơn là 32 KiB. [Mã định tuyến và kiểm tra yêu cầu](../server/app.mjs)

## Phân quyền và dữ liệu

- [Luồng đăng nhập](WALKTHROUGHS.md#build-từ-mã-nguồn) mô tả kiểm tra token và vai trò bác sĩ. Backend lấy khóa xác minh chữ ký qua JWKS. [Mã xác minh JWT](../server/jwt.mjs)
- [Ủy quyền bằng token exchange](WALKTHROUGHS.md#chuẩn-bị-core-và-health) mô tả phạm vi của bản ghi và của lời gọi năng lực Clinic. [Đồng thuận khi chạy Suite](WALKTHROUGHS.md#điều-kiện-chạy-liên-thông-local)
- [Luồng truy cập cấp cứu](WALKTHROUGHS.md#truy-cập-dữ-liệu-cấp-cứu-issue-12) mô tả điều kiện truy cập, dữ liệu trong bộ nhớ màn hình và thời hạn phiên xem. [Chỉ mục và hậu kiểm](WALKTHROUGHS.md#liên-kết-yêu-cầu-và-lịch-sử)
- [Mã provider HTTPS](../server/prescription-provider.mjs) xử lý đổi vé một lần và xác minh lời gọi từ Pharmacy hoặc Insurance.

## Hợp đồng liên thông

Hospital dùng `@junctura/server-client` để gọi Core và `@junctura/health-contracts` để kiểm tra dữ liệu. [Hợp đồng Health](https://github.com/vku2-open-source-2026/junctura-health/tree/main/contracts) · [OpenAPI năng lực DX-OS](https://github.com/vku2-open-source-2026/junctura-dxos/blob/main/docs/contracts/capability-api-v1.openapi.json) · [OpenAPI nền tảng DX-OS](https://github.com/vku2-open-source-2026/junctura-dxos/blob/main/docs/contracts/foundation-api.openapi.json)

## Giới hạn bản demo

Các luồng ghi được thiết kế cho một tiến trình ghi và giới hạn 100 bản ghi theo từng nhóm nghiệp vụ. Chưa có bảo đảm ghi đúng một lần giữa nhiều replica. [Giới hạn tiếp nhận](WALKTHROUGHS.md#tiếp-nhận-và-hàng-đợi-issue-6) · [Giới hạn ghi nhận khám](WALKTHROUGHS.md#khám-và-ghi-nhận-tại-bệnh-viện-issue-8)

Hospital chưa có màn **Lần chia sẻ dữ liệu**. Người bệnh dùng MyHealth hoặc `GET /v1/me/data-access` để xem lịch sử. Xem thêm giới hạn theo nghiệp vụ. [Năng lực](WALKTHROUGHS.md#năng-lực-còn-lại) · [Khám](WALKTHROUGHS.md#khám-và-ghi-nhận-tại-bệnh-viện-issue-8) · [Kê đơn](WALKTHROUGHS.md#kê-đơn-và-xác-minh-đơn-issue-10) · [Chi phí](WALKTHROUGHS.md#chi-phí-và-xác-minh-cho-bảo-hiểm-issue-14)
