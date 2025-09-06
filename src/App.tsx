import React, { useEffect, useState } from 'react';
import Player from './components/Player';

type Channel = {
  name: string;
  url: string;
  group: string;
  logo?: string;
  type: 'live' | 'movie' | 'series';
};

type Tab = 'live' | 'movie' | 'series';

const parseM3U = (data: string): Channel[] => {
  const lines = data.split('\n');
  const channels: Channel[] = [];
  let current: Partial<Channel> = {};
  for (const line of lines) {
    if (line.startsWith('#EXTINF')) {
      const info = line.match(/#EXTINF:-1.*?(?:tvg-logo="(.*?)")?.*?(?:group-title="(.*?)")?,(.*)/);
      if (info) {
        const logo = info[1] || '';
        const group = info[2] || '';
        const name = info[3] || '';
        const lower = (group + ' ' + name).toLowerCase();
        let type: Tab = 'live';
        if (/vod|movie|film|cinema/.test(lower)) type = 'movie';
        if (/series|serie|séries/.test(lower)) type = 'series';
        current = { name, group, logo, type };
      }
    } else if (line && !line.startsWith('#')) {
      current.url = line.trim();
      channels.push(current as Channel);
      current = {};
    }
  }
  return channels;
};

const App: React.FC = () => {
  const [playlistUrl, setPlaylistUrl] = useState(localStorage.getItem('m3uUrl') || '');
  const [channels, setChannels] = useState<Channel[]>([]);
  const [tab, setTab] = useState<Tab>('live');
  const [search, setSearch] = useState('');
  const [current, setCurrent] = useState<Channel | null>(null);
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');
  const [favorites, setFavorites] = useState<string[]>(JSON.parse(localStorage.getItem('favorites') || '[]'));

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('favorites', JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    if (playlistUrl) {
      localStorage.setItem('m3uUrl', playlistUrl);
    }
  }, [playlistUrl]);

  useEffect(() => {
    const last = localStorage.getItem('lastChannel');
    if (last && channels.length) {
      const ch = channels.find(c => c.url === last);
      if (ch) setCurrent(ch);
    }
  }, [channels]);

  const loadPlaylist = async () => {
    if (!playlistUrl) return;
    try {
      const res = await fetch(playlistUrl);
      const text = await res.text();
      const list = parseM3U(text);
      setChannels(list);
    } catch (e) {
      console.error(e);
    }
  };

  const selectChannel = (ch: Channel) => {
    setCurrent(ch);
    localStorage.setItem('lastChannel', ch.url);
  };

  const toggleFavorite = (ch: Channel) => {
    setFavorites(favs => favs.includes(ch.url) ? favs.filter(f => f !== ch.url) : [...favs, ch.url]);
  };

  const filtered = channels
    .filter(c => c.type === tab)
    .filter(c => c.name.toLowerCase().includes(search.toLowerCase()) || c.group.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => (favorites.includes(b.url) ? 1 : 0) - (favorites.includes(a.url) ? 1 : 0));

  return (
    <div className="flex h-screen text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-900">
      <div className="w-1/3 border-r border-gray-200 dark:border-gray-700 flex flex-col">
        <div className="p-2 flex space-x-2 items-center">
          <input
            value={playlistUrl}
            onChange={e => setPlaylistUrl(e.target.value)}
            placeholder="M3U URL"
            className="flex-1 p-1 bg-gray-100 dark:bg-gray-800 rounded"
          />
          <button onClick={loadPlaylist} className="px-2 py-1 bg-blue-500 text-white rounded">
            Load
          </button>
        </div>
        <div className="p-2 flex space-x-2 items-center">
          {(['live', 'movie', 'series'] as Tab[]).map(t => (
            <button key={t} onClick={() => setTab(t)} className={tab === t ? 'font-bold' : ''}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
          <button className="ml-auto" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
            {theme === 'dark' ? '🌙' : '☀️'}
          </button>
        </div>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search"
          className="m-2 p-1 bg-gray-100 dark:bg-gray-800 rounded"
        />
        <div className="overflow-y-auto flex-1">
          {filtered.map(ch => (
            <div
              key={ch.url}
              className="p-2 cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-800 flex items-center"
              onClick={() => selectChannel(ch)}
            >
              {ch.logo && <img src={ch.logo} alt="" className="w-6 h-6 mr-2" />}
              <span className="flex-1">{ch.name}</span>
              <button
                onClick={e => {
                  e.stopPropagation();
                  toggleFavorite(ch);
                }}
              >
                {favorites.includes(ch.url) ? '★' : '☆'}
              </button>
            </div>
          ))}
        </div>
      </div>
      <div className="flex-1 bg-black">
        {current && <Player url={current.url} />}
      </div>
    </div>
  );
};

export default App;
