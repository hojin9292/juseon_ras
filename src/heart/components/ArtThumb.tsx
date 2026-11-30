import type { RoundDesign } from '../types';

/** 작품 썸네일: 그린 그림이 있으면 그림, 없으면 고른 색 띠 */
export function ArtThumb({ design, large, alt }: { design: RoundDesign; large?: boolean; alt: string }) {
  if (design.dataUrl) {
    const studio = typeof design.pattern === 'string' && design.pattern.startsWith('studio:');
    return <img className={`art-thumb ${large ? 'large' : ''} ${studio ? 'studio-art' : ''}`} src={design.dataUrl} alt={alt} />;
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
