# Candle Quest v2.6 — Hướng dẫn Build APK / Release AAB & Kiếm tiền AdMob

Ứng dụng học đọc biểu đồ nến (**140 màn Price Action, SMC, VSA, Market Sentiment + Chế độ Biểu đồ Vô tận XAUUSD / BTCUSD / EURUSD**) song ngữ Việt–Anh, tích hợp sẵn **Google AdMob (`@capacitor-community/admob`)** và quy trình xuất bản **Google Play Release `.aab`**.

## Điểm mới ở phiên bản v2.6 (Sẵn sàng xuất bản CH Play & Kiếm tiền AdMob)
- **♾️ Chế độ Biểu đồ Vô tận (XAUUSD · BTCUSD · EURUSD):** Sinh kịch bản nến thị trường thực tế không giới hạn (Xu hướng hồi, Quét thanh khoản đảo chiều, Nén VCP phá vỡ, Bật hỗ trợ/kháng cự, Cao trào Volume Climax, Hồi về VWAP) theo đúng thang giá thật (`XAUUSD ~$2,650`, `BTCUSD ~$92,000`, `EURUSD ~1.0850`) kèm công tắc bật/tắt **VWAP & Volume Profile (VPOC)**, lưu kỷ lục chuỗi thắng vô tận riêng.
- **💰 Tích hợp hoàn chỉnh Google AdMob (`@capacitor-community/admob`):**
  - **Banner thông minh:** Chỉ hiển thị ở các màn hình tĩnh (`Trang chủ`, `Màn`, `Thư viện`), **tự động ẩn hoàn toàn** khi đang vào ván đọc nến để không che biểu đồ và tránh bấm nhầm.
  - **Interstitial nhẹ nhàng:** Chỉ hiện sau mỗi 5 ván hoàn thành (tắt hoàn toàn trong 3 ván đầu tiên của người mới).
  - **4 điểm Rewarded Video tự nguyện (đẻ tiền tốt nhất):**
    1. **❤️ Hồi sinh (+1 tim)** khi thua hết 3 tim ở Đấu trường Sinh tồn (1 lần/lượt).
    2. **⚡ +15 giây Bù giờ** khi hết giờ ở Blitz 60s (1 lần/lượt).
    3. **🎁 Nhận ×2 thưởng Nhiệm vụ ngày** trong hộp quà `🎁`.
    4. **💵 Nạp nhanh +$5,000 vốn ảo** trong mục Thống kê (hoặc nút cứu trợ khi vốn tụt dưới `$2,000`).
  - Có sẵn **mô phỏng quảng cáo 3 giây ngay trên trình duyệt web** để bạn kiểm tra luồng nhận thưởng trước khi build APK/AAB.
- **🚀 Quy trình build Release `.aab` ký số tự động cho CH Play:** Bổ sung workflow `.github/workflows/build-release-aab.yml`, file mẫu `app-ads.txt`, `PRIVACY-POLICY.md` và bộ mô tả chuẩn ASO `PLAY-STORE-ASO.md`.
- **🛡️ Hộp thoại Quyền riêng tư & Miễn trừ trách nhiệm** tích hợp sẵn trong Cài đặt theo đúng yêu cầu duyệt app của Google Play.

---

## Phần 1: Build nhanh file Debug APK để cài thử trên điện thoại
1. Đẩy toàn bộ nội dung thư mục `candle-quest-android/` lên nhánh `main` của repository GitHub.
2. Vào tab **Actions** → chọn **Build APK** → bấm **Run workflow**.
3. Đợi ~5 phút rồi tải artifact **`candle-quest-apk`** (chứa `CandleQuest-v2.6-debug.apk`).
   *(Mặc định bản Debug đang dùng mã AdMob Test chính thức của Google nên bạn có thể bấm test mọi quảng cáo an toàn mà không lo vi phạm chính sách).*

---

## Phần 2: Chuyển sang mã AdMob thật & Build file Release `.aab` đăng CH Play

### Bước 1: Tạo Keystore ký số (chỉ làm 1 lần duy nhất và lưu file `.jks` thật kỹ!)
Mở Terminal (đã cài JDK 17) và chạy:
```bash
keytool -genkey -v -keystore candlequest-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias candlequest
```
Chuyển file `.jks` sang chuỗi Base64 để đưa lên GitHub Secrets:
- **Linux / Mac:** `base64 -w 0 candlequest-release.jks`
- **Windows PowerShell:** `[Convert]::ToBase64String([IO.File]::ReadAllBytes("candlequest-release.jks")) | Set-Clipboard`

### Bước 2: Lấy 4 mã AdMob thật trong [admob.google.com](https://admob.google.com)
Tạo ứng dụng Android trên AdMob và tạo 3 đơn vị quảng cáo: **Banner**, **Interstitial**, **Rewarded**. Bạn sẽ có:
- `App ID` (`ca-app-pub-xxxx~yyyy`)
- `Banner Unit ID` (`ca-app-pub-xxxx/1111`)
- `Interstitial Unit ID` (`ca-app-pub-xxxx/2222`)
- `Rewarded Unit ID` (`ca-app-pub-xxxx/3333`)

### Bước 3: Thêm Secrets trên GitHub (Settings → Secrets and variables → Actions)
| Tên Secret | Giá trị |
|---|---|
| `KEYSTORE_BASE64` | Chuỗi Base64 của file `candlequest-release.jks` |
| `KEYSTORE_PASSWORD` | Mật khẩu keystore bạn vừa tạo |
| `KEY_ALIAS` | `candlequest` |
| `KEY_PASSWORD` | Mật khẩu key alias |
| `ADMOB_APP_ID` | Mã App ID thật từ AdMob |
| `ADMOB_BANNER_ID` | Mã Banner Unit ID thật |
| `ADMOB_INTERSTITIAL_ID` | Mã Interstitial Unit ID thật |
| `ADMOB_REWARDED_ID` | Mã Rewarded Unit ID thật |

### Bước 4: Chạy workflow xuất bản `.aab`
1. Vào GitHub → **Actions** → chọn **Build Release AAB (Google Play)** → **Run workflow**.
2. Chọn `admob_test_mode = false` (và nhập `version_code` tăng dần mỗi lần cập nhật, ví dụ `20600`).
3. Tải artifact **`candle-quest-release-aab`** (`CandleQuest-v2.6-release.aab`) và tải thẳng lên Google Play Console!

*(Xem thêm `PLAY-STORE-ASO.md` và `PRIVACY-POLICY.md` trong thư mục dự án để copy sẵn nội dung mô tả song ngữ và chính sách quyền riêng tư).*
