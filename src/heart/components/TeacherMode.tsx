import { useState } from 'react';
import { gameStore } from '../../game/gameStore';
import { clearAllPlayers, exportAllPlayers, listPlayers, storageUsage } from '../save';
import { CHAPTERS } from '../chapters';
import { STORIES } from '../stories';
import { PRESETS, hashPin, isPinValid, saveTeacherSettings, useTeacherSettings, type Preset } from '../teacher';

function PinGate({ onUnlock }: { onUnlock: () => void }) {
  const settings = useTeacherSettings();
  const first = !settings.pinHash;
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    if (!isPinValid(pin)) return setError('PIN은 숫자 4자리예요.');
    if (first) {
      if (pin !== pin2) return setError('두 PIN이 서로 달라요.');
      saveTeacherSettings({ pinHash: await hashPin(pin) });
      onUnlock();
      return;
    }
    if ((await hashPin(pin)) === settings.pinHash) onUnlock();
    else setError('PIN이 맞지 않아요.');
  };

  return (
    <div className="start-card">
      <h1>👩‍🏫 교사 모드</h1>
      <p className="lead">{first ? '처음 사용할 PIN(숫자 4자리)을 정해 주세요.' : 'PIN을 입력해 주세요.'}</p>
      <label className="field">
        <span>PIN</span>
        <input
          type="password"
          inputMode="numeric"
          maxLength={4}
          autoComplete="off"
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
          onKeyDown={(e) => e.key === 'Enter' && !first && void submit()}
        />
      </label>
      {first && (
        <label className="field">
          <span>PIN 한 번 더</span>
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            autoComplete="off"
            value={pin2}
            onChange={(e) => setPin2(e.target.value.replace(/\D/g, ''))}
            onKeyDown={(e) => e.key === 'Enter' && void submit()}
          />
        </label>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="row-gap">
        <button className="btn btn-ghost" onClick={() => gameStore.set({ screen: 'menu' })}>
          ← 처음 화면
        </button>
        <button className="btn btn-primary" onClick={() => void submit()}>
          {first ? 'PIN 설정하고 들어가기' : '들어가기'}
        </button>
      </div>
      <p className="hint small">PIN은 이 기기에 해시로만 저장돼요. 잊으면 브라우저 사이트 데이터를 지워야 해요.</p>
    </div>
  );
}

function Panel() {
  const settings = useTeacherSettings();
  const [resetStep, setResetStep] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const [count, setCount] = useState(() => listPlayers().length);
  const toggles = STORIES.filter((s) => !s.final);

  const applyPreset = (p: Exclude<Preset, 'custom'>) =>
    saveTeacherSettings({ preset: p, enabled: PRESETS[p].enabled, maxStories: PRESETS[p].maxStories });

  return (
    <div className="start-card teacher-panel">
      <h1>👩‍🏫 교사 모드</h1>

      <section>
        <h2>플레이 방식</h2>
        <div className="row-gap wrap">
          <button className={`btn ${settings.roundMode === 'play' ? 'btn-primary' : 'btn-secondary'}`}
            aria-pressed={settings.roundMode === 'play'} onClick={() => saveTeacherSettings({ roundMode: 'play' })}>
            기본 놀이
            <small>짧은 이야기, 그림 선택, 꾸미기</small>
          </button>
          <button className={`btn ${settings.roundMode === 'study' ? 'btn-primary' : 'btn-secondary'}`}
            aria-pressed={settings.roundMode === 'study'} onClick={() => saveTeacherSettings({ roundMode: 'study' })}>
            수업용 깊이 생각하기
            <small>근거 분석, 설계 비교, 성찰</small>
          </button>
        </div>
      </section>

      <section>
        <h2>수업 모드 프리셋</h2>
        <div className="row-gap wrap">
          {(Object.keys(PRESETS) as Exclude<Preset, 'custom'>[]).map((k) => (
            <button
              key={k}
              className={`btn ${settings.preset === k ? 'btn-primary' : 'btn-secondary'}`}
              aria-pressed={settings.preset === k}
              onClick={() => applyPreset(k)}
            >
              {PRESETS[k].label}
              <small className="block">{PRESETS[k].desc}</small>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2>챕터 열기 방식</h2>
        <div className="row-gap wrap">
          <button
            className={`btn ${settings.chapterMode === 'sequential' ? 'btn-primary' : 'btn-secondary'}`}
            aria-pressed={settings.chapterMode === 'sequential'}
            onClick={() => saveTeacherSettings({ chapterMode: 'sequential' })}
          >
            순서대로
            <small className="block">앞 챕터를 마쳐야 다음 챕터가 열려요</small>
          </button>
          <button
            className={`btn ${settings.chapterMode === 'open' ? 'btn-primary' : 'btn-secondary'}`}
            aria-pressed={settings.chapterMode === 'open'}
            onClick={() => saveTeacherSettings({ chapterMode: 'open' })}
          >
            모두 열기
            <small className="block">오늘 수업할 챕터로 바로 이동할 수 있어요</small>
          </button>
        </div>
      </section>

      <section>
        <h2>사연 ON/OFF</h2>
        <p className="hint">‘선택으로 열림’ 사연은 학생의 트레이드오프 선택으로 열려요. 꺼 두면 열리지 않아요. 챕터 마지막 사연(나)은 항상 켜져 있어요.</p>
        {CHAPTERS.map((c) => (
        <fieldset key={c.id} className="toggle-group">
        <legend>{c.icon} 챕터 {c.no} · {c.title} <small>({c.topics.join(' · ')})</small></legend>
        <div className="toggle-list">
          {toggles.filter((s) => s.chapter === c.id).map((s) => {
            const on = settings.enabled.includes(s.id);
            return (
              <label key={s.id} className="toggle">
                <input
                  type="checkbox"
                  checked={on}
                  onChange={() =>
                    saveTeacherSettings({
                      preset: 'custom',
                      enabled: on ? settings.enabled.filter((x) => x !== s.id) : [...settings.enabled, s.id],
                    })
                  }
                />
                <span>
                  {s.resident.title} {s.locked ? '(선택으로 열림)' : ''}
                </span>
              </label>
            );
          })}
        </div>
        </fieldset>
        ))}
        <label className="field inline">
          <span>챕터마다 마지막 사연 전까지 최대 사연 수</span>
          <select
            value={Math.min(settings.maxStories, 8)}
            onChange={(e) => saveTeacherSettings({ preset: 'custom', maxStories: Number(e.target.value) })}
          >
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <option key={n} value={n}>
                {n}개
              </option>
            ))}
            <option value={8}>제한 없음</option>
          </select>
        </label>
      </section>

      <section>
        <h2>학생 기록 ({count}명 · 약 {Math.round(storageUsage() / 1024)}KB)</h2>
        <div className="row-gap wrap">
          <button
            className="btn btn-secondary"
            disabled={count === 0}
            onClick={() => {
              const n = exportAllPlayers();
              setMsg(`${n}명의 기록을 파일로 저장했어요.`);
            }}
          >
            💾 이 기기 학생 기록 일괄 내보내기
          </button>
          {resetStep === 0 && (
            <button className="btn btn-danger" disabled={count === 0} onClick={() => setResetStep(1)}>
              🧹 기기 기록 초기화
            </button>
          )}
          {resetStep === 1 && (
            <span className="confirm">
              학생 기록 {count}개가 모두 지워져요. 먼저 내보내기를 했나요?
              <button className="btn btn-danger small" onClick={() => setResetStep(2)}>
                네, 계속
              </button>
              <button className="btn btn-ghost small" onClick={() => setResetStep(0)}>
                취소
              </button>
            </span>
          )}
          {resetStep === 2 && (
            <span className="confirm">
              정말 지울까요? 되돌릴 수 없어요.
              <button
                className="btn btn-danger small"
                onClick={() => {
                  clearAllPlayers();
                  setCount(0);
                  setResetStep(0);
                  setMsg('이 기기의 학생 기록을 모두 지웠어요.');
                }}
              >
                최종 삭제
              </button>
              <button className="btn btn-ghost small" onClick={() => setResetStep(0)}>
                취소
              </button>
            </span>
          )}
        </div>
        {msg && (
          <p className="info" role="status">
            {msg}
          </p>
        )}
      </section>

      <button className="btn btn-ghost" onClick={() => gameStore.set({ screen: 'menu' })}>
        🔒 잠그고 처음 화면으로
      </button>
    </div>
  );
}

/** 교사 모드 (로컬, PIN 보호) */
export function TeacherMode() {
  const [unlocked, setUnlocked] = useState(false);
  return <div className="screen start-screen">{unlocked ? <Panel /> : <PinGate onUnlock={() => setUnlocked(true)} />}</div>;
}
