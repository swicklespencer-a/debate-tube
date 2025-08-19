// Learn.jsx - Premium learning content hub with navigation between different educational sections
import React from 'react';
import { NavLink, Routes, Route } from 'react-router-dom';
import MembershipPage from './watch/MembershipPage.jsx';
import ReviewPage from './review/ReviewPage.jsx';

export default function Learn() {
  return (
    <div className="min-h-screen">
      <div className="fixed left-0 right-0 bg-white/90 backdrop-blur-md z-20 border-b border-gray-200 top-16 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex space-x-8">
          <NavLink
            to="/learn"
            end
            className={({ isActive }) =>
              isActive
                ? 'pb-2 border-b-2 border-sky-600 font-semibold text-sky-600 transition-colors'
                : 'pb-2 text-gray-600 hover:text-sky-700 font-medium transition-colors'
            }
          >
            Premium
          </NavLink>
          <NavLink
            to="/learn/review"
            className={({ isActive }) =>
              isActive
                ? 'pb-2 border-b-2 border-sky-600 font-semibold text-sky-600 transition-colors'
                : 'pb-2 text-gray-600 hover:text-sky-700 font-medium transition-colors'
            }
          >
            Review
          </NavLink>
        </div>
      </div>

      <div className="pt-28">
        <Routes>
          <Route index element={<MembershipPage />} />
          <Route path="review" element={<ReviewPage />} />
        </Routes>
      </div>
    </div>
  );
}