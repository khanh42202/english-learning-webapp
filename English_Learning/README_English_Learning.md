# 📚 Cẩm Nang Vận Hành Hệ Thống Học Tiếng Anh Tối Ưu

Chào mừng bạn đến với hệ thống ghi chép và tự học tiếng Anh được thiết kế tối ưu trên **Obsidian** phối hợp cùng trợ lý **Antigravity**. Hệ thống này giúp bạn học một cách thông minh, chủ động, và cá nhân hóa sâu sắc thay vì ghi chép thụ động.

> 🤖 **Lưu ý quan trọng:** Để thiết lập vai trò trợ lý AI ghi chép và tự động tuân thủ các quy trình sửa lỗi cho các phiên làm việc sau, hãy tham khảo hoặc yêu cầu AI đọc file [[System_Instructions_for_AI|Hướng dẫn hệ thống cho AI]].

---

## 📂 1. Cấu trúc thư mục học tập
Hệ thống của bạn được chia thành 3 trụ cột cốt lõi:
1. `01_GRAMMAR/`: Chỉ ghi chép những **Cấu trúc lõi** bạn thường làm sai, kèm bẫy phòng thi. Không chép lý thuyết đại trà.
2. `02_VOCAB_&_PHRASAL_VERBS/`: Quản lý từ vựng theo **Từ gốc (Root)** hoặc **Chủ đề (Topic)** để tăng tính liên kết.
3. `03_MISTAKE_LOG/`: Sổ tay ghi chép lỗi sai (Sổ sinh tử) – Nơi lưu vết các lỗi để ôn tập hàng ngày.
4. `Templates/`: Nơi chứa các template mẫu để bạn tạo nhanh ghi chú mới.

---

## ⚙️ 2. Hướng dẫn sử dụng Template trong Obsidian
Chúng ta đã cấu hình sẵn 4 template mẫu tại thư mục `Templates/`:
- [[Templates/Template_Grammar|Template Ngữ pháp (Grammar)]]
- [[Templates/Template_Vocab_Root|Template Từ vựng theo Gốc từ (Vocab Root)]]
- [[Templates/Template_Vocab_Topic|Template Từ vựng theo Chủ đề (Vocab Topic)]]
- [[Templates/Template_Mistake_Log|Template Sổ sửa lỗi (Mistake Log)]]

*Mẹo:* Bạn nên cài đặt plugin **Templates** (mặc định của Obsidian) hoặc **Templater** (cộng đồng) và chỉ định thư mục mẫu là `English_Learning/Templates` để chèn nhanh tiêu đề và frontmatter bằng phím tắt.

---

## ⚡ 3. 🤖 Cách Prompt cho Antigravity Điền "Thịt" Vào Ghi Chú
Hệ thống này phát huy sức mạnh tối đa khi bạn kết hợp với **Antigravity**. Dưới đây là các prompt mẫu bạn có thể copy và dùng ngay:

### A. Khi học Ngữ Pháp mới
**Cách làm:** Tạo file mới từ template Grammar, ghi công thức vào phần `🎯 Công thức tổng quát`, bôi đen công thức và prompt Antigravity:
> `"Tôi vừa học cấu trúc này. Hãy phân tích 3 bẫy phổ biến nhất trong đề thi (đặc biệt là IELTS/THPT Quốc Gia nếu có) liên quan đến cấu trúc này, đưa ra 3 ví dụ nâng cao dạng Markdown có dịch nghĩa tiếng Việt."`

### B. Khi gặp Phrasal Verb mới
**Cách làm:** Mở file gốc từ tương ứng (Ví dụ: `Root_TAKE.md`), ghi cụm từ mới vào rồi prompt Antigravity:
> `"Hãy bổ sung định nghĩa tiếng Việt, phân biệt sắc thái nghĩa (register), ngữ cảnh sử dụng phù hợp trong văn phòng/học thuật và cho 2 ví dụ thực tế cho cụm từ [tên_cụm_từ]."`

### C. Phân tích lỗi sai sâu sắc
**Cách làm:** Khi làm bài tập bị sai, ném câu sai và câu đúng vào file Mistake Log của bạn, bôi đen và prompt Antigravity:
> `"Tôi đã làm sai câu này. Hãy phân tích kỹ lý do tại sao phương án của tôi lại sai về mặt bản chất ngữ pháp/ngữ nghĩa, và giải thích quy luật cốt lõi giúp tôi không lặp lại lỗi này ở các câu tương tự."`

---

## 🧠 4. Nâng cấp hệ thống: Ôn tập phản xạ (Spaced Repetition)
Trong các template, có sẵn định dạng:
`Câu hỏi / Từ vựng :: Đáp án / Nghĩa & ví dụ`

Nếu bạn cài đặt plugin **Obsidian Spaced Repetition** từ kho Community Plugins:
1. Chỉ định plugin quét thư mục `English_Learning/`.
2. Plugin sẽ tự động tạo flashcard từ các dòng có chứa dấu `::`.
3. Bạn có thể ôn tập từ vựng & cấu trúc ngữ pháp trực tiếp ngay trong Obsidian theo thuật toán lặp lại ngắt quãng (Spaced Repetition) mà không cần cài thêm Anki.

---

## 🔄 5. Quy trình 5 phút mỗi ngày (Đã tối ưu hóa)
```mermaid
flowchart TD
    A[Bắt đầu học 5 phút mỗi ngày] --> B(2 phút: Đọc lướt 03_MISTAKE_LOG trên iPad để nhớ các lỗi sai cũ)
    B --> C(Làm bài tập / Đọc báo / Học tập)
    C -->|Gặp từ/cấu trúc khó| D(Tạo file / Thêm dòng mới + Nhờ Antigravity giải thích nhanh)
    C -->|Làm bài sai| E(iPad: Chụp màn hình lỗi sai -> Đồng bộ iCloud -> Chèn vào Mistake Log)
    D --> F(Kết thúc phiên học)
    E --> F
```

*Chúc bạn học tập hiệu quả và làm chủ tiếng Anh cùng Antigravity!*
