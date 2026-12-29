import { describe, expect, it } from "vitest";
import { deadlineInText, dropUngroundedProbation, educationInText, normalizeLocation, withEducation } from "./grounding";

describe("normalizeLocation", () => {
  it("전체 주소 → 시·도 시·군·구", () => {
    expect(normalizeLocation("경기 성남시 분당구 야탑로205번길 26 성남 시니어산업혁신센터 323호")).toBe("경기 성남시");
    expect(normalizeLocation("서울특별시 강남구 봉은사로16길 10")).toBe("서울 강남구");
    expect(normalizeLocation("경기도 김포시 태장로 751")).toBe("경기 김포시");
    expect(normalizeLocation("서울 관악구")).toBe("서울 관악구");
  });
  it("시·도만 있거나 세종", () => {
    expect(normalizeLocation("서울")).toBe("서울");
    expect(normalizeLocation("세종특별자치시 한누리대로 2130")).toBe("세종");
    expect(normalizeLocation("서울 테헤란로 1")).toBe("서울");
  });
  it("시·도로 시작하지 않으면 그대로, 빈 값은 null", () => {
    expect(normalizeLocation("판교 테크노밸리")).toBe("판교 테크노밸리");
    expect(normalizeLocation("  ")).toBeNull();
    expect(normalizeLocation(null)).toBeNull();
  });
});

describe("deadlineInText", () => {
  const text = "접수기간 : 2026-12-18 14시 ~ 채용시 / 근무 09:00~18:00 / 문의 010-1234-5678";
  it("원문에 없는 날짜는 거절(채용시 마감인데 날짜를 지어낸 경우)", () => {
    expect(deadlineInText("2027-01-15", text)).toBe(false);
  });
  it("여러 표기를 인정", () => {
    expect(deadlineInText("2027-01-15", "접수: 2026-12-18 ~ 2027-01-15 24시")).toBe(true);
    expect(deadlineInText("2027-01-15", "마감 2027.1.15")).toBe(true);
    expect(deadlineInText("2027-01-15", "2027년 1월 15일까지")).toBe(true);
    expect(deadlineInText("2027-01-15", "~ 1월 15일(금)")).toBe(true);
    expect(deadlineInText("2027-01-15", "~01/15")).toBe(true);
  });
});

describe("dropUngroundedProbation", () => {
  it("원문에 수습이 없으면 수습 부분만 뗀다", () => {
    expect(dropUngroundedProbation("정규직(수습 3개월)", "고용형태 : 정규직")).toBe("정규직");
    expect(dropUngroundedProbation("정규직, 수습 3개월", "고용형태 : 정규직")).toBe("정규직");
    expect(dropUngroundedProbation("수습 3개월", "정규직")).toBeNull();
  });
  it("원문에 수습이 있거나 메모에 없으면 그대로", () => {
    expect(dropUngroundedProbation("정규직(수습 3개월)", "정규직(수습 3개월)")).toBe("정규직(수습 3개월)");
    expect(dropUngroundedProbation("계약 1년", "계약직")).toBe("계약 1년");
    expect(dropUngroundedProbation(null, "")).toBeNull();
  });
});

describe("educationInText", () => {
  it("실제 공고 표기", () => {
    expect(educationInText("학력\n대졸(4년제) 이상(예정자 가능)\nㆍ학사 이상, AI 모델 구현 경험")).toBe("대졸(4년제) 이상");
    expect(educationInText("학력\n초대졸 이상\n- 학력 : 초대졸이상 (유관 전공자 우대)")).toBe("초대졸 이상");
    expect(educationInText("대학졸업(2,3년)이상, 졸업 예정자 지원가능")).toBe("초대졸 이상");
    expect(educationInText("석사 이상")).toBe("석사 이상");
  });
  it("제한이 없거나 우대일 뿐이면 null", () => {
    expect(educationInText("학력무관")).toBeNull();
    expect(educationInText("학력 및 전공 무관")).toBeNull();
    expect(educationInText("석사 이상 우대")).toBeNull();
    expect(educationInText("전문대학 이상 졸업자 또는 졸업예정자")).toBeNull();
    expect(educationInText("경력 3년 이상")).toBeNull();
  });
  it("서로 다른 학력이 섞이면 판단하지 않는다", () => {
    expect(educationInText("연구원: 석사 이상\n개발자: 초대졸 이상")).toBeNull();
  });
});

describe("withEducation", () => {
  it("빠졌으면 맨 앞에 넣고, 이미 있으면 그대로", () => {
    expect(withEducation(["Network 기본 지식"], "대졸(4년제) 이상")).toEqual(["대졸(4년제) 이상", "Network 기본 지식"]);
    expect(withEducation(["학사 이상"], "대졸(4년제) 이상")).toEqual(["학사 이상"]);
    expect(withEducation([], "학력무관")).toEqual([]);
  });
});
