import { categoryIllustration } from '@/lib/categories.mjs';
const artwork = {
  gaming: 'M28 35h44c10 0 16 8 18 19l3 15c2 13-10 16-17 8L65 66H35L24 77c-7 8-19 5-17-8l3-15c2-11 8-19 18-19Z M24 53h16 M32 45v16 M64 48h1 M74 58h1',
  ethnic:
    'M37 19h26l7 24 8 39H22l8-39Z M38 19c0 16 24 16 24 0 M63 22 30 65 M32 75h36 M30 43l-9 8-7-15 23-17 M70 43l9 8 7-15-23-17',
  dress: 'M37 17h9v13h8V17h9v22l-6 9 20 34H23l20-34-6-9Z M43 48h14 M34 69h32',
  electronics:
    'M24 55V44a26 26 0 0 1 52 0v11 M22 50h13v29H22c-9 0-9-29 0-29Z M78 50H65v29h13c9 0 9-29 0-29Z',
  jewellery:
    'M27 22c-7 24 2 37 23 43 21-6 30-19 23-43 M50 64l11 13-11 12-11-12Z M24 18h6v8h-6Z M70 18h6v8h-6Z',
  car: 'M19 48 27 29h46l8 19 M16 48h68v28H16Z M24 76v7h10v-7 M66 76v7h10v-7 M25 58h10 M65 58h10 M43 64h14',
  grocery:
    'M20 42h60l-7 39H27Z M34 43l9-25 M66 43 57 18 M38 54v15 M50 54v15 M62 54v15 M16 42h68',
  music:
    'M40 65V26l37-8v39 M40 36l37-8 M40 65c-14-9-31 9-17 16 10 4 17-7 17-16Z M77 57c-14-9-31 9-17 16 10 4 17-7 17-16Z',

  shirt: 'M29 25 15 33l8 15 9-5v32h36V43l9 5 8-15-14-8-10-4c-3 11-15 11-18 0Z',
  beauty: 'M34 42h32v36H34Z M39 31h22v11H39Z M42 22h16v9H42Z M42 54h16 M42 63h12',
  toys: 'M25 39h50v40H25Z M19 30h62v14H19Z M50 31v48 M50 30c-26 1-22-23-9-16 6 3 9 16 9 16Zm0 0c26 1 22-23 9-16-6 3-9 16-9 16Z',
  home: 'm19 44 31-25 31 25 M26 40v39h48V40 M41 79V56h18v23 M34 43h7 M59 43h7',
  diwali:
    'M20 54h60c-3 32-57 32-60 0Z M50 51c-21-14 0-23 0-35 15 17 17 25 0 35Z M22 39l-7-5 M78 39l7-5',
  books:
    'M25 24h15v55H25Z M41 31h14v48H41Z m20-8 12-3 14 54-12 3Z M29 35h7 M45 42h6 M65 33l6-2',
  bag: 'M25 36h50l6 44H19Z M38 36V26c0-17 24-17 24 0v10 M38 48v4 M62 48v4',
  shoe: 'M21 51c13 5 19-4 19-18l12 5 9 12 18 10v17H20c-9 0-9-19 1-26Z M19 68h59 M48 47l-5 5 M56 52l-5 5',
  pet: 'M27 64c12-24 33-24 46 0 14 23-12 20-23 13-11 7-37 10-23-13Z M31 42c-14 4-21-17-12-19 10-3 19 16 12 19Z M44 34c-13 0-17-24-6-24 9 0 14 24 6 24Z M56 34c13 0 17-24 6-24-9 0-14 24-6 24Z M69 42c14 4 21-17 12-19-10-3-19 16-12 19Z',
  sports:
    'M79 50a29 29 0 1 1-58 0 29 29 0 0 1 58 0Z m-29-13 13 9-5 15H42l-5-15Z M50 21v16 M79 43l-16 3 M68 74 58 61 M32 74l10-13 M21 43l16 3',
  accessories: 'M31 26h38v50H31Z M38 26v-9h24v9 M38 76v9h24v-9 M50 36v17l10 7 M50 29v2',
};
export default function CategoryArt({ name }) {
  return (
    <svg viewBox="0 0 100 100" width="112" height="112" fill="none" aria-hidden="true">
      <circle cx="50" cy="50" r="46" fill="currentColor" opacity=".08" />
      <circle cx="80" cy="20" r="7" fill="currentColor" opacity=".15" />
      <path
        d={artwork[categoryIllustration(name)]}
        fill="currentColor"
        fillOpacity=".12"
        stroke="currentColor"
        strokeWidth="2.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
