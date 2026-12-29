import type { SkillCategory } from "@/db/schema";

export type SkillSeed = {
  name: string;
  category: SkillCategory;
  /** name 외의 표기. 정규화 키(normalizeSkillKey)가 같으면 생략 가능 (React.js ≡ ReactJS) */
  aliases?: string[];
};

// 한국 채용공고에 자주 나오는 기술 위주. 사용하면서 계속 추가한다.
export const SKILL_SEEDS: SkillSeed[] = [
  // LANGUAGE
  { name: "Java", category: "LANGUAGE", aliases: ["자바"] },
  { name: "Kotlin", category: "LANGUAGE", aliases: ["코틀린"] },
  { name: "JavaScript", category: "LANGUAGE", aliases: ["JS", "자바스크립트", "ES6", "ECMAScript"] },
  { name: "TypeScript", category: "LANGUAGE", aliases: ["TS", "타입스크립트"] },
  { name: "Python", category: "LANGUAGE", aliases: ["파이썬"] },
  { name: "Go", category: "LANGUAGE", aliases: ["Golang", "고랭"] },
  { name: "C", category: "LANGUAGE" },
  { name: "C++", category: "LANGUAGE", aliases: ["cpp"] },
  { name: "C#", category: "LANGUAGE", aliases: ["csharp", "씨샵"] },
  { name: "PHP", category: "LANGUAGE" },
  { name: "Ruby", category: "LANGUAGE" },
  { name: "Rust", category: "LANGUAGE" },
  { name: "Swift", category: "LANGUAGE" },
  { name: "Dart", category: "LANGUAGE" },
  { name: "SQL", category: "LANGUAGE" },

  // FRONTEND
  { name: "HTML", category: "FRONTEND", aliases: ["HTML5"] },
  { name: "CSS", category: "FRONTEND", aliases: ["CSS3"] },
  { name: "React", category: "FRONTEND", aliases: ["React.js", "리액트"] },
  { name: "Next.js", category: "FRONTEND", aliases: ["Next", "넥스트"] },
  { name: "Vue.js", category: "FRONTEND", aliases: ["Vue", "Vue3", "뷰"] },
  { name: "Nuxt", category: "FRONTEND", aliases: ["Nuxt.js"] },
  { name: "Angular", category: "FRONTEND", aliases: ["AngularJS"] },
  { name: "Svelte", category: "FRONTEND", aliases: ["SvelteKit"] },
  { name: "jQuery", category: "FRONTEND", aliases: ["제이쿼리"] },
  { name: "Tailwind CSS", category: "FRONTEND", aliases: ["Tailwind", "테일윈드"] },
  { name: "Sass", category: "FRONTEND", aliases: ["SCSS"] },
  { name: "styled-components", category: "FRONTEND" },
  { name: "Emotion", category: "FRONTEND" },
  { name: "Redux", category: "FRONTEND", aliases: ["Redux Toolkit", "RTK"] },
  { name: "Zustand", category: "FRONTEND" },
  { name: "Recoil", category: "FRONTEND" },
  { name: "TanStack Query", category: "FRONTEND", aliases: ["React Query"] },
  { name: "Webpack", category: "FRONTEND" },
  { name: "Vite", category: "FRONTEND" },

  // BACKEND
  { name: "Spring", category: "BACKEND", aliases: ["Spring Framework", "스프링"] },
  { name: "Spring Boot", category: "BACKEND", aliases: ["스프링부트", "스프링 부트"] },
  { name: "Spring Security", category: "BACKEND", aliases: ["스프링 시큐리티"] },
  { name: "JPA", category: "BACKEND", aliases: ["Spring Data JPA", "Hibernate"] },
  { name: "QueryDSL", category: "BACKEND" },
  { name: "MyBatis", category: "BACKEND", aliases: ["마이바티스"] },
  { name: "Node.js", category: "BACKEND", aliases: ["Node", "노드"] },
  { name: "Express", category: "BACKEND", aliases: ["Express.js"] },
  { name: "NestJS", category: "BACKEND", aliases: ["Nest"] },
  { name: "Django", category: "BACKEND", aliases: ["장고"] },
  { name: "FastAPI", category: "BACKEND" },
  { name: "Flask", category: "BACKEND" },
  { name: "REST API", category: "BACKEND", aliases: ["REST", "RESTful", "RESTful API"] },
  { name: "GraphQL", category: "BACKEND" },
  { name: "gRPC", category: "BACKEND" },
  { name: "Kafka", category: "BACKEND", aliases: ["Apache Kafka", "카프카"] },
  { name: "RabbitMQ", category: "BACKEND" },

  // DATABASE
  { name: "MySQL", category: "DATABASE" },
  { name: "PostgreSQL", category: "DATABASE", aliases: ["Postgres", "포스트그레스"] },
  { name: "Oracle", category: "DATABASE", aliases: ["Oracle DB", "Oracle Database", "오라클"] },
  { name: "MariaDB", category: "DATABASE" },
  { name: "MSSQL", category: "DATABASE", aliases: ["SQL Server", "MS SQL"] },
  { name: "MongoDB", category: "DATABASE", aliases: ["Mongo", "몽고DB"] },
  { name: "Redis", category: "DATABASE", aliases: ["레디스"] },
  { name: "Elasticsearch", category: "DATABASE", aliases: ["Elastic Search", "엘라스틱서치"] },
  { name: "Firebase", category: "DATABASE", aliases: ["Firestore", "파이어베이스"] },

  // DEVOPS
  { name: "Docker", category: "DEVOPS", aliases: ["도커"] },
  { name: "Kubernetes", category: "DEVOPS", aliases: ["k8s", "쿠버네티스"] },
  { name: "Jenkins", category: "DEVOPS", aliases: ["젠킨스"] },
  { name: "GitHub Actions", category: "DEVOPS", aliases: ["GH Actions"] },
  { name: "CI/CD", category: "DEVOPS", aliases: ["CICD"] },
  { name: "Nginx", category: "DEVOPS", aliases: ["엔진엑스"] },
  { name: "Linux", category: "DEVOPS", aliases: ["리눅스", "Ubuntu", "CentOS"] },
  { name: "Terraform", category: "DEVOPS" },

  // CLOUD
  {
    name: "AWS",
    category: "CLOUD",
    // 세부 서비스는 AWS 하나로 합친다(공고가 EC2·S3·CloudFront를 따로 적으면 AWS 비중이 몇 배가 되던 문제)
    aliases: ["Amazon Web Services", "아마존 웹 서비스", "EC2", "AWS EC2", "S3", "AWS S3", "CloudFront", "RDS", "AWS RDS", "Lambda", "AWS Lambda", "ElastiCache", "Route 53", "ECS", "EKS", "CodeDeploy", "AWS CodeDeploy"],
  },
  { name: "GCP", category: "CLOUD", aliases: ["Google Cloud", "Google Cloud Platform"] },
  { name: "Azure", category: "CLOUD", aliases: ["Microsoft Azure"] },
  { name: "Vercel", category: "CLOUD" },

  // MOBILE
  { name: "React Native", category: "MOBILE", aliases: ["RN", "리액트 네이티브"] },
  { name: "Flutter", category: "MOBILE", aliases: ["플러터"] },
  { name: "Android", category: "MOBILE", aliases: ["안드로이드"] },
  { name: "iOS", category: "MOBILE" },

  // TESTING
  { name: "Jest", category: "TESTING" },
  { name: "Vitest", category: "TESTING" },
  { name: "JUnit", category: "TESTING", aliases: ["JUnit5"] },
  { name: "Cypress", category: "TESTING" },
  { name: "Playwright", category: "TESTING" },

  // TOOL
  { name: "Git", category: "TOOL", aliases: ["깃"] },
  { name: "GitHub", category: "TOOL", aliases: ["깃허브"] },
  { name: "GitLab", category: "TOOL" },
  { name: "Jira", category: "TOOL", aliases: ["지라"] },
  { name: "Figma", category: "TOOL", aliases: ["피그마"] },
  { name: "Slack", category: "TOOL", aliases: ["슬랙"] },
  // AI 코딩 도구 (공고 우대사항에 자주 나옴 — 기술로 취급해 내 기술·매칭률에 반영)
  { name: "Claude", category: "TOOL", aliases: ["클로드", "Claude Code", "클로드 코드"] },
  { name: "Codex", category: "TOOL", aliases: ["코덱스", "OpenAI Codex"] },
  { name: "Cursor", category: "TOOL", aliases: ["커서"] },
  { name: "GitHub Copilot", category: "TOOL", aliases: ["Copilot", "코파일럿"] },
  { name: "ChatGPT", category: "TOOL", aliases: ["챗GPT", "챗지피티"] },
];
