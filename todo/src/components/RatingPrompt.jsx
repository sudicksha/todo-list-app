import { useState } from 'react'

export function RatingPrompt({ taskTitle, onSkip, onSubmit }) {
  const [rating,setRating]=useState(0)
  const [comment,setComment]=useState('')
  return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onSkip()}><section className="task-editor rating-prompt" role="dialog" aria-modal="true" aria-labelledby="rating-title"><button type="button" className="rating-close" aria-label="Dismiss rating prompt" onClick={onSkip}>×</button><p className="eyebrow">TASK COMPLETE</p><h2 id="rating-title">How did it go?</h2><p className="rating-task-title">{taskTitle}</p><div className="star-rating" role="radiogroup" aria-label="Rate this task from 1 to 5 stars">{[1,2,3,4,5].map(value=><button key={value} type="button" role="radio" aria-checked={rating===value} aria-label={`${value} star${value===1?'':'s'}`} className={value<=rating?'selected':''} onClick={()=>setRating(value)}>★</button>)}</div><label className="rating-comment">Comment (optional)<textarea rows="3" maxLength={500} value={comment} onChange={e=>setComment(e.target.value)} placeholder="Anything you’d like to note?"/></label><div className="editor-actions"><button type="button" onClick={onSkip}>Skip</button><button type="button" className="primary" disabled={!rating} onClick={()=>onSubmit(rating,comment)}>Submit rating</button></div></section></div>
}
