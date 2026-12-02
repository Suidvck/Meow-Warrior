// MEOW WARRIOR — ข้อมูลตัวละคร คอสเมติก อาวุธ ศัตรู บอส สกิล และโลก (ภาษาไทยทั้งหมด)
(function (root) {
  const CHARACTERS = [
    {
      id: 'starter_cat',
      name: 'แมวนักรบเริ่มต้น',
      subtitle: 'น้องเหมียวมือใหม่ตะลุยดันเจี้ยน',
      cost: 0,
      variants: [
        { id: 'peach_cream', label: 'ครีมพีช', sprite: 'cat_starter_peach_cream', color: '#FFC8A2' },
        { id: 'pastel_pink', label: 'ชมพูพาสเทล', sprite: 'cat_starter_pastel_pink', color: '#FFB7CE' },
        { id: 'lavender', label: 'ม่วงลาเวนเดอร์', sprite: 'cat_starter_lavender', color: '#D6C2FF' }
      ],
      sprite: 'cat_starter_peach_cream',
      starterWeapon: 'cat_claws',
      stats: { maxHp: 100, maxMana: 180, speed: 215, damageMult: 1.0, critChance: 0.12, defense: 2 },
      activeSkill: {
        id: 'pounce_dash',
        name: 'พุ่งตะปบไหมพรม',
        desc: 'พุ่งตัวไปข้างหน้าพร้อมอมตะชั่วขณะและปล่อยคลื่นกรงเล็บรอบตัว',
        cooldown: 6.5,
        icon: 'skill_yarn_storm'
      }
    },
    {
      id: 'knight_cat',
      name: 'แมวอัศวิน',
      subtitle: 'ผู้พิทักษ์อุ้งเท้าเกราะเหล็ก',
      cost: 250,
      sprite: 'cat_knight',
      starterWeapon: 'fishbone_sword',
      stats: { maxHp: 140, maxMana: 160, speed: 200, damageMult: 1.1, critChance: 0.10, defense: 6 },
      activeSkill: {
        id: 'aegis_roar',
        name: 'คำรามโล่เหมียว',
        desc: 'สร้างเกราะพาสเทล +40 HP และผลักโจรหนูรอบตัวกระเด็น',
        cooldown: 8.5,
        icon: 'skill_yarn_storm'
      }
    },
    {
      id: 'mage_cat',
      name: 'แมวจอมเวท',
      subtitle: 'ผู้ใช้เวทไหมพรมแสงดาว',
      cost: 350,
      sprite: 'cat_mage',
      starterWeapon: 'feather_wand',
      stats: { maxHp: 90, maxMana: 240, speed: 210, damageMult: 1.22, critChance: 0.18, defense: 1 },
      activeSkill: {
        id: 'yarn_storm',
        name: 'พายุไหมพรมเวท',
        desc: 'ปล่อยลูกพลังไหมพรม 12 ทิศทางหมุนวนรอบตัว',
        cooldown: 7.5,
        icon: 'skill_yarn_storm'
      }
    },
    {
      id: 'ninja_cat',
      name: 'แมวนินจา',
      subtitle: 'เงาหนวดว่องไว',
      cost: 400,
      sprite: 'cat_ninja',
      starterWeapon: 'cat_claws',
      stats: { maxHp: 95, maxMana: 180, speed: 250, damageMult: 1.15, critChance: 0.28, defense: 2 },
      activeSkill: {
        id: 'shadow_flurry',
        name: 'รัวกรงเล็บเงา',
        desc: 'พุ่งตัวความเร็วสูงและติดคริติคอล 100% นาน 4 วินาที',
        cooldown: 7.0,
        icon: 'skill_yarn_storm'
      }
    },
    {
      id: 'healer_cat',
      name: 'แมวนักบวช',
      subtitle: 'ผู้เยียวยากลีบมิ้นต์',
      cost: 450,
      sprite: 'cat_healer',
      starterWeapon: 'milk_bottle_blaster',
      stats: { maxHp: 115, maxMana: 220, speed: 210, damageMult: 0.95, critChance: 0.10, defense: 4 },
      activeSkill: {
        id: 'mint_blessing',
        name: 'พรแห่งใบมิ้นต์',
        desc: 'ฟื้นฟูพลังชีวิต +35 HP ให้ตนเองและเพื่อนร่วมทีมใกล้เคียง',
        cooldown: 10.0,
        icon: 'skill_yarn_storm'
      }
    },
    {
      id: 'pirate_cat',
      name: 'แมวโจรสลัด',
      subtitle: 'กัปตันทะเลทูน่า',
      cost: 500,
      sprite: 'cat_pirate',
      starterWeapon: 'tuna_can_cannon',
      stats: { maxHp: 120, maxMana: 190, speed: 215, damageMult: 1.2, critChance: 0.15, defense: 3 },
      activeSkill: {
        id: 'tuna_barrage',
        name: 'ระดมยิงกระป๋องทูน่า',
        desc: 'ยิงกระป๋องทูน่าระเบิด 5 นัดกระจายรอบทิศ',
        cooldown: 8.0,
        icon: 'skill_yarn_storm'
      }
    },
    {
      id: 'samurai_cat',
      name: 'แมวซามูไร',
      subtitle: 'ยอดดาบกลีบซากุระ',
      cost: 600,
      sprite: 'cat_samurai',
      starterWeapon: 'royal_fishbone_greatsword',
      stats: { maxHp: 125, maxMana: 190, speed: 225, damageMult: 1.28, critChance: 0.22, defense: 4 },
      activeSkill: {
        id: 'sakura_cleave',
        name: 'ผ่าคลื่นซากุระ',
        desc: 'ฟันคลื่นดาบ 360° ลบกระสุนศัตรูทั้งหมดในระยะ',
        cooldown: 7.5,
        icon: 'skill_yarn_storm'
      }
    },
    {
      id: 'adventurer_cat',
      name: 'แมวนักผจญภัย',
      subtitle: 'นักล่าสมบัติผู้โชคดี',
      cost: 550,
      sprite: 'cat_adventurer',
      starterWeapon: 'yarn_ball',
      stats: { maxHp: 110, maxMana: 200, speed: 230, damageMult: 1.12, critChance: 0.16, defense: 3 },
      activeSkill: {
        id: 'lucky_burst',
        name: 'พลังนำโชค',
        desc: 'เพิ่มความเร็วทั้งทีมและดูดเหรียญกับลูกแก้วมานาทั้งห้องเข้าหาตัว',
        cooldown: 8.5,
        icon: 'skill_yarn_storm'
      }
    }
  ];

  // คอสเมติกตกแต่งเท่านั้น (ไม่เพิ่มค่าพลัง)
  const COSMETICS = [
    { id: 'none', name: 'ไม่ใส่เครื่องประดับ', slot: 'hat', cost: 0, sprite: null },
    { id: 'pink_bow', name: 'โบว์ชมพูพาสเทล', slot: 'hat', cost: 80, sprite: 'cosmetic_pink_bow', oy: -28 },
    { id: 'royal_crown', name: 'มงกุฎราชาเหมียว', slot: 'hat', cost: 180, sprite: 'cosmetic_royal_crown', oy: -30 },
    { id: 'wizard_hat', name: 'หมวกพ่อมดแสงดาว', slot: 'hat', cost: 150, sprite: 'cosmetic_wizard_hat', oy: -32 },
    { id: 'round_glasses', name: 'แว่นตานักปราชญ์', slot: 'face', cost: 100, sprite: 'cosmetic_round_glasses', oy: -6 },
    { id: 'cozy_scarf', name: 'ผ้าพันคอสีมิ้นต์', slot: 'body', cost: 120, sprite: 'cosmetic_cozy_scarf', oy: 12 },
    { id: 'adventurer_backpack', name: 'เป้นักสำรวจ', slot: 'back', cost: 140, sprite: 'cosmetic_adventurer_backpack', oy: 6 }
  ];

  const RARITY_COLORS = {
    'ทั่วไป': '#94A3B8',
    'ไม่ธรรมดา': '#34D399',
    'หายาก': '#60A5FA',
    'มหากาพย์': '#C084FC',
    'ตำนาน': '#FBBF24'
  };

  const WEAPONS = {
    cat_claws: {
      id: 'cat_claws', name: 'กรงเล็บแมวพื้นฐาน', rarity: 'ทั่วไป', sprite: 'weapon_cat_claws',
      archetype: 'melee_arc', damage: 9, manaCost: 0, mathSymbol: '√', rootStacks: 1, fireRate: 2.8, range: 115, critBonus: 0.08,
      clearsBullets: true, color: '#FFB7CE',
      desc: 'ตะปบประชิดพร้อมแปะอักขระรูท (√) ใส่ศัตรู สะสมครบ 4 ขั้นจะระเบิดคูณรูท!'
    },
    yarn_ball: {
      id: 'yarn_ball', name: 'ลูกไหมพรมเด้งดึ๋ง', rarity: 'ทั่วไป', sprite: 'weapon_yarn_ball',
      archetype: 'ricochet', damage: 11, manaCost: 0, mathSymbol: '√', rootStacks: 1, fireRate: 2.1, range: 360, speed: 390, bounces: 3, critBonus: 0.06,
      color: '#FF7AA2',
      desc: 'ยิงลูกเวทรูท (√) ชิ่งกำแพง 3 ครั้ง แปะสแต็กรูทสะสมบนศัตรูจนระเบิดคูณดาเมจ!'
    },
    feather_wand: {
      id: 'feather_wand', name: 'ไม้ตกแมวขนนก', rarity: 'ไม่ธรรมดา', sprite: 'weapon_feather_wand',
      archetype: 'homing', damage: 10, manaCost: 0, mathSymbol: 'f(x)', rootStacks: 1, fireRate: 2.4, range: 390, speed: 340, critBonus: 0.10,
      color: '#C4B5FD',
      desc: 'ยิงอักขระฟังก์ชัน f(x) นำวิถี ไล่ตามโจรหนูและเร่งสแต็กรูทให้ระเบิดแรงขึ้น'
    },
    fishbone_sword: {
      id: 'fishbone_sword', name: 'ดาบก้างปลา', rarity: 'ไม่ธรรมดา', sprite: 'weapon_fishbone_sword',
      archetype: 'melee_wave', damage: 14, manaCost: 0, mathSymbol: '∫', rootStacks: 1, fireRate: 1.7, range: 165, critBonus: 0.12,
      clearsBullets: true, color: '#93C5FD',
      desc: 'ฟันคลื่นอินทิกรัล (∫) ปัดกระสุนศัตรูและสะสมค่ารูทใส่ทุกตัวที่โดน'
    },
    toy_hammer: {
      id: 'toy_hammer', name: 'ค้อนของเล่นบี๊บๆ', rarity: 'ไม่ธรรมดา', sprite: 'weapon_toy_hammer',
      archetype: 'aoe_slam', damage: 20, manaCost: 1, mathSymbol: 'n!', rootStacks: 2, detonateInstant: true, fireRate: 1.15, range: 140, knockback: 260, critBonus: 0.14,
      color: '#FDBA74',
      desc: 'ทุบวงเวทแฟกทอเรียล (n!) จุดชนวนระเบิดรูทที่สะสมบนศัตรูรอบตัวทันที!'
    },
    laser_pointer: {
      id: 'laser_pointer', name: 'เลเซอร์พอยเตอร์', rarity: 'หายาก', sprite: 'weapon_laser_pointer',
      archetype: 'beam', damage: 16, manaCost: 3, mathSymbol: 'λ', rootStacks: 2, fireRate: 1.9, range: 440, critBonus: 0.18,
      color: '#FB7185',
      desc: 'ยิงลำแสงเวกเตอร์คณิต (λ) ทะลุเป็นเส้นตรงและแปะรูททีเดียว +2 ขั้น'
    },
    milk_bottle_blaster: {
      id: 'milk_bottle_blaster', name: 'ปืนขวดนมสาดกระจาย', rarity: 'หายาก', sprite: 'weapon_milk_bottle_blaster',
      archetype: 'spread', damage: 7, manaCost: 2, mathSymbol: '∪', rootStacks: 1, fireRate: 1.8, range: 320, speed: 410, pellets: 4, spread: 0.36, critBonus: 0.08,
      color: '#E0F2FE',
      desc: 'สาดอักขระเซต (∪ ∩ ∈) 4 นัดซ้อน สะสมสแต็กรูทระเบิดฝูงหนูอย่างรวดเร็ว'
    },
    tuna_can_cannon: {
      id: 'tuna_can_cannon', name: 'ปืนใหญ่กระป๋องทูน่า', rarity: 'มหากาพย์', sprite: 'weapon_tuna_can_cannon',
      archetype: 'explosive', damage: 24, manaCost: 4, mathSymbol: 'Σ', rootStacks: 2, detonateInstant: true, fireRate: 1.05, range: 380, speed: 320, blastRadius: 82, critBonus: 0.15,
      color: '#6EE7B7',
      desc: 'ยิงลูกเวทซิกมา (Σ) ระเบิดผลรวมเป็นวงกว้างพร้อมจุดชนวนรูททุกตัวในรัศมี'
    },
    royal_fishbone_greatsword: {
      id: 'royal_fishbone_greatsword', name: 'ดาบใหญ่ก้างปลาราชันย์', rarity: 'ตำนาน', sprite: 'weapon_royal_fishbone_greatsword',
      archetype: 'legend_cleave', damage: 26, manaCost: 3, mathSymbol: '∞', rootStacks: 2, fireRate: 1.55, range: 220, clearsBullets: true, critBonus: 0.24,
      color: '#FDE047',
      desc: 'ดาบเวทอนันต์ (∞) ปล่อยคลื่นเสี้ยวสีทองทะลุศัตรูและเพิ่มสแต็กรูท +2 ทันที'
    },
    starlight_yarn_staff: {
      id: 'starlight_yarn_staff', name: 'คทาไหมพรมแสงดาว', rarity: 'ตำนาน', sprite: 'weapon_starlight_yarn_staff',
      archetype: 'star_burst', damage: 13, manaCost: 4, mathSymbol: 'π', rootStacks: 2, fireRate: 2.0, range: 430, speed: 370, critBonus: 0.22,
      color: '#E879F9',
      desc: 'คทาพายแสงดาว (π) ปล่อยอักขระนำวิถี 3 ลูก เร่งระเบิดคูณรูทต่อเนื่อง!'
    },
    prism_bounce_laser: {
      id: 'prism_bounce_laser', name: 'ปืนเลเซอร์ปริซึมชิ่ง', rarity: 'มหากาพย์', sprite: 'weapon_prism_bounce_laser',
      archetype: 'bounce_beam', damage: 17, manaCost: 3, fireRate: 1.8, range: 640, bounces: 3, critBonus: 0.20,
      mathSymbol: 'λ', rootStacks: 2, color: '#F472B6',
      desc: 'ยิงลำแสงเลเซอร์ปริซึมที่สะท้อนชิ่งกำแพงได้ 3 จังหวะ ทะลุศัตรูทุกตัวตามแนวสะท้อน!'
    },
    compass_boomerang: {
      id: 'compass_boomerang', name: 'บูมเมอแรงวงเวียน', rarity: 'หายาก', sprite: 'weapon_compass_boomerang',
      archetype: 'boomerang', damage: 12, manaCost: 1, fireRate: 2.1, range: 360, speed: 420, critBonus: 0.16,
      mathSymbol: '∠', rootStacks: 1, color: '#6EE7B7',
      desc: 'ปาบูมเมอแรงเรขาคณิต (∠) ทะลุศัตรูแล้วโค้งย้อนกลับมาตีซ้ำอีกรอบ!'
    },
    log_chain_lightning: {
      id: 'log_chain_lightning', name: 'คทาโซ่สายฟ้าลอการิทึม', rarity: 'มหากาพย์', sprite: 'weapon_log_chain_lightning',
      archetype: 'chain_lightning', damage: 15, manaCost: 3, fireRate: 1.9, range: 380, chains: 4, critBonus: 0.18,
      mathSymbol: 'log', rootStacks: 2, color: '#38BDF8',
      desc: 'ปล่อยสายฟ้าลอการิทึมชิ่งต่อเนื่องสูงสุด 4 ตัวพร้อมกันทั่วห้อง!'
    },
    orbital_bell: {
      id: 'orbital_bell', name: 'วงแหวนกระดิ่งโคจร', rarity: 'หายาก', sprite: 'weapon_orbital_bell',
      archetype: 'orbital', damage: 11, manaCost: 2, fireRate: 1.4, range: 140, critBonus: 0.14,
      mathSymbol: '○', rootStacks: 1, color: '#FFB7CE',
      desc: 'เสกกระดิ่งเวทโคจรรอบตัว 3 ลูก ปัดกระสุนศัตรูและฟาดโจรหนูที่เข้าใกล้!'
    },
    dragon_flamethrower: {
      id: 'dragon_flamethrower', name: 'ปืนพ่นไฟเหมียวมังกร', rarity: 'หายาก', sprite: 'weapon_dragon_flamethrower',
      archetype: 'cone_flame', damage: 5, manaCost: 1, fireRate: 7.2, range: 230, speed: 340, critBonus: 0.10,
      mathSymbol: 'Δ', rootStacks: 1, color: '#FB923C',
      desc: 'พ่นเปลวไฟเดลต้า (Δ) รัวเร็วเป็นรูปพัด สะสมสแต็กรูทระเบิดต่อเนื่องสุดมัน!'
    },
    blackhole_cannon: {
      id: 'blackhole_cannon', name: 'ปืนใหญ่หลุมดำแคลคูลัส', rarity: 'ตำนาน', sprite: 'weapon_blackhole_cannon',
      archetype: 'blackhole', damage: 19, manaCost: 5, fireRate: 0.9, range: 360, speed: 170, blastRadius: 120, critBonus: 0.22,
      mathSymbol: '∂', rootStacks: 3, detonateInstant: true, color: '#A78BFA',
      desc: 'ยิงหลุมดำเวท (∂) ดูดโจรหนูรอบข้างมารวมกันก่อนระเบิดคูณรูทครั้งใหญ่!'
    }
  };

  const ENEMIES = {
    mouse_bandit: { id: 'mouse_bandit', name: 'โจรหนูพื้นฐาน', sprite: 'enemy_mouse_bandit', hp: 38, speed: 95, dmg: 10, range: 260, ai: 'skirmish', exp: 14, coins: 6, radius: 22 },
    mouse_melee: { id: 'mouse_melee', name: 'หนูสายประชิด', sprite: 'enemy_mouse_melee', hp: 46, speed: 120, dmg: 13, range: 48, ai: 'chase', exp: 15, coins: 6, radius: 22 },
    mouse_fast: { id: 'mouse_fast', name: 'หนูสายซิ่ง', sprite: 'enemy_mouse_fast', hp: 28, speed: 175, dmg: 9, range: 44, ai: 'zig_chase', exp: 16, coins: 7, radius: 20 },
    mouse_archer: { id: 'mouse_archer', name: 'หนูนักธนู', sprite: 'enemy_mouse_archer', hp: 36, speed: 85, dmg: 11, range: 320, ai: 'ranged_kite', exp: 18, coins: 8, radius: 22 },
    mouse_shield: { id: 'mouse_shield', name: 'หนูถือโล่', sprite: 'enemy_mouse_shield', hp: 78, speed: 75, dmg: 14, range: 52, ai: 'shield_march', armor: 0.35, exp: 22, coins: 10, radius: 25 },
    mouse_bomb: { id: 'mouse_bomb', name: 'หนูมือระเบิด', sprite: 'enemy_mouse_bomb', hp: 40, speed: 105, dmg: 18, range: 230, ai: 'bomber', exp: 22, coins: 10, radius: 23 },
    mouse_mage: { id: 'mouse_mage', name: 'หนูจอมเวท', sprite: 'enemy_mouse_mage', hp: 48, speed: 80, dmg: 13, range: 340, ai: 'ring_caster', exp: 25, coins: 12, radius: 23 },
    mouse_ninja: { id: 'mouse_ninja', name: 'หนูนินจา', sprite: 'enemy_mouse_ninja', hp: 44, speed: 150, dmg: 14, range: 240, ai: 'dash_shuriken', exp: 24, coins: 11, radius: 21 },
    mouse_thief: { id: 'mouse_thief', name: 'หนูหัวขโมย', sprite: 'enemy_mouse_thief', hp: 42, speed: 155, dmg: 11, range: 180, ai: 'skirmish', exp: 22, coins: 14, radius: 21 },
    mouse_captain: { id: 'mouse_captain', name: 'หัวหน้าโจรหนู', sprite: 'enemy_mouse_captain', hp: 92, speed: 95, dmg: 16, range: 290, ai: 'burst_leader', exp: 34, coins: 18, radius: 26 },
    mouse_knight_elite: { id: 'mouse_knight_elite', name: 'อัศวินหนูระดับสูง', sprite: 'enemy_mouse_knight_elite', hp: 135, speed: 92, dmg: 20, range: 280, ai: 'elite_spread', elite: true, exp: 48, coins: 26, radius: 30 }
  };

  const BOSSES = [
    {
      id: 'mouse_shogun',
      name: 'แม่ทัพหนูซามูไร',
      title: 'ขุนพลดาบแสงจันทร์แห่งวิหารหิน',
      sprite: 'boss_mouse_shogun',
      enragedSprite: 'boss_mouse_shogun',
      baseHp: 640,
      speed: 115,
      dmg: 18,
      radius: 52,
      patterns: ['laser_sweep', 'tangle_dash', 'aimed_triple_fan', 'cross_barrage', 'cheese_meteor', 'yarn_ring_burst'],
      exp: 160,
      coins: 95
    },
    {
      id: 'mouse_king',
      name: 'ราชาหนู',
      title: 'เจ้าแห่งคลังชีสต้องห้าม',
      sprite: 'boss_mouse_king',
      enragedSprite: 'boss_mouse_king',
      baseHp: 850,
      speed: 105,
      dmg: 22,
      radius: 54,
      patterns: ['royal_fan', 'crown_slam', 'cheese_meteor', 'tangle_dash', 'spiral_double', 'summon_minions'],
      exp: 220,
      coins: 130
    },
    {
      id: 'mouse_admiral',
      name: 'กัปตันหนูโจรสลัดคริสตัล',
      title: 'จอมสลัดดาบมรกตแห่งถ้ำคริสตัล',
      sprite: 'boss_mouse_admiral',
      enragedSprite: 'boss_mouse_admiral',
      baseHp: 1060,
      speed: 102,
      dmg: 25,
      radius: 56,
      patterns: ['boulder_ring', 'shockwave_triple', 'cheese_meteor', 'tangle_dash', 'cross_barrage', 'aimed_triple_fan'],
      exp: 280,
      coins: 165
    },
    {
      id: 'mouse_witch',
      name: 'แม่มดหนู',
      title: 'นักปรุงยาแห่งหมอกลาเวนเดอร์',
      sprite: 'boss_mouse_witch',
      enragedSprite: 'boss_mouse_witch',
      baseHp: 1240,
      speed: 120,
      dmg: 24,
      radius: 50,
      patterns: ['arcane_cross', 'homing_orbs', 'laser_sweep', 'spiral_double', 'cheese_meteor', 'summon_minions'],
      exp: 340,
      coins: 200
    }
  ];

  const PASSIVE_SKILLS = [
    { id: 'atk_spd', name: 'อุ้งเท้ารัวเร็ว', desc: 'เพิ่มความเร็วโจมตี +18%', rarity: 'ทั่วไป', icon: 'skill_damage_up', maxLvl: 5, apply: s => { s.fireRateMult += 0.18; } },
    { id: 'dmg_up', name: 'กรงเล็บคมกริบ', desc: 'เพิ่มพลังโจมตีอาวุธ +15%', rarity: 'ทั่วไป', icon: 'skill_damage_up', maxLvl: 5, apply: s => { s.damageMult += 0.15; } },
    { id: 'crit_up', name: 'หนวดนำโชค', desc: 'เพิ่มโอกาสคริติคอล +12%', rarity: 'ไม่ธรรมดา', icon: 'skill_damage_up', maxLvl: 4, apply: s => { s.critChance += 0.12; } },
    { id: 'crit_dmg', name: 'สายตาแมวแม่นยำ', desc: 'เพิ่มความแรงคริติคอล +35%', rarity: 'หายาก', icon: 'skill_damage_up', maxLvl: 4, apply: s => { s.critMult += 0.35; } },
    { id: 'move_spd', name: 'แมวดีดซิ่งไว', desc: 'เพิ่มความเร็วเคลื่อนที่ +15%', rarity: 'ทั่วไป', icon: 'skill_damage_up', maxLvl: 4, apply: s => { s.speedMult += 0.15; } },
    { id: 'max_hp', name: 'พลังชีวิตเก้าชีวิต', desc: 'เพิ่ม HP สูงสุด +30 และฟื้นเลือด +30', rarity: 'ทั่วไป', icon: 'skill_damage_up', maxLvl: 5, apply: (s, p) => { p.maxHp += 30; p.hp = Math.min(p.maxHp, p.hp + 30); } },
    { id: 'defense', name: 'ขนนุ่มกันกระแทก', desc: 'เพิ่มพลังป้องกัน +4', rarity: 'ไม่ธรรมดา', icon: 'skill_damage_up', maxLvl: 4, apply: s => { s.defense += 4; } },
    { id: 'heal_clear', name: 'กัญชาแมวฟื้นฟู', desc: 'ฟื้นเลือด +15 HP ทุกครั้งที่เคลียร์ห้อง', rarity: 'หายาก', icon: 'skill_damage_up', maxLvl: 3, apply: s => { s.healOnClear += 15; } },
    { id: 'proj_range', name: 'ระยะโจมตีไกลขึ้น', desc: 'เพิ่มระยะโจมตี +22%', rarity: 'ไม่ธรรมดา', icon: 'skill_damage_up', maxLvl: 3, apply: s => { s.rangeMult += 0.22; } },
    { id: 'mana_up', name: 'คลังมานาพาสเทล', desc: '+40 มานาสูงสุด และเก็บลูกแก้วมานาแรงขึ้น +30%', rarity: 'ไม่ธรรมดา', icon: 'skill_damage_up', maxLvl: 4, apply: (s, p) => { p.maxMana += 40; p.mana = Math.min(p.maxMana, p.mana + 40); s.manaGainMult += 0.30; } },
    { id: 'coin_gain', name: 'อุ้งเท้ากวักเหรียญ', desc: 'เพิ่มเหรียญร่วมของทีม +25%', rarity: 'ไม่ธรรมดา', icon: 'skill_damage_up', maxLvl: 3, apply: s => { s.coinMult += 0.25; } },
    { id: 'dodge', name: 'ปฏิกิริยาแมวไว', desc: 'เพิ่มโอกาสหลบหลีก +10%', rarity: 'หายาก', icon: 'skill_damage_up', maxLvl: 3, apply: s => { s.dodgeChance += 0.10; } },
    { id: 'shield_regen', name: 'เกราะพาสเทล', desc: 'เพิ่มเกราะฟื้นฟูทุกห้อง +20', rarity: 'หายาก', icon: 'skill_damage_up', maxLvl: 3, apply: (s, p) => { p.maxShield += 20; p.shield = p.maxShield; } },
    { id: 'cd_reduce', name: 'คูลดาวน์ฉับไว', desc: 'ลดคูลดาวน์สกิลกดใช้ -15%', rarity: 'หายาก', icon: 'skill_yarn_storm', maxLvl: 3, apply: s => { s.cdMult *= 0.85; } }
  ];

  const MAJOR_SKILLS = [
    { id: 'major_multishot', name: 'กระสุนไหมพรมแฝด', desc: 'สกิลใหญ่: เพิ่มกระสุน/คลื่นฟัน +1 ทุกครั้งที่โจมตี!', rarity: 'ตำนาน', icon: 'skill_projectile_multishot', maxLvl: 3, apply: s => { s.extraProjectiles += 1; } },
    { id: 'major_crit_pierce', name: 'แสงดาวทะลุทะลวง', desc: 'สกิลใหญ่: กระสุนคริติคอลทะลุศัตรู และแรงขึ้น +50%', rarity: 'ตำนาน', icon: 'skill_projectile_multishot', maxLvl: 2, apply: s => { s.critPierce = true; s.critMult += 0.50; } },
    { id: 'major_bullet_guard', name: 'เขตอาคมหนวดแมว', desc: 'สกิลใหญ่: +50 HP สูงสุด, +40 เกราะ และหลบหลีก +15%', rarity: 'ตำนาน', icon: 'skill_projectile_multishot', maxLvl: 2, apply: (s, p) => { p.maxHp += 50; p.hp += 50; p.maxShield += 40; p.shield = p.maxShield; s.dodgeChance += 0.15; } },
    { id: 'major_overdrive', name: 'แมวคลั่งโอเวอร์ไดรฟ์', desc: 'สกิลใหญ่: พลังโจมตี +25% และความเร็วโจมตี +25%', rarity: 'ตำนาน', icon: 'skill_projectile_multishot', maxLvl: 3, apply: s => { s.damageMult += 0.25; s.fireRateMult += 0.25; } },
    { id: 'major_vampiric', name: 'จิบนมดูดเลือด', desc: 'สกิลใหญ่: ฟื้น 5 HP ทุก 4 ตัวที่กำจัด และวิ่งไวขึ้น +25%', rarity: 'ตำนาน', icon: 'skill_projectile_multishot', maxLvl: 2, apply: s => { s.lifestealKills = Math.max(2, (s.lifestealKills || 5) - 1); s.speedMult += 0.25; } }
  ];

  const WORLDS = [
    {
      world: 1, name: 'วิหารหินสนธยาพาสเทล', floorTile: 'tile_floor_cream_stone',
      voidTop: '#1A1026', voidBot: '#0D0814',
      wallTop: '#5E4673', wallTopHi: '#7C6196', wallFace: '#3E2B50', wallFaceDark: '#291B36',
      mossColor: '#76A684',
      floorVeil: 'rgba(34, 19, 48, 0.36)', runner: 'rgba(255, 183, 206, 0.16)',
      rayColor: 'rgba(255, 206, 186, 0.16)', accent: '#FFB7CE'
    },
    {
      world: 2, name: 'รังโจรหนูกุหลาบราตรี', floorTile: 'tile_floor_pink_stone',
      voidTop: '#211022', voidBot: '#100712',
      wallTop: '#6B425D', wallTopHi: '#8B5B7B', wallFace: '#4A2B40', wallFaceDark: '#311A2A',
      mossColor: '#8FB596',
      floorVeil: 'rgba(42, 18, 36, 0.38)', runner: 'rgba(214, 194, 255, 0.16)',
      rayColor: 'rgba(255, 190, 214, 0.15)', accent: '#FFD6E5'
    },
    {
      world: 3, name: 'ถ้ำคริสตัลมิ้นต์เรืองแสง', floorTile: 'tile_floor_crystal_mint',
      voidTop: '#101F28', voidBot: '#081117',
      wallTop: '#3B6366', wallTopHi: '#56868A', wallFace: '#264448', wallFaceDark: '#172C30',
      mossColor: '#7FD1AE',
      floorVeil: 'rgba(14, 34, 42, 0.38)', runner: 'rgba(184, 242, 214, 0.15)',
      rayColor: 'rgba(184, 242, 214, 0.15)', accent: '#B8F2D6'
    },
    {
      world: 4, name: 'ปราสาทไหมพรมแสงดาว', floorTile: 'tile_floor_purple_dungeon',
      voidTop: '#160F29', voidBot: '#0A0614',
      wallTop: '#52407A', wallTopHi: '#715CA0', wallFace: '#362757', wallFaceDark: '#21163A',
      mossColor: '#90B89E',
      floorVeil: 'rgba(22, 14, 44, 0.36)', runner: 'rgba(255, 200, 162, 0.16)',
      rayColor: 'rgba(214, 194, 255, 0.17)', accent: '#D6C2FF'
    }
  ];

  const ROOM_TYPE_LABELS = {
    start: 'จุดเริ่มต้น',
    combat: 'ห้องต่อสู้',
    elite: 'ห้องมอนสเตอร์โหด',
    treasure: 'ห้องสมบัติ',
    shop: 'ร้านค้า',
    rest: 'ห้องพักฟื้น',
    secret: 'ห้องลับ',
    exit: 'ห้องทางออก',
    boss: 'ห้องบอส',
    corridor: 'ทางเดิน'
  };

  const DataCatalog = { CHARACTERS, COSMETICS, RARITY_COLORS, WEAPONS, ENEMIES, BOSSES, PASSIVE_SKILLS, MAJOR_SKILLS, WORLDS, ROOM_TYPE_LABELS };
  if (typeof module !== 'undefined' && module.exports) module.exports = DataCatalog;
  else root.MeowData = DataCatalog;
})(typeof window !== 'undefined' ? window : globalThis);
