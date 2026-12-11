import { useRef, useState } from 'react';
import cityCover from '../../assets/ui/menu-cover.webp';
import { gameStore } from '../../game/gameStore';
import { MAX_PLAYERS, importBundle, listPlayers, parseBundle, playerExists, validateCode, type HeartBundle } from '../save';
import { enterHeart } from '../hooks/useHeartStore';
import { useTeacherSettings } from '../teacher';

/** 마음 도시 시작 화면: 새로 시작 / 이어하기 / 기록 불러오기 */
export function HeartStart() {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [players, setPlayers] = useState(listPlayers);
  const [overwrite, setOverwrite] = useState(false);
  const [importing, setImporting] = useState(false);
  const [pendingImport, setPendingImport] = useState<HeartBundle | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const readingFile = useRef(false);
  const play = useTeacherSettings().roundMode === 'play';
  const playerLimit = `이 기기에는 기록을 ${MAX_PLAYERS}개까지 저장할 수 있어요. 선생님께 정리를 부탁해 주세요.`;

  const startNew = () => {
    if (readingFile.current) return;
    setInfo(null);
    const c = code.trim();
    const err = validateCode(c);
    if (err) return setError(err);
    if (playerExists(c) && !overwrite) {
      setOverwrite(true);
      return setError(`'${c}' 별명의 기록이 이미 있어요. 이어하기를 쓰거나, 한 번 더 누르면 새로 시작해요(기존 기록 삭제).`);
    }
    if (!playerExists(c) && listPlayers().length >= MAX_PLAYERS) {
      return setError(playerLimit);
    }
    if (!enterHeart(c, true)) setError('새 기록을 저장하지 못했어요. 기기의 저장 공간을 확인해 주세요.');
  };

  const startQuick = () => {
    if (readingFile.current) return;
    setInfo(null);
    if (listPlayers().length >= MAX_PLAYERS) return setError(playerLimit);
    let number = 1;
    while (playerExists(`별빛${number}`)) number += 1;
    if (!enterHeart(`별빛${number}`, true)) setError('새 기록을 저장하지 못했어요. 기기의 저장 공간을 확인해 주세요.');
  };

  const finishImport = (bundle: HeartBundle) => {
    const c = bundle.heart.playerCode;
    if (!importBundle(bundle).ok) {
      setError('파일을 저장하지 못했어요. 기기의 저장 공간을 확인해 주세요.');
      return;
    }
    setPendingImport(null);
    setOverwrite(false);
    setPlayers(listPlayers());
    setInfo(`'${c}' 기록을 불러왔어요. 이어하기에서 골라 주세요.`);
  };

  const onFile = async (f: File | undefined) => {
    if (!f || readingFile.current) return;
    setError(null);
    setInfo(null);
    setPendingImport(null);
    if (f.size > 5 * 1024 * 1024) return setError('파일이 너무 커요. 마음 도시에서 저장한 기록 파일을 골라 주세요.');
    readingFile.current = true;
    setImporting(true);
    try {
      const res = parseBundle(await f.text());
      if (!res.ok) return setError(res.error);
      const c = res.bundle.heart.playerCode;
      const exists = playerExists(c);
      if (!exists && listPlayers().length >= MAX_PLAYERS) return setError(playerLimit);
      if (exists) {
        setPendingImport(res.bundle);
        return;
      }
      finishImport(res.bundle);
    } catch {
      setError('파일을 읽지 못했어요. 저장한 기록 파일을 다시 선택해 주세요.');
    } finally {
      readingFile.current = false;
      setImporting(false);
    }
  };

  return (
    <div className="screen start-screen">
      <main className="start-card">
        <header className="heart-start-header">
          <img src={cityCover} alt="" width="1296" height="1024" />
          <div>
            <h1>마음 도시</h1>
            <p>{play ? '친구를 만나고 나만의 동네를 만들어요' : '주민의 마음을 읽고, 공간으로 답하는 도시'}</p>
          </div>
        </header>

        <section aria-labelledby="new-h">
          <h2 id="new-h">새로 시작</h2>
          {play && <button className="btn btn-primary" disabled={importing} onClick={startQuick}>바로 놀기 <span aria-hidden="true">→</span></button>}
          <label className="field">
            <span>별명 (2~8자)</span>
            <input
              value={code}
              maxLength={8}
              enterKeyHint="go"
              autoComplete="nickname"
              onChange={(e) => {
                setCode(e.target.value);
                setError(null);
                setOverwrite(false);
              }}
              onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && startNew()}
              placeholder="예: 하늘고래"
              aria-describedby="code-help"
            />
          </label>
          <p id="code-help" className="hint">
            실명 말고 별명으로 써 주세요. 기록은 이 기기에만 저장돼요.
          </p>
          <button className="btn btn-primary" disabled={importing} onClick={startNew}>
            {overwrite ? '새로 시작 (기존 기록 삭제)' : '새로 시작'}
          </button>
        </section>

        <section aria-labelledby="cont-h">
          <h2 id="cont-h">이어하기</h2>
          {players.length === 0 ? (
            <p className="hint">저장된 기록이 없어요.</p>
          ) : (
            <div className="player-list">
              {players.map((p) => (
                <button key={p.code} className="btn btn-secondary player-btn" disabled={importing}
                  onClick={() => {
                    if (!enterHeart(p.code, false)) setError('이 기록을 읽지 못했어요. 기록 파일이 있다면 다시 불러와 주세요.');
                  }}>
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
          <button className="btn btn-secondary" disabled={importing} onClick={() => fileRef.current?.click()}>
            {importing ? '기록 읽는 중…' : '기록 파일(.json) 고르기'}
          </button>
          {pendingImport && (
            <div className="confirm" role="alert">
              <span>‘{pendingImport.heart.playerCode}’ 기록이 이미 이 기기에 있어요. 불러온 기록으로 바꿀까요?</span>
              <button type="button" className="btn btn-danger small" onClick={() => finishImport(pendingImport)}>
                네, 바꿀래요
              </button>
              <button type="button" className="btn btn-ghost small" onClick={() => setPendingImport(null)}>
                취소
              </button>
            </div>
          )}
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
        <button className="btn btn-ghost" disabled={importing} onClick={() => gameStore.set({ screen: 'menu' })}>
          ← 처음 화면
        </button>
      </main>
    </div>
  );
}
