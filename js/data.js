/* eslint-disable */
/**
 * 世界地标数据（中英双语）
 * ------------------------------------------------------------------
 * 想新增地点？复制一个对象改掉字段即可：
 *   id     : 唯一英文标识（图片文件名与之对应 assets/images/<id>.jpg）
 *   lat/lon: 纬度/经度（北纬为正、东经为正，Google 地图可直接查）
 *   name   : { zh, en } 地点名
 *   country: { zh, en } 国家/地区
 *   intro  : { zh, en } 一段简介
 *   tags   : 特色标签数组，每个 { icon, zh, en }（美食/景点/文化等）
 *   image  : 卡片图片路径
 *   credit : 图片来源说明
 */
window.LOCATIONS = [
  {
    id: 'beijing',
    lat: 39.9042, lon: 116.4074,
    name: { zh: '北京', en: 'Beijing' },
    country: { zh: '中国', en: 'China' },
    intro: {
      zh: '中国首都、三千年古都。故宫的红墙金瓦、蜿蜒的万里长城与胡同烟火气在这里交汇，传统与现代都市交相辉映。',
      en: 'Capital of China with 3,000 years of history — the Forbidden City, the winding Great Wall and lively hutongs, where tradition meets a modern metropolis.'
    },
    tags: [
      { icon: '🏛', zh: '故宫 · 长城', en: 'Forbidden City & Great Wall' },
      { icon: '🦆', zh: '北京烤鸭', en: 'Peking Duck' },
      { icon: '🎭', zh: '京剧', en: 'Peking Opera' }
    ],
    image: 'assets/images/beijing.jpg',
    credit: 'Wikipedia / Wikimedia Commons'
  },
  {
    id: 'xian',
    lat: 34.3416, lon: 108.9398,
    name: { zh: '西安', en: "Xi'an" },
    country: { zh: '中国', en: 'China' },
    intro: {
      zh: '十三朝古都、丝绸之路的起点。秦始皇兵马俑震撼世界，完整的明城墙与钟鼓楼诉说着千年长安的故事。',
      en: "Ancient capital of 13 dynasties and starting point of the Silk Road, home to the world-famous Terracotta Army and intact Ming-era city walls."
    },
    tags: [
      { icon: '🗿', zh: '兵马俑', en: 'Terracotta Army' },
      { icon: '🥙', zh: '肉夹馍 · 凉皮', en: 'Roujiamo & Liangpi' },
      { icon: '🏮', zh: '回民街', en: 'Muslim Quarter' }
    ],
    image: 'assets/images/xian.jpg',
    credit: 'Wikipedia / Wikimedia Commons'
  },
  {
    id: 'tokyo',
    lat: 35.6762, lon: 139.6503,
    name: { zh: '东京', en: 'Tokyo' },
    country: { zh: '日本', en: 'Japan' },
    intro: {
      zh: '传统与未来交织的超级都市：浅草寺的香火、涩谷路口的霓虹、世界顶级的寿司与拉面，一应俱全。',
      en: "A megacity where tradition meets the future — Senso-ji's incense, Shibuya's neon crossing, and world-class sushi and ramen."
    },
    tags: [
      { icon: '⛩', zh: '浅草寺 · 东京塔', en: 'Senso-ji & Tokyo Tower' },
      { icon: '🍣', zh: '寿司 · 拉面', en: 'Sushi & Ramen' },
      { icon: '🌸', zh: '樱花季', en: 'Cherry Blossoms' }
    ],
    image: 'assets/images/tokyo.jpg',
    credit: 'Wikipedia / Wikimedia Commons'
  },
  {
    id: 'sydney',
    lat: -33.8688, lon: 151.2093,
    name: { zh: '悉尼', en: 'Sydney' },
    country: { zh: '澳大利亚', en: 'Australia' },
    intro: {
      zh: '南半球的明珠。歌剧院的白色风帆、跨越海湾的海港大桥与邦迪海滩的阳光，构成这座港城的经典画面。',
      en: 'Jewel of the Southern Hemisphere — the Opera House sails, the Harbour Bridge and sunny Bondi Beach define this harbour city.'
    },
    tags: [
      { icon: '🎭', zh: '悉尼歌剧院', en: 'Sydney Opera House' },
      { icon: '🏄', zh: '邦迪海滩', en: 'Bondi Beach' },
      { icon: '🦘', zh: '野生动物', en: 'Unique Wildlife' }
    ],
    image: 'assets/images/sydney.jpg',
    credit: 'Wikipedia / Wikimedia Commons'
  },
  {
    id: 'paris',
    lat: 48.8566, lon: 2.3522,
    name: { zh: '巴黎', en: 'Paris' },
    country: { zh: '法国', en: 'France' },
    intro: {
      zh: '浪漫之都、艺术之城。埃菲尔铁塔下的草坪、卢浮宫的名画与塞纳河畔的咖啡馆，令无数旅人流连忘返。',
      en: 'The city of romance and art — the Eiffel Tower, masterpieces of the Louvre and café life along the Seine.'
    },
    tags: [
      { icon: '🗼', zh: '埃菲尔铁塔', en: 'Eiffel Tower' },
      { icon: '🖼', zh: '卢浮宫', en: 'The Louvre' },
      { icon: '🥐', zh: '法式甜点', en: 'French Pâtisserie' }
    ],
    image: 'assets/images/paris.jpg',
    credit: 'Wikipedia / Wikimedia Commons'
  },
  {
    id: 'london',
    lat: 51.5074, lon: -0.1278,
    name: { zh: '伦敦', en: 'London' },
    country: { zh: '英国', en: 'United Kingdom' },
    intro: {
      zh: '泰晤士河畔的古老都会。大本钟与伦敦眼隔河相望，大英博物馆与红色双层巴士是这座城市的名片。',
      en: 'Historic capital on the Thames, where Big Ben faces the London Eye, famous for the British Museum and red double-deckers.'
    },
    tags: [
      { icon: '🕰', zh: '大本钟', en: 'Big Ben' },
      { icon: '🏛', zh: '大英博物馆', en: 'British Museum' },
      { icon: '🫖', zh: '英式下午茶', en: 'Afternoon Tea' }
    ],
    image: 'assets/images/london.jpg',
    credit: 'Wikipedia / Wikimedia Commons'
  },
  {
    id: 'moscow',
    lat: 55.7558, lon: 37.6173,
    name: { zh: '莫斯科', en: 'Moscow' },
    country: { zh: '俄罗斯', en: 'Russia' },
    intro: {
      zh: '红场上的圣瓦西里大教堂宛如童话城堡，克里姆林宫的塔楼与宫殿般的地铁站彰显着厚重的历史。',
      en: "St. Basil's fairy-tale domes rise over Red Square, alongside the Kremlin towers and palace-like metro stations."
    },
    tags: [
      { icon: '⛪️', zh: '圣瓦西里大教堂', en: "St. Basil's Cathedral" },
      { icon: '🩰', zh: '芭蕾艺术', en: 'Ballet' },
      { icon: '❄️', zh: '冰雪风情', en: 'Winter Charm' }
    ],
    image: 'assets/images/moscow.jpg',
    credit: 'Wikipedia / Wikimedia Commons'
  },
  {
    id: 'cairo',
    lat: 30.0444, lon: 31.2357,
    name: { zh: '开罗', en: 'Cairo' },
    country: { zh: '埃及', en: 'Egypt' },
    intro: {
      zh: '尼罗河孕育的千年古城。吉萨金字塔与狮身人面像静静伫立在沙漠边缘，守望着五千年的法老文明。',
      en: 'Ancient city nourished by the Nile — the Pyramids of Giza and the Great Sphinx stand guard over 5,000 years of pharaonic civilization.'
    },
    tags: [
      { icon: '🔺', zh: '吉萨金字塔', en: 'Pyramids of Giza' },
      { icon: '🛶', zh: '尼罗河游船', en: 'Nile Cruise' },
      { icon: '🏺', zh: '埃及博物馆', en: 'Egyptian Museum' }
    ],
    image: 'assets/images/cairo.jpg',
    credit: 'Wikipedia / Wikimedia Commons'
  },
  {
    id: 'agra',
    lat: 27.1751, lon: 78.0421,
    name: { zh: '阿格拉', en: 'Agra' },
    country: { zh: '印度', en: 'India' },
    intro: {
      zh: '泰姬陵所在地。这座白色大理石陵墓被誉为"永恒爱情的泪珠"，是莫卧儿建筑艺术的巅峰之作。',
      en: 'Home of the Taj Mahal — the white-marble "teardrop of eternal love" and the pinnacle of Mughal architecture.'
    },
    tags: [
      { icon: '🕌', zh: '泰姬陵', en: 'Taj Mahal' },
      { icon: '🍛', zh: '印度咖喱', en: 'Indian Curry' },
      { icon: '🧵', zh: '大理石工艺', en: 'Marble Inlay Craft' }
    ],
    image: 'assets/images/agra.jpg',
    credit: 'Wikipedia / Wikimedia Commons'
  },
  {
    id: 'newyork',
    lat: 40.7128, lon: -74.0060,
    name: { zh: '纽约', en: 'New York' },
    country: { zh: '美国', en: 'United States' },
    intro: {
      zh: '世界的十字路口。自由女神像迎接八方来客，时代广场彻夜不眠，中央公园是钢铁森林里的绿洲。',
      en: 'The crossroads of the world — the Statue of Liberty welcomes all, Times Square never sleeps, and Central Park is an oasis among skyscrapers.'
    },
    tags: [
      { icon: '🗽', zh: '自由女神像', en: 'Statue of Liberty' },
      { icon: '🎭', zh: '百老汇', en: 'Broadway' },
      { icon: '🍕', zh: '披萨 · 贝果', en: 'Pizza & Bagels' }
    ],
    image: 'assets/images/newyork.jpg',
    credit: 'Wikipedia / Wikimedia Commons'
  },
  {
    id: 'rio',
    lat: -22.9068, lon: -43.1729,
    name: { zh: '里约热内卢', en: 'Rio de Janeiro' },
    country: { zh: '巴西', en: 'Brazil' },
    intro: {
      zh: '基督像在科尔科瓦多山顶张开双臂，拥抱这座山海之间的城市。狂欢节与桑巴让里约全年热情似火。',
      en: 'Christ the Redeemer opens his arms over this city of mountains and sea, ablaze year-round with Carnival and samba.'
    },
    tags: [
      { icon: '✝️', zh: '救世基督像', en: 'Christ the Redeemer' },
      { icon: '🎉', zh: '里约狂欢节', en: 'Rio Carnival' },
      { icon: '🏖', zh: '科帕卡巴纳海滩', en: 'Copacabana Beach' }
    ],
    image: 'assets/images/rio.jpg',
    credit: 'Wikipedia / Wikimedia Commons'
  },
  {
    id: 'capetown',
    lat: -33.9249, lon: 18.4241,
    name: { zh: '开普敦', en: 'Cape Town' },
    country: { zh: '南非', en: 'South Africa' },
    intro: {
      zh: '桌山脚下的彩色港城。大西洋与印度洋在此交汇，企鹅在博尔德斯海滩漫步，是非洲大陆最南端的风景线。',
      en: 'Colourful port city beneath Table Mountain, where two oceans meet and penguins waddle along Boulders Beach.'
    },
    tags: [
      { icon: '⛰', zh: '桌山', en: 'Table Mountain' },
      { icon: '🐧', zh: '企鹅海滩', en: 'Boulders Beach Penguins' },
      { icon: '🍷', zh: '葡萄酒庄园', en: 'Cape Winelands' }
    ],
    image: 'assets/images/capetown.jpg',
    credit: 'Wikipedia / Wikimedia Commons'
  }
];
