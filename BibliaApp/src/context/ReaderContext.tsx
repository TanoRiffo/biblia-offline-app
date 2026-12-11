import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  initDatabase,
  getVersions,
  getBooks,
  Version,
  Book,
} from '../db/biblieDb';

interface ReaderContextType {
  loading: boolean;
  versions: Version[];
  books: Book[];
  selectedVersion: Version | null;
  selectedBook: Book | null;
  selectedChapter: number;
  setSelectedVersion: (v: Version) => void;
  setSelectedBook: (b: Book) => void;
  setSelectedChapter: (c: number) => void;
  goToPassage: (bookId: number, chapter: number) => void;
}

const ReaderContext = createContext<ReaderContextType | null>(null);

export function ReaderProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [versions, setVersions] = useState<Version[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [selectedVersion, setSelectedVersion] = useState<Version | null>(null);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<number>(1);

  useEffect(() => {
    async function load() {
      try {
        await initDatabase();
        const [v, b] = await Promise.all([getVersions(), getBooks()]);
        setVersions(v);
        setBooks(b);
        if (v.length > 0) setSelectedVersion(v[0]);
        if (b.length > 0) setSelectedBook(b[0]);
      } catch (err) {
        console.error('Error inicializando DB:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const goToPassage = (bookId: number, chapter: number) => {
    const targetBook = books.find((b) => b.id === bookId);
    if (targetBook) {
      setSelectedBook(targetBook);
      setSelectedChapter(chapter);
    }
  };

  return (
    <ReaderContext.Provider
      value={{
        loading,
        versions,
        books,
        selectedVersion,
        selectedBook,
        selectedChapter,
        setSelectedVersion,
        setSelectedBook,
        setSelectedChapter,
        goToPassage,
      }}
    >
      {children}
    </ReaderContext.Provider>
  );
}

export function useReader() {
  const ctx = useContext(ReaderContext);
  if (!ctx) throw new Error('useReader debe usarse dentro de ReaderProvider');
  return ctx;
}