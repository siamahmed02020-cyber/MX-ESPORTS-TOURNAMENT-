import React from 'react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

interface SkeletonProps {
  className?: string;
}

export const Skeleton = ({ className }: SkeletonProps) => {
  return (
    <motion.div
      initial={{ opacity: 0.5 }}
      animate={{ opacity: [0.5, 0.8, 0.5] }}
      transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
      className={cn("bg-white/5 rounded-xl", className)}
    />
  );
};

export const TournamentSkeleton = () => (
  <div className="rounded-3xl bg-[#111] border border-white/5 p-6 space-y-6">
    <div className="flex justify-between items-start">
      <Skeleton className="h-6 w-20 rounded-full" />
      <Skeleton className="h-4 w-16" />
    </div>
    <Skeleton className="h-8 w-3/4" />
    <div className="space-y-3">
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-4 w-2/3" />
    </div>
    <Skeleton className="h-14 w-full rounded-xl" />
  </div>
);

export const ProfileSkeleton = () => (
  <div className="mx-auto max-w-6xl px-4 py-12">
    <div className="mb-12 flex items-center justify-between">
      <Skeleton className="h-12 w-64" />
      <Skeleton className="h-10 w-24 rounded-xl" />
    </div>
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-4">
        <div className="rounded-3xl bg-[#111] border border-white/5 p-8 space-y-6">
          <div className="flex flex-col items-center">
            <Skeleton className="h-24 w-24 rounded-3xl" />
            <Skeleton className="mt-4 h-8 w-32" />
            <Skeleton className="mt-2 h-4 w-48" />
            <Skeleton className="mt-4 h-6 w-20 rounded-full" />
          </div>
          <div className="space-y-4">
            <Skeleton className="h-12 w-full rounded-2xl" />
            <Skeleton className="h-12 w-full rounded-2xl" />
            <Skeleton className="h-14 w-full rounded-2xl" />
          </div>
        </div>
      </div>
      <div className="lg:col-span-8 space-y-6">
        <Skeleton className="h-40 w-full rounded-3xl" />
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="h-[400px] rounded-3xl" />
          <Skeleton className="h-[400px] rounded-3xl" />
        </div>
      </div>
    </div>
  </div>
);

export const TournamentDetailsSkeleton = () => (
  <div className="mx-auto max-w-4xl px-4 py-12 space-y-8">
    <Skeleton className="h-6 w-32" />
    <div className="rounded-[3rem] bg-[#111] border border-white/5 p-8 lg:p-12 space-y-12">
      <div className="space-y-4">
        <div className="flex gap-4">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-40 rounded-full" />
        </div>
        <Skeleton className="h-16 w-3/4" />
      </div>
      <div className="grid gap-8 md:grid-cols-3">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
      <div className="flex gap-8 border-b border-white/5 pb-4">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-6 w-24" />
      </div>
      <div className="space-y-6">
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-3xl" />
      </div>
    </div>
  </div>
);
