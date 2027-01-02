---
title: "Privacy Policy | Happy English Club (HEC) Hanoi"
description: "Privacy Policy for Happy English Club (HEC), hanoienglish.com, user.hanoienglish.com, and HEC Backups — detailing student, parent, voice sample, AI service provider, photo privacy, backup encryption, and Google API Limited Use compliance."
url: https://hanoienglish.com/privacy/
language: en
generated: by tools/build-markdown.mjs, do not edit
---

Happy English Club (HEC) · Hanoi, Vietnam

# Privacy Policy

Last updated: December 31, 2026 (originally effective December 14, 2026) · Applies to hanoienglish.com, user.hanoienglish.com, and HEC Backups

## 1\. Who We Are

**Happy English Club (HEC)** (Trung tâm Ngoại ngữ Hanoi Happy English) is an English Language Arts learning center licensed by the Hanoi Department of Education and Training, located at **No. 25, Alley 242 Láng, Đống Đa, Hanoi, Vietnam**.

This Privacy Policy explains how Happy English Club collects, uses, processes, stores, protects, and deletes personal data across our public website ([https://hanoienglish.com](https://hanoienglish.com/)), our student, parent, teacher, and classroom web application ([https://user.hanoienglish.com](https://user.hanoienglish.com/)), our school reception display, and our disaster-recovery backup system (**HEC Backups**).

## 2\. Information We Collect

### A. Website & Trial Class Inquiries

- Parent/guardian name, phone number or Zalo contact, child's age or grade, and preferred schedule when you submit a trial class or camp inquiry on hanoienglish.com.

### B. Student, Family & Staff Accounts (user.hanoienglish.com)

- **Account and enrollment details:** Student name (and optional class nickname), date of birth or age band, family contact details, class enrollments, attendance registers, homework and written work submissions, placement test responses, speaking/arcade game progress, class points, and tuition billing and payment records.
- **Profile photos, custom avatars & photo privacy setting:** Students or families may upload an optional profile photo, design a custom illustrated avatar, pick a built-in character preset, or display initials only. Any student or parent can switch on **"Hide my real photo"** so the child's uploaded photo is hidden across classroom games, all class, parent, student, and school leaderboards, and the school reception TV display.
- **Consented classroom audio, voice samples & speaker embeddings ("voiceprints"):** Where a parent or guardian has provided recording consent, classroom lessons (recorded via classroom and wireless clip-on Lark microphones), speaking homework, and video submissions are processed to help teachers review speaking progress. For consented students only, short **voice roll-call samples** and teacher-confirmed speaking turns are stored on our dedicated lesson server as reference audio clips and mathematical speaker embeddings (voiceprints) solely to identify which consented child spoke during class. Parents may also opt out of having their child appear in classroom highlight clips or on the reception TV screen at any time.
- **Spoken game practice:** When a child answers aloud in interactive English games, short live speech segments are sent to our speech-recognition provider to check the spoken words or pronunciation; spoken game turns are not stored as permanent audio recordings.
- **Parent communication & report links:** When parents open a child's private report link or connect to our school Zalo Bot using a child's private link code, we store basic access timestamps and messaging links so parents receive approved lesson reports, homework notices, and reminders.

### C. Google Account & Google Drive Data (HEC Backups)

Happy English Club uses Google OAuth 2.0 (or an administrator-configured Google Drive service account) solely for authorized school administrators to store encrypted disaster-recovery database backups in a dedicated Google Drive folder (**HEC Backups**).

- **Scope requested:** Strictly limited to `https://www.googleapis.com/auth/drive.file` (per-file access to files created or opened by this app only).
- **What HEC Backups accesses:** Only the single `HEC Backups` folder and the encrypted backup archives (`.age` / `.tar.gz.age` and checksum manifests) that HEC Backups itself creates and verifies.
- **What HEC Backups NEVER accesses:** It cannot see, read, modify, or delete any other files, folders, documents, photos, emails, or personal data in any Google account.

**Google API Services User Data Policy — Limited Use Disclosure:**
Happy English Club's and HEC Backups' use and transfer to any other app of information received from Google APIs will adhere to the [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy), including the Limited Use requirements. We never use Google user data for advertising, marketing, profiling, or training generalized AI/ML models, and we never sell or transfer Google user data to third parties.

## 3\. How We Use Information & Teacher Review Safeguards

- Deliver English classes, interactive learning games, homework feedback, placement assessments, and lesson/progress reports to enrolled students and their parents/guardians.
- Transcribe consented classroom recordings and attribute speaking turns to consented students so teachers can prepare accurate per-child speaking summaries and highlights.
- **Teacher approval before publication:** AI-generated lesson reports, homework feedback, handwriting/vocabulary OCR scans, and CEFR placement or progress levels are stored strictly as **staff-only drafts**. Children and families only see reports, notes, and levels after a teacher has reviewed and approved them.
- Manage class schedules, attendance registers, teacher payroll, and family tuition invoices and bank-transfer reconciliation.
- Send parent-requested lesson reports, homework updates, and class reminders (and operational alerts to teachers) via our school app or Zalo Bot.
- Maintain encrypted, restore-tested disaster-recovery backups and protect classroom Wi-Fi and platform security in compliance with Vietnamese educational and accounting laws.

**No Selling or Behavioral Advertising:** Happy English Club does **not** sell, rent, or trade student, parent, teacher, voice, or Google user data, does not run third-party behavioral advertising on our school app, and sends API requests to AI providers solely to process school tasks—never to sell child data.

## 4\. Data Security, Backups & Encryption Key Handling

- All website, app, lesson-server, and third-party API communications are encrypted in transit using HTTPS/TLS.
- Our database enforces role-based Row-Level Security (RLS): families and students can read only their own family's private records (seeing classmates on leaderboards only as name, avatar/initials honoring photo-privacy settings, and points), and teachers are scoped to the classes they teach.
- **Client-side backup encryption:** Nightly database and file-manifest backups are assembled and restore-tested on HEC's dedicated lesson server and **encrypted with X25519 (`age`) encryption before upload** to Google Drive and Cloudflare R2, so neither storage service receives plaintext database dumps.
- **Where secrets and backup keys live:** API keys for external services are kept in access-controlled server and edge-function environment variables and never exposed in browser code or public repositories. Google Drive backup credentials (OAuth refresh token or service-account credentials) and any optional backup-verification private key configured through the school's Admin dashboard are stored in a restricted administrator-only table inside the primary database (with browser read privileges revoked and fetched over TLS only by the authorized backup server). Because a key stored inside the primary database cannot recover backups if that database itself is unavailable, the school owner maintains a separate, **independent offline copy of the private `age` recovery key** outside the database for disaster recovery.

## 5\. Service Providers That Receive School or Child Data

We transmit data only to the infrastructure, speech/AI, messaging, and payment processors actually used to operate Happy English Club, limited to the inputs needed for each feature:

- **Supabase:** Primary PostgreSQL database, user authentication, serverless edge functions, private storage buckets, and an administrator-managed encrypted standby database replica.
- **Cloudflare:** Web application delivery (Cloudflare Pages), authenticated file gateway (Cloudflare Workers), private object storage for classroom/homework media, PDFs, and encrypted backups (Cloudflare R2), speech-to-text transcription of classroom audio chunks (Cloudflare Workers AI), and classroom Wi-Fi DNS content filtering (Cloudflare Zero Trust Gateway).
- **Oracle Cloud Infrastructure (HEC Lesson Server):** Dedicated school virtual machine that processes consented classroom and wireless Lark microphone audio, runs local speech transcription, speaker diarization, and voiceprint matching, prepares highlight clips, and runs nightly encrypted backups and restore tests.
- **OpenAI:** Speech-to-text transcription, text-to-speech lesson/question audio, OCR vocabulary extraction drafts from uploaded student pages, writing/homework/placement rubric drafts, and in-app teacher/student learning assistant requests via API.
- **Anthropic (Claude):** Teacher-reviewed lesson report drafts, classroom highlight drafts, video homework rubric drafts, Teach Pip guided speaking review drafts, and student progress report drafts via API.
- **Google Cloud, Gemini & Firebase:** Gemini API text/multimodal tasks (such as OCR and teacher assistant workflows), Google Cloud Vision OCR on uploaded worksheet images, Google Cloud Text-to-Speech lesson audio, Firebase Realtime Database non-identifying live classroom refresh pulses, and administrator-authorized encrypted backups in Google Drive (`drive.file`).
- **Groq:** Whisper speech-to-text transcription of consented classroom audio segments via API, cross-checked against our other transcription engines to reduce transcription errors.
- **Microsoft Azure Cognitive Services (Speech):** Short-utterance speech recognition and pronunciation assessment when students play spoken English practice games or record speaking practice, plus text-to-speech synthesis.
- **Sapling AI & Optional Admin-Configured AI Router Providers:** Sapling AI grammar/writing diagnostics where enabled on writing tools; our server-side LLM router also supports administrator-configurable fallback providers (**DeepSeek**, **xAI**, and **OpenRouter**), which receive prompts only if explicitly enabled by a school administrator. (Dictionary and public-domain/stock-photo lookups such as DictionaryAPI, Wikimedia Commons, Openverse, Pixabay, Pexels, and Unsplash receive word queries only, never student personal data.)
- **Zalo Bot Platform:** Delivering approved lesson reports, homework notices, and class reminders to parents—and operational/upload/register alerts to teachers—who explicitly link their Zalo chat using a private code.
- **SePay:** Bank-transfer webhook notifications used to match incoming tuition transfers against family invoice codes (receives payment metadata only, never child learning media).

## 6\. Data Retention & Deletion

- **Active school records:** Retained while a student is enrolled and as needed for academic continuity or Vietnamese accounting/tax compliance.
- **Classroom lesson audio:** Raw multi-track lesson audio files in cloud storage are automatically pruned shortly after transcription and voice processing complete (typically within hours after the lesson, or up to the short administrative hold window when an administrator flags a recording to audit transcription quality).
- **Voice samples & voiceprints:** Consented roll-call voice samples and speaker embeddings are retained on the lesson server only while the child is enrolled with active parent recording consent, and are deleted promptly if a parent withdraws recording consent or requests deletion.
- **Encrypted backups:** Rolling daily encrypted backup archives are automatically pruned (after **14 days** on Google Drive and **30 days** on Cloudflare R2), with periodic monthly encrypted snapshots retained until removed by the school administrator.
- **Exercising your rights & requesting deletion:** Parents, students, or staff may request access, correction, photo hiding, withdrawal of audio/video consent, or deletion of personal data at any time using the contact details below. We respond within 7 business days.
- **Revoking Google Drive access:** A school administrator may disconnect HEC Backups and revoke Google API access at any time via [Google Account Permissions](https://myaccount.google.com/permissions).

## 7\. Children's Privacy

Happy English Club serves learners from age 4 through Grade 12. Student accounts are created and supervised by school staff with parent/guardian involvement. We collect no third-party ad-network identifiers, enforce classroom photo-privacy preferences across every leaderboard and game screen, require teacher review before any AI-drafted report or level reaches a child or parent, and give parents direct control over recording and video-display consent.

## 8\. Contact Us

If you have any questions about this Privacy Policy, wish to exercise your data privacy rights (including under Vietnam's Personal Data Protection Decree 13/2023/ND-CP), or request withdrawal of consent or deletion of data, please contact:

- **Organization:** Happy English Club (Trung tâm Ngoại ngữ Hanoi Happy English)
- **Address:** No. 25, Alley 242 Láng, Đống Đa, Hanoi, Vietnam
- **Phone / Zalo:** [+84 975 679 889](tel:+84975679889)
- **Email:** [vmoronu@gmail.com](mailto:vmoronu@gmail.com)
- **Website:** [https://hanoienglish.com](https://hanoienglish.com/)

## Tóm tắt Chính sách Quyền riêng tư (Tiếng Việt)

**Trung tâm Ngoại ngữ Hanoi Happy English (HEC)** (Số 25, ngõ 242 Láng, Đống Đa, Hà Nội) cam kết minh bạch và bảo vệ dữ liệu cá nhân của học sinh, phụ huynh và giáo viên trên website **hanoienglish.com** và ứng dụng học tập **user.hanoienglish.com**.

- **Dữ liệu học tập, mẫu giọng nói & quyền ẩn ảnh thật:** Ngoài thông tin ghi danh, điểm danh, bài tập và học phí, HEC chỉ xử lý bản ghi âm lớp học, mẫu giọng điểm danh (voice roll call) và đặc trưng giọng nói (voiceprints) đối với học sinh đã được phụ huynh đồng ý, nhằm hỗ trợ giáo viên tổng hợp phần phát biểu của từng con. Mọi nhận xét, báo cáo buổi học hoặc đánh giá trình độ do AI gợi ý đều ở trạng thái bản nháp nội bộ cho đến khi giáo viên kiểm tra và phê duyệt. Học sinh và phụ huynh có thể bật tùy chọn **"Ẩn ảnh thật"** để không hiển thị ảnh chụp của con trên trò chơi lớp học, mọi bảng xếp hạng và màn hình TV lễ tân.
- **Các đơn vị cung cấp hạ tầng & xử lý kỹ thuật:** Dữ liệu chỉ được truyền qua kết nối mã hóa tới các dịch vụ vận hành trường học gồm: **Supabase** (cơ sở dữ liệu & xác thực), **Cloudflare** (lưu trữ tệp R2, chuyển giọng nói thành văn bản Workers AI, lọc nội dung Wi-Fi lớp học), **máy chủ bài học HEC trên Oracle Cloud** (xử lý âm thanh micro Lark, nhận diện giọng nói và sao lưu), **OpenAI**, **Anthropic (Claude)**, **Google Cloud / Gemini / Vision / Firebase / Google Drive HEC Backups**, **Groq**, **Microsoft Azure Speech** (nhận diện phát âm trong trò chơi nói), **Sapling AI** (và các nhà cung cấp dự phòng do quản trị viên bật nếu có), **Zalo Bot** (gửi báo cáo khi phụ huynh tự liên kết mã riêng) và **SePay** (đối soát chuyển khoản học phí). HEC tuyệt đối không bán dữ liệu hay chạy quảng cáo theo dõi trẻ em.
- **Sao lưu mã hóa & quản lý khóa khôi phục:** Bản sao lưu hàng đêm được mã hóa bằng thuật toán X25519 (`age`) trước khi tải lên Google Drive (quyền tối thiểu `drive.file`) và Cloudflare R2. Cấu hình kết nối Google Drive và khóa kiểm tra trong trang Quản trị được lưu trong bảng hạn chế quyền quản trị viên của cơ sở dữ liệu chính (đã thu hồi quyền đọc từ trình duyệt); đồng thời chủ trường lưu giữ một **bản sao ngoại tuyến độc lập của khóa giải mã `age`** ngoài cơ sở dữ liệu để luôn khôi phục được dữ liệu khi sự cố xảy ra.
- **Quyền của phụ huynh:** Phụ huynh có thể yêu cầu xem, chỉnh sửa, ẩn ảnh, rút lại sự đồng ý ghi âm/ghi hình hoặc xóa dữ liệu giọng nói và thông tin cá nhân bất cứ lúc nào qua Zalo/Điện thoại [0975 679 889](tel:+84975679889) hoặc email [vmoronu@gmail.com](mailto:vmoronu@gmail.com).
