# MEOW WARRIOR (Vercel-Ready Static Build)

โปรเจกต์จัดโครงสร้างพร้อมดีพลอยขึ้น **Vercel** ทันทีแบบ Zero-Config (`index.html` อยู่รูท, รูป `.png` ทั้ง 107 ไฟล์และเพลง `.mp3` โหลดตรงจาก `./assets/` ไม่ฝัง Base64 ขนาดใหญ่)

## โครงสร้างพร้อม Deploy บน Vercel
```text
meow-warrior/
├── index.html              # หน้าเว็บหลัก (อยู่รูทโปรเจกต์)
├── vercel.json             # ตั้งค่า Static Hosting & Asset Caching สำหรับ Vercel
├── package.json
├── src/                    # โค้ดเกมและ Manifest แบบไฟล์เบา (โหลดรูป .png จริง)
├── assets/
│   ├── sprites/            # ภาพสไปรต์ .png ทั้ง 73 ไฟล์แยกตามหมวด
│   ├── spritesheets/       # สไปรต์ชีตแอนิเมชัน .png ทั้ง 34 ชุด
│   └── audio/              # เพลงประกอบต้นฉบับ .mp3 ทั้ง 3 เพลง
├── server/                 # เซิร์ฟเวอร์ Co-op 4 คน (Node.js)
├── tests/                  # ชุดทดสอบอัตโนมัติ & บอตเล่นจริง 50 ตัว
└── docs/                   # เอกสารโปรเจกต์และรายงาน QA
```

## วิธีดีพลอยบน Vercel (3 วินาที)
1. แตกซิปแล้วอัปโหลดโฟลเดอร์ `meow-warrior/` ขึ้น GitHub หรือลากวางใน Vercel Dashboard / รัน `npx vercel --prod`
2. ตั้งค่า **Root Directory** เป็น `.` (รูทของโฟลเดอร์ที่มี `index.html`) และ **Framework Preset** เป็น `Other` (ไม่ต้องใส่ Build Command)
3. รูปภาพ `.png` ทั้ง 107 ไฟล์และเพลง `.mp3` จะโหลดครบ 100% ทันทีครับ
