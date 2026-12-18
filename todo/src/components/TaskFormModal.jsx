import { useState } from 'react'
import { fromDateTimeLocal, toDateTimeLocal, parseLocalDate } from '../utils'

function splitStamp(stamp) { const local = toDateTimeLocal(stamp); return { date: local.slice(0, 10), time: local.slice(11, 16) } }
function localStamp(date, time) {
  if (!date && !time) return ''
  if (!date) return { error: 'Choose a date when entering a time.' }
  const parsed = parseLocalDate(date)
  if (!parsed.valid) return { error: 'Enter a valid calendar date.' }
  const clock = time || '00:00'
  const iso = fromDateTimeLocal(`${date}T${clock}`)
  return iso ? iso : { error: 'Enter a valid local time.' }
}
const WEEKDAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']

export function TaskFormModal({ initialTask, defaults = {}, onSubmit, onClose }) {
  const [taskType, setTaskType] = useState(initialTask?.taskType || 'one-time')
  const start = splitStamp(initialTask?.startAt), due = splitStamp(initialTask?.dueAt)
  const [reminderOn, setReminderOn] = useState(initialTask?.reminderEnabled ?? defaults.remindersEnabled ?? true)
  const [weekdays, setWeekdays] = useState(initialTask?.weekdays || [])
  const [error, setError] = useState('')
  const types = [['one-time','One-time'],['hourly','Hourly'],['daily','Daily'],['weekly','Weekly'],['custom','Custom']]
  function submit(event) {
    event.preventDefault(); const f = new FormData(event.currentTarget)
    let startDate=f.get('startDate'), startTime=f.get('startTime')
    if(!startDate&&startTime&&['hourly','daily','weekly'].includes(taskType)){const n=new Date();startDate=`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,'0')}-${String(n.getDate()).padStart(2,'0')}`}
    const startAt = localStamp(startDate, startTime)
    const dueAt = localStamp(f.get('dueDate'), f.get('dueTime'))
    if (typeof startAt === 'object') return setError(startAt.error)
    if (typeof dueAt === 'object') return setError(dueAt.error)
    if (startAt && dueAt && new Date(dueAt) < new Date(startAt)) return setError('Due date and time must be after the start date and time.')
    let reminderAt = '', reminderBefore = 0
    if (reminderOn) {
      const explicitDate = f.get('reminderDate'), explicitTime = f.get('reminderTime')
      if (explicitDate || explicitTime) { const parsed = localStamp(explicitDate, explicitTime); if (typeof parsed === 'object') return setError(parsed.error); reminderAt = parsed }
      else if (dueAt) { const raw=f.get('reminderBefore'); reminderBefore=raw==='custom'?Number(f.get('customBefore')||10):Number(raw||0); reminderAt = new Date(new Date(dueAt).getTime() - reminderBefore * 60000).toISOString() }
      else if (startAt) reminderAt = startAt
      if(!reminderAt) return setError('Set a reminder date and time, or add a task start or due time.')
    }
    onSubmit({ title: String(f.get('title')).trim(), description: String(f.get('description') || '').trim(), priority: f.get('priority'), taskType, startAt, dueAt, expectedDuration: Number(f.get('duration') || 0), durationUnit: f.get('durationUnit'), reminderEnabled: reminderOn, reminderAt, reminderBefore, alarmEnabled: f.get('alarmEnabled') === 'on', repeatEnabled: f.get('repeatEnabled') === 'on'||taskType==='daily'||taskType==='weekly', repeatInterval: Number(f.get('repeatInterval') || 1), repeatEndTime: f.get('repeatEndTime') || '', repeatEndDate: f.get('repeatEndDate') || '', weekdays })
  }
  return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><form className="task-editor schedule-form" onSubmit={submit}><h2>{initialTask ? 'Edit task' : 'Schedule a task'}</h2><label>Task title<input name="title" defaultValue={initialTask?.title || ''} required maxLength="160" autoFocus /></label><label>Description<textarea name="description" defaultValue={initialTask?.description || ''} rows="2" /></label><div className="form-grid"><label>Priority<select name="priority" defaultValue={initialTask?.priority || defaults.defaultPriority || 'Medium'}>{['High','Medium','Low'].map(x=><option key={x}>{x}</option>)}</select></label><label>Task type<select value={taskType} onChange={e=>setTaskType(e.target.value)}>{types.map(([v,l])=><option value={v} key={v}>{l}</option>)}</select></label></div>
    <div className="form-grid"><label>Start date<input name="startDate" type="date" defaultValue={start.date} /></label><label>Start time<input name="startTime" type="time" defaultValue={start.time} /></label><label>Due date<input name="dueDate" type="date" defaultValue={due.date} /></label><label>Due time<input name="dueTime" type="time" defaultValue={due.time} /></label></div>
    {(taskType==='one-time'||taskType==='custom')&&<div className="form-grid"><label>Expected duration<input name="duration" type="number" min="0" step="0.25" defaultValue={initialTask?.expectedDuration || defaults.defaultDuration || ''} placeholder="e.g. 1.5" /></label><label>Duration unit<select name="durationUnit" defaultValue={initialTask?.durationUnit || 'hours'}><option value="hours">Hours</option><option value="days">Days</option></select></label></div>}
    {taskType==='hourly'&&<div className="schedule-box"><label className="check-line"><input name="repeatEnabled" type="checkbox" defaultChecked={initialTask?.repeatEnabled ?? true}/> Repeat this task</label><label>Repeat every (hours)<input name="repeatInterval" type="number" min="1" step="0.25" defaultValue={initialTask?.repeatInterval || 1}/></label><label>Repeat until time<input name="repeatEndTime" type="time" defaultValue={initialTask?.repeatEndTime || ''}/></label></div>}
    {(taskType==='daily'||taskType==='weekly')&&<div className="schedule-box"><p>{taskType==='daily'?'Repeat daily on selected days (leave blank for every day).':'Repeat weekly on:'}</p><div className="weekday-picker">{WEEKDAYS.map(day=><label key={day}><input type="checkbox" checked={weekdays.includes(day)} onChange={e=>setWeekdays(cur=>e.target.checked?[...cur,day]:cur.filter(x=>x!==day))}/>{day}</label>)}</div><label>Repeat end date<input name="repeatEndDate" type="date" defaultValue={initialTask?.repeatEndDate || ''}/></label></div>}
    <div className="schedule-box"><label className="check-line"><input type="checkbox" checked={reminderOn} onChange={e=>setReminderOn(e.target.checked)}/> Enable reminder</label>{reminderOn&&<><div className="form-grid"><label>Reminder date<input name="reminderDate" type="date" defaultValue={splitStamp(initialTask?.reminderAt).date}/></label><label>Reminder time<input name="reminderTime" type="time" defaultValue={splitStamp(initialTask?.reminderAt).time}/></label></div><label>Remind before due<select name="reminderBefore" defaultValue={initialTask?.reminderBefore ?? defaults.defaultReminderTime ?? 10}><option value="0">At reminder time</option>{[5,10,15,30].map(m=><option value={m} key={m}>{m} minutes before due</option>)}<option value="custom">Custom minutes</option></select></label><label>Custom minutes before<input name="customBefore" type="number" min="1" defaultValue="10"/></label><label className="check-line"><input name="alarmEnabled" type="checkbox" defaultChecked={initialTask?.alarmEnabled ?? defaults.defaultAlarm ?? false}/> Play alarm sound</label></>}</div>
    {error&&<p className="form-error" role="alert">{error}</p>}<div className="editor-actions"><button type="button" onClick={onClose}>Cancel</button><button className="primary">Save task</button></div></form></div>
}
