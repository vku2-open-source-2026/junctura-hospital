<!-- SPDX-FileCopyrightText: 2026 Junctura Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

# Junctura Hospital

**Ứng dụng bệnh viện (Tầng 3) của Junctura Health.** Bác sĩ nhận phiếu chuyển tuyến, quản lý hàng đợi, ghi nhận khám và lập đơn hoặc hồ sơ chi phí. Bệnh viện lấy đúng phần dữ liệu được phép qua DX-OS, không gọi trực tiếp hệ thống của trạm y tế.

[Thử bản demo](https://hospital.junctura.studio/) · [Bản phát hành v0.3.0](https://github.com/vku2-open-source-2026/junctura-hospital/releases/tag/v0.3.0) · [Changelog](CHANGELOG.md) · [Báo lỗi](https://github.com/vku2-open-source-2026/junctura-hospital/issues)

> Bản demo dùng dữ liệu giả lập, không dùng để điều trị, phân loại cấp cứu hay quyết định chi trả. Tính năng trên `main`, bản phát hành và bản đang deploy có thể khác nhau.

## Thử một ca chuyển tuyến

1. Đăng nhập bằng **tài khoản bác sĩ được cấp cho Hospital**. Tại **Hàng đợi**, chọn **Tiếp nhận người bệnh**. Cần cả **mã định danh Junctura của người bệnh** và **mã phiếu chuyển tuyến**, hoặc dùng mẫu có sẵn nếu bản local đã bật chế độ demo.
2. **Tra cứu phiếu**. Nếu đủ quyền và còn đồng thuận, Hospital nhận bản tóm tắt từ Clinic qua DX-OS. Nếu thiếu đồng thuận, không tiếp nhận được từ phiếu đó; đây là một kết quả hợp lệ để đối chiếu.
3. Với dữ liệu giả đã chuẩn bị, tiếp nhận → gọi vào khám → ghi nhận khám. Bước **Đã gọi vào khám** không đồng nghĩa **Đã khám xong**.

Đây là luồng **Clinic → Hospital** qua DX-OS. Hồ sơ liên thông bốn vai trong [Workspace](https://github.com/vku2-open-source-2026/junctura-workspace) bắt đầu riêng ở Workspace. Nếu đang đăng nhập bằng vai khác, đăng xuất khỏi phiên Junctura trước khi thử lại.

## Hospital dùng gì từ lõi?

| Năng lực | Hospital làm gì? | DX-OS làm gì? |
| --- | --- | --- |
| Đăng nhập và dữ liệu | Xác minh vai bác sĩ, hiển thị hàng đợi, ghi nhận khám và chi phí | Cấp định danh; lưu bản ghi của app và kiểm quyền truy cập; Hospital không có DB nghiệp vụ riêng |
| Tra cứu liên ứng dụng | Xin phiếu/tóm tắt/dị ứng đúng mục đích; cung cấp xác minh đơn cho Pharmacy và đối chiếu chi phí cho Insurance khi provider được cấu hình | Kiểm quyền ứng dụng và đồng thuận, chuyển yêu cầu tới provider, ghi nhật ký |
| Quy trình | Thực hiện thao tác tiếp nhận và gọi vào khám theo nghiệp vụ | Chạy BPMN của lượt tiếp nhận; trạng thái khám và chi phí không đồng nghĩa với trạng thái BPMN |
| Truy cập ngoại lệ | Bác sĩ nhập lý do cho dữ liệu hỗ trợ cấp cứu trong phạm vi cho phép | Áp dụng chính sách, ghi lịch sử và quản lý hậu kiểm; Hospital không duyệt ngoại lệ |

Provider `claim-verify` chỉ đối chiếu, không gửi hồ sơ bảo hiểm, phê duyệt hay thanh toán. Luồng local liên ứng dụng cần provider HTTPS, grants và đồng thuận tương ứng; chỉ mở UI không đủ.

## Dựng từ mã nguồn

**Cần:** Git, Node.js 24 và DX-OS local từ 0.3.0 trở lên; Docker Compose để dựng Core. Đặt `junctura-hospital`, `junctura-health` và `junctura-dxos` cạnh nhau. Để dựng nguyên bộ theo phiên bản ghim, xem [hướng dẫn Suite](https://github.com/vku2-open-source-2026/junctura-health/blob/main/docs/SUITE.md) thay vì kết hợp các bản phát hành mới nhất tùy ý.

1. Dựng DX-OS và chuẩn bị Health trên **môi trường thử nghiệm local** theo [hướng dẫn demo Health](https://github.com/vku2-open-source-2026/junctura-health/blob/main/demo/README.md). Hướng dẫn có bước đặt cấu hình riêng, tạo tài khoản mẫu và seed dữ liệu.
2. Trong repo Hospital, chọn tag hoặc commit muốn kiểm tra, rồi chạy:

```sh
npm ci
npm run web:install
npm run build
npm start
```

3. Mở <http://localhost:5182>. Ứng dụng đọc cấu hình do Health tạo trong `.junctura/demo/junctura-hospital.env` của repo Health; nếu hai repo không nằm cạnh nhau, đặt `JUNCTURA_HEALTH_DIR`. Xem [mẫu cấu hình](.env.example). Không đưa file env, mật khẩu hay token vào git.

**Compose**: `docker compose up --build` ở repo Hospital dựng và chạy riêng app cạnh Core đã chạy. [Compose](compose.yaml) gắn repo Health chỉ đọc; [Dockerfile](Dockerfile) dựng ảnh từ lockfile. Provider demo được cấu hình riêng trong [compose.provider-demo.yaml](compose.provider-demo.yaml).

### Kiểm thử

Sau hai bước cài thư viện ở trên:

```sh
npm run check
npm test
npm run web:test
npm run build
```

`npm run check:reuse` cần cài gói trong [requirements-reuse.txt](requirements-reuse.txt) trước. Các lệnh `test:*:live` là kiểm thử tích hợp, chỉ chạy trên Core local đã cấu hình provider và dữ liệu giả. Xem [tham chiếu kỹ thuật và các kịch bản kiểm thử](https://github.com/vku2-open-source-2026/junctura-hospital/blob/d3e57bfaa3074ed0e4848e46d67cfe587ef62167/README.md) để biết yêu cầu từng luồng, biến môi trường, endpoint và giới hạn của demo.

## Đóng góp và giấy phép

Đọc [CONTRIBUTING.md](CONTRIBUTING.md), dùng [Issues](https://github.com/vku2-open-source-2026/junctura-hospital/issues) cho lỗi có thể công khai, và xem [phụ thuộc bên thứ ba](THIRD-PARTY.md). [Apache-2.0](LICENSE) · [NOTICE](NOTICE) · [REUSE](REUSE.toml).
