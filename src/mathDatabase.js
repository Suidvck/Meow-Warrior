// MEOW WARRIOR — คลังโจทย์คณิตศาสตร์ ม.ปลาย (4 เรื่อง: เซต, ตรรกศาสตร์, จำนวนจินตภาพ, วงกลมหนึ่งหน่วย)
// ระหว่างต่อสู้ = ถูก/ผิด ทฤษฎีตอบไว · จบด่าน/บอส = 4 ตัวเลือก · ร้านค้า/ปลดล็อก = ความยากตามมูลค่าของ (easy/medium/hard/extreme)
(function (root) {
  const STATIC_QUESTIONS = [
    // =========================================================================
    // COMBAT TIER: ถูก / ผิด (ทฤษฎีง่ายๆ อ่านปุ๊บตอบได้ปั๊บ ไม่ต้องคำนวณ!)
    // =========================================================================
    { id: 'tf_set_1', level: 'ม.4', topic: 'เซต', tier: 'combat', q: 'เซตว่าง (∅) ไม่มีสมาชิกเลยแม้แต่ตัวเดียว', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'เซตว่าง (∅ หรือ { }) คือเซตที่ไม่มีสมาชิกอยู่เลย จึงมีจำนวนสมาชิกเท่ากับ 0' },
    { id: 'tf_set_2', level: 'ม.4', topic: 'เซต', tier: 'combat', q: 'เซต {1, 2} และ {2, 1} เป็นเซตที่เท่ากัน', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'ลำดับของสมาชิกในเซตไม่มีผล หากมีสมาชิกเหมือนกันทุกตัวถือว่าเท่ากัน' },
    { id: 'tf_set_3', level: 'ม.4', topic: 'เซต', tier: 'combat', q: 'A ∩ B คือการเอาเฉพาะสมาชิกที่ซ้ำกันของ A และ B', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'อินเตอร์เซกชัน (∩) คือการเลือกเฉพาะสมาชิกที่อยู่ทั้งใน A และ B' },
    { id: 'tf_set_4', level: 'ม.4', topic: 'เซต', tier: 'combat', q: 'A ∪ B คือการนำสมาชิกของ A และ B มารวมกัน', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'ยูเนียน (∪) คือการนำสมาชิกทั้งหมดของ A และ B มารวมกันเป็นเซตเดียว' },
    { id: 'tf_set_5', level: 'ม.4', topic: 'เซต', tier: 'combat', q: 'เซตว่าง (∅) มีสมาชิกทั้งหมด 1 ตัว', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด เพราะเซตว่าง (∅) ไม่มีสมาชิกเลย คือ n(∅) = 0' },
    { id: 'tf_set_6', level: 'ม.4', topic: 'เซต', tier: 'combat', q: 'เซต {1, 2} กับ {1, 2, 3} เป็นเซตที่เท่ากัน', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด เพราะอีกเซตมีเลข 3 เพิ่มเข้ามา สมาชิกไม่เหมือนกันทุกตัว' },
    { id: 'tf_set_7', level: 'ม.4', topic: 'เซต', tier: 'combat', q: 'A ∩ B คือการนำสมาชิกทุกตัวของ A และ B มารวมกัน', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด การนำมารวมกันคือยูเนียน (A ∪ B) ส่วน A ∩ B คือเอาเฉพาะตัวซ้ำ' },
    { id: 'tf_set_8', level: 'ม.4', topic: 'เซต', tier: 'combat', q: 'เซตว่างไม่เป็นสับเซตของเซตใดๆ เลย', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด ตามนิยามเซตว่าง (∅) เป็นสับเซตของทุกเซตเสมอ' },

    { id: 'tf_log_1', level: 'ม.4', topic: 'ตรรกศาสตร์', tier: 'combat', q: 'ประโยคคำถาม เช่น "ไปไหนมา?" ไม่เป็นประพจน์', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'ประโยคคำถาม คำสั่ง ขอร้อง บอกค่าจริงหรือเท็จไม่ได้ จึงไม่เป็นประพจน์' },
    { id: 'tf_log_2', level: 'ม.4', topic: 'ตรรกศาสตร์', tier: 'combat', q: 'นิเสธของจริง (T) คือเท็จ (F)', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'นิเสธ (~) จะกลับค่าความจริงเป็นตรงข้ามเสมอ จาก T เป็น F' },
    { id: 'tf_log_3', level: 'ม.4', topic: 'ตรรกศาสตร์', tier: 'combat', q: 'p ∧ q (และ) จะเป็นจริงเมื่อ p และ q เป็นจริงทั้งคู่', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'ตัวเชื่อม "และ (∧)" จะเป็นจริงเพียงกรณีเดียวคือ T ∧ T = T' },
    { id: 'tf_log_4', level: 'ม.4', topic: 'ตรรกศาสตร์', tier: 'combat', q: 'p ∨ q (หรือ) จะเป็นเท็จเมื่อ p และ q เป็นเท็จทั้งคู่', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'ตัวเชื่อม "หรือ (∨)" จะเป็นเท็จเพียงกรณีเดียวคือ F ∨ F = F' },
    { id: 'tf_log_5', level: 'ม.4', topic: 'ตรรกศาสตร์', tier: 'combat', q: 'ประโยคคำสั่ง เช่น "ช่วยปิดประตูหน่อย" เป็นประพจน์', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด ประโยคคำสั่ง/ขอร้องบอกค่าจริงหรือเท็จไม่ได้ จึงไม่เป็นประพจน์' },
    { id: 'tf_log_6', level: 'ม.4', topic: 'ตรรกศาสตร์', tier: 'combat', q: 'นิเสธของเท็จ (F) คือเท็จ (F)', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด นิเสธจะกลับค่าความจริงเสมอ ดังนั้น ~F = T (จริง)' },
    { id: 'tf_log_7', level: 'ม.4', topic: 'ตรรกศาสตร์', tier: 'combat', q: 'ถ้า p เป็นจริง และ q เป็นเท็จ แล้ว p → q มีค่าเป็นจริง', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด กรณี T → F เป็นกรณีเดียวที่ "ถ้า...แล้ว" มีค่าความจริงเป็นเท็จ (F)' },
    { id: 'tf_log_8', level: 'ม.4', topic: 'ตรรกศาสตร์', tier: 'combat', q: 'p ↔ q (ก็ต่อเมื่อ) จะเป็นจริงเมื่อ p กับ q มีค่าต่างกัน', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด "ก็ต่อเมื่อ (↔)" จะเป็นจริงเมื่อทั้งสองข้างเหมือนกัน (T↔T หรือ F↔F)' },

    { id: 'tf_img_1', level: 'ม.5', topic: 'จำนวนจินตภาพ', tier: 'combat', q: 'i² มีค่าเท่ากับ −1', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'จากนิยาม i = √(−1) เมื่อยกกำลังสองจึงได้ i² = −1' },
    { id: 'tf_img_2', level: 'ม.5', topic: 'จำนวนจินตภาพ', tier: 'combat', q: 'i⁴ มีค่าเท่ากับ 1', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'i⁴ = (i²)² = (−1)² = 1' },
    { id: 'tf_img_3', level: 'ม.5', topic: 'จำนวนจินตภาพ', tier: 'combat', q: 'หน่วยจินตภาพ i นิยามมาจาก √(−1)', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'หน่วยจินตภาพ i คือนิยามของรากที่สองของ −1 หรือ √(−1)' },
    { id: 'tf_img_4', level: 'ม.5', topic: 'จำนวนจินตภาพ', tier: 'combat', q: 'สังยุค (Conjugate) ของ a + bi คือ a − bi', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'การหาสังยุคให้เปลี่ยนเฉพาะเครื่องหมายหน้าส่วนจินตภาพ (bi) เป็นตรงข้าม' },
    { id: 'tf_img_5', level: 'ม.5', topic: 'จำนวนจินตภาพ', tier: 'combat', q: 'i² มีค่าเท่ากับ 1', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด เพราะ i² = −1 ส่วนที่เท่ากับ 1 คือ i⁴' },
    { id: 'tf_img_6', level: 'ม.5', topic: 'จำนวนจินตภาพ', tier: 'combat', q: 'i⁴ มีค่าเท่ากับ −1', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด เพราะ i⁴ = (−1)² = 1' },
    { id: 'tf_img_7', level: 'ม.5', topic: 'จำนวนจินตภาพ', tier: 'combat', q: 'จำนวนจินตภาพ i เป็นจำนวนจริง', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด เพราะไม่มีจำนวนจริงใดที่ยกกำลังสองแล้วได้ −1 จึงเป็นจำนวนจินตภาพ' },
    { id: 'tf_img_8', level: 'ม.5', topic: 'จำนวนจินตภาพ', tier: 'combat', q: 'สังยุค (Conjugate) ของ 3 + 2i คือ 3 + 2i', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด ต้องกลับเครื่องหมายหน้า 2i ทำให้สังยุคของ 3 + 2i คือ 3 − 2i' },

    { id: 'tf_uc_1', level: 'ม.5', topic: 'วงกลมหนึ่งหน่วย', tier: 'combat', q: 'วงกลมหนึ่งหน่วยมีรัศมียาวเท่ากับ 1 หน่วย', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'วงกลมหนึ่งหน่วยคือวงกลมที่มีจุดศูนย์กลางที่ (0,0) และรัศมี r = 1 หน่วย' },
    { id: 'tf_uc_2', level: 'ม.5', topic: 'วงกลมหนึ่งหน่วย', tier: 'combat', q: 'จุด (x, y) บนวงกลมหนึ่งหน่วยแทนค่า (cos θ, sin θ)', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'จำง่ายๆ แกน x คือ cos θ และแกน y คือ sin θ เสมอ' },
    { id: 'tf_uc_3', level: 'ม.5', topic: 'วงกลมหนึ่งหน่วย', tier: 'combat', q: 'ค่าของ sin θ และ cos θ อยู่ระหว่าง −1 ถึง 1 เสมอ', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'เพราะวงกลมมีรัศมี 1 พิกัด x และ y จึงอยู่แค่ช่วง [−1, 1]' },
    { id: 'tf_uc_4', level: 'ม.5', topic: 'วงกลมหนึ่งหน่วย', tier: 'combat', q: 'sin²θ + cos²θ = 1 เสมอสำหรับทุกมุม θ', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'มาจากสมการวงกลม x² + y² = 1 เมื่อแทน x = cos θ, y = sin θ' },
    { id: 'tf_uc_5', level: 'ม.5', topic: 'วงกลมหนึ่งหน่วย', tier: 'combat', q: 'วงกลมหนึ่งหน่วยมีรัศมียาวเท่ากับ 2 หน่วย', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด วงกลมหนึ่งหน่วยมีรัศมียาวเท่ากับ 1 หน่วยตามชื่อ' },
    { id: 'tf_uc_6', level: 'ม.5', topic: 'วงกลมหนึ่งหน่วย', tier: 'combat', q: 'จุด (x, y) บนวงกลมหนึ่งหน่วยแทนค่า (sin θ, cos θ)', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด สลับกันอยู่! ที่ถูกต้องคือ x = cos θ และ y = sin θ → (cos θ, sin θ)' },
    { id: 'tf_uc_7', level: 'ม.5', topic: 'วงกลมหนึ่งหน่วย', tier: 'combat', q: 'ค่าของ sin θ สามารถมากกว่า 2 ได้', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด ค่า sin θ สูงสุดคือ 1 และต่ำสุดคือ −1 เท่านั้น' },
    { id: 'tf_uc_8', level: 'ม.5', topic: 'วงกลมหนึ่งหน่วย', tier: 'combat', q: 'จุดศูนย์กลางของวงกลมหนึ่งหน่วยอยู่ที่จุด (1, 1)', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด จุดศูนย์กลางของวงกลมหนึ่งหน่วยอยู่ที่จุดกำเนิด (0, 0)' },

    // =========================================================================
    // STAGE & WORLD TIER (4 ตัวเลือกง่าย-กลาง พร้อมวิธีคิด)
    // =========================================================================
    { id: 'st_set_1', level: 'ม.4', topic: 'เซต', tier: 'stage', shopDiff: 'easy', q: 'กำหนด A = {1, 2} และ B = {2, 3} ค่าของ A ∩ B คือข้อใด?', choices: ['{2}', '{1, 3}', '{1, 2, 3}', '∅'], ans: 0, explain: 'A ∩ B คือเอาเฉพาะตัวที่ซ้ำกันทั้งสองเซต ซึ่งมีแค่เลข 2 → {2}' },
    { id: 'st_set_2', level: 'ม.4', topic: 'เซต', tier: 'stage', shopDiff: 'medium', q: 'เซต A = {1, 2, 3} มีสับเซตทั้งหมดกี่เซต? (สูตร 2ⁿ)', choices: ['6', '8', '9', '12'], ans: 1, explain: 'เซต A มีสมาชิก n = 3 ตัว แทนสูตรจำนวนสับเซต 2ⁿ = 2³ = 2×2×2 = 8 เซต' },
    { id: 'st_set_3', level: 'ม.4', topic: 'เซต', tier: 'stage', shopDiff: 'medium', q: 'กำหนด n(A) = 5, n(B) = 4 และ n(A ∩ B) = 2 จงหา n(A ∪ B)', choices: ['7', '9', '11', '6'], ans: 0, explain: 'ใช้สูตร n(A ∪ B) = n(A) + n(B) − n(A ∩ B) = 5 + 4 − 2 = 7' },
    { id: 'st_set_4', level: 'ม.4', topic: 'เซต', tier: 'world', shopDiff: 'medium', q: 'กำหนด U = {1, 2, 3, 4, 5} และ A = {1, 2} ข้อใดคือ A\'?', choices: ['{1, 2}', '{3, 4, 5}', '{4, 5}', '{2, 3, 4}'], ans: 1, explain: 'A\' (คอมพลีเมนต์) คือสมาชิกใน U ที่ไม่อยู่ใน A → ตัด 1, 2 ออก เหลือ {3, 4, 5}' },

    { id: 'st_log_1', level: 'ม.4', topic: 'ตรรกศาสตร์', tier: 'stage', shopDiff: 'easy', q: 'ถ้า p เป็น T และ q เป็น F ค่าความจริงของ p → q คือ?', choices: ['จริง (T)', 'เท็จ (F)', 'สรุปไม่ได้', 'เป็นได้ทั้งคู่'], ans: 1, explain: 'ตัวเชื่อม "ถ้า...แล้ว (→)" มีกรณีเดียวที่เป็นเท็จคือ หน้าจริง หลังเท็จ (T → F = F)' },
    { id: 'st_log_2', level: 'ม.4', topic: 'ตรรกศาสตร์', tier: 'stage', shopDiff: 'easy', q: 'ถ้า p เป็น F และ q เป็น F ค่าความจริงของ p ↔ q คือ?', choices: ['จริง (T)', 'เท็จ (F)', 'สรุปไม่ได้', 'เป็นได้ทั้งคู่'], ans: 0, explain: 'ตัวเชื่อม "ก็ต่อเมื่อ (↔)" ถ้าทั้งสองข้างเหมือนกัน (F ↔ F) จะมีค่าเป็นจริง (T)' },
    { id: 'st_log_3', level: 'ม.4', topic: 'ตรรกศาสตร์', tier: 'stage', shopDiff: 'easy', q: 'นิเสธของ ~p (คือ ~(~p)) สมมูลกับข้อใด?', choices: ['p', '~p', 'T เสมอ', 'F เสมอ'], ans: 0, explain: 'การใส่นิเสธ 2 ครั้งเหมือนการกลับค่า 2 รอบ จึงกลับมาเท่ากับ p เดิม' },
    { id: 'st_log_4', level: 'ม.4', topic: 'ตรรกศาสตร์', tier: 'world', shopDiff: 'medium', q: 'ข้อใดต่อไปนี้เป็น "ประพจน์" (บอกได้ว่าจริงหรือเท็จ)?', choices: ['2 + 3 = 5', 'ช่วยปิดประตูหน่อย', 'x + 1 = 4', 'ไปกินข้าวกันไหม?'], ans: 0, explain: '2 + 3 = 5 บอกค่าความจริงได้ชัดเจนว่าเป็นจริง ส่วนข้ออื่นเป็นคำสั่ง ประโยคเปิด และคำถาม' },

    { id: 'st_img_1', level: 'ม.5', topic: 'จำนวนจินตภาพ', tier: 'stage', shopDiff: 'easy', q: 'ค่าของ √(−4) ในรูปจำนวนจินตภาพคือข้อใด?', choices: ['2i', '−2', '4i', '−2i'], ans: 0, explain: 'แยกเป็น √4 × √(−1) = 2 × i = 2i' },
    { id: 'st_img_2', level: 'ม.5', topic: 'จำนวนจินตภาพ', tier: 'stage', shopDiff: 'medium', q: 'ค่าของ i³ เท่ากับเท่าใด?', choices: ['1', '−1', 'i', '−i'], ans: 3, explain: 'i³ = i² × i = (−1) × i = −i' },
    { id: 'st_img_3', level: 'ม.5', topic: 'จำนวนจินตภาพ', tier: 'stage', shopDiff: 'easy', q: 'ค่าของ 2i + 3i เท่ากับเท่าใด?', choices: ['5i', '6i', '5i²', '−5'], ans: 0, explain: 'บวกสัมประสิทธิ์หน้า i เหมือนตัวแปรปกติ: (2 + 3)i = 5i' },
    { id: 'st_img_4', level: 'ม.5', topic: 'จำนวนจินตภาพ', tier: 'world', shopDiff: 'medium', q: 'สังยุค (Conjugate) ของ 3 + 2i คือข้อใด?', choices: ['3 − 2i', '−3 + 2i', '−3 − 2i', '2 + 3i'], ans: 0, explain: 'สังยุคให้กลับเครื่องหมายเฉพาะหน้าส่วนจินตภาพ จาก +2i เป็น −2i → 3 − 2i' },

    { id: 'st_uc_1', level: 'ม.5', topic: 'วงกลมหนึ่งหน่วย', tier: 'stage', shopDiff: 'easy', q: 'บนวงกลมหนึ่งหน่วย มุม 90° (π/2) อยู่ที่พิกัดใด?', choices: ['(1, 0)', '(0, 1)', '(−1, 0)', '(0, −1)'], ans: 1, explain: 'หมุนจาก (1, 0) ทวนเข็มนาฬิกา 90° จะขึ้นไปอยู่จุดบนสุดของวงกลมคือ (0, 1)' },
    { id: 'st_uc_2', level: 'ม.5', topic: 'วงกลมหนึ่งหน่วย', tier: 'stage', shopDiff: 'easy', q: 'บนวงกลมหนึ่งหน่วย มุม 180° (π) อยู่ที่พิกัดใด?', choices: ['(1, 0)', '(0, 1)', '(−1, 0)', '(0, −1)'], ans: 2, explain: 'หมุนทวนเข็มนาฬิกาครึ่งวงกลม 180° จะไปอยู่ฝั่งซ้ายสุดคือ (−1, 0)' },
    { id: 'st_uc_3', level: 'ม.5', topic: 'วงกลมหนึ่งหน่วย', tier: 'stage', shopDiff: 'medium', q: 'ค่าของ sin(90°) เท่ากับเท่าใด?', choices: ['0', '1', '−1', '1/2'], ans: 1, explain: 'มุม 90° อยู่ที่พิกัด (0, 1) และ sin คือค่าแกน y จึงได้ sin(90°) = 1' },
    { id: 'st_uc_4', level: 'ม.5', topic: 'วงกลมหนึ่งหน่วย', tier: 'world', shopDiff: 'medium', q: 'ค่าของ sin(30°) เท่ากับเท่าใด?', choices: ['1/2', '√3/2', '1', '0'], ans: 0, explain: 'ค่ามุมมาตรฐานที่ควรจำ: sin(30°) = 1/2 (และ cos(60°) = 1/2 เช่นกัน)' },

    // =========================================================================
    // SHOP HARD & EXTREME TIER (สำหรับซื้อของแรร์ / ตัวละครราคาสูง!)
    // =========================================================================
    { id: 'sh_hard_set_1', level: 'ม.4', topic: 'เซต', tier: 'world', shopDiff: 'hard', q: 'เซต {a, b, c, d} มี "สับเซตแท้" (ไม่นับตัวมันเอง) กี่เซต?', choices: ['14', '15', '16', '8'], ans: 1, explain: 'สับเซตทั้งหมด = 2⁴ = 16 เซต หักตัวมันเองออก 1 จะเหลือสับเซตแท้ 16 − 1 = 15 เซต' },
    { id: 'sh_hard_set_2', level: 'ม.4', topic: 'เซต', tier: 'world', shopDiff: 'hard', q: 'กำหนด n(U) = 30, n(A) = 18, n(B) = 15 และ n(A ∩ B) = 7 จงหา n((A ∪ B)\')', choices: ['4', '6', '8', '10'], ans: 0, explain: 'n(A ∪ B) = 18 + 15 − 7 = 26 ดังนั้นส่วนที่อยู่นอก A ∪ B คือ 30 − 26 = 4' },
    { id: 'sh_hard_log_1', level: 'ม.4', topic: 'ตรรกศาสตร์', tier: 'world', shopDiff: 'hard', q: 'ประพจน์ใดสมมูลกับ ~(p ∧ q) ตามกฎเดอมอร์แกน?', choices: ['~p ∨ ~q', '~p ∧ ~q', 'p ∨ q', 'p → q'], ans: 0, explain: 'กฎเดอมอร์แกน: กระจายนิเสธเข้าวงเล็บแล้วเปลี่ยน "และ (∧)" เป็น "หรือ (∨)" → ~p ∨ ~q' },
    { id: 'sh_hard_log_2', level: 'ม.4', topic: 'ตรรกศาสตร์', tier: 'world', shopDiff: 'hard', q: 'ประพจน์ใดสมมูลกับ (p → q)?', choices: ['~p ∨ q', 'p ∧ ~q', '~p ∧ q', 'q → p'], ans: 0, explain: 'สูตรสมมูลพื้นฐาน: p → q สมมูลกับ ~p ∨ q เสมอ' },
    { id: 'sh_hard_img_1', level: 'ม.5', topic: 'จำนวนจินตภาพ', tier: 'world', shopDiff: 'hard', q: 'ค่าสัมบูรณ์ |3 + 4i| เท่ากับเท่าใด?', choices: ['5', '7', '12', '25'], ans: 0, explain: 'สูตร |a + bi| = √(a² + b²) = √(3² + 4²) = √(9 + 16) = √25 = 5' },
    { id: 'sh_hard_img_2', level: 'ม.5', topic: 'จำนวนจินตภาพ', tier: 'world', shopDiff: 'hard', q: 'ค่าของ (2 + 3i)(2 − 3i) เท่ากับเท่าใด?', choices: ['13', '5', '−5', '13i'], ans: 0, explain: 'ผลต่างกำลังสอง: 2² − (3i)² = 4 − 9(−1) = 4 + 9 = 13' },
    { id: 'sh_hard_img_3', level: 'ม.5', topic: 'จำนวนจินตภาพ', tier: 'world', shopDiff: 'hard', q: 'ค่าของ i²⁵ เท่ากับเท่าใด?', choices: ['i', '−1', '−i', '1'], ans: 0, explain: 'นำ 25 หารด้วย 4 ได้เศษ 1 ดังนั้น i²⁵ = i¹ = i' },
    { id: 'sh_hard_uc_1', level: 'ม.5', topic: 'วงกลมหนึ่งหน่วย', tier: 'world', shopDiff: 'hard', q: 'ค่าของ cos(120°) เท่ากับเท่าใด?', choices: ['−1/2', '1/2', '−√3/2', '√3/2'], ans: 0, explain: '120° อยู่ในจตุภาคที่ 2 (cos ติดลบ) มุมอ้างอิง 60° → −cos(60°) = −1/2' },
    { id: 'sh_hard_uc_2', level: 'ม.5', topic: 'วงกลมหนึ่งหน่วย', tier: 'world', shopDiff: 'hard', q: 'ค่าของ sin(150°) เท่ากับเท่าใด?', choices: ['1/2', '−1/2', '√3/2', '−√3/2'], ans: 0, explain: '150° อยู่ในจตุภาคที่ 2 (sin เป็นบวก) มุมอ้างอิง 30° → +sin(30°) = 1/2' },

    { id: 'sh_ext_set_1', level: 'ม.4', topic: 'เซต', tier: 'world', shopDiff: 'extreme', q: 'นักเรียน 40 คน ชอบแมว 25 คน ชอบหมา 20 คน ไม่ชอบเลย 5 คน ชอบทั้งคู่กี่คน?', choices: ['10', '12', '8', '15'], ans: 0, explain: 'คนที่ชอบอย่างน้อย 1 อย่าง = 40 − 5 = 35 คน → ชอบทั้งคู่ = 25 + 20 − 35 = 10 คน' },
    { id: 'sh_ext_log_1', level: 'ม.4', topic: 'ตรรกศาสตร์', tier: 'world', shopDiff: 'extreme', q: 'ถ้า (p → q) มีค่าเป็นเท็จ แล้ว (~p ∨ q) จะมีค่าความจริงเป็นใด?', choices: ['เท็จ (F)', 'จริง (T)', 'สรุปไม่ได้', 'ขึ้นกับ r'], ans: 0, explain: 'เพราะ ~p ∨ q สมมูลกับ p → q เมื่อ p → q เป็นเท็จ ~p ∨ q จึงต้องเป็นเท็จด้วย' },
    { id: 'sh_ext_img_1', level: 'ม.5', topic: 'จำนวนจินตภาพ', tier: 'world', shopDiff: 'extreme', q: 'ค่าของ i + i² + i³ + i⁴ เท่ากับเท่าใด?', choices: ['0', '1', '−1', '2i'], ans: 0, explain: 'แทนค่าทีละตัว: i + (−1) + (−i) + 1 = 0 (ผลบวก 4 พจน์เรียงกันของ i เป็น 0 เสมอ)' },
    { id: 'sh_ext_img_2', level: 'ม.5', topic: 'จำนวนจินตภาพ', tier: 'world', shopDiff: 'extreme', q: 'ค่าสัมบูรณ์ |5 − 12i| เท่ากับเท่าใด?', choices: ['13', '17', '7', '15'], ans: 0, explain: '|5 − 12i| = √(5² + (−12)²) = √(25 + 144) = √169 = 13' },
    { id: 'sh_ext_img_3', level: 'ม.5', topic: 'จำนวนจินตภาพ', tier: 'world', shopDiff: 'extreme', q: 'ค่าของ (1 + i)² เท่ากับเท่าใด?', choices: ['2i', '2', '0', '−2i'], ans: 0, explain: 'กระจายกำลังสองสมบูรณ์: 1² + 2i + i² = 1 + 2i − 1 = 2i' },
    { id: 'sh_ext_uc_1', level: 'ม.5', topic: 'วงกลมหนึ่งหน่วย', tier: 'world', shopDiff: 'extreme', q: 'ค่าของ sin(30°) + cos(60°) + tan(45°) เท่ากับเท่าใด?', choices: ['2', '1', '1.5', '3'], ans: 0, explain: 'sin(30°) = 1/2, cos(60°) = 1/2, tan(45°) = 1 → 1/2 + 1/2 + 1 = 2' },
    { id: 'sh_ext_uc_2', level: 'ม.5', topic: 'วงกลมหนึ่งหน่วย', tier: 'world', shopDiff: 'extreme', q: 'ค่าของ cos(120°) + sin(30°) เท่ากับเท่าใด?', choices: ['0', '1', '−1', '1/2'], ans: 0, explain: 'cos(120°) = −1/2 และ sin(30°) = +1/2 บวกกันได้ 0 พอดี!' }
  ];

  function generateDynamicQuestion(tier = 'stage') {
    const uid = `${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    if (tier === 'combat') {
      const tfPool = STATIC_QUESTIONS.filter(q => q.tier === 'combat');
      const chosen = tfPool[Math.floor(Math.random() * tfPool.length)];
      return { ...chosen, id: `dyn_tf_${uid}`, choices: [...chosen.choices] };
    }
    const pick = Math.floor(Math.random() * 4);
    if (pick === 0) {
      const nA = 4 + Math.floor(Math.random() * 7);
      const nB = 4 + Math.floor(Math.random() * 7);
      const nInt = 1 + Math.floor(Math.random() * Math.min(nA, nB) / 2);
      const correct = nA + nB - nInt;
      const qObj = buildChoices(`dyn_set_${uid}`, 'ม.4', 'เซต', tier,
        `กำหนด n(A) = ${nA}, n(B) = ${nB} และ n(A ∩ B) = ${nInt} จงหา n(A ∪ B)`,
        correct, [nA + nB, Math.max(1, correct - nInt), correct + 2]);
      qObj.explain = `ใช้สูตร n(A ∪ B) = n(A) + n(B) − n(A ∩ B) = ${nA} + ${nB} − ${nInt} = ${correct}`;
      return qObj;
    } else if (pick === 1) {
      const p = Math.random() < 0.5;
      const q = Math.random() < 0.5;
      const isAnd = Math.random() < 0.5;
      const res = isAnd ? (p && q) : (p || q);
      const opText = isAnd ? 'p ∧ q (และ)' : 'p ∨ q (หรือ)';
      return {
        id: `dyn_log_${uid}`, level: 'ม.4', topic: 'ตรรกศาสตร์', tier,
        q: `ถ้า p เป็น ${p ? 'T' : 'F'} และ q เป็น ${q ? 'T' : 'F'} ค่าความจริงของ ${opText} คือข้อใด?`,
        choices: ['จริง (T)', 'เท็จ (F)', 'สรุปไม่ได้', 'เป็นได้ทั้งคู่'],
        ans: res ? 0 : 1,
        explain: isAnd
          ? 'ตัวเชื่อม "และ (∧)" จะเป็นจริงเฉพาะเมื่อ T ∧ T เท่านั้น นอกนั้นเป็นเท็จ'
          : 'ตัวเชื่อม "หรือ (∨)" จะเป็นเท็จเฉพาะเมื่อ F ∨ F เท่านั้น นอกนั้นเป็นจริง'
      };
    } else if (pick === 2) {
      const a = 2 + Math.floor(Math.random() * 7);
      const b = 1 + Math.floor(Math.random() * 6);
      const sum = a + b;
      const choices = [`${sum}i`, `${sum + 1}i`, `${Math.max(1, sum - 1)}i`, `${sum}`];
      for (let i = choices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [choices[i], choices[j]] = [choices[j], choices[i]];
      }
      return {
        id: `dyn_img_${uid}`, level: 'ม.5', topic: 'จำนวนจินตภาพ', tier,
        q: `ค่าของ ${a}i + ${b}i เท่ากับเท่าใด?`,
        choices,
        ans: choices.indexOf(`${sum}i`),
        explain: `นำตัวเลขหน้า i มาบวกกันตรงๆ: (${a} + ${b})i = ${sum}i`
      };
    } else {
      const bank = [
        { q: 'ค่าของ sin(0°) เท่ากับเท่าใด?', ans: '0', explain: 'มุม 0° อยู่ที่ (1, 0) และ sin คือแกน y → 0' },
        { q: 'ค่าของ cos(0°) เท่ากับเท่าใด?', ans: '1', explain: 'มุม 0° อยู่ที่ (1, 0) และ cos คือแกน x → 1' },
        { q: 'ค่าของ sin(90°) เท่ากับเท่าใด?', ans: '1', explain: 'มุม 90° อยู่ที่ (0, 1) และ sin คือแกน y → 1' },
        { q: 'ค่าของ cos(90°) เท่ากับเท่าใด?', ans: '0', explain: 'มุม 90° อยู่ที่ (0, 1) และ cos คือแกน x → 0' },
        { q: 'ค่าของ sin(180°) เท่ากับเท่าใด?', ans: '0', explain: 'มุม 180° อยู่ที่ (−1, 0) และ sin คือแกน y → 0' },
        { q: 'ค่าของ cos(180°) เท่ากับเท่าใด?', ans: '−1', explain: 'มุม 180° อยู่ที่ (−1, 0) และ cos คือแกน x → −1' }
      ];
      const item = bank[Math.floor(Math.random() * bank.length)];
      const opts = ['0', '1', '−1', '1/2'];
      return {
        id: `dyn_uc_${uid}`, level: 'ม.5', topic: 'วงกลมหนึ่งหน่วย', tier,
        q: item.q,
        choices: opts,
        ans: opts.indexOf(item.ans),
        explain: item.explain
      };
    }
  }

  function buildChoices(id, level, topic, tier, q, correctVal, distractors) {
    const vals = [correctVal];
    for (const d of distractors) {
      let cand = d;
      while (vals.includes(cand) || cand < 0) cand += 1;
      vals.push(cand);
    }
    for (let i = vals.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [vals[i], vals[j]] = [vals[j], vals[i]];
    }
    return {
      id, level, topic, tier, q,
      choices: vals.map(String),
      ans: vals.indexOf(correctVal)
    };
  }

  const usedIds = new Set();
  function getQuestion(tier = 'combat', world = 1) {
    const pool = STATIC_QUESTIONS.filter(q => {
      if (usedIds.has(q.id)) return false;
      if (tier === 'combat') return q.tier === 'combat';
      if (tier === 'world') return q.tier === 'world' || q.tier === 'stage';
      return q.tier === 'stage' || (world >= 2 && q.tier === 'world');
    });
    if (pool.length === 0) {
      usedIds.clear();
      return generateDynamicQuestion(tier);
    }
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    usedIds.add(chosen.id);
    return { ...chosen, choices: [...chosen.choices] };
  }

  function getShopQuestion(difficulty = 'easy', excludeIds = new Set()) {
    let pool = STATIC_QUESTIONS.filter(q => q.shopDiff === difficulty && !excludeIds.has(q.id));
    if (pool.length === 0) {
      // Fallback to adjacent difficulty if exhausted
      const order = { easy: ['easy', 'medium'], medium: ['medium', 'easy', 'hard'], hard: ['hard', 'extreme', 'medium'], extreme: ['extreme', 'hard'] };
      const allowed = order[difficulty] || ['easy', 'medium'];
      pool = STATIC_QUESTIONS.filter(q => allowed.includes(q.shopDiff) && !excludeIds.has(q.id));
    }
    if (pool.length === 0) return generateDynamicQuestion('stage');
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    return { ...chosen, choices: [...chosen.choices] };
  }

  const MathSystem = { STATIC_QUESTIONS, getQuestion, getShopQuestion, generateDynamicQuestion };
  if (typeof module !== 'undefined' && module.exports) module.exports = MathSystem;
  else root.MeowMath = MathSystem;
})(typeof window !== 'undefined' ? window : globalThis);
