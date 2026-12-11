import { Component, type ErrorInfo, type ReactNode } from 'react';
import { gameStore } from '../game/gameStore';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

/** 예상치 못한 렌더링 오류가 생겨도 수업 진행이 멈추지 않도록 복구 화면을 보여 준다. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // 프로덕션 빌드에서는 console이 제거되므로 상태만 안전하게 전환한다.
  }

  private recover = (toMenu: boolean) => {
    if (toMenu) gameStore.set({ screen: 'menu', placing: null, tool: null });
    this.setState({ hasError: false });
  };

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="screen start-screen">
        <main className="start-card" role="alert">
          <h1>잠시 화면을 불러오지 못했어요</h1>
          <p className="lead">지금까지 저장한 기록은 이 기기에 그대로 남아 있어요. 아래 버튼으로 다시 이어서 할 수 있어요.</p>
          <div className="row-gap wrap">
            <button type="button" className="btn btn-primary" onClick={() => this.recover(false)}>
              다시 시도하기
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => this.recover(true)}>
              처음 화면으로
            </button>
          </div>
        </main>
      </div>
    );
  }
}
