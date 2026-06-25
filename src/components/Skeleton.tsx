/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export const CardSkeleton: React.FC = () => {
  return (
    <div className="bg-[#161616] border border-[#262626] rounded-xl p-4 animate-pulse">
      <div className="h-4 bg-[#262626] rounded w-1/3 mb-3"></div>
      <div className="h-7 bg-[#262626] rounded w-2/3 mb-2"></div>
      <div className="h-3 bg-[#262626] rounded w-1/2"></div>
    </div>
  );
};

export const ChartSkeleton: React.FC = () => {
  return (
    <div className="bg-[#161616] border border-[#262626] rounded-xl p-4 animate-pulse flex flex-col h-[300px]">
      <div className="h-4 bg-[#262626] rounded w-1/4 mb-5"></div>
      <div className="flex-1 flex items-end gap-2.5 px-2">
        <div className="bg-[#262626] rounded-t w-full h-[40%]"></div>
        <div className="bg-[#262626] rounded-t w-full h-[70%]"></div>
        <div className="bg-[#262626] rounded-t w-full h-[55%]"></div>
        <div className="bg-[#262626] rounded-t w-full h-[85%]"></div>
        <div className="bg-[#262626] rounded-t w-full h-[30%]"></div>
        <div className="bg-[#262626] rounded-t w-full h-[95%]"></div>
      </div>
    </div>
  );
};

export const DonutSkeleton: React.FC = () => {
  return (
    <div className="bg-[#161616] border border-[#262626] rounded-xl p-4 animate-pulse flex flex-col items-center justify-between h-[300px]">
      <div className="h-4 bg-[#262626] rounded w-1/3 self-start mb-4"></div>
      <div className="h-28 w-28 rounded-full border-[12px] border-[#262626] flex items-center justify-center">
        <div className="h-8 bg-[#262626] rounded w-10"></div>
      </div>
      <div className="w-full flex gap-1.5 justify-center mt-3">
        <div className="h-3 bg-[#262626] rounded w-14"></div>
        <div className="h-3 bg-[#262626] rounded w-14"></div>
        <div className="h-3 bg-[#262626] rounded w-14"></div>
      </div>
    </div>
  );
};

export const TableRowSkeleton: React.FC = () => {
  return (
    <div className="flex items-center justify-between p-3 border-b border-[#262626] animate-pulse">
      <div className="flex items-center gap-2.5">
        <div className="h-8 w-8 bg-[#262626] rounded-lg"></div>
        <div>
          <div className="h-3 bg-[#262626] rounded w-28 mb-1.5"></div>
          <div className="h-2.5 bg-[#262626] rounded w-16"></div>
        </div>
      </div>
      <div className="flex flex-col items-end">
        <div className="h-3 bg-[#262626] rounded w-12 mb-1.5"></div>
        <div className="h-2.5 bg-[#262626] rounded w-10"></div>
      </div>
    </div>
  );
};

export const ListSkeleton: React.FC<{ count?: number }> = ({ count = 5 }) => {
  return (
    <div className="bg-[#161616] border border-[#262626] rounded-xl divide-y divide-[#262626] overflow-hidden">
      {Array.from({ length: count }).map((_, idx) => (
        <TableRowSkeleton key={idx} />
      ))}
    </div>
  );
};
