'use client';
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="empty" role="alert">
      <h1>Something went wrong / Ralat berlaku</h1>
      <p>Your saved drafts remain on this device.</p>
      <button className="button button-primary" onClick={reset}>
        Try again / Cuba lagi
      </button>
    </div>
  );
}
