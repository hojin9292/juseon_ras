import { describe, expect, it } from 'vitest';
import { createCity, nearestAllowedTile } from '../../game/city';
import { CHAPTERS } from '../chapters';
import { BLUEPRINTS, canFreeDesign, districtProjects, PROJECTS, projectStatus } from '../projects';
import { RESIDENTS } from '../residents';
import { chapterStories, finalStoryOf } from '../stories';
import { newHeartSave } from '../storyEngine';

describe('동네 프로젝트', () => {
  it('열 동네에서 모든 시설을 순서대로 배치해 자유 설계를 열 수 있다', () => {
    expect(new Set(PROJECTS.map(({ id }) => id)).size).toBe(30);
    expect(PROJECTS.reduce((sum, project) => sum + project.steps.length, 0)).toBe(70);
    for (const chapter of CHAPTERS) {
      const city = createCity(chapter.id);
      const save = newHeartSave('동네별명');
      save.chapter = chapter.id;
      const projects = districtProjects(chapter.id);
      expect(projects).toHaveLength(3);
      expect(projects.map((project) => projectStatus(save, city, project).unlocked)).toEqual([false, false, false]);

      const stories = chapterStories(chapter.id).filter((story) => !story.final && !story.locked);
      save.completed.push(stories[0].id);
      expect(projects.map((project) => projectStatus(save, city, project).unlocked)).toEqual([true, false, false]);
      save.completed.push(stories[1].id);
      expect(projects.map((project) => projectStatus(save, city, project).unlocked)).toEqual([true, true, false]);
      save.completed.push(finalStoryOf(chapter.id)!.id);
      expect(canFreeDesign(save, city, chapter.id)).toBe(false);

      for (const project of projects) {
        expect(RESIDENTS[project.residentId]).toBeDefined();
        expect(projectStatus(save, city, project).unlocked).toBe(true);
        let center = project.site;
        project.steps.forEach(({ choices }, index) => {
          expect(new Set(choices).size).toBe(2);
          expect(choices.every((type) => BLUEPRINTS[type])).toBe(true);
          expect(projectStatus(save, city, project).next).toBe(index);
          const candidate = nearestAllowedTile(city, center, index ? 2 : 3);
          expect(candidate, project.id).toBeDefined();
          const { x, y } = candidate;
          city.buildings.push({ x, y, type: choices[0], id: `${project.id}-${index}`, project: { id: project.id, step: index } });
          center = { x, y };
        });
        expect(projectStatus(save, city, project).done).toBe(true);
      }
      expect(canFreeDesign(save, city, chapter.id)).toBe(true);
    }
  });

  it('다른 프로젝트의 시설이나 다른 설계안으로 의뢰를 완료할 수 없다', () => {
    const save = newHeartSave('공원별명');
    const city = createCity();
    const [project] = districtProjects('C1');
    city.buildings.push({
      id: 'wrong-part', x: 0, y: 1, type: 'ramp', project: { id: project.id, step: 0 },
    }, {
      id: 'free-build', x: 0, y: 2, type: 'deck', project: { id: 'free', step: 0 },
    });
    expect(projectStatus(save, city, project).next).toBe(0);
  });
});
