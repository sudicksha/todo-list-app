import { useEffect, useRef, useState } from 'react'
import { playAlarm } from '../alarm'

export function SettingsPage({ settings, permission, onUpdate, onRequestNotifications, onClearCompleted, onExport, onImport, onReset }) {
  const [previewing, setPreviewing] = useState(false)
  const [audioError, setAudioError] = useState('')
  const previewAudio = useRef(null)
  useEffect(() => () => previewAudio.current?.pause(), [])
  function previewAlarm() {
    const sound = settings.alarmSound || 'chime'
    if (previewAudio.current) { previewAudio.current.pause(); previewAudio.current = null }
    const audio = playAlarm(sound, settings.customAlarmData)
    if (sound === 'custom') {
      if (!audio) return
      previewAudio.current = audio
      setPreviewing(true)
      audio.onended = () => { previewAudio.current = null; setPreviewing(false) }
      audio.onerror = () => { previewAudio.current = null; setPreviewing(false); setAudioError('This audio file could not be played.') }
      return
    }
    if (sound === 'none' || sound === 'vibration') return
    setPreviewing(true)
    window.setTimeout(() => setPreviewing(false), 550)
  }
  function selectAlarmFile(file) {
    if (!file) return
    if (previewAudio.current) { previewAudio.current.pause(); previewAudio.current = null }
    setAudioError('')
    if (!file.type.startsWith('audio/')) { setAudioError('Choose an audio file.'); return }
    if (file.size > 2 * 1024 * 1024) { setAudioError('Choose an audio file smaller than 2 MB.'); return }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') { setAudioError('This audio file could not be loaded.'); return }
      onUpdate('customAlarmData', reader.result)
      onUpdate('customAlarmName', file.name)
      onUpdate('alarmSound', 'custom')
    }
    reader.onerror = () => setAudioError('This audio file could not be loaded.')
    reader.readAsDataURL(file)
  }
  const select=(label,key,options)=><label>{label}<select className="settings-select" value={settings[key] ?? options[0][0]} onChange={e=>onUpdate(key,e.target.value)}>{options.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
  const toggle=(label,key,help)=><label className="setting-line"><span><strong>{label}</strong><small>{help}</small></span><input type="checkbox" checked={Boolean(settings[key])} onChange={e=>key==='browserNotifications'?onRequestNotifications(e.target.checked):onUpdate(key,e.target.checked)}/></label>
  return <section className="panel settings-page"><div className="settings-section"><h2>Appearance</h2><div className="setting-choice-row"><button type="button" aria-pressed={settings.theme==='light'} className={`setting-choice${settings.theme==='light'?' selected':''}`} onClick={()=>onUpdate('theme','light')}>☀ Light</button><button type="button" aria-pressed={settings.theme==='dark'} className={`setting-choice${settings.theme==='dark'?' selected':''}`} onClick={()=>onUpdate('theme','dark')}>☾ Dark</button></div></div>
  <div className="settings-section"><h2>Reminders & alarms</h2>{toggle('Global reminders','remindersEnabled','Turn all scheduled reminders on or off.')}{toggle('Default alarm','defaultAlarm','Play sound for new reminders by default.')}{toggle('Browser notifications','browserNotifications','Permission: '+(permission||'unknown'))}<p className="settings-help">Browser notifications need permission and reminders run while TaskFlow is open.</p><div className="settings-grid">{select('Default reminder time','defaultReminderTime',[['at','At scheduled time'],['5','5 minutes before'],['10','10 minutes before'],['15','15 minutes before'],['30','30 minutes before']])}<label>Default alarm sound<select className="settings-select" value={settings.alarmSound||'chime'} onChange={e=>onUpdate('alarmSound',e.target.value)}><option value="chime">Gentle chime</option><option value="bell">Bell</option><option value="digital">Digital</option><option value="custom" disabled={!settings.customAlarmData}>{settings.customAlarmName?`Device audio: ${settings.customAlarmName}`:'Device audio'}</option><option value="vibration">Vibration only (if supported)</option><option value="none">Silent</option></select><button type="button" className="utility-button alarm-preview" onClick={previewAlarm} disabled={previewing}>{previewing?'Playing…':'Preview selected sound'}</button></label>{select('Default snooze','snoozeDefault',[['5','5 minutes'],['10','10 minutes'],['15','15 minutes'],['30','30 minutes']])}</div><label className="alarm-file-picker">Choose audio file<input type="file" accept="audio/*" onChange={e=>{selectAlarmFile(e.target.files?.[0]);e.target.value=''}}/></label>{settings.customAlarmName&&<p className="settings-help">Selected: {settings.customAlarmName}</p>}{audioError&&<p className="form-error" role="alert">{audioError}</p>}<div className="settings-grid quiet-hours"><label>Quiet hours start<input type="time" value={settings.quietStart||''} onChange={e=>onUpdate('quietStart',e.target.value)}/></label><label>Quiet hours end<input type="time" value={settings.quietEnd||''} onChange={e=>onUpdate('quietEnd',e.target.value)}/></label></div></div>
  <div className="settings-section"><h2>Task defaults & display</h2><div className="settings-grid">{select('Default priority','defaultPriority',[['High','High'],['Medium','Medium'],['Low','Low']])}<label>Default duration<input type="number" min="0" step="0.25" value={settings.defaultDuration||''} onChange={e=>onUpdate('defaultDuration',e.target.value)}/></label>{select('Week starts','weekStart',[['monday','Monday'],['sunday','Sunday']])}{select('Clock format','clockFormat',[['12','12-hour'],['24','24-hour']])}{select('Date format','dateFormat',[['locale','Browser default'],['mdy','MM/DD/YYYY'],['dmy','DD/MM/YYYY'],['ymd','YYYY-MM-DD']])}</div></div>
  <div className="settings-section"><h2>Task data</h2><p className="settings-help">Tasks, history, and preferences are stored in this browser. Alarms cannot reliably run while the browser is closed.</p><div className="setting-actions"><button className="utility-button" onClick={onClearCompleted}>Clear completed tasks</button><button className="utility-button" onClick={onExport}>Export JSON</button><label className="utility-button file-button">Import JSON<input type="file" accept="application/json,.json" onChange={e=>{onImport(e.target.files?.[0]);e.target.value=''}}/></label><button className="utility-button danger-button" onClick={onReset}>Reset application data</button></div></div></section>
}
