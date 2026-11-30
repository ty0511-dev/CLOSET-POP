// 예시 옷장 — 로그인 없이 AI 코디를 체험하는 고정 데이터 (이미지: public/demo, DB에 저장하지 않음)
// 실제 회원 옷장(clothes 테이블)과 완전히 분리되어 있다.

/** 로그인 없이 AI 코디를 체험할 수 있는 하루 횟수 (방문자당) */
export const DEMO_DAILY_LIMIT = 5;

export interface DemoCloth {
  id: string;
  name: string;
  category: string;
  colors: string[];
  seasons: string[];
  styles: string[];
  material: string;
  image: string;
}

export const DEMO_CLOTHES: DemoCloth[] = [
  {
    "id": "demo-01",
    "name": "화이트 베이직 반팔 티",
    "category": "top",
    "colors": [
      "white"
    ],
    "seasons": [
      "summer",
      "spring"
    ],
    "styles": [
      "casual",
      "minimal"
    ],
    "material": "면",
    "image": "/demo/demo-01.webp"
  },
  {
    "id": "demo-02",
    "name": "스카이블루 옥스포드 셔츠",
    "category": "top",
    "colors": [
      "skyblue"
    ],
    "seasons": [
      "spring",
      "summer",
      "fall"
    ],
    "styles": [
      "dandy",
      "minimal"
    ],
    "material": "면",
    "image": "/demo/demo-02.webp"
  },
  {
    "id": "demo-03",
    "name": "베이지 케이블 니트",
    "category": "top",
    "colors": [
      "beige"
    ],
    "seasons": [
      "fall",
      "winter"
    ],
    "styles": [
      "casual",
      "lovely"
    ],
    "material": "울",
    "image": "/demo/demo-03.webp"
  },
  {
    "id": "demo-04",
    "name": "연청 와이드 데님",
    "category": "bottom",
    "colors": [
      "skyblue"
    ],
    "seasons": [
      "spring",
      "summer",
      "fall",
      "winter"
    ],
    "styles": [
      "casual",
      "street"
    ],
    "material": "데님",
    "image": "/demo/demo-04.webp"
  },
  {
    "id": "demo-05",
    "name": "블랙 슬랙스",
    "category": "bottom",
    "colors": [
      "black"
    ],
    "seasons": [
      "spring",
      "summer",
      "fall",
      "winter"
    ],
    "styles": [
      "formal",
      "minimal",
      "dandy"
    ],
    "material": "폴리에스터",
    "image": "/demo/demo-05.webp"
  },
  {
    "id": "demo-06",
    "name": "블랙 플리츠 스커트",
    "category": "bottom",
    "colors": [
      "black"
    ],
    "seasons": [
      "spring",
      "fall"
    ],
    "styles": [
      "lovely",
      "formal"
    ],
    "material": "폴리에스터",
    "image": "/demo/demo-06.webp"
  },
  {
    "id": "demo-07",
    "name": "베이지 트렌치코트",
    "category": "outer",
    "colors": [
      "beige"
    ],
    "seasons": [
      "spring",
      "fall"
    ],
    "styles": [
      "formal",
      "minimal"
    ],
    "material": "면",
    "image": "/demo/demo-07.webp"
  },
  {
    "id": "demo-08",
    "name": "그레이 블레이저",
    "category": "outer",
    "colors": [
      "gray"
    ],
    "seasons": [
      "spring",
      "fall"
    ],
    "styles": [
      "formal",
      "dandy",
      "minimal"
    ],
    "material": "울",
    "image": "/demo/demo-08.webp"
  },
  {
    "id": "demo-09",
    "name": "화이트 셔츠 원피스",
    "category": "dress",
    "colors": [
      "white"
    ],
    "seasons": [
      "spring",
      "summer",
      "fall"
    ],
    "styles": [
      "minimal",
      "casual"
    ],
    "material": "면",
    "image": "/demo/demo-09.webp"
  },
  {
    "id": "demo-10",
    "name": "화이트 레더 스니커즈",
    "category": "shoes",
    "colors": [
      "white"
    ],
    "seasons": [
      "spring",
      "summer",
      "fall",
      "winter"
    ],
    "styles": [
      "casual",
      "minimal"
    ],
    "material": "가죽",
    "image": "/demo/demo-10.webp"
  },
  {
    "id": "demo-11",
    "name": "블랙 첼시 부츠",
    "category": "shoes",
    "colors": [
      "black"
    ],
    "seasons": [
      "fall",
      "winter"
    ],
    "styles": [
      "dandy",
      "minimal"
    ],
    "material": "가죽",
    "image": "/demo/demo-11.webp"
  },
  {
    "id": "demo-12",
    "name": "브라운 페니 로퍼",
    "category": "shoes",
    "colors": [
      "brown"
    ],
    "seasons": [
      "spring",
      "fall"
    ],
    "styles": [
      "dandy",
      "formal",
      "vintage"
    ],
    "material": "가죽",
    "image": "/demo/demo-12.webp"
  },
  {
    "id": "demo-13",
    "name": "블랙 레더 토트백",
    "category": "bag",
    "colors": [
      "black"
    ],
    "seasons": [
      "spring",
      "summer",
      "fall",
      "winter"
    ],
    "styles": [
      "formal",
      "minimal"
    ],
    "material": "가죽",
    "image": "/demo/demo-13.webp"
  }
];
