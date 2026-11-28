# Đóng gói bài nộp — Nhóm 10

Bài nộp là thư mục gốc `QLDAPM_Nhom_10` (ROOT) **trừ** các mục chỉ dùng cho nhóm phát triển:

| Bỏ qua | Lý do |
|---|---|
| `docs/` | Tài liệu thiết kế nội bộ (spec/plan) |
| `team/` | Hướng dẫn phân công nội bộ cho từng thành viên |
| `tools/` | Script sinh hồ sơ Office, ảnh chụp màn hình, hướng dẫn này |
| `.git/` | Lịch sử git |
| `.superpowers/` | Ghi chú làm việc của trợ lý |
| `**/node_modules/` | Thư viện cài bằng `npm install` (người chấm tự cài) |
| `**/dist/` | Bản build, sinh lại bằng `npm run build` |
| `**/target/` | Kết quả build Maven của `smart-event-api`, sinh lại bằng `./mvnw verify` |
| `.DS_Store` | File rác của macOS |

Bài nộp còn lại: `1.Bao_cao/`, `2.San_pham/` (gồm `smart-event-web/`, `smart-event-api/` và `Nhom_10_Phan_cong.xlsx`), `3.Slide/`,
`4.Tai_lieu_khac/` và các file ở gốc (ví dụ `.gitignore`).

## Trước khi đóng gói

```powershell
cd tools/office
npm install                    # lần đầu: cài pizzip, exceljs, mermaid, playwright
npx playwright install chromium # lần đầu: trình duyệt để render sơ đồ (bỏ qua nếu đã cài cho web app)
npm run build   # sinh lại 4 file hồ sơ từ content/project.mjs
npm run check   # phải in "PASS" và exit code 0
```

## Lệnh đóng gói (Windows 10 1803+ / Windows 11, PowerShell 5.1 hoặc 7)

Chạy từ thư mục gốc `QLDAPM_Nhom_10`. Lệnh chép các file cần nộp sang thư mục tạm bằng `robocopy`
(giữ nguyên cấu trúc thư mục, loại trừ theo danh sách trên), rồi nén bằng `tar.exe` (bsdtar có sẵn trong Windows).
Không dùng `Compress-Archive` của PowerShell 5.1: nó ghi tên mục trong zip bằng dấu `\`, giải nén trên macOS/Linux
sẽ ra file tên kiểu `2.San_pham\smart-event-web\...` thay vì cây thư mục. `tar.exe -a` ghi dấu `/` chuẩn.
File zip được tạo **cạnh** thư mục gốc: `..\QLDAPM_Nhom_10.zip`.

```powershell
$root  = (Get-Location).Path
$stage = Join-Path $env:TEMP 'QLDAPM_Nhom_10'
$zip   = Join-Path (Split-Path $root -Parent) 'QLDAPM_Nhom_10.zip'
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
robocopy $root $stage /E /NFL /NDL /NJH /NJS /NP `
  /XD (Join-Path $root 'docs') (Join-Path $root 'tools') (Join-Path $root 'team') (Join-Path $root '.git') (Join-Path $root '.superpowers') node_modules dist target `
  /XF .DS_Store | Out-Null
if ($LASTEXITCODE -ge 8) { throw "robocopy lỗi (mã $LASTEXITCODE)" } else { $global:LASTEXITCODE = 0 }
if (Test-Path $zip) { Remove-Item $zip -Force }
tar.exe -a -c -f $zip -C (Split-Path $stage -Parent) (Split-Path $stage -Leaf)
if ($LASTEXITCODE -ne 0) { throw "tar lỗi (mã $LASTEXITCODE)" }
Remove-Item $stage -Recurse -Force
Get-Item $zip | Select-Object FullName, Length
```

- `docs`, `tools`, `team`, `.git`, `.superpowers` chỉ bị loại ở **cấp gốc** (đường dẫn đầy đủ); `node_modules`, `dist`, `target`
  bị loại ở **mọi cấp** (tên thư mục); `.DS_Store` bị loại ở mọi cấp.
- `robocopy` trả mã 0–7 là thành công (1 = đã chép file), từ 8 trở lên là lỗi.
- Zip có một thư mục gốc `QLDAPM_Nhom_10/` bên trong.

## Kiểm tra file zip

```powershell
Add-Type -AssemblyName System.IO.Compression.FileSystem
$z = [IO.Compression.ZipFile]::OpenRead($zip)
$z.Entries | Where-Object { $_.FullName -match 'node_modules|[\\/]dist[\\/]|[\\/]target[\\/]|^QLDAPM_Nhom_10[\\/](docs|tools|team|\.git|\.superpowers)[\\/]|\.DS_Store' } | Measure-Object | Select-Object Count  # phải là 0
($z.Entries | Where-Object { $_.FullName.Contains('\') } | Measure-Object).Count  # phải là 0 (không có dấu \ trong tên mục)
$z.Entries.Count
$z.Dispose()
```

Sau khi giải nén ở máy khác: xem `2.San_pham/README.md` (chạy riêng frontend: `cd QLDAPM_Nhom_10/2.San_pham/smart-event-web; npm install; npm run dev`).
