export type GalleryItem = {
  id: string
  year: number
  /** 1 = January … 12 = December. */
  month: number
  src: string
  width: number
  height: number
}

// File names are [year]_[month], with _1, _2 … when one month has several photos.
export const GALLERY_ITEMS: GalleryItem[] = [
  { id: '2017_11', year: 2017, month: 11, src: '/images/gallery/2017_11.jpg', width: 1600, height: 1063 },
  { id: '2017_12', year: 2017, month: 12, src: '/images/gallery/2017_12.jpg', width: 1600, height: 1200 },
  { id: '2018_01', year: 2018, month: 1, src: '/images/gallery/2018_01.jpg', width: 1067, height: 1600 },
  { id: '2018_08', year: 2018, month: 8, src: '/images/gallery/2018_08.jpg', width: 1600, height: 1333 },
  { id: '2018_09', year: 2018, month: 9, src: '/images/gallery/2018_09.jpg', width: 1600, height: 1200 },
  { id: '2018_12', year: 2018, month: 12, src: '/images/gallery/2018_12.jpg', width: 1600, height: 1200 },
  { id: '2019_05', year: 2019, month: 5, src: '/images/gallery/2019_05.jpg', width: 1200, height: 1600 },
  { id: '2019_06_1', year: 2019, month: 6, src: '/images/gallery/2019_06_1.jpg', width: 1600, height: 1333 },
  { id: '2019_06_2', year: 2019, month: 6, src: '/images/gallery/2019_06_2.jpg', width: 1600, height: 1200 },
  { id: '2019_07', year: 2019, month: 7, src: '/images/gallery/2019_07.jpg', width: 576, height: 480 },
  { id: '2020_12_1', year: 2020, month: 12, src: '/images/gallery/2020_12_1.jpg', width: 1600, height: 1333 },
  { id: '2020_12_2', year: 2020, month: 12, src: '/images/gallery/2020_12_2.jpg', width: 1600, height: 1333 },
  { id: '2020_12_3', year: 2020, month: 12, src: '/images/gallery/2020_12_3.jpg', width: 1200, height: 1600 },
  { id: '2021_01', year: 2021, month: 1, src: '/images/gallery/2021_01.jpg', width: 1200, height: 1600 },
  { id: '2021_04', year: 2021, month: 4, src: '/images/gallery/2021_04.jpg', width: 1600, height: 1333 },
  { id: '2021_10', year: 2021, month: 10, src: '/images/gallery/2021_10.jpg', width: 1200, height: 1600 },
  { id: '2022_01', year: 2022, month: 1, src: '/images/gallery/2022_01.jpg', width: 1067, height: 1600 },
  { id: '2022_07', year: 2022, month: 7, src: '/images/gallery/2022_07.jpg', width: 1280, height: 962 },
  { id: '2022_10', year: 2022, month: 10, src: '/images/gallery/2022_10.jpg', width: 1200, height: 1600 },
  { id: '2023_02', year: 2023, month: 2, src: '/images/gallery/2023_02.jpg', width: 1600, height: 1333 },
  { id: '2023_04', year: 2023, month: 4, src: '/images/gallery/2023_04.jpg', width: 1600, height: 1333 },
  { id: '2024_09_1', year: 2024, month: 9, src: '/images/gallery/2024_09_1.jpg', width: 1600, height: 1333 },
  { id: '2024_09_2', year: 2024, month: 9, src: '/images/gallery/2024_09_2.jpg', width: 1600, height: 1333 },
  { id: '2024_12', year: 2024, month: 12, src: '/images/gallery/2024_12.jpg', width: 1600, height: 1333 },
  { id: '2025_10', year: 2025, month: 10, src: '/images/gallery/2025_10.jpg', width: 1600, height: 1333 },
  { id: '2026_01', year: 2026, month: 1, src: '/images/gallery/2026_01.jpg', width: 901, height: 1600 },
  { id: '2026_05', year: 2026, month: 5, src: '/images/gallery/2026_05.jpg', width: 1600, height: 1333 },
  { id: '2026_10', year: 2026, month: 10, src: '/images/gallery/2026_10.jpg', width: 1600, height: 1200 },
  { id: '2026_11_1', year: 2026, month: 11, src: '/images/gallery/2026_11_1.jpg', width: 1600, height: 1200 },
  { id: '2026_11_2', year: 2026, month: 11, src: '/images/gallery/2026_11_2.jpg', width: 1600, height: 1200 },
]

export const TIMELINE_YEARS = Array.from(new Set(GALLERY_ITEMS.map((item) => item.year))).sort((a, b) => a - b)
