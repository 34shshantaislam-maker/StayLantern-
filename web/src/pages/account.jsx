import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp, CONTACT } from '../context.jsx';
import { useAuth } from '../auth.jsx';
import { api, apiErrorText } from '../api.js';
import { Photo, imgUrl , HoneypotField } from '../components.jsx';

const L = (lang, en, bn) => (lang === 'bn' ? bn : en);

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement('script');
    s.src = src; s.async = true; s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
    return undefined;
  });
}

export function SocialButtons({ onError }) {
  const { t, lang } = useApp();
  const { googleLogin, facebookLogin } = useAuth();
  const navigate = useNavigate();
  const [config, setConfig] = useState(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    api('/api/auth/config').then(setConfig).catch(() => setConfig({ google: false, facebook: false }));
  }, []);

  const done = () => navigate('/profile');
  const google = async () => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!config?.google || !clientId) { setNotice(t('socialPending')); return; }
    try {
      await loadScript('https://accounts.google.com/gsi/client');
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (resp) => {
          try { await googleLogin(resp.credential, lang); done(); }
          catch (e) { onError(apiErrorText(e, lang)); }
        },
      });
      window.google.accounts.id.prompt();
    } catch (e) { onError(apiErrorText(e, lang)); }
  };
  const facebook = async () => {
    const appId = import.meta.env.VITE_FACEBOOK_APP_ID;
    if (!config?.facebook || !appId) { setNotice(t('socialPending')); return; }
    try {
      await loadScript('https://connect.facebook.net/en_US/sdk.js');
      window.FB.init({ appId, cookie: true, xfbml: false, version: 'v19.0' });
      window.FB.login(async (resp) => {
        if (!resp.authResponse) return;
        try { await facebookLogin(resp.authResponse.accessToken, lang); done(); }
        catch (e) { onError(apiErrorText(e, lang)); }
      }, { scope: 'public_profile,email' });
    } catch (e) { onError(apiErrorText(e, lang)); }
  };

  return (
    <div className="social-box">
      <div className="or-row"><span>{t('orContinue')}</span></div>
      <div className="social-btns">
        <button type="button" className="btn btn-outline" onClick={google}>
          <strong className="social-g">G</strong> {t('continueGoogle')}
        </button>
        <button type="button" className="btn btn-outline" onClick={facebook}>
          <strong className="social-f">f</strong> {t('continueFacebook')}
        </button>
      </div>
      {config && !config.google && !config.facebook
        ? <p className="form-note">{t('socialPending')}</p> : null}
      {notice && config && (config.google || config.facebook)
        ? <p className="form-note">{notice}</p> : null}
    </div>
  );
}

function AuthShell({ title, sub, children }) {
  const { t } = useApp();
  return (
    <>
      <section className="page-hero">
        <Photo src={imgUrl('images/hero.webp')} alt="Luxury StayLantern hotel at dusk" label="StayLantern" />
        <div className="hero-shade" />
        <div className="wrap page-hero-inner">
          <h1>{title}</h1>
          <p>{sub}</p>
        </div>
      </section>
      <section className="section">
        <div className="wrap auth-wrap">
          <div className="panel auth-panel">{children}</div>
          <p className="form-note" style={{ textAlign: 'center' }}>
            {t('guestCheckout')} <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>
          </p>
        </div>
      </section>
    </>
  );
}

export function LoginPage() {
  const { t, lang } = useApp();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await login(form);
      navigate(location.state?.from || '/profile');
    } catch (err) { setError(apiErrorText(err, lang)); } finally { setBusy(false); }
  };

  return (
    <AuthShell title={t('welcomeBack')} sub={t('loginSub')}>
      <form className="form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="li-email">{t('yourEmail')}</label>
          <input id="li-email" type="email" required autoComplete="email" value={form.email} onChange={set('email')} />
        </div>
        <div className="field">
          <label htmlFor="li-pass">{t('password')}</label>
          <input id="li-pass" type="password" required autoComplete="current-password" value={form.password} onChange={set('password')} />
        </div>
        {error ? <div className="notice warn">{error}</div> : null}
        <button type="submit" className="btn btn-gold btn-block" disabled={busy}>
          {busy ? t('working') : t('login')}
        </button>
      </form>
      <SocialButtons onError={setError} />
      <p className="form-note" style={{ textAlign: 'center', marginTop: 18 }}>
        {t('noAccount')} <Link to="/signup"><strong>{t('signup')}</strong></Link>
      </p>
    </AuthShell>
  );
}

export function SignupPage() {
  const { t, lang } = useApp();
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', website: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await signup({ ...form, lang });
      navigate('/profile');
    } catch (err) { setError(apiErrorText(err, lang)); } finally { setBusy(false); }
  };

  return (
    <AuthShell title={t('createAccount')} sub={t('signupSub')}>
      <form className="form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="su-name">{t('yourName')} *</label>
          <input id="su-name" required autoComplete="name" value={form.name} onChange={set('name')} />
        </div>
        <div className="field">
          <label htmlFor="su-email">{t('yourEmail')} *</label>
          <input id="su-email" type="email" required autoComplete="email" value={form.email} onChange={set('email')} />
        </div>
        <div className="field">
          <label htmlFor="su-phone">{t('phone')}</label>
          <input id="su-phone" type="tel" autoComplete="tel" placeholder={CONTACT.phone} value={form.phone} onChange={set('phone')} />
        </div>
        <div className="field">
          <label htmlFor="su-pass">{t('password')} *</label>
          <input id="su-pass" type="password" required minLength={8} autoComplete="new-password" value={form.password} onChange={set('password')} />
          <small className="form-note">{t('passwordHint')}</small>
        </div>
        <HoneypotField value={form.website} onChange={set('website')} />
        {error ? <div className="notice warn">{error}</div> : null}
        <button type="submit" className="btn btn-gold btn-block" disabled={busy}>
          {busy ? t('working') : t('createAccount')}
        </button>
      </form>
      <SocialButtons onError={setError} />
      <p className="form-note" style={{ textAlign: 'center', marginTop: 18 }}>
        {t('haveAccount')} <Link to="/login"><strong>{t('login')}</strong></Link>
      </p>
    </AuthShell>
  );
}

export function ProfilePage() {
  const { t, lang } = useApp();
  const { user, updateProfile, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  if (!user) return null;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const saveProfile = async (e) => {
    e.preventDefault(); setError(''); setMsg('');
    try { await updateProfile({ ...form, lang }); setMsg(t('saved')); }
    catch (err) { setError(apiErrorText(err, lang)); }
  };
  const savePassword = async (e) => {
    e.preventDefault(); setError(''); setMsg('');
    try {
      await api('/api/auth/change-password', { method: 'POST', body: pw });
      setPw({ currentPassword: '', newPassword: '' });
      setMsg(L(lang, 'Password changed ✓', 'পাসওয়ার্ড বদলানো হয়েছে ✓'));
    } catch (err) { setError(apiErrorText(err, lang)); }
  };

  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero-inner">
          <p className="crumbs">{t('profile')}</p>
          <h1>{user.name}</h1>
          <p>{user.email}</p>
        </div>
      </section>
      <section className="section">
        <div className="wrap detail-grid">
          <div>
            <div className="panel">
              <h2>{t('profile')}</h2>
              <form className="form" onSubmit={saveProfile}>
                <div className="field">
                  <label htmlFor="pf-name">{t('yourName')}</label>
                  <input id="pf-name" required value={form.name} onChange={set('name')} />
                </div>
                <div className="field">
                  <label htmlFor="pf-phone">{t('phone')}</label>
                  <input id="pf-phone" type="tel" value={form.phone} onChange={set('phone')} />
                </div>
                {msg ? <div className="notice">{msg}</div> : null}
                {error ? <div className="notice warn">{error}</div> : null}
                <button type="submit" className="btn btn-gold">{t('saveChanges')}</button>
              </form>
            </div>
            {user.provider === 'email' ? (
              <div className="panel">
                <h2>{t('changePassword')}</h2>
                <form className="form" onSubmit={savePassword}>
                  <div className="field">
                    <label htmlFor="pf-cur">{t('currentPassword')}</label>
                    <input id="pf-cur" type="password" required autoComplete="current-password"
                      value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="pf-new">{t('newPassword')}</label>
                    <input id="pf-new" type="password" required minLength={8} autoComplete="new-password"
                      value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
                    <small className="form-note">{t('passwordHint')}</small>
                  </div>
                  <button type="submit" className="btn btn-navy">{t('changePassword')}</button>
                </form>
              </div>
            ) : null}
          </div>
          <aside>
            <div className="panel">
              <h2>StayLantern</h2>
              <table className="breakdown">
                <tbody>
                  <tr><td>{t('accountEmail')}</td><td>{user.email}</td></tr>
                  <tr><td>{t('signInMethod')}</td><td>{user.provider}</td></tr>
                  {user.createdAt ? <tr><td>{t('memberSince')}</td><td>{String(user.createdAt).slice(0, 10)}</td></tr> : null}
                </tbody>
              </table>
              <div className="stack-btns">
                <Link className="btn btn-gold btn-block" to="/my-bookings">{t('myBookings')}</Link>
                <Link className="btn btn-outline btn-block" to="/wishlist">{t('wishlist')}</Link>
                <Link className="btn btn-outline btn-block" to="/compare">{t('compare')}</Link>
                <button type="button" className="btn btn-navy btn-block"
                  onClick={() => { logout(); navigate('/'); }}>{t('logout')}</button>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
