import Link from 'next/link';
export default function NotFound() {
  return (
    <div className="empty">
      <h1>Page not found / Halaman tidak ditemui</h1>
      <Link href="/" className="button button-primary">
        Home / Utama
      </Link>
    </div>
  );
}
