const Navbar = () => {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand-wrap">
          <div className="brand-title-row">
            <div className="brand-logo" aria-hidden="true">
              VG
            </div>
            <div>
              <p className="brand-kicker">Encrypted credential vault</p>
              <h1>VaultGuard</h1>
            </div>
          </div>
          <p className="topbar-note">
            Encrypted storage and quick access for your account logins
          </p>
        </div>

        <a
          className="topbar-link"
          href="https://github.com/nikhilxagr/VaultGaurd-Credential-Manager"
          target="_blank"
          rel="noreferrer"
        >
          <img src="/icons/github.svg" alt="" aria-hidden="true" />
          GitHub
        </a>
      </div>
    </header>
  );
};

export default Navbar;
