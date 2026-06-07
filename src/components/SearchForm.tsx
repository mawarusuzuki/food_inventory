type SearchFormProps = {
  value: string
  onChange: (value: string) => void
}

export default function SearchForm({ value, onChange }: SearchFormProps) {
  return (
    <form role="search" onSubmit={(event) => event.preventDefault()}>
      <label className="sr-only" htmlFor="food-search">
        食材名で検索
      </label>
      <input
        id="food-search"
        type="search"
        className="w-full border rounded-xl px-4 py-2 bg-white text-sm"
        placeholder="食材を検索…"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </form>
  )
}
