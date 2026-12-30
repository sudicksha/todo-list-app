export function SettingsPage({ user, settings, onUpdate, onBack, onSignOut }) {
  return <main className="page-shell">
    <section className="todo-app settings-page" aria-labelledby="settings-title">
      <header className="settings-heading"><button className="text-button" type="button" onClick={onBack}>← Back to tasks</button><p className="eyebrow">Your workspace</p><h1 id="settings-title">Settings</h1><p className="subtitle">Make this space work the way you do.</p></header>
      <div className="settings-content">
        <section className="settings-section"><h2>Account</h2><p className="settings-help">Signed in account</p><p className="account-email">{user.email}</p><p className="settings-help">Single-user sign-in is configured by the app owner.</p><button type="button" className="signout-button" onClick={onSignOut}>Sign out</button></section>
        <section className="settings-section"><h2>Appearance</h2><p className="settings-help">Choose a theme for this device.</p><div className="setting-choice-row"><button type="button" aria-pressed={settings.theme === 'light'} className={`setting-choice${settings.theme === 'light' ? ' selected' : ''}`} onClick={() => onUpdate('theme', 'light')}>☀ Light</button><button type="button" aria-pressed={settings.theme === 'dark'} className={`setting-choice${settings.theme === 'dark' ? ' selected' : ''}`} onClick={() => onUpdate('theme', 'dark')}>☾ Dark</button></div></section>
        <section className="settings-section"><h2>Notifications</h2><label className="setting-line"><span><strong>Task reminders</strong><small>Show in-app reminders for tasks that are due.</small></span><input type="checkbox" checked={settings.notifications} onChange={(event) => onUpdate('notifications', event.target.checked)} /></label></section>
        <section className="settings-section"><h2>Task list</h2><label className="settings-help" htmlFor="default-sort">Default sort order</label><select id="default-sort" className="settings-select" value={settings.sortMode} onChange={(event) => onUpdate('sortMode', event.target.value)}><option value="newest">Newest first</option><option value="priority">Priority</option></select></section>
      </div>
    </section>
    <p className="page-note">Settings are saved in this browser and remain after refresh.</p>
  </main>
}
