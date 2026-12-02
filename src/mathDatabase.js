// MEOW WARRIOR — คลังโจทย์คณิตศาสตร์ ม.1–ม.6 แยกตามระดับชั้นและหัวข้อ พร้อมระบบรางวัลตามความยาก
(function (root) {
  const GRADE_META = {
    'ม.1': {
      grade: 'ม.1', rank: 1, diffLabel: 'ง่ายมาก',
      topics: ['จำนวนเต็ม', 'เศษส่วนและทศนิยม', 'สมการเชิงเส้น'],
      allowedRarities: ['ทั่วไป', 'ไม่ธรรมดา'],
      buffDmgMult: 1.15, buffSpdMult: 1.10, buffDur: 8.0, buffHeal: 0,
      rewardSummary: 'อาวุธดรอป: ทั่วไป–ไม่ธรรมดา · บัฟคณิต: โจมตี +15% / เร็ว +10%'
    },
    'ม.2': {
      grade: 'ม.2', rank: 2, diffLabel: 'ง่าย',
      topics: ['พีทาโกรัส', 'เลขยกกำลัง', 'พหุนาม'],
      allowedRarities: ['ทั่วไป', 'ไม่ธรรมดา', 'หายาก'],
      buffDmgMult: 1.20, buffSpdMult: 1.15, buffDur: 9.0, buffHeal: 0,
      rewardSummary: 'อาวุธดรอป: ทั่วไป–หายาก · บัฟคณิต: โจมตี +20% / เร็ว +15%'
    },
    'ม.3': {
      grade: 'ม.3', rank: 3, diffLabel: 'ปานกลาง',
      topics: ['อสมการ', 'สมการกำลังสอง', 'ความน่าจะเป็น'],
      allowedRarities: ['ไม่ธรรมดา', 'หายาก'],
      buffDmgMult: 1.26, buffSpdMult: 1.20, buffDur: 10.5, buffHeal: 4,
      rewardSummary: 'อาวุธดรอป: ไม่ธรรมดา–หายาก · บัฟคณิต: โจมตี +26% / ฟื้น +4 HP'
    },
    'ม.4': {
      grade: 'ม.4', rank: 4, diffLabel: 'กลาง–ยาก',
      topics: ['เซต', 'ตรรกศาสตร์', 'ฟังก์ชัน'],
      allowedRarities: ['หายาก', 'มหากาพย์'],
      buffDmgMult: 1.33, buffSpdMult: 1.25, buffDur: 12.0, buffHeal: 6,
      rewardSummary: 'อาวุธดรอป: หายาก–มหากาพย์ · บัฟคณิต: โจมตี +33% / ฟื้น +6 HP'
    },
    'ม.5': {
      grade: 'ม.5', rank: 5, diffLabel: 'ยาก',
      topics: ['จำนวนจินตภาพ', 'วงกลมหนึ่งหน่วย', 'ลำดับและอนุกรม'],
      allowedRarities: ['หายาก', 'มหากาพย์', 'ตำนาน'],
      buffDmgMult: 1.42, buffSpdMult: 1.28, buffDur: 13.5, buffHeal: 9,
      rewardSummary: 'อาวุธดรอป: หายาก–ตำนาน · บัฟคณิต: โจมตี +42% / ฟื้น +9 HP'
    },
    'ม.6': {
      grade: 'ม.6', rank: 6, diffLabel: 'สุดโหด (รางวัลสูงสุด!)',
      topics: ['สถิติพื้นฐาน', 'ลิมิตและความต่อเนื่อง', 'แคลคูลัสเบื้องต้น'],
      allowedRarities: ['มหากาพย์', 'ตำนาน'],
      buffDmgMult: 1.50, buffSpdMult: 1.32, buffDur: 15.0, buffHeal: 12,
      rewardSummary: 'อาวุธดรอป: มหากาพย์–ตำนานเท่านั้น! · บัฟคณิต: โจมตี +50% / ฟื้น +12 HP'
    }
  };

  const STATIC_QUESTIONS = [
    // ===================== ม.1 =====================
    // จำนวนเต็ม
    { id: 'm1_int_tf1', level: 'ม.1', topic: 'จำนวนเต็ม', tier: 'combat', q: 'ลบคูณลบ จะได้ผลลัพธ์เป็นบวกเสมอ', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'จำนวนลบคูณจำนวนลบ เช่น (−2)×(−3) = +6 เป็นบวกเสมอ' },
    { id: 'm1_int_tf2', level: 'ม.1', topic: 'จำนวนเต็ม', tier: 'combat', q: '−5 มีค่ามากกว่า −2', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด บนเส้นจำนวน −5 อยู่ทางซ้ายของ −2 จึงมีค่าน้อยกว่า' },
    { id: 'm1_int_q1', level: 'ม.1', topic: 'จำนวนเต็ม', tier: 'stage', shopDiff: 'easy', q: '(−8) + 13 เท่ากับเท่าใด?', choices: ['5', '−5', '21', '−21'], ans: 0, explain: 'มีหนี้ 8 ใช้คืน 13 จะเหลือ +5' },
    { id: 'm1_int_q2', level: 'ม.1', topic: 'จำนวนเต็ม', tier: 'world', shopDiff: 'medium', q: '(−4) × (−6) − 10 เท่ากับเท่าใด?', choices: ['14', '−34', '24', '34'], ans: 0, explain: '(−4)×(−6) = 24 แล้วลบออก 10 ได้ 14' },
    // เศษส่วนและทศนิยม
    { id: 'm1_frc_tf1', level: 'ม.1', topic: 'เศษส่วนและทศนิยม', tier: 'combat', q: '1/2 มีค่าเท่ากับ 0.5', choices: ['ถูก', 'ผิด'], ans: 0, explain: '1 หารด้วย 2 เท่ากับ 0.5 พอดี' },
    { id: 'm1_frc_tf2', level: 'ม.1', topic: 'เศษส่วนและทศนิยม', tier: 'combat', q: '1/4 มีค่าเท่ากับ 0.4', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด เพราะ 1/4 = 0.25 ส่วน 0.4 คือ 2/5' },
    { id: 'm1_frc_q1', level: 'ม.1', topic: 'เศษส่วนและทศนิยม', tier: 'stage', shopDiff: 'easy', q: '1/2 + 1/4 เท่ากับข้อใด?', choices: ['3/4', '2/6', '1/6', '2/4'], ans: 0, explain: 'ทำส่วนให้เท่ากัน: 2/4 + 1/4 = 3/4' },
    { id: 'm1_frc_q2', level: 'ม.1', topic: 'เศษส่วนและทศนิยม', tier: 'world', shopDiff: 'medium', q: '0.25 × 8 เท่ากับเท่าใด?', choices: ['2', '2.5', '1.5', '4'], ans: 0, explain: '0.25 คือ 1/4 ดังนั้น (1/4) × 8 = 2' },
    // สมการเชิงเส้น
    { id: 'm1_eq_tf1', level: 'ม.1', topic: 'สมการเชิงเส้น', tier: 'combat', q: 'ถ้า x + 5 = 12 แล้ว x เท่ากับ 7', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'ย้าย 5 ไปลบ: x = 12 − 5 = 7' },
    { id: 'm1_eq_tf2', level: 'ม.1', topic: 'สมการเชิงเส้น', tier: 'combat', q: 'ถ้า 2x = 10 แล้ว x เท่ากับ 20', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด ต้องนำ 2 ไปหาร 10 จะได้ x = 5' },
    { id: 'm1_eq_q1', level: 'ม.1', topic: 'สมการเชิงเส้น', tier: 'stage', shopDiff: 'easy', q: 'แก้สมการ 3x − 4 = 11 ค่าของ x คือ?', choices: ['5', '4', '3', '7'], ans: 0, explain: '3x = 11 + 4 = 15 → x = 15 ÷ 3 = 5' },
    { id: 'm1_eq_q2', level: 'ม.1', topic: 'สมการเชิงเส้น', tier: 'world', shopDiff: 'medium', q: 'ถ้า 2(x + 3) = 14 ค่าของ x คือ?', choices: ['4', '5', '7', '8'], ans: 0, explain: 'x + 3 = 7 → x = 7 − 3 = 4' },

    // ===================== ม.2 =====================
    // พีทาโกรัส
    { id: 'm2_pyt_tf1', level: 'ม.2', topic: 'พีทาโกรัส', tier: 'combat', q: 'ทฤษฎีพีทาโกรัสใช้กับสามเหลี่ยมมุมฉาก (c² = a² + b²)', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'ด้านตรงข้ามมุมฉากกำลังสองเท่ากับผลบวกกำลังสองของด้านประกอบมุมฉาก' },
    { id: 'm2_pyt_tf2', level: 'ม.2', topic: 'พีทาโกรัส', tier: 'combat', q: 'สามเหลี่ยมมุมฉากด้านประกอบ 3 และ 4 จะมีด้านตรงข้ามมุมฉากยาว 7', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด c = √(3² + 4²) = √25 = 5 (ชุดเลข 3-4-5)' },
    { id: 'm2_pyt_q1', level: 'ม.2', topic: 'พีทาโกรัส', tier: 'stage', shopDiff: 'easy', q: 'สามเหลี่ยมมุมฉากมีด้านประกอบมุมฉาก 6 และ 8 ด้านตรงข้ามมุมฉากยาวเท่าใด?', choices: ['10', '12', '14', '9'], ans: 0, explain: 'c = √(6² + 8²) = √(36 + 64) = √100 = 10' },
    { id: 'm2_pyt_q2', level: 'ม.2', topic: 'พีทาโกรัส', tier: 'world', shopDiff: 'medium', q: 'สามเหลี่ยมมุมฉากมีด้านประกอบ 5 และ 12 ด้านตรงข้ามมุมฉากยาวเท่าใด?', choices: ['13', '15', '17', '14'], ans: 0, explain: 'c = √(5² + 12²) = √(25 + 144) = √169 = 13' },
    // เลขยกกำลัง
    { id: 'm2_exp_tf1', level: 'ม.2', topic: 'เลขยกกำลัง', tier: 'combat', q: 'จำนวนใดๆ ที่ไม่ใช่ 0 ยกกำลัง 0 มีค่าเท่ากับ 1 เสมอ', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'ตามสมบัติเลขยกกำลัง a⁰ = 1 เมื่อ a ≠ 0' },
    { id: 'm2_exp_tf2', level: 'ม.2', topic: 'เลขยกกำลัง', tier: 'combat', q: '2³ × 2² มีค่าเท่ากับ 2⁶', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด ฐานเหมือนกันคูณกันให้เอาเลขชี้กำลังมาบวก: 2³⁺² = 2⁵' },
    { id: 'm2_exp_q1', level: 'ม.2', topic: 'เลขยกกำลัง', tier: 'stage', shopDiff: 'easy', q: 'ค่าของ 2⁴ เท่ากับเท่าใด?', choices: ['16', '8', '12', '32'], ans: 0, explain: '2⁴ = 2×2×2×2 = 16' },
    { id: 'm2_exp_q2', level: 'ม.2', topic: 'เลขยกกำลัง', tier: 'world', shopDiff: 'medium', q: 'ค่าของ 3⁵ ÷ 3² เท่ากับเท่าใด?', choices: ['27', '9', '81', '3'], ans: 0, explain: 'หารกันฐานเท่ากันเอาเลขชี้กำลังมาลบ: 3⁵⁻² = 3³ = 27' },
    // พหุนาม
    { id: 'm2_pol_tf1', level: 'ม.2', topic: 'พหุนาม', tier: 'combat', q: '3x + 2x เท่ากับ 5x', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'เอกนามคล้ายกันนำสัมประสิทธิ์มาบวกกัน: (3+2)x = 5x' },
    { id: 'm2_pol_tf2', level: 'ม.2', topic: 'พหุนาม', tier: 'combat', q: '(x + 2)(x − 2) กระจายได้เป็น x² + 4', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด ผลต่างกำลังสอง (a+b)(a−b) = a² − b² → x² − 4' },
    { id: 'm2_pol_q1', level: 'ม.2', topic: 'พหุนาม', tier: 'stage', shopDiff: 'easy', q: '(2x + 3) + (4x − 1) เท่ากับข้อใด?', choices: ['6x + 2', '6x + 4', '8x + 2', '6x − 2'], ans: 0, explain: 'รวมพจน์คล้าย: (2x+4x) + (3−1) = 6x + 2' },
    { id: 'm2_pol_q2', level: 'ม.2', topic: 'พหุนาม', tier: 'world', shopDiff: 'medium', q: 'แยกตัวประกอบ x² − 9 ได้ตรงกับข้อใด?', choices: ['(x − 3)(x + 3)', '(x − 3)²', '(x − 9)(x + 1)', '(x + 3)²'], ans: 0, explain: 'ผลต่างกำลังสอง x² − 3² = (x − 3)(x + 3)' },

    // ===================== ม.3 =====================
    // อสมการ
    { id: 'm3_ineq_tf1', level: 'ม.3', topic: 'อสมการ', tier: 'combat', q: 'เมื่อคูณหรือหารอสมการด้วยจำนวนลบ ต้องกลับเครื่องหมายอสมการ', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'สมบัติอสมการ: คูณหรือหารด้วยค่าลบ เครื่องหมาย < จะเปลี่ยนเป็น > ทันที' },
    { id: 'm3_ineq_tf2', level: 'ม.3', topic: 'อสมการ', tier: 'combat', q: 'ถ้า x + 3 > 7 แล้ว x > 10', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด ต้องย้าย 3 ไปลบ: x > 7 − 3 → x > 4' },
    { id: 'm3_ineq_q1', level: 'ม.3', topic: 'อสมการ', tier: 'stage', shopDiff: 'medium', q: 'คำตอบของอสมการ 2x − 1 ≤ 9 คือข้อใด?', choices: ['x ≤ 5', 'x ≤ 4', 'x ≥ 5', 'x < 4'], ans: 0, explain: '2x ≤ 10 → x ≤ 5' },
    { id: 'm3_ineq_q2', level: 'ม.3', topic: 'อสมการ', tier: 'world', shopDiff: 'hard', q: 'คำตอบของอสมการ −3x > 12 คือข้อใด?', choices: ['x < −4', 'x > −4', 'x < 4', 'x > 4'], ans: 0, explain: 'หารด้วย −3 ทั้งสองข้างและกลับเครื่องหมาย: x < −4' },
    // สมการกำลังสอง
    { id: 'm3_quad_tf1', level: 'ม.3', topic: 'สมการกำลังสอง', tier: 'combat', q: 'สมการ x² = 9 มีคำตอบ 2 ค่า คือ 3 และ −3', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'ทั้ง 3² = 9 และ (−3)² = 9 จึงมี 2 คำตอบ' },
    { id: 'm3_quad_tf2', level: 'ม.3', topic: 'สมการกำลังสอง', tier: 'combat', q: 'สมการ (x − 2)(x − 5) = 0 มีคำตอบคือ −2 และ −5', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด ให้แต่ละวงเล็บเท่ากับ 0 จะได้ x = 2 และ x = 5' },
    { id: 'm3_quad_q1', level: 'ม.3', topic: 'สมการกำลังสอง', tier: 'stage', shopDiff: 'medium', q: 'คำตอบของสมการ x² − 5x + 6 = 0 คือข้อใด?', choices: ['2 และ 3', '−2 และ −3', '1 และ 6', '2 และ −3'], ans: 0, explain: 'แยกตัวประกอบ (x − 2)(x − 3) = 0 → x = 2, 3' },
    { id: 'm3_quad_q2', level: 'ม.3', topic: 'สมการกำลังสอง', tier: 'world', shopDiff: 'hard', q: 'ผลบวกของคำตอบสมการ x² − 7x + 12 = 0 เท่ากับเท่าใด?', choices: ['7', '12', '−7', '5'], ans: 0, explain: '(x − 3)(x − 4) = 0 คำตอบคือ 3 และ 4 บวกกันได้ 7' },
    // ความน่าจะเป็น
    { id: 'm3_prob_tf1', level: 'ม.3', topic: 'ความน่าจะเป็น', tier: 'combat', q: 'ค่าความน่าจะเป็นของเหตุการณ์ใดๆ อยู่ระหว่าง 0 ถึง 1 เสมอ', choices: ['ถูก', 'ผิด'], ans: 0, explain: '0 คือไม่มีทางเกิด และ 1 คือเกิดขึ้นแน่นอน ไม่มีเกิน 1' },
    { id: 'm3_prob_tf2', level: 'ม.3', topic: 'ความน่าจะเป็น', tier: 'combat', q: 'โยนเหรียญ 1 เหรียญ โอกาสออกหัวเท่ากับ 1/4', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด เหรียญมี 2 หน้า (หัว/ก้อย) โอกาสออกหัวคือ 1/2' },
    { id: 'm3_prob_q1', level: 'ม.3', topic: 'ความน่าจะเป็น', tier: 'stage', shopDiff: 'medium', q: 'ทอดลูกเต๋า 1 ลูก ความน่าจะเป็นที่ได้แต้มคู่คือเท่าใด?', choices: ['1/2', '1/3', '1/6', '2/3'], ans: 0, explain: 'แต้มคู่มี {2, 4, 6} = 3 หน้าจาก 6 หน้า → 3/6 = 1/2' },
    { id: 'm3_prob_q2', level: 'ม.3', topic: 'ความน่าจะเป็น', tier: 'world', shopDiff: 'hard', q: 'โยนเหรียญ 2 เหรียญพร้อมกัน โอกาสออกหัวทั้งคู่คือเท่าใด?', choices: ['1/4', '1/2', '3/4', '1/3'], ans: 0, explain: 'ผลทั้งหมดมี 4 แบบ (HH, HT, TH, TT) ออกหัวคู่ 1 แบบ → 1/4' },

    // ===================== ม.4 =====================
    // เซต
    { id: 'tf_set_1', level: 'ม.4', topic: 'เซต', tier: 'combat', q: 'เซตว่าง (∅) ไม่มีสมาชิกเลยแม้แต่ตัวเดียว', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'เซตว่าง (∅) คือเซตที่ไม่มีสมาชิกอยู่เลย n(∅) = 0' },
    { id: 'tf_set_3', level: 'ม.4', topic: 'เซต', tier: 'combat', q: 'A ∩ B คือการเอาเฉพาะสมาชิกที่ซ้ำกันของ A และ B', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'อินเตอร์เซกชัน (∩) คือการเลือกเฉพาะสมาชิกที่อยู่ทั้งใน A และ B' },
    { id: 'tf_set_5', level: 'ม.4', topic: 'เซต', tier: 'combat', q: 'เซตว่าง (∅) มีสมาชิกทั้งหมด 1 ตัว', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด เพราะเซตว่างไม่มีสมาชิกเลย n(∅) = 0' },
    { id: 'st_set_2', level: 'ม.4', topic: 'เซต', tier: 'stage', shopDiff: 'medium', q: 'เซต A = {1, 2, 3} มีสับเซตทั้งหมดกี่เซต? (สูตร 2ⁿ)', choices: ['6', '8', '9', '12'], ans: 1, explain: 'จำนวนสับเซต = 2ⁿ = 2³ = 8 เซต' },
    { id: 'st_set_3', level: 'ม.4', topic: 'เซต', tier: 'stage', shopDiff: 'medium', q: 'กำหนด n(A) = 5, n(B) = 4 และ n(A ∩ B) = 2 จงหา n(A ∪ B)', choices: ['7', '9', '11', '6'], ans: 0, explain: 'n(A ∪ B) = 5 + 4 − 2 = 7' },
    { id: 'sh_hard_set_1', level: 'ม.4', topic: 'เซต', tier: 'world', shopDiff: 'hard', q: 'เซต {a, b, c, d} มีสับเซตแท้ (ไม่นับตัวมันเอง) กี่เซต?', choices: ['14', '15', '16', '8'], ans: 1, explain: 'สับเซตทั้งหมด 2⁴ = 16 หักตัวมันเองออก 1 เหลือ 15 เซต' },
    { id: 'sh_ext_set_1', level: 'ม.4', topic: 'เซต', tier: 'world', shopDiff: 'extreme', q: 'นักเรียน 40 คน ชอบแมว 25 ชอบหมา 20 ไม่ชอบเลย 5 ชอบทั้งคู่กี่คน?', choices: ['10', '12', '8', '15'], ans: 0, explain: 'ชอบอย่างน้อย 1 อย่าง = 40 − 5 = 35 → ชอบทั้งคู่ = 25 + 20 − 35 = 10' },
    // ตรรกศาสตร์
    { id: 'tf_log_1', level: 'ม.4', topic: 'ตรรกศาสตร์', tier: 'combat', q: 'ประโยคคำถาม เช่น "ไปไหนมา?" ไม่เป็นประพจน์', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'ประโยคคำถามบอกค่าจริงหรือเท็จไม่ได้ จึงไม่เป็นประพจน์' },
    { id: 'tf_log_3', level: 'ม.4', topic: 'ตรรกศาสตร์', tier: 'combat', q: 'p ∧ q (และ) จะเป็นจริงเมื่อ p และ q เป็นจริงทั้งคู่', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'ตัวเชื่อม "และ (∧)" เป็นจริงเฉพาะกรณี T ∧ T เท่านั้น' },
    { id: 'tf_log_7', level: 'ม.4', topic: 'ตรรกศาสตร์', tier: 'combat', q: 'ถ้า p เป็นจริง และ q เป็นเท็จ แล้ว p → q มีค่าเป็นจริง', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด กรณี T → F เป็นกรณีเดียวที่ "ถ้า...แล้ว" มีค่าเป็นเท็จ' },
    { id: 'st_log_1', level: 'ม.4', topic: 'ตรรกศาสตร์', tier: 'stage', shopDiff: 'easy', q: 'ถ้า p เป็น T และ q เป็น F ค่าความจริงของ p → q คือ?', choices: ['จริง (T)', 'เท็จ (F)', 'สรุปไม่ได้', 'เป็นได้ทั้งคู่'], ans: 1, explain: 'T → F = F (หน้าจริง หลังเท็จ ได้เท็จ)' },
    { id: 'sh_hard_log_1', level: 'ม.4', topic: 'ตรรกศาสตร์', tier: 'world', shopDiff: 'hard', q: 'ประพจน์ใดสมมูลกับ ~(p ∧ q) ตามกฎเดอมอร์แกน?', choices: ['~p ∨ ~q', '~p ∧ ~q', 'p ∨ q', 'p → q'], ans: 0, explain: 'กระจายนิเสธเข้าวงเล็บแล้วเปลี่ยน ∧ เป็น ∨ → ~p ∨ ~q' },
    { id: 'sh_ext_log_1', level: 'ม.4', topic: 'ตรรกศาสตร์', tier: 'world', shopDiff: 'extreme', q: 'ถ้า (p → q) เป็นเท็จ แล้ว (~p ∨ q) มีค่าความจริงเป็นใด?', choices: ['เท็จ (F)', 'จริง (T)', 'สรุปไม่ได้', 'ขึ้นกับ r'], ans: 0, explain: 'เพราะ ~p ∨ q สมมูลกับ p → q จึงมีค่าความจริงเหมือนกันคือ เท็จ (F)' },
    // ฟังก์ชัน
    { id: 'm4_fn_tf1', level: 'ม.4', topic: 'ฟังก์ชัน', tier: 'combat', q: 'ในฟังก์ชัน ค่า x หนึ่งค่าต้องจับคู่กับค่า y ได้เพียงค่าเดียว', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'นิยามของฟังก์ชันคือสมาชิกตัวหน้า (โดเมน) ห้ามจับคู่กับตัวหลังซ้ำหลายตัว' },
    { id: 'm4_fn_tf2', level: 'ม.4', topic: 'ฟังก์ชัน', tier: 'combat', q: 'กำหนด f(x) = 2x + 1 ค่าของ f(3) เท่ากับ 5', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด แทน x = 3 ได้ 2(3) + 1 = 7' },
    { id: 'm4_fn_q1', level: 'ม.4', topic: 'ฟังก์ชัน', tier: 'stage', shopDiff: 'medium', q: 'กำหนด f(x) = 3x − 4 ค่าของ f(5) เท่ากับเท่าใด?', choices: ['11', '15', '19', '9'], ans: 0, explain: 'แทน x = 5: f(5) = 3(5) − 4 = 15 − 4 = 11' },
    { id: 'm4_fn_q2', level: 'ม.4', topic: 'ฟังก์ชัน', tier: 'world', shopDiff: 'hard', q: 'จุดยอดของพาราโบลา y = (x − 2)² + 7 คือจุดใด?', choices: ['(2, 7)', '(−2, 7)', '(2, −7)', '(7, 2)'], ans: 0, explain: 'รูปมาตรฐาน y = (x − h)² + k มีจุดยอดที่ (h, k) = (2, 7)' },

    // ===================== ม.5 =====================
    // จำนวนจินตภาพ
    { id: 'tf_img_1', level: 'ม.5', topic: 'จำนวนจินตภาพ', tier: 'combat', q: 'i² มีค่าเท่ากับ −1', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'จากนิยาม i = √(−1) เมื่อยกกำลังสองจึงได้ i² = −1' },
    { id: 'tf_img_2', level: 'ม.5', topic: 'จำนวนจินตภาพ', tier: 'combat', q: 'i⁴ มีค่าเท่ากับ 1', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'i⁴ = (i²)² = (−1)² = 1' },
    { id: 'tf_img_5', level: 'ม.5', topic: 'จำนวนจินตภาพ', tier: 'combat', q: 'i² มีค่าเท่ากับ 1', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด เพราะ i² = −1 ส่วนที่เท่ากับ 1 คือ i⁴' },
    { id: 'st_img_1', level: 'ม.5', topic: 'จำนวนจินตภาพ', tier: 'stage', shopDiff: 'easy', q: 'ค่าของ √(−4) ในรูปจำนวนจินตภาพคือข้อใด?', choices: ['2i', '−2', '4i', '−2i'], ans: 0, explain: '√(−4) = √4 × √(−1) = 2i' },
    { id: 'sh_hard_img_1', level: 'ม.5', topic: 'จำนวนจินตภาพ', tier: 'world', shopDiff: 'hard', q: 'ค่าสัมบูรณ์ |3 + 4i| เท่ากับเท่าใด?', choices: ['5', '7', '12', '25'], ans: 0, explain: '|3 + 4i| = √(3² + 4²) = √25 = 5' },
    { id: 'sh_ext_img_1', level: 'ม.5', topic: 'จำนวนจินตภาพ', tier: 'world', shopDiff: 'extreme', q: 'ค่าของ i + i² + i³ + i⁴ เท่ากับเท่าใด?', choices: ['0', '1', '−1', '2i'], ans: 0, explain: 'i + (−1) + (−i) + 1 = 0' },
    // วงกลมหนึ่งหน่วย
    { id: 'tf_uc_1', level: 'ม.5', topic: 'วงกลมหนึ่งหน่วย', tier: 'combat', q: 'วงกลมหนึ่งหน่วยมีรัศมียาวเท่ากับ 1 หน่วย', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'จุดศูนย์กลางที่ (0,0) และรัศมี r = 1 หน่วย' },
    { id: 'tf_uc_2', level: 'ม.5', topic: 'วงกลมหนึ่งหน่วย', tier: 'combat', q: 'จุด (x, y) บนวงกลมหนึ่งหน่วยแทนค่า (cos θ, sin θ)', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'แกน x คือ cos θ และแกน y คือ sin θ เสมอ' },
    { id: 'tf_uc_6', level: 'ม.5', topic: 'วงกลมหนึ่งหน่วย', tier: 'combat', q: 'จุด (x, y) บนวงกลมหนึ่งหน่วยแทนค่า (sin θ, cos θ)', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด ต้องเป็น (cos θ, sin θ)' },
    { id: 'st_uc_3', level: 'ม.5', topic: 'วงกลมหนึ่งหน่วย', tier: 'stage', shopDiff: 'medium', q: 'ค่าของ sin(90°) เท่ากับเท่าใด?', choices: ['0', '1', '−1', '1/2'], ans: 1, explain: 'มุม 90° อยู่ที่ (0, 1) ค่า sin คือแกน y = 1' },
    { id: 'sh_hard_uc_1', level: 'ม.5', topic: 'วงกลมหนึ่งหน่วย', tier: 'world', shopDiff: 'hard', q: 'ค่าของ cos(120°) เท่ากับเท่าใด?', choices: ['−1/2', '1/2', '−√3/2', '√3/2'], ans: 0, explain: '120° อยู่จตุภาค 2 (cos ติดลบ) มุมอ้างอิง 60° → −1/2' },
    { id: 'sh_ext_uc_1', level: 'ม.5', topic: 'วงกลมหนึ่งหน่วย', tier: 'world', shopDiff: 'extreme', q: 'ค่าของ sin(30°) + cos(60°) + tan(45°) เท่ากับเท่าใด?', choices: ['2', '1', '1.5', '3'], ans: 0, explain: '1/2 + 1/2 + 1 = 2' },
    // ลำดับและอนุกรม
    { id: 'm5_seq_tf1', level: 'ม.5', topic: 'ลำดับและอนุกรม', tier: 'combat', q: 'ลำดับเลขคณิตจะมีผลต่างร่วม (d) คงที่เสมอ', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'พจน์ถัดไปเกิดจากการบวกค่าคงที่ d เสมอ' },
    { id: 'm5_seq_tf2', level: 'ม.5', topic: 'ลำดับและอนุกรม', tier: 'combat', q: 'ลำดับ 2, 4, 8, 16 เป็นลำดับเลขคณิต', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด เพราะเป็นการคูณทีละ 2 จึงเป็นลำดับเรขาคณิต' },
    { id: 'm5_seq_q1', level: 'ม.5', topic: 'ลำดับและอนุกรม', tier: 'stage', shopDiff: 'medium', q: 'ลำดับเลขคณิต 4, 9, 14, ... พจน์ที่ 6 (a₆) คือเท่าใด?', choices: ['29', '24', '34', '19'], ans: 0, explain: 'a₆ = a₁ + 5d = 4 + 5(5) = 29' },
    { id: 'm5_seq_q2', level: 'ม.5', topic: 'ลำดับและอนุกรม', tier: 'world', shopDiff: 'hard', q: 'ผลบวกอนันต์ของ 8 + 4 + 2 + 1 + ... เท่ากับเท่าใด?', choices: ['16', '12', '15', '24'], ans: 0, explain: 'S∞ = a₁ / (1 − r) = 8 / (1 − 0.5) = 16' },

    // ===================== ม.6 =====================
    // สถิติพื้นฐาน
    { id: 'm6_st_tf1', level: 'ม.6', topic: 'สถิติพื้นฐาน', tier: 'combat', q: 'มัธยฐานคือค่าที่อยู่ตรงกลางเมื่อเรียงลำดับข้อมูลแล้ว', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'ต้องเรียงข้อมูลจากน้อยไปมาก (หรือมากไปน้อย) ก่อนแล้วหาตัวกลาง' },
    { id: 'm6_st_tf2', level: 'ม.6', topic: 'สถิติพื้นฐาน', tier: 'combat', q: 'ฐานนิยมคือค่าเฉลี่ยของข้อมูลทั้งหมด', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด ฐานนิยม (Mode) คือข้อมูลที่มีความถี่ซ้ำมากที่สุด' },
    { id: 'm6_st_q1', level: 'ม.6', topic: 'สถิติพื้นฐาน', tier: 'stage', shopDiff: 'medium', q: 'มัธยฐานของข้อมูล {12, 5, 8, 19, 10} คือเท่าใด?', choices: ['10', '8', '12', '10.8'], ans: 0, explain: 'เรียงใหม่ได้ 5, 8, 10, 12, 19 ตัวกลางคือ 10' },
    { id: 'm6_st_q2', level: 'ม.6', topic: 'สถิติพื้นฐาน', tier: 'world', shopDiff: 'hard', q: 'ค่าเฉลี่ยของ {6, 8, 10, x} เท่ากับ 9 จงหาค่า x', choices: ['12', '10', '11', '14'], ans: 0, explain: 'ผลรวมต้องเท่ากับ 9×4 = 36 → 6+8+10+x = 36 → x = 12' },
    // ลิมิตและความต่อเนื่อง
    { id: 'm6_lim_tf1', level: 'ม.6', topic: 'ลิมิตและความต่อเนื่อง', tier: 'combat', q: 'ลิมิตของค่าคงที่ c เมื่อ x เข้าใกล้ a มีค่าเท่ากับ c เสมอ', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'lim(x→a) c = c เสมอ ไม่ขึ้นกับ x' },
    { id: 'm6_lim_tf2', level: 'ม.6', topic: 'ลิมิตและความต่อเนื่อง', tier: 'combat', q: 'ถ้าลิมิตซ้ายไม่เท่ากับลิมิตขวา แสดงว่าลิมิต ณ จุดนั้นหาค่าได้', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด ลิมิตจะหาค่าได้ก็ต่อเมื่อลิมิตซ้ายเท่ากับลิมิตขวาเท่านั้น' },
    { id: 'm6_lim_q1', level: 'ม.6', topic: 'ลิมิตและความต่อเนื่อง', tier: 'stage', shopDiff: 'hard', q: 'จงหาค่า lim(x→3) (x² − 9) / (x − 3)', choices: ['6', '0', '3', '9'], ans: 0, explain: 'แยกตัวประกอบ (x−3)(x+3)/(x−3) ตัดกันเหลือ x+3 แทน x=3 ได้ 6' },
    { id: 'm6_lim_q2', level: 'ม.6', topic: 'ลิมิตและความต่อเนื่อง', tier: 'world', shopDiff: 'extreme', q: 'จงหาค่า lim(x→2) (2x² − 3x + 1)', choices: ['3', '5', '1', '7'], ans: 0, explain: 'แทนค่า x = 2 ลงไปตรงๆ: 2(4) − 3(2) + 1 = 8 − 6 + 1 = 3' },
    // แคลคูลัสเบื้องต้น
    { id: 'm6_cal_tf1', level: 'ม.6', topic: 'แคลคูลัสเบื้องต้น', tier: 'combat', q: 'อนุพันธ์ (ดิฟ) ของค่าคงที่ มีค่าเท่ากับ 0 เสมอ', choices: ['ถูก', 'ผิด'], ans: 0, explain: 'อัตราการเปลี่ยนแปลงของค่าคงที่เป็น 0 เสมอ เช่น d/dx(5) = 0' },
    { id: 'm6_cal_tf2', level: 'ม.6', topic: 'แคลคูลัสเบื้องต้น', tier: 'combat', q: 'อนุพันธ์ของ x² เท่ากับ x', choices: ['ถูก', 'ผิด'], ans: 1, explain: 'ผิด สูตร d/dx(xⁿ) = n·xⁿ⁻¹ ดังนั้น d/dx(x²) = 2x' },
    { id: 'm6_cal_q1', level: 'ม.6', topic: 'แคลคูลัสเบื้องต้น', tier: 'stage', shopDiff: 'hard', q: 'กำหนด f(x) = 3x² − 4x + 7 จงหา f\'(2)', choices: ['8', '12', '4', '10'], ans: 0, explain: 'f\'(x) = 6x − 4 แทน x = 2 ได้ 6(2) − 4 = 8' },
    { id: 'm6_cal_q2', level: 'ม.6', topic: 'แคลคูลัสเบื้องต้น', tier: 'world', shopDiff: 'extreme', q: 'จงหาค่าปริพันธ์จำกัดเขต ∫₀² 3x² dx', choices: ['8', '6', '12', '4'], ans: 0, explain: 'อินทิเกรตได้ [x³]₀² = 2³ − 0³ = 8' }
  ];

  function generateDynamicQuestion(tier = 'stage', mathConfig = null) {
    const uid = `${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    const grade = (mathConfig && mathConfig.grade && GRADE_META[mathConfig.grade]) ? mathConfig.grade : 'ม.4';
    const topics = (mathConfig && Array.isArray(mathConfig.topics) && mathConfig.topics.length) ? mathConfig.topics : GRADE_META[grade].topics;

    if (tier === 'combat') {
      let tfPool = STATIC_QUESTIONS.filter(q => q.tier === 'combat' && q.level === grade && topics.includes(q.topic));
      if (!tfPool.length) tfPool = STATIC_QUESTIONS.filter(q => q.tier === 'combat' && q.level === grade);
      if (!tfPool.length) tfPool = STATIC_QUESTIONS.filter(q => q.tier === 'combat');
      const chosen = tfPool[Math.floor(Math.random() * tfPool.length)];
      return { ...chosen, id: `dyn_tf_${uid}`, choices: [...chosen.choices] };
    }

    // Generate clean dynamic question matched to the selected grade!
    if (grade === 'ม.1') {
      const a = 3 + Math.floor(Math.random() * 9);
      const b = 4 + Math.floor(Math.random() * 12);
      const correct = b - a;
      const qObj = buildChoices(`dyn_m1_${uid}`, 'ม.1', topics[0] || 'สมการเชิงเส้น', tier,
        `ถ้า x + ${a} = ${b} ค่าของ x เท่ากับเท่าใด?`, correct, [correct + 2, correct - 2, b + a]);
      qObj.explain = `ย้าย ${a} ไปลบ: x = ${b} − ${a} = ${correct}`;
      return qObj;
    } else if (grade === 'ม.2') {
      const a = 2 + Math.floor(Math.random() * 4);
      const p = 2 + Math.floor(Math.random() * 3);
      const correct = Math.pow(a, p);
      const qObj = buildChoices(`dyn_m2_${uid}`, 'ม.2', topics[0] || 'เลขยกกำลัง', tier,
        `ค่าของ ${a}^${p} เท่ากับเท่าใด?`, correct, [a * p, correct + a, Math.max(1, correct - a)]);
      qObj.explain = `${a} คูณกัน ${p} ตัว เท่ากับ ${correct}`;
      return qObj;
    } else if (grade === 'ม.3') {
      const r1 = 1 + Math.floor(Math.random() * 4);
      const r2 = r1 + 1 + Math.floor(Math.random() * 3);
      const b = r1 + r2, c = r1 * r2;
      const qObj = buildChoices(`dyn_m3_${uid}`, 'ม.3', topics[0] || 'สมการกำลังสอง', tier,
        `ผลบวกของคำตอบสมการ x² − ${b}x + ${c} = 0 เท่ากับเท่าใด?`, b, [c, b + 2, Math.max(1, b - 1)]);
      qObj.explain = `แยกเป็น (x − ${r1})(x − ${r2}) = 0 คำตอบคือ ${r1} และ ${r2} บวกกันได้ ${b}`;
      return qObj;
    } else if (grade === 'ม.4') {
      const nA = 5 + Math.floor(Math.random() * 8);
      const nB = 5 + Math.floor(Math.random() * 8);
      const nInt = 1 + Math.floor(Math.random() * Math.min(nA, nB) / 2);
      const correct = nA + nB - nInt;
      const qObj = buildChoices(`dyn_m4_${uid}`, 'ม.4', topics[0] || 'เซต', tier,
        `กำหนด n(A) = ${nA}, n(B) = ${nB} และ n(A ∩ B) = ${nInt} จงหา n(A ∪ B)`, correct, [nA + nB, Math.max(1, correct - nInt), correct + 2]);
      qObj.explain = `n(A ∪ B) = ${nA} + ${nB} − ${nInt} = ${correct}`;
      return qObj;
    } else if (grade === 'ม.5') {
      const a1 = 2 + Math.floor(Math.random() * 5);
      const d = 2 + Math.floor(Math.random() * 5);
      const n = 4 + Math.floor(Math.random() * 4);
      const correct = a1 + (n - 1) * d;
      const qObj = buildChoices(`dyn_m5_${uid}`, 'ม.5', topics[0] || 'ลำดับและอนุกรม', tier,
        `ลำดับเลขคณิตมี a₁ = ${a1} และ d = ${d} พจน์ที่ ${n} เท่ากับเท่าใด?`, correct, [correct + d, correct - d, a1 + n * d]);
      qObj.explain = `a${n} = ${a1} + (${n} − 1)×${d} = ${correct}`;
      return qObj;
    } else {
      const a = 1 + Math.floor(Math.random() * 4);
      const b = 1 + Math.floor(Math.random() * 5);
      const x = 1 + Math.floor(Math.random() * 3);
      const correct = 2 * a * x + b;
      const qObj = buildChoices(`dyn_m6_${uid}`, 'ม.6', topics[0] || 'แคลคูลัสเบื้องต้น', tier,
        `กำหนด f(x) = ${a}x² + ${b}x จงหาอนุพันธ์ f'(${x})`, correct, [a * x + b, correct + 2, Math.max(1, correct - 1)]);
      qObj.explain = `f'(x) = ${2 * a}x + ${b} แทน x = ${x} ได้ ${correct}`;
      return qObj;
    }
  }

  function buildChoices(id, level, topic, tier, q, correctVal, distractors) {
    const vals = [correctVal];
    for (const d of distractors) {
      let cand = d;
      while (vals.includes(cand)) cand += 1;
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
  function getQuestion(tier = 'combat', world = 1, mathConfig = null) {
    const grade = (mathConfig && mathConfig.grade && GRADE_META[mathConfig.grade]) ? mathConfig.grade : null;
    const topics = (mathConfig && Array.isArray(mathConfig.topics) && mathConfig.topics.length) ? mathConfig.topics : null;

    const matchTier = (q) => tier === 'combat' ? q.tier === 'combat' : q.tier !== 'combat';
    let pool = STATIC_QUESTIONS.filter(q => {
      if (usedIds.has(q.id) || !matchTier(q)) return false;
      if (grade && q.level !== grade) return false;
      if (topics && !topics.includes(q.topic)) return false;
      return true;
    });
    if (pool.length === 0) {
      usedIds.clear();
      pool = STATIC_QUESTIONS.filter(q => {
        if (!matchTier(q)) return false;
        if (grade && q.level !== grade) return false;
        if (topics && !topics.includes(q.topic)) return false;
        return true;
      });
    }
    if (pool.length === 0) {
      return generateDynamicQuestion(tier, mathConfig);
    }
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    usedIds.add(chosen.id);
    return { ...chosen, choices: [...chosen.choices] };
  }

  function getShopQuestion(difficulty = 'easy', excludeIds = new Set(), mathConfig = null) {
    const grade = (mathConfig && mathConfig.grade && GRADE_META[mathConfig.grade]) ? mathConfig.grade : null;
    const topics = (mathConfig && Array.isArray(mathConfig.topics) && mathConfig.topics.length) ? mathConfig.topics : null;
    // Prefer matching selected grade/topics if provided for in-dungeon shops; for permanent shop use difficulty curve
    let pool = STATIC_QUESTIONS.filter(q => {
      if (q.tier === 'combat' || excludeIds.has(q.id)) return false;
      if (grade && q.level !== grade) return false;
      if (topics && !topics.includes(q.topic)) return false;
      if (difficulty && !grade && q.shopDiff !== difficulty) return false;
      return true;
    });
    if (pool.length === 0) {
      const order = { easy: ['easy', 'medium'], medium: ['medium', 'easy', 'hard'], hard: ['hard', 'extreme', 'medium'], extreme: ['extreme', 'hard'] };
      const allowed = order[difficulty] || ['easy', 'medium'];
      pool = STATIC_QUESTIONS.filter(q => q.tier !== 'combat' && allowed.includes(q.shopDiff) && !excludeIds.has(q.id));
    }
    if (pool.length === 0) return generateDynamicQuestion('stage', mathConfig);
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    return { ...chosen, choices: [...chosen.choices] };
  }

  const MathSystem = { GRADE_META, STATIC_QUESTIONS, getQuestion, getShopQuestion, generateDynamicQuestion };
  if (typeof module !== 'undefined' && module.exports) module.exports = MathSystem;
  else root.MeowMath = MathSystem;
})(typeof window !== 'undefined' ? window : globalThis);
