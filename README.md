# Ôn tập Giáo dục học

Web làm trắc nghiệm ôn tập môn Giáo dục học. Đây là trang tĩnh chạy trên GitHub Pages, ai có link cũng làm được, không cần đăng nhập.

- **Luyện tập:** chọn xong mỗi câu là thấy ngay đáp án và giải thích.
- **Ôn tập chương:** cuối mỗi phần trong mục lục (và ở màn kết quả khi vừa xong phần cuối của chương) có nút ôn lại toàn bộ câu của chương, đi lần lượt từng mục; máy nhớ chỗ đang ôn riêng cho từng chương, có thể chỉ ôn các câu đang sai.
- **Kiểm tra:** làm hết rồi nộp, sau đó chấm điểm và xem lại đáp án.
- Thứ tự câu và phương án được trộn mỗi lần làm.
- Lịch sử điểm, danh sách câu sai và bài đang làm dở được lưu trên trình duyệt của từng người.
- Có phím tắt (1–4 / A–D, Enter, mũi tên), chế độ tối, đồng hồ ở chế độ Kiểm tra.

## Cấu trúc

```
index.html                  # khung trang
giao-dien.css               # giao diện "trang sách", sáng/tối
app.js                      # logic: đề cương, luyện tập, kiểm tra, lịch sử
scrollcraft.css/.js         # thư viện hiệu ứng cuộn của trang chủ (không sửa)
data/de-cuong.json          # đề cương học phần: mã mục, tên, cấp, trọng tâm
data/bo-de/index.json       # danh sách id các bộ đề (thứ tự hiển thị)
data/bo-de/<id>.json        # một bộ đề
```

## Thêm một bộ đề mới

1. Tạo file `data/bo-de/<id>.json`. Đặt `id` theo dạng `<mã-mục>_<tên-ngắn>`, ví dụ `1-1-3_chuc-nang-nhiem-vu`.
2. Thêm `id` đó vào cuối mảng trong `data/bo-de/index.json`.
3. Commit, push lên `main`. Khoảng 1–2 phút sau, GitHub Pages sẽ cập nhật.

Định dạng một bộ đề:

```json
{
  "id": "1-1-3_chuc-nang-nhiem-vu",
  "ten": "Chức năng, nhiệm vụ, quyền hạn của giáo viên",
  "ngay": "2026-12-02",
  "cau": [
    {
      "muc": "1.1.3",
      "mucDo": "Nhận biết",
      "hoi": "Câu dẫn?",
      "pa": ["Phương án 1", "Phương án 2", "Phương án 3", "Phương án 4"],
      "dung": 2,
      "giaiThich": "Vì sao đúng, các phương án kia sai ở đâu."
    }
  ]
}
```

Quy ước các trường:

- `muc` phải là một `ma` có trong `data/de-cuong.json`. Bộ đề sẽ tự hiện dưới mọi mục mà các câu của nó thuộc về.
- `dung` là chỉ số của đáp án đúng, đếm từ 0.
- `mucDo` nhận một trong các giá trị: Nhận biết, Thông hiểu, Tình huống, Phủ định.
- `giaiThich` **không được nhắc chữ A/B/C/D**, vì web trộn phương án mỗi lần làm. Muốn nói tới một phương án thì trích nội dung của nó, ví dụ: "Thứ yếu" là đối lập.
