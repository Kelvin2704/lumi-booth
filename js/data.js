/**
 * LUMI BOOTH — Photobooth Styles, Layouts, Frames & Filters
 */

export const DEMO_IMAGES = [
  './assets/demo/pose-1.jpg',
  './assets/demo/pose-2.jpg',
  './assets/demo/pose-3.jpg',
  './assets/demo/pose-4.jpg',
  './assets/demo/pose-5.jpg',
  './assets/demo/pose-6.jpg'
];

export const LAYOUTS = [
  {
    id: 'strip-4',
    count: 4,
    cols: 1,
    rows: 4,
    name: '4 ảnh dọc',
    shortName: '1×4',
    badge: 'Phổ biến',
    aspectSlot: 4 / 3,
    supportsDoublePrint: true
  },
  {
    id: 'grid-4',
    count: 4,
    cols: 2,
    rows: 2,
    name: '4 ảnh lưới',
    shortName: '2×2',
    badge: 'Vuông vắn',
    aspectSlot: 4 / 3,
    supportsDoublePrint: false
  },
  {
    id: 'strip-2',
    count: 2,
    cols: 1,
    rows: 2,
    name: '2 ảnh đôi',
    shortName: '1×2',
    badge: 'Chụp đôi',
    aspectSlot: 4 / 3,
    supportsDoublePrint: false
  },
  {
    id: 'grid-6',
    count: 6,
    cols: 2,
    rows: 3,
    name: '6 ảnh lưới',
    shortName: '2×3',
    badge: 'Nhóm bạn',
    aspectSlot: 4 / 3,
    supportsDoublePrint: false
  },
  {
    id: 'single-1',
    count: 1,
    cols: 1,
    rows: 1,
    name: '1 ảnh lớn',
    shortName: '1 ảnh',
    badge: 'Bìa báo',
    aspectSlot: 4 / 3,
    supportsDoublePrint: false
  }
];

export const FILTERS = [
  {
    id: 'natural',
    name: 'Ảnh gốc',
    short: 'Gốc',
    css: 'none',
    vignette: 0
  },
  {
    id: 'haru',
    name: 'Haru Soft',
    short: 'Haru',
    css: 'brightness(1.07) contrast(0.94) saturate(0.92) sepia(0.06)',
    vignette: 0.06
  },
  {
    id: 'bw-studio',
    name: 'Đen trắng',
    short: 'Đen trắng',
    css: 'grayscale(1) contrast(1.18) brightness(1.04)',
    vignette: 0.14
  },
  {
    id: 'kodak',
    name: 'Film ấm',
    short: 'Film ấm',
    css: 'contrast(1.06) saturate(1.14) sepia(0.18) brightness(1.02)',
    vignette: 0.2
  },
  {
    id: 'seoul-cool',
    name: 'Lạnh trong',
    short: 'Lạnh',
    css: 'brightness(1.05) contrast(1.05) saturate(0.88) hue-rotate(-6deg)',
    vignette: 0.08
  },
  {
    id: 'y2k-flash',
    name: 'Y2K Flash',
    short: 'Flash',
    css: 'contrast(1.22) saturate(1.25) brightness(1.03)',
    vignette: 0.22
  }
];

export const FRAMES = [
  {
    id: 'classic-white',
    name: 'Trắng trơn',
    category: 'minimal',
    styleTag: 'Minimal',
    swatch: '#FFFFFF',
    swatchBorder: '#E4E4E7',
    bg: '#FFFFFF',
    textColor: '#18181B',
    mutedColor: '#71717A',
    slotRadius: 4,
    decoration: 'minimal',
    defaultCaption: 'LUMI BOOTH'
  },
  {
    id: 'midnight-black',
    name: 'Đen trơn',
    category: 'minimal',
    styleTag: 'Minimal',
    swatch: '#141417',
    swatchBorder: '#27272A',
    bg: '#141417',
    textColor: '#FAFAFA',
    mutedColor: '#A1A1AA',
    slotRadius: 4,
    decoration: 'minimal',
    defaultCaption: 'LUMI STUDIO'
  },
  {
    id: 'haru-sky',
    name: 'Xanh trời',
    category: 'pastel',
    styleTag: 'Haru',
    swatch: '#CFE6FF',
    swatchBorder: '#A6D0FF',
    bg: '#D4E8FF',
    textColor: '#1D3B66',
    mutedColor: '#4F6D99',
    slotRadius: 10,
    decoration: 'haru-dots',
    defaultCaption: 'haru memory'
  },
  {
    id: 'strawberry-milk',
    name: 'Hồng sữa',
    category: 'pastel',
    styleTag: 'Haru',
    swatch: '#FFD6E0',
    swatchBorder: '#FFB3C6',
    bg: '#FFE0E8',
    textColor: '#7A233E',
    mutedColor: '#B55571',
    slotRadius: 10,
    decoration: 'coquette',
    defaultCaption: 'sweet moment'
  },
  {
    id: 'butter-cream',
    name: 'Vàng bơ',
    category: 'pastel',
    styleTag: 'Life4Cut',
    swatch: '#FFF1B8',
    swatchBorder: '#F5DC7A',
    bg: '#FFF3C4',
    textColor: '#5C4308',
    mutedColor: '#9C7B2A',
    slotRadius: 8,
    decoration: 'stickers-warm',
    defaultCaption: 'good days'
  },
  {
    id: 'matcha-mint',
    name: 'Xanh matcha',
    category: 'pastel',
    styleTag: 'Life4Cut',
    swatch: '#D4EFE0',
    swatchBorder: '#A3D9BC',
    bg: '#D8F1E3',
    textColor: '#1D4D36',
    mutedColor: '#4E8068',
    slotRadius: 8,
    decoration: 'haru-dots',
    defaultCaption: 'fresh vibes'
  },
  {
    id: 'cherry-y2k',
    name: 'Đỏ cherry',
    category: 'y2k',
    styleTag: 'Y2K',
    swatch: '#D62839',
    swatchBorder: '#9E1B28',
    bg: '#C81D2E',
    textColor: '#FFF5F5',
    mutedColor: '#FFC2C8',
    slotRadius: 6,
    decoration: 'y2k-stars',
    defaultCaption: 'ICONIC ★ 2026'
  },
  {
    id: 'chrome-silver',
    name: 'Bạc chrome',
    category: 'y2k',
    styleTag: 'Y2K',
    swatch: 'linear-gradient(135deg, #F4F4F5 0%, #A1A1AA 50%, #E4E4E7 100%)',
    swatchBorder: '#A1A1AA',
    bg: '#D4D4D8',
    textColor: '#18181B',
    mutedColor: '#3F3F46',
    slotRadius: 2,
    decoration: 'chrome',
    defaultCaption: 'CYBER.CAM // 04'
  },
  {
    id: 'film-35mm',
    name: 'Phim 35mm',
    category: 'retro',
    styleTag: '35mm',
    swatch: '#1F1B18',
    swatchBorder: '#D97706',
    bg: '#1C1917',
    textColor: '#F59E0B',
    mutedColor: '#D6D3D1',
    slotRadius: 2,
    decoration: 'film-sprockets',
    defaultCaption: 'KODAK 400TX'
  },
  {
    id: 'newspaper',
    name: 'Tờ báo in',
    category: 'editorial',
    styleTag: 'Báo in',
    swatch: '#EAE4D5',
    swatchBorder: '#B8AF9C',
    bg: '#EDE7D9',
    textColor: '#1C1917',
    mutedColor: '#57534E',
    slotRadius: 0,
    decoration: 'newspaper',
    defaultCaption: 'THE DAILY YOUTH'
  },
  {
    id: 'picnic-gingham',
    name: 'Caro hồng',
    category: 'pastel',
    styleTag: 'Cute',
    swatch: '#FCE7F3',
    swatchBorder: '#F9A8D4',
    bg: '#FDF2F8',
    textColor: '#831843',
    mutedColor: '#BE185D',
    slotRadius: 10,
    decoration: 'gingham',
    defaultCaption: 'picnic club'
  },
  {
    id: 'cobalt-pop',
    name: 'Xanh cobalt',
    category: 'y2k',
    styleTag: 'Y2K',
    swatch: '#1D4ED8',
    swatchBorder: '#1E40AF',
    bg: '#1E40AF',
    textColor: '#FFFFFF',
    mutedColor: '#BFDBFE',
    slotRadius: 6,
    decoration: 'y2k-stars',
    defaultCaption: 'SEOUL NIGHTS'
  }
];

export const PHOTOBOOTH_STYLES = [
  {
    id: 'life4cut',
    name: 'Life4Cut',
    koreanName: '인생네컷',
    vibe: 'Dải 4 ảnh · Sáng rõ',
    description: 'Kiểu 4 ô dọc quen thuộc ở tiệm chụp Hàn Quốc, hợp đi cùng nhóm bạn.',
    recommendedLayout: 'strip-4',
    recommendedFrame: 'butter-cream',
    recommendedFilter: 'natural',
    accentBg: '#FFF3C4',
    previewPhotos: [0, 1, 2, 3]
  },
  {
    id: 'harufilm',
    name: 'Haru Film',
    koreanName: '하루필름',
    vibe: 'Pastel · Nhẹ nhàng',
    description: 'Màu ảnh dịu, da mịn cùng khung xanh trời hoặc hồng sữa.',
    recommendedLayout: 'strip-4',
    recommendedFrame: 'haru-sky',
    recommendedFilter: 'haru',
    accentBg: '#D4E8FF',
    previewPhotos: [1, 4, 5, 0]
  },
  {
    id: 'photoism',
    name: 'Photoism',
    koreanName: '포토이즘',
    vibe: 'Tối giản · Đen trắng',
    description: 'Khung trơn trắng hoặc đen, hợp chụp trắng đen sắc nét.',
    recommendedLayout: 'grid-4',
    recommendedFrame: 'midnight-black',
    recommendedFilter: 'bw-studio',
    accentBg: '#27272A',
    previewPhotos: [2, 0, 5, 3]
  },
  {
    id: 'newspaper',
    name: 'Bìa Báo In',
    koreanName: 'Newspaper',
    vibe: '1 ảnh · Tự đặt tiêu đề',
    description: 'Đóng khung giống mặt báo cổ điển, tự nhập tiêu đề và ngày chụp.',
    recommendedLayout: 'single-1',
    recommendedFrame: 'newspaper',
    recommendedFilter: 'bw-studio',
    accentBg: '#EDE7D9',
    previewPhotos: [2]
  },
  {
    id: 'y2k-chrome',
    name: 'Y2K Cherry',
    koreanName: 'Y2K',
    vibe: 'Màu đậm · Đèn flash',
    description: 'Khung đỏ cherry hoặc bạc chrome nổi bật với màu ảnh tương phản cao.',
    recommendedLayout: 'grid-4',
    recommendedFrame: 'cherry-y2k',
    recommendedFilter: 'y2k-flash',
    accentBg: '#C81D2E',
    previewPhotos: [2, 3, 0, 4]
  },
  {
    id: 'retro-film',
    name: 'Phim 35mm',
    koreanName: '35mm',
    vibe: 'Hoài cổ · Tông ấm',
    description: 'Viền lỗ phim nhựa đen hai bên kèm dấu ngày cam kiểu máy film cũ.',
    recommendedLayout: 'strip-4',
    recommendedFrame: 'film-35mm',
    recommendedFilter: 'kodak',
    accentBg: '#292524',
    previewPhotos: [3, 5, 0, 2]
  }
];
