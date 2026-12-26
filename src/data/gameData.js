// Dữ liệu chuẩn trích xuất từ webgame https://volamidle.vn/ (v622)
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.VLM_GAME_DATA = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  const GAME_URL = 'https://volamidle.vn/';

  const FARM_MAP_AUTO_TOKEN = '__AUTO_LEVEL__';

  // Toàn bộ 39 Bản đồ Luyện công (zoneIndex, altIndex)
  const FARM_MAPS = [
    { zone: 0, alt: 0, name: 'Dược Vương Cốc', levelRange: 'Cấp 1–10', type: 'Chính' },
    { zone: 1, alt: 0, name: 'Hoa Sơn', levelRange: 'Cấp 10–20', type: 'Chính' },
    { zone: 1, alt: 1, name: 'Nhạn Đãng sơn', levelRange: 'Cấp 10–20', type: 'Phụ' },
    { zone: 2, alt: 0, name: 'Kiếm Các Tây Bắc', levelRange: 'Cấp 20–30', type: 'Chính' },
    { zone: 2, alt: 1, name: 'Tần Lăng', levelRange: 'Cấp 20–30', type: 'Phụ' },
    { zone: 2, alt: 2, name: 'Kiếm Các Tây Nam', levelRange: 'Cấp 20–30', type: 'Phụ' },
    { zone: 2, alt: 3, name: 'Vũ Lăng sơn', levelRange: 'Cấp 20–30', type: 'Phụ' },
    { zone: 2, alt: 4, name: 'Kiếm Các Trung Nguyên', levelRange: 'Cấp 20–30', type: 'Phụ' },
    { zone: 2, alt: 5, name: 'La Tiêu sơn', levelRange: 'Cấp 20–30', type: 'Phụ' },
    { zone: 3, alt: 0, name: 'Thục Cương sơn', levelRange: 'Cấp 30–40', type: 'Chính' },
    { zone: 3, alt: 1, name: 'Phục Ngưu Sơn Đông', levelRange: 'Cấp 30–40', type: 'Phụ' },
    { zone: 3, alt: 2, name: 'Vũ Di sơn', levelRange: 'Cấp 30–40', type: 'Phụ' },
    { zone: 3, alt: 3, name: 'Miêu Lĩnh', levelRange: 'Cấp 30–40', type: 'Phụ' },
    { zone: 3, alt: 4, name: 'Tuyết Báo động tầng 1', levelRange: 'Cấp 30–40', type: 'Phụ' },
    { zone: 4, alt: 0, name: 'Thanh Thành sơn', levelRange: 'Cấp 40–50', type: 'Chính' },
    { zone: 4, alt: 1, name: 'Phục Ngưu Sơn Tây', levelRange: 'Cấp 40–50', type: 'Phụ' },
    { zone: 4, alt: 2, name: 'Hoàng Hà Nguyên Đầu', levelRange: 'Cấp 40–50', type: 'Phụ' },
    { zone: 4, alt: 3, name: 'Điểm Thương sơn', levelRange: 'Cấp 40–50', type: 'Phụ' },
    { zone: 5, alt: 0, name: 'Thiên Tâm động', levelRange: 'Cấp 50–60', type: 'Chính' },
    { zone: 6, alt: 0, name: 'Hoành Sơn Phái', levelRange: 'Cấp 60–70', type: 'Chính' },
    { zone: 6, alt: 1, name: 'Thanh Loa đảo', levelRange: 'Cấp 60–70', type: 'Phụ' },
    { zone: 6, alt: 2, name: 'Vi sơn đảo', levelRange: 'Cấp 60–70', type: 'Phụ' },
    { zone: 6, alt: 3, name: 'Mạc Bắc Thảo Nguyên', levelRange: 'Cấp 60–70', type: 'Phụ' },
    { zone: 7, alt: 0, name: 'Lâm Du Quan', levelRange: 'Cấp 70–80', type: 'Chính' },
    { zone: 7, alt: 1, name: 'Sa mạc địa biểu', levelRange: 'Cấp 70–80', type: 'Phụ' },
    { zone: 8, alt: 0, name: 'Chân núi Trường Bạch', levelRange: 'Cấp 80–90', type: 'Chính' },
    { zone: 8, alt: 1, name: 'Lão Hổ động', levelRange: 'Cấp 80–90', type: 'Phụ' },
    { zone: 9, alt: 0, name: 'Sa Mạc 1', levelRange: 'Cấp 90–100', type: 'Chính' },
    { zone: 10, alt: 0, name: 'Sa Mạc 2', levelRange: 'Cấp 100–110', type: 'Chính' },
    { zone: 11, alt: 0, name: 'Tiến Cúc động', levelRange: 'Cấp 110–120', type: 'Chính' },
    { zone: 12, alt: 0, name: 'Khoả Lang động', levelRange: 'Cấp 120–130', type: 'Chính' },
    { zone: 13, alt: 0, name: 'Sa Mạc 3', levelRange: 'Cấp 130–140', type: 'Chính' },
    { zone: 14, alt: 0, name: 'Trường Bạch sơn Nam', levelRange: 'Cấp 140–150', type: 'Chính' },
    { zone: 15, alt: 0, name: 'Trường Bạch sơn Bắc', levelRange: 'Cấp 150–160', type: 'Chính' },
    { zone: 16, alt: 0, name: 'Phong Lăng độ', levelRange: 'Cấp 160–170', type: 'Chính' },
    { zone: 17, alt: 0, name: 'Mạc Cao Quật', levelRange: 'Cấp 170–180', type: 'Chính' },
    { zone: 18, alt: 0, name: 'Băng Hà động', levelRange: 'Cấp 180–190', type: 'Chính' },
    { zone: 19, alt: 0, name: 'Dương Trung động', levelRange: 'Cấp 190–200', type: 'Chính' },
    { zone: 20, alt: 0, name: 'Bến đò Thanh Loan', levelRange: 'Cấp 140–160', type: 'Chính' }
  ];

  // 10 Skill 120 (Hỗ trợ — không phải chiêu đánh chính)
  const SKILLS_120 = [
    { id: 709, sect: 'Thiếu Lâm', name: 'Đại Thừa Như Lai Chú', role: 'SUPPORT' },
    { id: 708, sect: 'Thiên Vương Bang', name: 'Đảo Hư Thiên', role: 'SUPPORT' },
    { id: 710, sect: 'Đường Môn', name: 'Mê Ảnh Tung', role: 'SUPPORT' },
    { id: 711, sect: 'Ngũ Độc', name: 'Hấp Tinh Yểm', role: 'SUPPORT' },
    { id: 712, sect: 'Nga Mi', name: 'Bế Nguyệt Phất Trần', role: 'SUPPORT' },
    { id: 713, sect: 'Thuý Yên', name: 'Ngự Tuyết Ẩn', role: 'SUPPORT' },
    { id: 714, sect: 'Cái Bang', name: 'Hỗn Thiên Khí Công', role: 'SUPPORT' },
    { id: 715, sect: 'Thiên Nhẫn', name: 'Ma Âm Phệ Phách', role: 'SUPPORT' },
    { id: 716, sect: 'Võ Đang', name: 'Xuất Ứ Bất Nhiễm', role: 'SUPPORT' },
    { id: 717, sect: 'Côn Lôn', name: 'Lưỡng Nghi Chân Khí', role: 'SUPPORT' }
  ];

  // 24 Skill 150 (Tấn công chủ động)
  const SKILLS_150 = [
    // Cận chiến (MELEE) - 6 chiêu
    { id: 1055, sect: 'Thiếu Lâm', name: 'Đại Lực Kim Cang Chưởng', range: 'MELEE' },
    { id: 1058, sect: 'Thiên Vương Bang', name: 'Hào Hùng Trảm', range: 'MELEE' },
    { id: 1059, sect: 'Thiên Vương Bang', name: 'Tung Hoành Bát Hoang', range: 'MELEE' },
    { id: 1060, sect: 'Thiên Vương Bang', name: 'Bá Vương Tạm Kim', range: 'MELEE' },
    { id: 1062, sect: 'Nga Mi', name: 'Băng Vũ Lạc Tinh', range: 'MELEE' },
    { id: 1075, sect: 'Thiên Nhẫn', name: 'Giang Hải Nộ Lan', range: 'MELEE' },
    // Đánh xa (RANGED) - 18 chiêu
    { id: 1056, sect: 'Thiếu Lâm', name: 'Vi Đà Hiến Xử', range: 'RANGED' },
    { id: 1057, sect: 'Thiếu Lâm', name: 'Tam Giới Quy Thiền', range: 'RANGED' },
    { id: 1069, sect: 'Đường Môn', name: 'Vô Ảnh Xuyên', range: 'RANGED' },
    { id: 1070, sect: 'Đường Môn', name: 'Thiết Liên Tứ Sát', range: 'RANGED' },
    { id: 1071, sect: 'Đường Môn', name: 'Càn Khôn Nhất Trịch', range: 'RANGED' },
    { id: 1066, sect: 'Ngũ Độc', name: 'Hình Tiêu Cốt Lập', range: 'RANGED' },
    { id: 1067, sect: 'Ngũ Độc', name: 'U Hồn Phệ Ảnh', range: 'RANGED' },
    { id: 1061, sect: 'Nga Mi', name: 'Kiếm Hoa Vãn Tinh', range: 'RANGED' },
    { id: 1114, sect: 'Nga Mi', name: 'Ngọc Tuyền Tâm Kinh', range: 'RANGED' },
    { id: 1063, sect: 'Thuý Yên', name: 'Băng Tước Hoạt Kỳ', range: 'RANGED' },
    { id: 1065, sect: 'Thuý Yên', name: 'Thủy Anh Man Tú', range: 'RANGED' },
    { id: 1073, sect: 'Cái Bang', name: 'Thời Thặng Lục Long', range: 'RANGED' },
    { id: 1074, sect: 'Cái Bang', name: 'Bổng Huýnh Lược Địa', range: 'RANGED' },
    { id: 1076, sect: 'Thiên Nhẫn', name: 'Tật Hỏa Liệu Nguyên', range: 'RANGED' },
    { id: 1078, sect: 'Võ Đang', name: 'Tạo Hóa Thái Thanh', range: 'RANGED' },
    { id: 1079, sect: 'Võ Đang', name: 'Kiếm Thùy Tinh Hà', range: 'RANGED' },
    { id: 1080, sect: 'Côn Lôn', name: 'Cửu Thiên Cương Phong', range: 'RANGED' },
    { id: 1081, sect: 'Côn Lôn', name: 'Thiên Lôi Chấn Nhạc', range: 'RANGED' }
  ];

  // 23 Skill 90 (Tấn công chủ động)
  const SKILLS_90 = [
    // Cận chiến (MELEE) - 7 chiêu
    { sect: 'Thiếu Lâm', name: 'Đạt Ma Độ Giang', range: 'MELEE' },
    { sect: 'Thiếu Lâm', name: 'Hoành Tảo Thiên Quân', range: 'MELEE' },
    { sect: 'Thiên Nhẫn', name: 'Vân Long Kích', range: 'MELEE' },
    { sect: 'Võ Đang', name: 'Nhân Kiếm Hợp Nhất', range: 'MELEE' },
    { sect: 'Thiên Vương Bang', name: 'Truy Tinh Trục Nguyệt', range: 'MELEE' },
    { sect: 'Thiên Vương Bang', name: 'Truy Phong Quyết', range: 'MELEE' },
    { sect: 'Thiên Vương Bang', name: 'Phá Thiên Trảm', range: 'MELEE' },
    // Đánh xa (RANGED) - 16 chiêu
    { sect: 'Thiếu Lâm', name: 'Vô Tướng Trảm', range: 'RANGED' },
    { sect: 'Thiên Nhẫn', name: 'Thiên Ngoại Lưu Tinh', range: 'RANGED' },
    { sect: 'Côn Lôn', name: 'Ngạo Tuyết Tiêu Phong', range: 'RANGED' },
    { sect: 'Côn Lôn', name: 'Lôi Động Cửu Thiên', range: 'RANGED' },
    { sect: 'Nga Mi', name: 'Tam Nga Tề Tuyết', range: 'RANGED' },
    { sect: 'Nga Mi', name: 'Phong Sương Toái Ảnh', range: 'RANGED' },
    { sect: 'Đường Môn', name: 'Bạo Vũ Lê Hoa', range: 'RANGED' },
    { sect: 'Đường Môn', name: 'Nhiếp Hồn Nguyệt Ảnh', range: 'RANGED' },
    { sect: 'Đường Môn', name: 'Cửu Cung Phi Tinh', range: 'RANGED' },
    { sect: 'Cái Bang', name: 'Phi Long Tại Thiên', range: 'RANGED' },
    { sect: 'Cái Bang', name: 'Thiên Hạ Vô Cẩu', range: 'RANGED' },
    { sect: 'Võ Đang', name: 'Thiên Địa Vô Cực', range: 'RANGED' },
    { sect: 'Thuý Yên', name: 'Băng Tung Vô Ảnh', range: 'RANGED' },
    { sect: 'Thuý Yên', name: 'Băng Tâm Tiên Tử', range: 'RANGED' },
    { sect: 'Ngũ Độc', name: 'Âm Phong Thực Cốt', range: 'RANGED' },
    { sect: 'Ngũ Độc', name: 'Huyền Âm Trảm', range: 'RANGED' }
  ];

  const ALL_ATTACK_SKILLS = [
    ...SKILLS_150.map(s => ({ ...s, tier: '150' })),
    ...SKILLS_90.map(s => ({ ...s, tier: '90' }))
  ];

  function resolveTrainingMapForLevel(level) {
    const lvl = Math.max(1, Math.floor(Number(level) || 1));
    const targetZone = Math.min(19, Math.max(0, Math.floor(lvl / 10)));
    return FARM_MAPS.find((m) => m.zone === targetZone && m.alt === 0) || FARM_MAPS[0];
  }

  function createDefaultAutopilotConfig() {
    return {
      enabled: false,
      stealthMode: true,
      autoCloseIdleSec: 0,    // Tự đóng cửa sổ chức năng sau khi rảnh (giây, 0 = không tắt)
      doDailyGifts: true,     // Điểm danh + Mốc cấp + Mở rương Phúc Duyên
      doQuestHelper: true,    // Dã Tẩu / Sát Thủ
      doDungeon: true,        // Phó bản (dg)
      doWeeklyBoss: true,     // Boss tuần (wb)
      afterDailyMode: 'farm', // 'farm' | 'tower'
      farmAutoByLevel: false, // Tự động chọn map luyện công chính theo cấp độ (cứ 10 cấp tăng 1 map 0..19)
      farmZone: 0,
      farmAlt: 0,
      mainSkillName: '',      // Chọn skill 90/150 để nhận diện MELEE / RANGED
      towerKiteMode: 'auto',  // 'auto' | 'melee' | 'ranged' | 'corner' | 'off'
      towerDailyLimit: 0,     // Giới hạn tầng Leo Tháp / ngày (0 = không giới hạn)
      towerAfterLimitMode: 'farm', // 'farm' | 'keep'
      towerAntiStuck: false,  // Chống kẹt Tháp (rút ra nghỉ khi chết 3 lần / 3p không giảm HP)
      towerStuckCooldownMin: 10, // Số phút nghỉ ngoài Tháp trước khi quay lại
      autoSellTown: false,    // Tự bấm #bSellTown khi hành trang gần đầy
      autoRide: false,        // Tự lên/xuống ngựa khi cần
      ensureAutoCombat: true, // Đảm bảo #ctrlBtn luôn ở trạng thái Auto
      targetPriority: 'near', // 'near' | 'quest' | 'boss'
      antiLagCorner: true,    // Tự thoát góc lag / kẹt tường (ziczac 2 nhịp)
      antiLagDelaySec: 12,    // Số giây không có kill/EXP trước khi thoát góc lag
      autoUseTtsp: false,     // Tự dùng Tiên Thảo Lộ Đặc Biệt khi hết thời gian
      autoUseTt: false,       // Tự dùng Tiên Thảo Lộ khi hết thời gian
      autoUseQht: false,      // Tự dùng Quế Hoa Tửu khi hết thời gian
      autoBuyTtsp: false,     // Hết trong hành trang mới tự mua KTC (nếu game mở bán)
      autoBuyTt: false,       // Hết trong hành trang mới tự mua Tiên Thảo Lộ ở KTC
      autoBuyQht: false,      // Hết trong hành trang mới tự mua KTC (nếu game mở bán)
      buyQtyTtsp: 1,          // Số lượng mua mỗi lần tại KTC (1..100)
      buyQtyTt: 1,            // Số lượng mua mỗi lần tại KTC (1..100)
      buyQtyQht: 1,           // Số lượng mua mỗi lần tại KTC (1..100)
      evChristmasCheckIn: false, // EV Giáng Sinh: Tự điểm danh & nhận mốc 3/5/7 ngày
      evChristmasEscort: false,  // EV Giáng Sinh: Tự Hộ tống & nhận Chuông (3 chuyến/ngày)
      evChristmasBoss: false,    // EV Giáng Sinh: Tự tham chiến & nhận quà Boss Tuyết Ma (12h & 20h VN)
      evChristmasTree: false,    // EV Giáng Sinh: Tự nhận quà mốc Cây Thông đã mở (không tự góp Chuông)
      autoRewards: false,        // Tự mở Hồng Bao / Đại Hồng Bao & nhận Thành tựu (Phần thưởng)
      doAssassinBoat: true,      // Sau Dã Tẩu: ở lại chế độ Nhiệm vụ để đi hết Sát Thủ & Phong Lăng Độ
      autoUseLdt: true,          // Tự dùng Lệnh Bài Dã Tẩu khi hết lượt cơ bản
      useQtyLdt: 0,              // Số Lệnh Bài Dã Tẩu dùng/ngày (0 = tối đa máy chủ, 1..100)
      autoBuyLdt: false,         // Hết Lệnh Bài Dã Tẩu mới tự mua ở KTC
      buyQtyLdt: 1,              // Số lượng mua Lệnh Bài Dã Tẩu/ngày (0 = tối đa máy chủ, 1..100)
      autoBuyKnbQty: 0,          // Tự đổi KNB/ngày bằng Bạc (100k/KNB, 0 = tắt)
      doWorldBossHk: true,       // Ưu tiên Boss Hoàng Kim Thế Giới (12h & 22h)
      sellSharedGoldSets: [],    // Danh sách ID bộ Hoàng Kim chung cần tự bán
      autoExchangeGoldSets: true, // Tự gom & đổi đủ bộ tại Hoàng Kim Thu Hồi Sứ lấy KNB qua Thư
      exchangeGoldSets: ['kim_phong', 'thien_hoang', 'dinh_quoc'] // Mặc định giữ & đổi 3 bộ thường
    };
  }

  const SHARED_GOLD_SETS = [
    { id: 'kim_phong', label: 'Kim Phong', grps: [36] },
    { id: 'dinh_quoc', label: 'Định Quốc', grps: [32, 33] },
    { id: 'thien_hoang', label: 'Thiên Hoàng', grps: [35] },
    { id: 'nhu_tinh', label: 'Nhu Tình', grps: [38] },
    { id: 'hiep_cot', label: 'Hiệp Cốt', grps: [37] },
    { id: 'an_bang', label: 'An Bang', grps: [34] },
    { id: 'dong_sat', label: 'Động Sát', grps: [30] },
    { id: 'hong_anh', label: 'Hồng Ảnh', grps: [40] }
  ];

  const EXCHANGE_GOLD_SETS = [
    { id: 'kim_phong', key: 'kimphong', label: 'Kim Phong (20K)', grp: 36, kim: 20, defaultOn: true },
    { id: 'thien_hoang', key: 'thienhoang', label: 'Thiên Hoàng (30K)', grp: 35, kim: 30, defaultOn: true },
    { id: 'dinh_quoc', key: 'dinhquoc', label: 'Định Quốc (30K)', grp: 33, kim: 30, defaultOn: true },
    { id: 'dong_sat', key: 'dongsat', label: 'Động Sát (35K)', grp: 30, kim: 35, defaultOn: false },
    { id: 'an_bang', key: 'anbang', label: 'An Bang (50K)', grp: 34, kim: 50, defaultOn: false }
  ];

  function createDefaultTab(index) {
    return {
      id: `tab_${index}`,
      index,
      label: `Tài khoản ${index + 1}`,
      username: '',
      password: '',
      characterSlot: 0, // 0, 1, 2 (tương ứng Ô nhân vật 1, 2, 3)
      ultraLight: false,
      muted: false,
      zoomPercent: 100,
      autopilot: createDefaultAutopilotConfig()
    };
  }

  return {
    GAME_URL,
    FARM_MAP_AUTO_TOKEN,
    FARM_MAPS,
    SKILLS_120,
    SKILLS_150,
    SKILLS_90,
    ALL_ATTACK_SKILLS,
    SHARED_GOLD_SETS,
    EXCHANGE_GOLD_SETS,
    resolveTrainingMapForLevel,
    createDefaultAutopilotConfig,
    createDefaultTab
  };
}));
