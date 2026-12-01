export type NavItem = { href: "/dashboard" | "/postings" | "/board" | "/skills"; label: string };

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/dashboard", label: "대시보드" },
  { href: "/postings", label: "내 공고" },
  { href: "/board", label: "지원 현황" },
  { href: "/skills", label: "내 기술" },
];
