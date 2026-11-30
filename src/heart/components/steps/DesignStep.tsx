import { findResponse } from '../../storyEngine';
import type { Story } from '../../types';
import { finishDesign, setStudioDraft, type RoundDraft } from '../../hooks/useHeartStore';
import { DesignEditor } from '../DesignEditor';

export function DesignStep({ story, round }: { story: Story; round: RoundDraft }) {
  const response = findResponse(story, round.responseId!);
  if (!response) return null;
  return (
    <DesignEditor target={response.designTarget} brief={response.label}
      initial={round.studioDraft} onChange={setStudioDraft} onDone={finishDesign} />
  );
}
