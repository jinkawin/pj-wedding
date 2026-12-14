import type { Locale } from '@/locale/locales'

/** English is required; other languages fall back to it. */
export type LocalizedText = { en: string } & Partial<Record<Locale, string>>

export type GalleryDetails = {
  title: LocalizedText
  location: LocalizedText
  story: LocalizedText
}

export const localize = (text: LocalizedText, locale: Locale) => text[locale] ?? text.en

// MOCK: placeholder captions keyed by GalleryItem id. Replace with the couple's own words.
export const GALLERY_DETAILS: Record<string, GalleryDetails> = {
  '2017_11': {
    title: { en: 'Where It All Began', th: 'จุดเริ่มต้นของเรา' },
    location: { en: 'Doi Luang Chiang Dao Summit, Chiang Mai', th: 'ยอดดอยหลวงเชียงดาว เขียงใหม่' },
    story: {
      en: 'Iced tea after class turned into a conversation that ran long past sunset.',
      th: 'ชาเย็นหลังเลิกเรียน กลายเป็นบทสนทนาที่ยาวจนเลยพระอาทิตย์ตก',
    },
  },
  '2017_12': {
    title: { en: 'Our First Christmas Lights', th: 'ไฟคริสต์มาสครั้งแรก' },
    location: { en: 'Mon Chong, Chiang Mai', th: 'ม่อนจอง เขียงใหม่' },
    story: {
      en: 'We pretended to come for the lights. We stayed for each other.',
      th: 'อ้างว่ามาดูไฟ แต่จริง ๆ แล้วอยากอยู่ด้วยกันนานขึ้น',
    },
  },
  '2018_01': {
    title: { en: 'New Year, Same Person', th: 'ปีใหม่ คนเดิม' },
    location: { en: 'Chao Phraya Riverside', th: 'ริมแม่น้ำเจ้าพระยา' },
    story: {
      en: 'Fireworks over the river and the first of many resolutions made together.',
      th: 'พลุเหนือแม่น้ำ กับคำอธิษฐานแรกที่เราตั้งไว้ด้วยกัน',
    },
  },
  '2018_08': {
    title: { en: 'Rainy Season Road Trip', th: 'ทริปขับรถหน้าฝน' },
    location: { en: 'Phu Soi Dao, Uttaradit', th: 'ภูสอยดาว อุตรดิตถ์' },
    story: {
      en: 'Fog, wrong turns and a playlist we still know by heart.',
      th: 'หมอก ทางผิด และเพลย์ลิสต์ที่ยังร้องได้ทุกเพลง',
    },
  },
  '2018_09': {
    title: { en: 'Graduation Day', th: 'วันรับปริญญา' },
    location: { en: 'Lam Nam Wa, Nan', th: 'ลำน้ำว้า น่าน' },
    story: {
      en: 'Flowers in one hand, the other hand held tight.',
      th: 'มือหนึ่งถือดอกไม้ อีกมือจับกันไว้แน่น',
    },
  },
  '2018_12': {
    title: { en: 'Winter in the North', th: 'หน้าหนาวที่ภาคเหนือ' },
    location: { en: 'Harbin, China', th: 'ฮาร์บิ้น จีน' },
    story: {
      en: 'Five degrees at sunrise, one shared blanket and a thermos of cocoa.',
      th: 'ห้าองศาตอนพระอาทิตย์ขึ้น ผ้าห่มผืนเดียว กับโกโก้ร้อนหนึ่งกระติก',
    },
  },
  '2019_05': {
    title: { en: 'First Trip Abroad', th: 'เที่ยวต่างประเทศครั้งแรก' },
    location: { en: 'Kyoto, Japan', th: 'เกียวโต ญี่ปุ่น' },
    story: {
      en: 'Temple gates at dawn before the crowds, and far too much matcha.',
      th: 'ประตูวัดยามเช้าก่อนคนจะเยอะ กับมัทฉะที่กินจนเกินพอดี',
    },
  },
  '2019_06_1': {
    title: { en: 'Meeting the Family', th: 'พบครอบครัว' },
    location: { en: 'Nonthaburi', th: 'นนทบุรี' },
    story: {
      en: 'A nervous lunch that ended with second helpings and a standing invitation.',
      th: 'มื้อกลางวันที่ตื่นเต้น จบลงด้วยการเติมข้าวรอบสองและคำชวนให้มาอีก',
    },
  },
  '2019_06_2': {
    title: { en: 'Sunday Market Mornings', th: 'เช้าวันอาทิตย์ที่ตลาด' },
    location: { en: 'Suvarnabhumi Airport, Bangkok', th: 'สนามบินสุวรรณภูมิ กรุงเทพฯ' },
    story: {
      en: 'Coconut ice cream, a plant we kept alive for years, and sore feet.',
      th: 'ไอศกรีมกะทิ ต้นไม้ที่เลี้ยงรอดมาหลายปี และขาที่ล้าทั้งวัน',
    },
  },
  '2019_07': {
    title: { en: 'A Quiet Anniversary', th: 'วันครบรอบแบบเงียบ ๆ' },
    location: { en: 'Glasgow, Scotland & Bangkok', th: 'กลาสโกว์ สก็อตแลนด์ & กรุงเทพ' },
    story: {
      en: 'Homemade pad kra pao and a candle that would not stay lit.',
      th: 'กะเพราทำเอง กับเทียนที่จุดเท่าไรก็ดับ',
    },
  },
  '2020_12_1': {
    title: { en: 'After a Long Year', th: 'หลังปีที่แสนยาวนาน' },
    location: { en: 'Khao Chang Phueak, Kanchanaburi', th: 'เขาช้างเผือก กาญจนบุรี' },
    story: {
      en: 'Our first trip out of the city in months. The sea had never looked bluer.',
      th: 'ทริปแรกนอกเมืองในรอบหลายเดือน ทะเลไม่เคยสีฟ้าขนาดนี้มาก่อน',
    },
  },
  '2020_12_2': {
    title: { en: 'Sandcastles', th: 'ปราสาททราย' },
    location: { en: 'Khao Chang Phueak, Kanchanaburi', th: 'เขาช้างเผือก กาญจนบุรี' },
    story: {
      en: 'An engineering dispute settled by the tide.',
      th: 'ข้อถกเถียงเรื่องโครงสร้างที่คลื่นตัดสินให้',
    },
  },
  '2020_12_3': {
    title: { en: 'Golden Hour', th: 'แสงสุดท้ายของวัน' },
    location: { en: 'Memories Beach, Phang Nga', th: 'Memories Beach พังงา' },
    story: {
      en: 'Monkeys, stairs and the best sunset of the trip.',
      th: 'ลิง บันได และพระอาทิตย์ตกที่สวยที่สุดของทริป',
    },
  },
  '2021_01': {
    title: { en: 'Moving In', th: 'ย้ายมาอยู่ด้วยกัน' },
    location: { en: 'Chiang Mai', th: 'เขียงใหม่' },
    story: {
      en: 'Thirty boxes, one bed frame with missing screws and a lot of laughter.',
      th: 'กล่องสามสิบใบ เตียงที่น็อตหาย และเสียงหัวเราะเต็มห้อง',
    },
  },
  '2021_04': {
    title: { en: 'Songkran at Home', th: 'สงกรานต์ที่บ้าน' },
    location: { en: 'Doi Langka Luang, Chiang Rai', th: 'ลังกาหลวง เชียงราย' },
    story: {
      en: 'Pouring water on our grandparents’ hands and asking for their blessing.',
      th: 'รดน้ำดำหัวผู้ใหญ่ และขอพรจากคุณตาคุณยาย',
    },
  },
  '2021_10': {
    title: { en: 'Cooking Class Disaster', th: 'คลาสทำอาหารที่ไม่เป็นท่า' },
    location: { en: 'Khao Long Ruea Ta Muen, Phitsanulok', th: 'เขาล่องเรือตาหมื่น พิษณุโลก' },
    story: {
      en: 'The curry was a success. The dessert is not to be discussed.',
      th: 'แกงออกมาดี ส่วนของหวาน ขออย่าพูดถึง',
    },
  },
  '2022_01': {
    title: { en: 'Lanterns in the Sky', th: 'โคมลอยกลางฟ้า' },
    location: { en: 'Mardi Himal, Nepal', th: 'มาร์ดิ หิมาล เนปาล' },
    story: {
      en: 'We each made a wish and only told each other years later.',
      th: 'ต่างคนต่างอธิษฐาน และเพิ่งมาบอกกันหลายปีต่อมา',
    },
  },
  '2022_07': {
    title: { en: 'Island Hopping', th: 'ล่องเรือเที่ยวเกาะ' },
    location: { en: 'Phu Kradueng, Loei', th: 'ภูกระดึง, เลย' },
    story: {
      en: 'Long-tail boats, clear water and a sunburn we will not forget.',
      th: 'เรือหางยาว น้ำใสแจ๋ว กับรอยไหม้แดดที่ลืมไม่ลง',
    },
  },
  '2022_10': {
    title: { en: 'Five Years', th: 'ห้าปีแล้วนะ' },
    location: { en: 'Everest Base Camp (EBC), Nepal', th: 'เอเวอเรสต์ เบสแคมป์ เนปาล' },
    story: {
      en: 'Dinner above the city lights, toasting to five years and counting.',
      th: 'มื้อค่ำเหนือแสงไฟเมือง ชนแก้วให้ห้าปีที่ผ่านมาและอีกหลายปีข้างหน้า',
    },
  },
  '2023_02': {
    title: { en: 'Snow for the First Time', th: 'เห็นหิมะครั้งแรก' },
    location: { en: 'Phu Wiang National Park, Khon Kaen', th: 'อุทยานแห่งชาติภูเวียง ขอนแก่น' },
    story: {
      en: 'One of us cried, the other threw a snowball. Both are true.',
      th: 'คนหนึ่งร้องไห้ อีกคนปาหิมะใส่ ทั้งสองเรื่องเป็นเรื่องจริง',
    },
  },
  '2023_04': {
    title: { en: 'Cherry Blossom Picnic', th: 'ปิกนิกใต้ต้นซากุระ' },
    location: { en: 'Seoul, South Korea', th: 'โซล เกาหลีใต้' },
    story: {
      en: 'Petals in our hair and kimbap on our laps.',
      th: 'กลีบซากุระติดผม กับคิมบับบนตัก',
    },
  },
  '2024_09_1': {
    title: { en: 'The Mountain Proposal', th: 'คำขอบนยอดเขา' },
    location: { en: 'Langtang, Nepal', th: 'ลังตัง เนปาล' },
    story: {
      en: 'A long climb, a misty summit and one very easy question to answer.',
      th: 'เดินขึ้นเขาอย่างยาวนาน ยอดดอยที่มีหมอกปกคลุม กับคำถามที่ตอบได้ง่ายที่สุด',
    },
  },
  '2024_09_2': {
    title: { en: 'She Said Yes', th: 'เธอตอบตกลง' },
    location: { en: 'Leh Ladakh, India', th: 'เลห์ ลาดัก อินเดีย' },
    story: {
      en: 'The ring, the view and two very cold, very happy people.',
      th: 'แหวน วิว และคนสองคนที่หนาวมากแต่มีความสุขที่สุด',
    },
  },
  '2024_12': {
    title: { en: 'Telling the Family', th: 'บอกข่าวดีกับครอบครัว' },
    location: { en: 'Langtang, Nepal', th: 'ลังตัง เนปาล' },
    story: {
      en: 'Happy tears, a long phone tree and the first wedding opinions.',
      th: 'น้ำตาแห่งความสุข โทรบอกกันต่อเป็นทอด ๆ และความเห็นเรื่องงานแต่งเรื่องแรก',
    },
  },
  '2025_10': {
    title: { en: 'Finding the Venue', th: 'ตามหาสถานที่จัดงาน' },
    location: { en: 'Leh Ladakh, India', th: 'เลห์ ลาดัก อินเดีย' },
    story: {
      en: 'Seven venues in one weekend. We knew the moment we walked in.',
      th: 'ดูสถานที่เจ็ดแห่งในสุดสัปดาห์เดียว แต่รู้ทันทีตั้งแต่ก้าวเข้าไป',
    },
  },
  '2026_01': {
    title: { en: 'Trying On the Dress', th: 'วันลองชุด' },
    location: { en: 'Pattana Sports Resort, Chon Buri', th: 'Pattana Sports Resort ชลบุรี' },
    story: {
      en: 'The groom was not allowed in. This is the only photo he has seen.',
      th: 'เจ้าบ่าวห้ามเข้า นี่คือรูปเดียวที่เขาได้เห็น',
    },
  },
  '2026_05': {
    title: { en: 'Pre-Wedding Shoot', th: 'ถ่ายพรีเวดดิ้ง' },
    location: { en: 'Shangri-La, China', th: 'แชงกรีล่า จีน' },
    story: {
      en: 'Colourful shophouses, a patient photographer and many outfit changes.',
      th: 'ตึกแถวหลากสี ช่างภาพที่ใจเย็นมาก และการเปลี่ยนชุดอีกหลายรอบ',
    },
  },
  '2026_10': {
    title: { en: 'Engagement Ceremony', th: 'พิธีหมั้น' },
    location: { en: 'Pattana Sports Resort, Chon Buri', th: 'Pattana Sports Resort ชลบุรี' },
    story: {
      en: 'A morning of blessings, gold and both families under one roof.',
      th: 'เช้าแห่งพรมงคล ทองหมั้น และสองครอบครัวที่มาอยู่ใต้หลังคาเดียวกัน',
    },
  },
  '2026_11_1': {
    title: { en: 'Almost There', th: 'อีกนิดเดียว' },
    location: { en: 'Bangkok', th: 'กรุงเทพฯ' },
    story: {
      en: 'Invitations folded, seating charts argued over and settled.',
      th: 'พับการ์ดเชิญเสร็จ ผังที่นั่งเถียงกันจนลงตัว',
    },
  },
  '2026_11_2': {
    title: { en: 'See You at the Wedding', th: 'แล้วพบกันในงานนะ' },
    location: { en: 'Bangkok', th: 'กรุงเทพฯ' },
    story: {
      en: 'Ten years of chapters, and the next one starts with you there.',
      th: 'สิบปีของเรื่องราว และบทต่อไปจะเริ่มต้นโดยมีคุณอยู่ด้วย',
    },
  },
}
