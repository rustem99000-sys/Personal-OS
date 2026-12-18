export function Spinner({ fullPage = false }: { fullPage?: boolean }) {
  return (
    <div className={fullPage ? 'spinner-wrap spinner-full' : 'spinner-wrap'} role="status">
      <div className="spinner" aria-hidden="true" />
      <span className="sr-only">Yükleniyor…</span>
    </div>
  );
}
