import './ProfileLoader.css';

export function ProfileLoader() {
  return (
    <div id="main-content" tabIndex={-1} className="profile-loading section container">
      <div className="profile-loading__honeycomb" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
      <p className="profile-loading__label mono" role="status">Loading profile…</p>
    </div>
  );
}
