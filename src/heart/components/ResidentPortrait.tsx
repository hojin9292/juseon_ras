const portraits = import.meta.glob<string>('../../assets/residents/*.webp', {
  eager: true, import: 'default', query: '?url',
});

export function ResidentPortrait({ avatar }: { avatar: string }) {
  const src = portraits[`../../assets/residents/${avatar}.webp`] ?? portraits['../../assets/residents/neighbor.webp'];
  return <img className="resident-portrait" src={src} alt="" aria-hidden="true" />;
}
