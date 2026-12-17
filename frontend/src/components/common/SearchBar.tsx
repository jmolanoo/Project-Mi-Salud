import { type FormEvent, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';

interface SearchBarProps {
  placeholder?: string;
  onSearch: (query: string) => void;
}

export function SearchBar({ placeholder, onSearch }: SearchBarProps) {
  const { t } = useLanguage();
  const [value, setValue] = useState('');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSearch(value.trim());
  };

  return (
    <form onSubmit={handleSubmit} className="mb-3">
      <div className="input-group shadow-sm rounded-3 overflow-hidden bg-white border">
        <span className="input-group-text bg-transparent border-0 text-muted ps-3">
          <i className="bi bi-search" />
        </span>
        <input
          type="text"
          className="form-control border-0 shadow-none"
          placeholder={placeholder ?? t('searchHolder')}
          aria-label={placeholder ?? t('searchHolder')}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <button className="btn btn-primary m-1 rounded-3 px-3" type="submit">
          {t('search')}
        </button>
      </div>
    </form>
  );
}
