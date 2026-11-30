// 기술명 정규화 키: 표기 차이를 흡수해 skill_aliases.alias와 비교하는 데 사용
// "React.js" / "ReactJS" / "react js" → "reactjs"
// "Spring Boot" / "SpringBoot" / "spring-boot" → "springboot"
// C++, C# 처럼 기호가 의미를 가지는 경우를 위해 + 와 # 은 보존한다.
export function normalizeSkillKey(raw: string): string {
  return raw
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s.\-_/·]+/g, "");
}
