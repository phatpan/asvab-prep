# ติวสอบ ASVAB ภาคเทคนิค

เว็บแอปฝึกทำข้อสอบ ASVAB (Electronics, Auto, Shop, Mechanical) สำหรับอ่านบนมือถือ
โจทย์ภาษาอังกฤษ + คำแปลไทย + คำอธิบายว่าทำไมถึงตอบข้อนั้น รวม 1,072 ข้อ

- ข้อสอบจริง 50 ข้อ (`data/real.json`) และแบบฝึกหัดจาก PDF 22 ข้อ (`data/practice.json`)
- ข้อสอบใหม่แนวเดียวกัน 500 ข้อ (`data/ei-*.json`, `ai-*.json`, `si-*.json`, `mc-*.json`, `calc.json`)
- ข้อสอบตามหัวข้อที่เว็บติว ASVAB บอกว่าออกบ่อย 500 ข้อ (`data/web-*.json`) เขียนขึ้นใหม่ทั้งหมด ไม่ได้คัดลอกโจทย์จากเว็บ รายการหน้าเว็บที่ใช้อ้างอิงอยู่ใน `data/sources/`

เป็นเว็บ static ล้วน ไม่มีขั้นตอน build บน Vercel

## Deploy ขึ้น Vercel

```bash
cd asvab-prep
npx vercel --prod
```

หรือ push ขึ้น GitHub แล้ว Import ใน Vercel (Framework Preset: Other, ไม่ต้องตั้ง build command)

## ทดสอบในเครื่อง

```bash
python3 -m http.server 4173
```

## แก้ไข/เพิ่มข้อสอบ

แก้ไฟล์ใน `data/` แล้วรวมไฟล์ใหม่ (แอปโหลดเฉพาะ `data/all.json`):

```bash
node scripts/build.mjs
```

`scripts/gen-calc.mjs` สร้างข้อสอบคำนวณ 150 ข้อใน `data/calc.json`
