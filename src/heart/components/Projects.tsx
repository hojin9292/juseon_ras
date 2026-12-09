import { useEffect, useState } from 'react';
import { useGameState } from '../../game/useGame';
import { Modal } from '../../ui/Modal';
import { GameIcon } from '../../ui/GameIcon';
import { BLUEPRINT_ART } from '../blueprintArt';
import { CHAPTER_ART } from '../chapterArt';
import { getChapter } from '../chapters';
import {
  beginProject, cancelProject, installProject, openProjects, returnToProjectMap, selectNearestProjectTile,
  setProjectStudioDraft, undoFreeBuild, visitProject,
} from '../hooks/projectActions';
import { openPanel, useHeart } from '../hooks/useHeartStore';
import { BLUEPRINTS, canFreeDesign, districtProjects, PROJECT_BY_ID, projectStatus, type BlueprintId } from '../projects';
import { RESIDENTS } from '../residents';
import { currentChapter } from '../storyEngine';
import { DesignEditor } from './DesignEditor';
import { useTeacherSettings } from '../teacher';
import { ResidentPortrait } from './ResidentPortrait';

const ORDINAL = ['첫 번째', '두 번째', '세 번째', '네 번째', '다섯 번째'];
import './projects.css';

const blueprintIds = Object.keys(BLUEPRINTS) as BlueprintId[];

function BlueprintCard({ id, projectId }: { id: BlueprintId; projectId: string }) {
  const info = BLUEPRINTS[id];
  const [full, setFull] = useState(false);
  return (
    <button className="blueprint-card" type="button" onClick={() => setFull(beginProject(projectId, id) === false)}>
      <img src={BLUEPRINT_ART[id]} width="192" height="192" alt="" />
      <strong>{info.name}</strong>
      <span>{info.detail}</span>
      <span className="blueprint-action" aria-live="polite">{full ? '이 구역에 빈자리가 없어요' : '위치 고르기 →'}</span>
    </button>
  );
}

export function ProjectsPanel() {
  const save = useHeart((s) => s.save);
  const city = useGameState((s) => s.city);
  const selected = useHeart((s) => s.projectFocus);
  const play = useTeacherSettings().roundMode === 'play';
  const [confirmUndo, setConfirmUndo] = useState<string | null>(null);
  const [undoError, setUndoError] = useState(false);
  if (!save || !city) return null;
  const chapter = getChapter(currentChapter(save));
  const entries = districtProjects(chapter.id).map((project) => ({ project, ...projectStatus(save, city, project) }));
  const current = entries.find(({ project }) => project.id === selected)
    ?? entries.find(({ unlocked, done }) => unlocked && !done) ?? entries[0];
  const free = selected === 'free';
  const freeUnlocked = canFreeDesign(save, city, chapter.id);
  const completed = entries.filter(({ done }) => done).length;
  const project = current.project;
  const resident = RESIDENTS[project.residentId];
  const step = project.steps[current.next];
  const freeBuilds = city.buildings.filter(({ project }) => project?.id === 'free');
  const lastFree = freeBuilds[freeBuilds.length - 1];

  return (
    <Modal title="동네 프로젝트" size="lg" className="projects-modal" onClose={() => openPanel(null)}>
      <div className="project-board">
        <header className="project-cover">
          <img src={CHAPTER_ART[chapter.id]} width="600" height="400" alt="" />
          <div className="project-cover-copy">
            <span>{chapter.season} · {chapter.title}</span>
            <h3>주민과 함께 만드는 동네</h3>
            <p>이웃이 부탁한 시설을 꾸미고, 같은 장소에 이어 놓아 보세요.</p>
          </div>
          <div className="project-cover-progress">
            <b>{completed} / {entries.length}</b>
            <span>프로젝트 완성</span>
          </div>
        </header>
        <div className="project-layout">
          <nav className="project-list" aria-label="이 동네 프로젝트">
            {entries.map(({ project: entry, builds, done, unlocked }) => (
              <button key={entry.id} type="button" className="project-list-item" aria-pressed={!free && entry.id === project.id}
                onClick={() => openProjects(entry.id)}>
                <span className="project-list-icon" aria-hidden="true">{done ? '✓' : unlocked ? <GameIcon name="hammer" size={20} /> : '—'}</span>
                <span>
                  <b>{entry.title}</b>
                  <small>{entry.place}</small>
                </span>
                <span className="project-list-count">{builds.filter(Boolean).length}/{builds.length}</span>
              </button>
            ))}
            <button type="button" className="project-list-item project-free-tab" aria-pressed={free} onClick={() => openProjects('free')}>
              <span className="project-list-icon" aria-hidden="true">{freeUnlocked ? <GameIcon name="map" size={20} /> : '—'}</span>
              <span>
                <b>자유 설계</b>
                <small>{freeUnlocked ? `설치한 시설 ${freeBuilds.length}개` : '프로젝트 3개 완성 후 열려요'}</small>
              </span>
            </button>
          </nav>
          {free ? (
            <section className="project-detail" aria-label="자유 설계">
              <h3>자유 설계</h3>
              {freeUnlocked ? (
                <>
                  <p className="project-muted">원하는 시설을 골라 지도 속 빈자리를 꾸며 보세요.</p>
                  {lastFree && (
                    <div className="project-history">
                      {confirmUndo === lastFree.id ? (
                        <>
                          <span><b>{lastFree.label}</b> 설치를 되돌릴까요?</span>
                          <button className="btn btn-secondary" onClick={() => {
                            const ok = undoFreeBuild(lastFree.id);
                            setUndoError(!ok);
                            if (ok) setConfirmUndo(null);
                          }}>되돌리기</button>
                          <button className="btn btn-ghost" onClick={() => { setConfirmUndo(null); setUndoError(false); }}>취소</button>
                          {undoError && <p className="error" role="alert">변경을 저장하지 못했어요. 다시 시도해 주세요.</p>}
                        </>
                      ) : (
                        <button className="btn btn-ghost" onClick={() => setConfirmUndo(lastFree.id)}>마지막 자유 설치 되돌리기</button>
                      )}
                    </div>
                  )}
                  <div className="blueprint-grid blueprint-grid-free">
                    {blueprintIds.map((id) => <BlueprintCard key={id} id={id} projectId="free" />)}
                  </div>
                </>
              ) : <p className="project-notice">이 동네의 이야기를 끝내고 주민 프로젝트 세 가지를 완성하면 열려요.</p>}
            </section>
          ) : (
            <section className="project-detail" aria-label={project.title}>
              <h3>{project.title}</h3>
              <figure className="project-resident">
                <ResidentPortrait avatar={resident.avatar} />
                <figcaption>
                  <b>{resident.title}</b>
                  <p>“{play
                    ? (current.done ? '새로운 공간이 생겼어요. 고마워요!' : `같이 꾸며요! 우리가 만날 곳은 ${project.place}.`)
                    : (current.done ? project.feedback : project.request)}”</p>
                </figcaption>
              </figure>
              <ol className="project-checkpoints" aria-label="설치 진행">
                {project.steps.map(({ goal }, index) => (
                  <li key={goal} className={current.builds[index] ? 'complete' : ''} aria-current={current.next === index ? 'step' : undefined}>
                    <span aria-hidden="true">{current.builds[index] ? '✓' : index + 1}</span>
                    <span>{current.builds[index]?.label ?? (play ? `${ORDINAL[index] ?? `${index + 1}번째`} 시설` : goal)}</span>
                  </li>
                ))}
              </ol>
              {current.done ? (
                <button className="btn btn-secondary" onClick={() => visitProject(project.id)}>완성한 곳 지도에서 보기</button>
              ) : current.unlocked && step ? (
                <div className="blueprint-grid" aria-label="시설 설계안">
                  {step.choices.map((id) => <BlueprintCard key={id} id={id} projectId={project.id} />)}
                </div>
              ) : (
                <p className="project-notice">
                  {project.unlock === 'ending'
                    ? '이 동네의 마지막 이야기까지 마치면 열려요.'
                    : `이 동네에서 이야기 ${project.unlock}개를 마치면 열려요.`}
                </p>
              )}
            </section>
          )}
        </div>
        <p className="project-muted project-foot">프로젝트에 마음 에너지는 들지 않아요. 설치한 시설은 자동으로 저장돼요.</p>
      </div>
    </Modal>
  );
}

export function ProjectPlacement() {
  const draft = useHeart((s) => s.projectDraft);
  const placing = Boolean(draft && !draft.tile);
  useEffect(() => {
    if (!placing) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') cancelProject();
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [placing]);
  if (!placing || !draft) return null;
  const blueprint = BLUEPRINTS[draft.blueprint];
  return (
    <aside className="project-placing" aria-label="프로젝트 후보지">
      <img src={BLUEPRINT_ART[draft.blueprint]} alt="" width="56" height="56" />
      <p role="status"><b>{blueprint.name}</b><span>표시된 빈자리를 눌러 위치를 골라 주세요.</span></p>
      <div className="project-placing-actions">
        <button className="btn btn-secondary" onClick={selectNearestProjectTile}>가까운 빈자리</button>
        <button className="btn btn-ghost" onClick={cancelProject}>의뢰 목록으로</button>
      </div>
    </aside>
  );
}

export function ProjectStudio() {
  const draft = useHeart((s) => s.projectDraft);
  const play = useTeacherSettings().roundMode === 'play';
  if (!draft?.tile) return null;
  const blueprint = BLUEPRINTS[draft.blueprint];
  const project = PROJECT_BY_ID.get(draft.projectId);
  return (
    <Modal title={`${blueprint.name} 꾸미기`} size={play ? 'lg' : 'xl'} className="project-studio-modal" onClose={returnToProjectMap}>
      <div className="project-studio-tools">
        <span>{project?.title ?? '자유 설계'}{!play && ` · ${draft.tile.y + 1}행 ${draft.tile.x + 1}열`}</span>
        <button className="btn btn-ghost" onClick={returnToProjectMap}>위치 다시 고르기</button>
        {!play && <button className="btn btn-secondary" onClick={() => installProject()}>기본 외형으로 설치</button>}
        {draft.error && <p className="error" role="alert">{draft.error}</p>}
      </div>
      <DesignEditor play={play} target={blueprint.target} brief={blueprint.detail} initial={draft.studioDraft}
        onChange={setProjectStudioDraft} onDone={installProject} />
    </Modal>
  );
}
