import React from 'react';
import { Film } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/common/Button';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center justify-center px-4 py-24 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-[#18181F] text-[#E11D48]">
        <Film className="h-8 w-8" />
      </div>
      <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-[#F59E0B]">
        Error 404
      </p>
      <h1 className="mt-2 font-display text-4xl font-bold text-white">Scene Not Found</h1>
      <p className="mt-3 text-sm text-[#A1A1AA]">
        The reel you requested doesn’t exist or was moved. Let’s take you back to the main lobby.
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
