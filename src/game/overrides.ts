// The game print's deck (`npm run pdf:game`, never on the site): the same slides, the front-end and back-end
// skills first, and the RES card's points told from the screens and the data flow. Every line rests on the
// project pages, as the deck's own do.
import type { DeckOverride } from "../components/Deck.astro";
import type { Career, CareerProject } from "../profile";
import { CAREER, SKILL_GROUPS } from "../profile";

export const GAME_DECK_OVERRIDE: DeckOverride = {
    mark: "data-game-pdf",
    skillOrder: ["frontend", "backend", "robotics", "ai"],
    projects: {
        res: {
            points: [
                {
                    ko: "플리트 런처, 2D 지도·3D 월드(Three.js) 대시보드, 원격 운전 콕핏, 주행 이력의 궤적 재생·여러 건 비교 화면 구현",
                    en: "",
                },
                {
                    ko: "REST 응답은 TanStack Query 캐시에, 로봇별 WebSocket 실시간 스트림은 Zustand store에 나눈 상태 구조. 단일 React 소스로 웹·Electron·Android 실행 검증",
                    en: "",
                },
                { ko: "NestJS·PostgreSQL 관리 서버와 SLAM 지도를 3D 월드로 바꾸는 빌더 개발", en: "" },
                {
                    ko: "로봇 측 C++17 런타임 VRR(Virtual Robot Runtime)까지 직접 개발: ROS 2 로봇을 REST·WebSocket·MQTT로 노출하고 제어·주행 기록과 스트리밍 프로세스를 분리해 시뮬레이션 로봇 구동",
                    en: "",
                },
            ],
        },
    },
};

// A slip stops the print, not a card or a skill area silently left as the deck has it.
const slugs: string[] = CAREER.flatMap((career: Career): readonly CareerProject[] => career.projects).flatMap((project: CareerProject): string[] => (project.slug === undefined ? [] : [project.slug]));
for (const slug of Object.keys(GAME_DECK_OVERRIDE.projects ?? {})) {
    if (!slugs.includes(slug)) throw new Error(`game deck: "${slug}" is not a work project in CAREER`);
}
for (const id of GAME_DECK_OVERRIDE.skillOrder ?? []) {
    if (!SKILL_GROUPS.some((group) => group.id === id)) throw new Error(`game deck: no skill area "${id}"`);
}
