import { useState } from 'react';
import { Search } from 'lucide-react';
import { useSceneStore } from '@/store/useSceneStore';

export function SearchBar() {
  const [query, setQuery] = useState('');
  const objects = useSceneStore((s) => s.objects);
  const select = useSceneStore((s) => s.select);
  const setTransform = useSceneStore((s) => s.setTransform);

  function handleChange(v: string) {
    setQuery(v);
    if (!v.trim()) return;
    const found = objects.filter((o) => o.name.toLowerCase().includes(v.toLowerCase()));
    if (found.length) {
      select(found.map((o) => o.id));
      const target = found[0];
      setTransform({ x: -target.x, y: -target.y });
    }
  }

  return (
    <div className="search-bar">
      <Search size={14} color="var(--text-faint)" />
      <input
        placeholder="Поиск объектов..."
        value={query}
        onChange={(e) => handleChange(e.target.value)}
      />
    </div>
  );
}
