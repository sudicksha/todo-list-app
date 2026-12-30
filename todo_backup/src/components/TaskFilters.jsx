const FILTERS = ['All', 'Active', 'Completed']

export function TaskFilters({ current, onChange, counts, onReset, sortMode, onToggleSort }) {
  return (
    <div className="filter-controls">
      <div className="filters" role="group" aria-label="Filter tasks">
        {FILTERS.map((filter) => (
          <button key={filter} type="button" className={`filter-button${current === filter ? ' selected' : ''}`} onClick={() => onChange(filter)} aria-pressed={current === filter}>
            {filter}<span className="filter-count">{counts[filter]}</span>
          </button>
        ))}
      </div>
      <button type="button" className={`utility-button${sortMode === 'priority' ? ' utility-active' : ''}`} onClick={onToggleSort} aria-pressed={sortMode === 'priority'}>{sortMode === 'priority' ? 'Sort: Priority' : 'Sort by Priority'}</button>
      <button type="button" className="utility-button" onClick={onReset}>Reset Filters</button>
    </div>
  )
}
