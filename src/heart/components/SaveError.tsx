import { useHeart } from '../hooks/useHeartStore';

export function SaveError() {
  const failed = useHeart((state) => state.storageError);
  if (!failed) return null;
  return <p className="error" role="alert">기기에 저장하지 못했어요. 입력과 이전 기록은 그대로 있으니, 저장 공간을 확인한 뒤 다시 시도해 주세요.</p>;
}
