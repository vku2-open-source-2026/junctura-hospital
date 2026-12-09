<!-- SPDX-FileCopyrightText: 2026 Junctura Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->
# Nhật ký thay đổi

## Unreleased

- Show the patient's identity, ongoing conditions and treatment given on referral intake (health contracts 3.2.0).
- Upgrade health contracts to 3.0.0 with text-only medications and diagnoses and registry-based allergy checks.

- Add FHIR referral intake, hospital transfers, workload monitoring, and prescription exchange for Hospital A.

- Nâng `@junctura/health-contracts` lên 1.2.0: thời hạn gọi năng lực 8 giây và phiên bản hợp đồng mới.
- Đưa nội dung giấy phép của các thành phần bên thứ ba chạy trên trình duyệt vào `THIRD-PARTY-NOTICES.txt`.

## 0.6.0

- Dùng phiên bản chung của Junctura Suite khi phát hành thành phần này.

## 0.3.1

- Bổ sung tài liệu về tiếp nhận phiếu chuyển tuyến và phân biệt việc xác minh chi phí với việc ra quyết định bảo hiểm.

- Cho phép đổi tài khoản trên màn hình cấp quyền và màn hình báo lỗi đăng nhập của Hospital.
- Hiển thị ghi nhận khám đã lưu ở chế độ chỉ đọc khi lượt khám đã kết thúc. Vẫn cho phép thao tác với đơn thuốc và chi phí sau khi kết thúc.
- Cho phép bác sĩ kết thúc lượt khám hoặc hủy lượt chưa khám nếu nêu lý do. Vẫn cho phép thao tác với đơn thuốc và chi phí sau khi kết thúc.
- Kiểm tra đơn vị dữ liệu của bên cung cấp. Đồng bộ cách đối chiếu dị ứng với Pharmacy, làm rõ yêu cầu đồng thuận khi tra cứu dị ứng và thêm mã đơn thuốc có thể sao chép để dùng trong Pharmacy.
- Bỏ khoảng trắng ở hai đầu mã định danh người bệnh được dán vào trước khi kiểm tra ở màn hình tiếp nhận và truy cập cấp cứu.
- Cho phép sửa lý do cấp cứu ngay cả ở bước xác nhận, hiển thị thời gian xem còn lại và làm rõ các trạng thái trong lịch sử.
- Hiển thị các lượt khám đã hủy riêng. Nếu gọi vào khám thất bại, hiện lỗi ngay trên dòng tương ứng trong hàng đợi.
- Làm rõ yêu cầu dùng tài khoản bác sĩ đã được cấp quyền để truy cập Hospital.

## [0.3.0] - 2026-12-04

- Thêm liên kết đến thông tin nguồn gốc hồ sơ trong bảng điều khiển Junctura.
- Tra cứu năng lực ở phạm vi toàn ứng dụng trên backend đã đăng ký để Hospital có thể đọc phiếu chuyển tuyến, tóm tắt trước khám và thông tin dị ứng khi dữ liệu được phân vùng theo đơn vị.
- Làm mới token đăng nhập sớm 30 giây khi tra cứu phiếu chuyển tuyến. Trả về `401 invalid_token` trước khi thực hiện trao đổi nếu token đã hết hạn.

## [0.2.1] - 2026-12-01

- Thêm ảnh Docker dựng qua nhiều giai đoạn và chạy bằng tài khoản không có quyền root. Thêm dịch vụ Compose chỉ lắng nghe trên địa chỉ loopback ở cổng 5182.

## [0.2.0] - 2026-12-01

- Yêu cầu Junctura DX-OS 0.3.0. Các số phiên bản 0.1.0 trước đây chưa từng được gắn thẻ hay phát hành. Đây là bản phát hành đầu tiên của Hospital.
- Nâng cấp lên Junctura DX-OS 0.3. Bản nâng cấp dùng token ủy quyền của người dùng, giới hạn hồ sơ theo đơn vị, dùng BPMN do tenant công bố, đổi tên các tuyến API và thêm mã lỗi mới.
- Issue #14: Lập hồ sơ chi phí từ ghi nhận khám. Tính tổng bằng số nguyên theo VND tại backend và lưu vào vùng dữ liệu riêng của ứng dụng trên Core.
- Health UI hỗ trợ đối chiếu người bệnh, hiển thị danh sách và trạng thái chưa có phản hồi từ bảo hiểm. Giao diện khóa thao tác và dùng lại cùng yêu cầu khi thử lại.
- Provider claim-verify kiểm tra vé Core, xác minh bên gọi là Insurance và mục đích là claim_review. Chỉ trả về matches/checkedAt.
- Dùng tiện ích riêng để giả lập đồng thuận và kiểm thử kết nối TLS theo luồng Insurance -> Core -> Hospital. Không tạo quyết định bảo hiểm hay giao dịch thanh toán.


- Issue #12: Truy cập pre-visit-summary/allergy-list qua Core trong trường hợp cấp cứu. Health UI yêu cầu nhập lý do và xác nhận qua hai bước.
- Giữ thanh thông tin cấp cứu và định danh trên màn hình khi cuộn. Hiển thị nguồn, ngày và bốn trạng thái dị ứng. Giới hạn thời gian xem ở 5 phút và bỏ hồ sơ khỏi màn hình khi kết thúc hoặc chuyển màn hình.
- Chỉ mục yêu cầu liên kết bác sĩ với lượt thực thi trên Core. Gửi lại yêu cầu không tạo thêm lượt. Hệ thống đối chiếu khi mất phản hồi và lịch sử không trả về nội dung y tế.
- Giữ quyền hậu kiểm tại Core và xử lý giới hạn chờ 5 lần. Không tự cấp quyền, duyệt hoặc xóa mục hậu kiểm.
- Trong ca minh họa, Bình chưa đồng thuận. Kiểm thử trên hệ thống đang chạy chỉ đọc nhật ký dưới danh tính Bình và để mục ở trạng thái chờ quản trị viên rà soát.


- Issue #10: Kê đơn từ ghi nhận khám. Gọi allergy-list với mục đích treatment và kiểm tra lại trước khi phát hành đơn.
- Hiển thị bốn trạng thái dị ứng. Với cảnh báo, yêu cầu nêu lý do và xác nhận riêng. Bỏ kết quả kiểm tra khi sửa nội dung đơn. Không tự điền liều lượng hoặc cách dùng.
- Lưu đơn trên Core cùng mã yêu cầu, mã đơn, hạn và bác sĩ. Đối chiếu khi mất phản hồi và hiển thị danh sách đơn đã kê.
- Provider prescription-verify dùng vé một lần qua SDK của Core. Kiểm tra người bệnh, bên gọi và năng lực được yêu cầu. Chỉ trả về dữ liệu tối thiểu theo hợp đồng.
- Chạy provider qua HTTPS cục bộ bằng Compose, không mở cổng trên máy chủ. Dùng tiện ích giả lập đồng thuận và kiểm thử trên hệ thống đang chạy từ Pharmacy qua Core.


- Issue #8: Mở hồ sơ của người bệnh đã được gọi vào khám và xem tóm tắt trước khám qua Core với mục đích điều trị.
- Hiển thị nguồn, ngày và bốn trạng thái dị ứng. Nêu rõ dị ứng nặng và đối chiếu định danh giữa hai cơ sở. Không thêm giờ vào ngày khám do trạm cung cấp.
- Lưu từng ghi nhận khám do bác sĩ nhập thành một bản riêng trên Core. Nhận diện yêu cầu gửi lại và đối chiếu khi mất phản hồi.
- Dùng tiện ích minh họa để cấp và thu hồi riêng quyền điều trị cho An. Kiểm thử bộ chuyển đổi, API, quyền, việc lưu ghi nhận khám và giao diện.


- Issue #6: Xác nhận đúng người bệnh, kiểm tra lại quyền xem phiếu và lưu lượt tiếp nhận vào Core.
- Hàng đợi đọc trạng thái BPMN từ Core, gọi người bệnh vào khám, nhận diện lượt đã có và đối chiếu khi mất phản hồi.
- Quy trình chỉ nhận khóa không chứa thông tin người bệnh. Dữ liệu hàng đợi nằm trong bộ sưu tập riêng của Hospital.
- Cung cấp dữ liệu minh họa cho cả trường hợp có và chưa có đồng thuận. Dùng tiện ích cục bộ để chuẩn bị đồng thuận và quy trình, kèm hướng dẫn kiểm thử từng bước.
- Thêm kiểm thử quyền API, chống tạo trùng, lỗi quy trình, trạng thái giao diện và đối chiếu định danh.


- Issue #4: Tra cứu phiếu referral-summary qua SDK của Core với trường purpose là referral_intake.
- Phân biệt các trường hợp thiếu đồng thuận, thiếu quyền, lỗi từ provider hoặc Core, hết thời gian chờ và dữ liệu sai hợp đồng.
- Màn Tiếp nhận dùng Health UI và hiển thị nguồn cùng ngày. Xóa kết quả khi đổi ngữ cảnh và bỏ qua kết quả trả về muộn.
- Thêm kiểm thử bộ chuyển đổi, API và giao diện. Kiểm thử toàn bộ luồng trên máy cục bộ và thu hồi đồng thuận tạm thời.


- Khởi tạo Hospital theo Issue #2, tái sử dụng khung Clinic và Health UI.
- Đăng nhập Junctura bằng PKCE. Xác minh token và tài khoản physician tại backend.
- Tạo khung cho bảy khu vực nghiệp vụ. Chưa triển khai xử lý hồ sơ.
- Thêm kiểm thử, CI và kiểm tra SPDX/REUSE.
- Dùng Vitest 4.1.12 đã vá và giữ thông báo giấy phép trong bản build.
