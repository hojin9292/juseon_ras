import { findResponse } from '../../storyEngine';
import type { Story } from '../../types';
import { finishDesign, setEditorCells, type RoundDraft } from '../../hooks/useHeartStore';
import { DesignEditor, PalettePicker } from '../DesignEditor';

/** ④ 직접 디자인 — designTarget이 none이면 색 3개 고르기 */
export function DesignStep({ story, round }: { story: Story; round: RoundDraft }) {
  const resp = findResponse(story, round.responseId!)!;
  const emotion = round.emotion!;
  return (
    <>
      {resp.designTarget === 'none' ? (
        <PalettePicker emotion={emotion} onDone={finishDesign} />
      ) : (
        <DesignEditor
          target={resp.designTarget}
          emotion={emotion}
          initial={round.editorCells}
          onChange={setEditorCells}
          onDone={finishDesign}
        />
      )}
      <p className="hint small center">공간을 이미 놓았기 때문에 응답 고르기로는 돌아갈 수 없어요.</p>
    </>
  );
}
