import { useRef, useState } from 'react';
import cityCover from '../../assets/city-cover.webp';
import { gameStore } from '../../game/gameStore';
import { MAX_PLAYERS, importBundle, listPlayers, parseBundle, playerExists, validateCode } from '../save';
import { enterHeart } from '../hooks/useHeartStore';

/** 마음 도시 시작 화면: 새로 시작 / 이어하기 / 기록 불러오기 */
export function HeartStart() {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [players, setPlayers] = useState(listPlayers);
  const [overwrite, setOverwrite] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const startNew = () => {
    const c = code.trim();
    const err = validateCode(c);
    if (err) return setError(err);
    if (playerExists(c) && !overwrite) {
      setOverwrite(true);
      return setError(`'${c}' 별명의 기록이 이미 있어요. 이어하기를 쓰거나, 한 번 더 누르면 새로 시작해요(기존 기록 삭제).`);
    }
    if (!playerExists(c) && players.length >= MAX_PLAYERS) {
      return setError(`이 기기에는 기록을 ${MAX_PLAYERS}개까지 저장할 수 있어요. 선생님께 정리를 부탁해 주세요.`);
    }
    enterHeart(c, true);
  };

  const onFile = async (f: File | undefined) => {
    setError(null);
    setInfo(null);
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) return setError('파일이 너무 커요. 마음 도시에서 저장한 기록 파일을 골라 주세요.');
    const text = await f.text();
    const res = parseBundle(text);
    if (!res.ok) return setError(res.error);
    const c = res.bundle.heart.playerCode;
    if (playerExists(c) && !window.confirm(`'${c}' 기록이 이미 이 기기에 있어요. 불러온 기록으로 바꿀까요?`)) return;
    const r = importBundle(res.bundle);
    if (!r.ok) return setError('저장 공간이 부족해 불러오지 못했어요.');
    setPlayers(listPlayers());
    setInfo(`'${c}' 기록을 불러왔어요. 아래 목록에서 골라 이어하세요.`);
  };

  return (
    <div className="screen start-screen">
      <main className="start-card">
        <header className="heart-start-header">
          <img src={cityCover} alt="" width="1740" height="580" />
          <div>
            <h1>마음 도시</h1>
            <p>주민의 마음을 읽고, 공간으로 답하는 도시</p>
          </div>
        </header>

        <section aria-labelledby="new-h">
          <h2 id="new-h">새로 시작</h2>
          <label className="field">
            <span>별명 (2~8자)</span>
            <input
              value={code}
              maxLength={8}
              onChange={(e) => {
                setCode(e.target.value);
                setError(null);
                setOverwrite(false);
              }}
              onKeyDown={(e) => e.key === 'Enter' && startNew()}
              placeholder="예: 하늘고래"
              aria-describedby="code-help"
            />
          </label>
          <p id="code-help" className="hint">
            ⚠️ 실명 말고 별명으로 써 주세요. 기록은 이 기기에만 저장돼요.
          </p>
          <button className="btn btn-primary" onClick={startNew}>
            {overwrite ? '새로 시작 (기존 기록 삭제)' : '새로 시작 ✨'}
          </button>
        </section>

        <section aria-labelledby="cont-h">
          <h2 id="cont-h">이어하기</h2>
          {players.length === 0 ? (
            <p className="hint">저장된 기록이 없어요.</p>
          ) : (
            <div className="player-list">
              {players.map((p) => (
                <button key={p.code} className="btn btn-secondary player-btn" onClick={() => enterHeart(p.code, false)}>
                  {p.code}
                  <small>{new Date(p.updatedAt).toLocaleDateString('ko-KR')}</small>
                </button>
              ))}
            </div>
          )}
        </section>

        <section aria-labelledby="imp-h">
          <h2 id="imp-h">기록 불러오기</h2>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="sr-only"
            aria-label="기록 파일 고르기"
            onChange={(e) => {
              void onFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button className="btn btn-secondary" onClick={() => fileRef.current?.click()}>
            📂 기록 파일(.json) 고르기
          </button>
        </section>

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {info && (
          <p className="info" role="status">
            {info}
          </p>
        )}
        <button className="btn btn-ghost" onClick={() => gameStore.set({ screen: 'menu' })}>
          ← 처음 화면
        </button>
      </main>
    </div>
  );
}
