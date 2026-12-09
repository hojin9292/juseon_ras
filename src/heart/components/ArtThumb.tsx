import { BLUEPRINT_ART } from '../blueprintArt';
import type { BuildType, RoundDesign } from '../types';

/** 작품 썸네일: 그린 그림이 있으면 그림, 그림 없이 두었으면 시설 그림, 아니면 고른 색 띠 */
export function ArtThumb({ design, large, alt, buildType }: { design: RoundDesign; large?: boolean; alt: string; buildType?: BuildType }) {
  if (design.dataUrl) {
    const studio = typeof design.pattern === 'string' && design.pattern.startsWith('studio:');
    return <img className={`art-thumb ${large ? 'large' : ''} ${studio ? 'studio-art' : ''}`} src={design.dataUrl} alt={alt} />;
  }
  if (!design.palette.length && buildType) {
    return <img className={`art-thumb blueprint-art ${large ? 'large' : ''}`} src={BLUEPRINT_ART[buildType]} alt={alt} />;
  }
  const pal = design.palette.length ? design.palette : ['#DDDDDD'];
  return (
    <div className={`art-thumb art-swatches ${large ? 'large' : ''}`} role="img" aria-label={`${alt} (고른 색)`}>
      {pal.map((c, i) => (
        <span key={i} style={{ background: c }} />
      ))}
    </div>
  );
}
