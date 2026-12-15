"""Kiểm tra bộ đề trước khi đẩy lên web.

Chạy: python3 kiem-tra-de.py
Báo lỗi nếu:
- JSON hỏng, `dung` ngoài 0–3, giải thích nhắc chữ A/B/C/D;
- câu dạng liệt kê (mỗi phương án có từ 3 ý trở lên) bị LỘ ĐÁP ÁN THEO SỐ ĐÔNG:
  đáp án đúng là phương án có các ý xuất hiện nhiều nhất trong bốn phương án.
  Cách sửa: cân bằng từ khóa 50/50 (xem "Quy trình đưa đề lên web").
"""
import glob
import json
import re
import sys


def cac_y(pa):
    return [x.strip().lower() for x in re.split(r'[,;:]| và ', pa) if x.strip()]


def lo_theo_so_dong(cau):
    Y = [cac_y(p) for p in cau['pa']]
    if min(len(y) for y in Y) < 3:
        return False
    diem = [sum(sum(1 for t in Y if x in t) for x in y) / len(y) for y in Y]
    k = cau['dung']
    return diem[k] == max(diem) and sorted(diem)[-2] < diem[k]


loi = 0
for f in sorted(glob.glob('data/bo-de/*.json')):
    if f.endswith('index.json'):
        continue
    d = json.load(open(f, encoding='utf-8'))
    for i, c in enumerate(d['cau']):
        ten = f'{f} câu {i}'
        if c.get('dung') not in (0, 1, 2, 3) or len(c['pa']) != 4:
            print(ten, ': dung hoặc số phương án sai'); loi += 1
        if re.search(r'\b(phương án|đáp án) [ABCD]\b', c.get('giaiThich', '')):
            print(ten, ': giải thích nhắc chữ A/B/C/D'); loi += 1
        if lo_theo_so_dong(c):
            print(ten, ': lộ đáp án theo số đông —', c['hoi'][:60]); loi += 1

print('Không có lỗi.' if not loi else f'{loi} lỗi.')
sys.exit(1 if loi else 0)
