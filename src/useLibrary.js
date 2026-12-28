import { useEffect, useRef, useState } from "react";

export function useLibrary() {
  const [favorites, setFavorites] = useState(() => {
    try { const saved = JSON.parse(localStorage.getItem("alby-favorites-v1")); return Array.isArray(saved) ? saved : []; }
    catch { return []; }
  });
  const [localTracks, setLocalTracks] = useState([]);
  const urls = useRef([]);
  useEffect(() => { try { localStorage.setItem("alby-favorites-v1", JSON.stringify(favorites)); } catch {} }, [favorites]);
  useEffect(() => () => urls.current.forEach(URL.revokeObjectURL), []);
  function toggleFavorite(track) {
    if (!track || track.local) return;
    setFavorites(items => items.some(item => item.id === track.id) ? items.filter(item => item.id !== track.id) : [...items, track]);
  }
  function addFiles(files) {
    const tracks = Array.from(files).filter(file => file.type.startsWith("audio/") || /\.(mp3|wav|ogg|flac|aac|m4a|opus|webm)$/i.test(file.name)).map(file => {
      const url = URL.createObjectURL(file);
      urls.current.push(url);
      return { id: crypto.randomUUID(), title: file.name.replace(/\.[^.]+$/, ""), artist: { name: "Local audio" }, url, local: true };
    });
    setLocalTracks(items => [...items, ...tracks]);
  }
  return { favorites, toggleFavorite, localTracks, addFiles, isFavorite: track => favorites.some(item => item.id === track?.id) };
}
