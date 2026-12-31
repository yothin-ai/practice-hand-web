# ซ้อมมือ · Practice Hand

เว็บซ้อมโป๊กเกอร์ cash game 6-max แบบฟรี ใช้ได้ทั้งมือถือและคอมพิวเตอร์ มีภาษาไทยและอังกฤษ
A free trainer for 6-max no-limit hold'em cash games. Works on phones and computers, in Thai and English.

## มีอะไรบ้าง · What is inside

- **ฝึกโจทย์ · Drills**: 187 ข้อ คณิตบนโต๊ะ, ภาพรวม range, เทียบมือ และการเล่นบน flop · 187 questions on table math, ranges, comparing hands and flop play
- **Preflop**: 9 จุดที่เทียบกับข้อมูลภายนอกแล้ว คือ เปิดเป็นคนแรกทั้ง 5 ที่นั่ง, HJ และ CO เจอ UTG เปิด, SB และ BB เจอ BTN เปิด · 9 spots compared with outside data: opening from all 5 seats, HJ and CO facing a UTG open, SB and BB facing a BTN open
- **Flop** และ **จนจบแฮนด์ · Full hands**: BTN กับ BB บน 24 flop เล่นกับคู่แข่งที่ใช้ผลจาก solver เดียวกัน · BTN against BB on 24 flops, against an opponent that plays the same solver results
- **Range**, **แผนฝึก · Plan**, **สถิติ · Stats**

## คำตอบมาจากไหน · Where the answers come from

คำตอบทุกข้อคำนวณด้วย solver ที่เขียนเอง ไม่ได้คัดลอก range หรือตารางจากเว็บหรือหนังสือของใคร วิธีคำนวณ ความแม่น และข้อจำกัดอยู่ในหน้า "คำตอบคำนวณอย่างไร" ของเว็บ
Every answer comes from a solver written for this project. No ranges or charts were copied from any site or book. The method, its accuracy and its limits are described on the "How the answers are made" page.

โครงการนี้ไม่เกี่ยวข้องกับ GTO Wizard หรือผู้ให้บริการ solver รายใด ลิงก์อ่านเพิ่มเติมเป็นเว็บภายนอก · Not connected with GTO Wizard or any other solver company. The further-reading links go to other sites.

## ใช้ฝึกเท่านั้น · For practice only

ไม่มีการเดิมพัน ไม่มีเงินรางวัล และไม่มีลิงก์ไปเว็บพนัน ผลฝึกเก็บในเบราว์เซอร์ของผู้ใช้เท่านั้น
No betting, no prizes, no links to gambling sites. Practice results stay in the visitor's own browser.

## เปิดในเครื่อง · Run locally

```bash
python3 -m http.server 8000
```

แล้วเปิด http://localhost:8000 · Then open http://localhost:8000

## ไฟล์ · Files

| ไฟล์ · File | หน้าที่ · Purpose |
| --- | --- |
| `index.html`, `style.css`, `app.js` | หน้าเว็บ · the page |
| `ranges.js` | ผล preflop · preflop results |
| `data/` | ผล flop · flop results |
| `drills.js` | โจทย์ที่สร้างจากผลคำนวณ · drills made from the results |
| `solver.js`, `worker.js`, `spots.js` | solver ของ turn และ river ที่ทำงานในเบราว์เซอร์ · turn and river solver that runs in the browser |
| `coach.js` | คำอธิบายใต้คำตอบ · explanations under the answers |
| `lang.js`, `sound.js` | ภาษาและเสียง · language and sound |

ฟอนต์ Kanit จาก Google Fonts (SIL Open Font License) · Kanit font from Google Fonts (SIL Open Font License).
