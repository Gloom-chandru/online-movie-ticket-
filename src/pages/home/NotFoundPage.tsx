import React from 'react';
import { Film } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/common/Button';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center justify-center px-4 py-24 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#D6B46A]/40 bg-[#202026] text-[#D6B46A]">
        <Film className="h-8 w-8" />
      </div>
      <p className="mt-6 text-xs font-semibold uppercase tracking-[0.24em] text-[#D6B46A]">
        Error 404
      </p>
      <h1 className="font-heading mt-2 text-4xl font-bold text-[#F5F1E8]">Scene Not Found</h1>
      <p className="mt-3 text-sm text-[#A7A5A1]">
        The reel you requested doesn’t exist or has concluded. Let’s return you to the grand lobby.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/">
          <Button>Return Home</Button>
        </Link>
        <Link to="/movies">
          <Button variant="secondary">Browse Movies</Button>
        </Link>
      </div>
    </div>
  );
};
