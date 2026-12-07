export type GalleryItem = {
  id: string
  year: number
  /** 1 = January … 12 = December. */
  month: number
  src: string
  width: number
  height: number
}

// File names are [year]_[month], with an optional suffix when one month has several photos.
export const GALLERY_ITEMS: GalleryItem[] = [
  { id: '2017-03', year: 2017, month: 3, src: '/images/gallery/2017-03.jpg', width: 1280, height: 960 },
  { id: '2017-11', year: 2017, month: 11, src: '/images/gallery/2017-11.jpg', width: 1600, height: 1062 },
  { id: '2018-08-1-1', year: 2018, month: 8, src: '/images/gallery/2018-08-1-1.jpg', width: 1600, height: 1066 },
  { id: '2018-08-1-2', year: 2018, month: 8, src: '/images/gallery/2018-08-1-2.jpg', width: 1600, height: 1066 },
  { id: '2018-09', year: 2018, month: 9, src: '/images/gallery/2018-09.jpg', width: 1600, height: 1200 },
  { id: '2018-12', year: 2018, month: 12, src: '/images/gallery/2018-12.jpg', width: 1600, height: 1200 },
  { id: '2019-05', year: 2019, month: 5, src: '/images/gallery/2019-05.jpg', width: 1200, height: 1600 },
  { id: '2019-06-1-1', year: 2019, month: 6, src: '/images/gallery/2019-06-1-1.jpg', width: 1600, height: 1200 },
  { id: '2019-06-1-2', year: 2019, month: 6, src: '/images/gallery/2019-06-1-2.jpg', width: 1600, height: 1200 },
  { id: '2019-06-2', year: 2019, month: 6, src: '/images/gallery/2019-06-2.jpg', width: 1600, height: 1200 },
  { id: '2020-12-1-1', year: 2020, month: 12, src: '/images/gallery/2020-12-1-1.jpg', width: 1067, height: 1600 },
  { id: '2020-12-1-2', year: 2020, month: 12, src: '/images/gallery/2020-12-1-2.jpg', width: 1600, height: 1066 },
  { id: '2020-12-2', year: 2020, month: 12, src: '/images/gallery/2020-12-2.jpg', width: 1200, height: 1600 },
  { id: '2021-01', year: 2021, month: 1, src: '/images/gallery/2021-01.jpg', width: 1200, height: 1600 },
  { id: '2021-04-1', year: 2021, month: 4, src: '/images/gallery/2021-04-1.jpg', width: 1600, height: 1066 },
  { id: '2021-04-2', year: 2021, month: 4, src: '/images/gallery/2021-04-2.jpg', width: 1600, height: 1066 },
  { id: '2021-10', year: 2021, month: 10, src: '/images/gallery/2021-10.jpg', width: 1200, height: 1600 },
  { id: '2022-01', year: 2022, month: 1, src: '/images/gallery/2022-01.jpg', width: 1066, height: 1600 },
  { id: '2022-07', year: 2022, month: 7, src: '/images/gallery/2022-07.jpg', width: 1280, height: 962 },
  { id: '2022-10', year: 2022, month: 10, src: '/images/gallery/2022-10.jpg', width: 1200, height: 1600 },
  { id: '2023-02-1-1', year: 2023, month: 2, src: '/images/gallery/2023-02-1-1.jpg', width: 1600, height: 1200 },
  { id: '2023-02-1-2', year: 2023, month: 2, src: '/images/gallery/2023-02-1-2.jpg', width: 1600, height: 1200 },
  { id: '2023-04-1-1', year: 2023, month: 4, src: '/images/gallery/2023-04-1-1.jpg', width: 1600, height: 1200 },
  { id: '2023-04-1-2', year: 2023, month: 4, src: '/images/gallery/2023-04-1-2.jpg', width: 1600, height: 1200 },
  { id: '2023-04-1-3', year: 2023, month: 4, src: '/images/gallery/2023-04-1-3.jpg', width: 1600, height: 1200 },
  { id: '2023-04-1-4', year: 2023, month: 4, src: '/images/gallery/2023-04-1-4.jpg', width: 1600, height: 1200 },
  { id: '2023-04-1-5', year: 2023, month: 4, src: '/images/gallery/2023-04-1-5.jpg', width: 1600, height: 1200 },
  { id: '2024-12-1-1', year: 2024, month: 12, src: '/images/gallery/2024-12-1-1.jpg', width: 901, height: 1600 },
  { id: '2024-12-1-2', year: 2024, month: 12, src: '/images/gallery/2024-12-1-2.jpg', width: 901, height: 1600 },
  { id: '2024-12-1-3', year: 2024, month: 12, src: '/images/gallery/2024-12-1-3.jpg', width: 901, height: 1600 },
  { id: '2024-12-1-4', year: 2024, month: 12, src: '/images/gallery/2024-12-1-4.jpg', width: 1200, height: 1600 },
  { id: '2025-10-1-1', year: 2025, month: 10, src: '/images/gallery/2025-10-1-1.jpg', width: 1200, height: 1600 },
  { id: '2025-10-1-2', year: 2025, month: 10, src: '/images/gallery/2025-10-1-2.jpg', width: 1200, height: 1600 },
  { id: '2025-10-1-3', year: 2025, month: 10, src: '/images/gallery/2025-10-1-3.jpg', width: 1200, height: 1600 },
  { id: '2026-01', year: 2026, month: 1, src: '/images/gallery/2026-01.jpg', width: 901, height: 1600 },
  { id: '2026-05-1-1', year: 2026, month: 5, src: '/images/gallery/2026-05-1-1.jpg', width: 901, height: 1600 },
  { id: '2026-05-1-2', year: 2026, month: 5, src: '/images/gallery/2026-05-1-2.jpg', width: 1066, height: 1600 },
  { id: '2026-05-1-3', year: 2026, month: 5, src: '/images/gallery/2026-05-1-3.jpg', width: 1200, height: 1600 },
  { id: '2026-10', year: 2026, month: 10, src: '/images/gallery/2026-10.jpg', width: 1600, height: 1200 },
  { id: '2026-11-1', year: 2026, month: 11, src: '/images/gallery/2026-11-1.jpg', width: 1600, height: 1200 },
  { id: '2026-11-2', year: 2026, month: 11, src: '/images/gallery/2026-11-2.jpg', width: 1600, height: 1200 },
]

export const TIMELINE_YEARS = Array.from(new Set(GALLERY_ITEMS.map((item) => item.year))).sort((a, b) => a - b)
