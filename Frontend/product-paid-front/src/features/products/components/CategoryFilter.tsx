import type { Category } from '../../categories/categoriesSlice.ts'
import styles from './CategoryFilter.module.css'

interface CategoryFilterProps {
  categories: Category[]
  selectedId: string | null
  onSelect: (categoryId: string | null) => void
}

function CategoryFilter({ categories, selectedId, onSelect }: CategoryFilterProps) {
  const options = [{ id: null, name: 'All' }, ...categories]

  return (
    <div className={styles.filter} role="group" aria-label="Filter by category">
      {options.map((option) => (
        <button
          key={option.id ?? 'all'}
          type="button"
          className={styles.chip}
          aria-pressed={option.id === selectedId}
          onClick={() => onSelect(option.id)}
        >
          {option.name}
        </button>
      ))}
    </div>
  )
}

export default CategoryFilter
