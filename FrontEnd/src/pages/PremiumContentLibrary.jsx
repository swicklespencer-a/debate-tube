// PremiumContentLibrary.jsx - Premium content access page for debate learning materials
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { auth, db } from '../firebase';
import { 
  collection, 
  getDocs, 
  doc, 
  getDoc,
  orderBy,
  query
} from 'firebase/firestore';

export default function PremiumContentLibrary() {
  const [user, setUser] = useState(null);
  const [userMembership, setUserMembership] = useState(null);
  const [content, setContent] = useState([]);
  const [filteredContent, setFilteredContent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const membershipHierarchy = {
    'basic': 1,
    'premium': 2,
    'premium_plus': 3
  };

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(user => {
      setUser(user);
      if (user) {
        fetchUserMembership(user.uid);
      } else {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (content.length > 0 && userMembership !== null) {
      applyFilter();
    }
  }, [content, filter, userMembership]);

  const fetchUserMembership = async (userId) => {
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        setUserMembership(userData.membershipTier || null);
      }
    } catch (error) {
      console.error('Error fetching user membership:', error);
      setUserMembership(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchContent = async () => {
    try {
      const q = query(collection(db, 'premiumContent'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const contentList = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setContent(contentList);
    } catch (error) {
      console.error('Error fetching content:', error);
    }
  };

  const applyFilter = () => {
    let filtered = content;

    if (filter !== 'all') {
      filtered = content.filter(item => item.membershipTier === filter);
    }

    if (userMembership) {
      filtered = filtered.filter(item => {
        const requiredTier = item.membershipTier || 'basic';
        const userTierLevel = membershipHierarchy[userMembership] || 0;
        const requiredTierLevel = membershipHierarchy[requiredTier] || 1;
        return userTierLevel >= requiredTierLevel;
      });
    }

    setFilteredContent(filtered);
  };

  const getMembershipBadgeClasses = (tier) => {
    switch (tier) {
      case 'basic':
        return 'bg-gray-100 text-gray-800';
      case 'premium':
        return 'bg-yellow-100 text-yellow-800';
      case 'premium_plus':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatMembershipTier = (tier) => {
    if (tier === 'premium_plus') return 'Premium+';
    return tier.charAt(0).toUpperCase() + tier.slice(1);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
          <div className="w-16 h-16 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full mx-auto mb-6 animate-pulse"></div>
          <p className="text-gray-600">Loading content...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center max-w-md">
          <div className="w-16 h-16 bg-gradient-to-r from-red-500 to-pink-500 rounded-full mx-auto mb-6 flex items-center justify-center">
            <div className="w-8 h-8 text-white font-bold text-xl">🔒</div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Login Required</h2>
          <p className="text-gray-600 mb-6">Please log in to access premium content.</p>
          <Link
            to="/login"
            className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold"
          >
            Login
          </Link>
        </div>
      </div>
    );
  }

  if (!userMembership) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center max-w-md">
          <div className="w-16 h-16 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-full mx-auto mb-6 flex items-center justify-center">
            <div className="w-8 h-8 text-white font-bold text-xl">⭐</div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Membership Required</h2>
          <p className="text-gray-600 mb-6">Upgrade to a premium membership to access exclusive content.</p>
          <Link
            to="/learn"
            className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold"
          >
            View Memberships
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200 mb-8">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              Premium <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">Content</span>
            </h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Access exclusive debate analysis, tutorials, and strategic insights from top coaches and competitors
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-4 mb-6">
            <button
              onClick={() => setFilter('all')}
              className={`px-6 py-3 rounded-xl font-semibold transition-all duration-200 ${
                filter === 'all' 
                  ? 'bg-indigo-600 text-white shadow-lg' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All Content
            </button>
            <button
              onClick={() => setFilter('basic')}
              className={`px-6 py-3 rounded-xl font-semibold transition-all duration-200 ${
                filter === 'basic' 
                  ? 'bg-indigo-600 text-white shadow-lg' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Basic
            </button>
            <button
              onClick={() => setFilter('premium')}
              className={`px-6 py-3 rounded-xl font-semibold transition-all duration-200 ${
                filter === 'premium' 
                  ? 'bg-indigo-600 text-white shadow-lg' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Premium
            </button>
            <button
              onClick={() => setFilter('premium_plus')}
              className={`px-6 py-3 rounded-xl font-semibold transition-all duration-200 ${
                filter === 'premium_plus' 
                  ? 'bg-indigo-600 text-white shadow-lg' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Premium+
            </button>
          </div>
        </div>

        {filteredContent.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-xl p-12 text-center border border-gray-200">
            <div className="w-16 h-16 bg-gradient-to-r from-gray-100 to-gray-200 rounded-full mx-auto mb-4 flex items-center justify-center">
              <div className="w-8 h-8 text-gray-400 font-bold text-lg">📚</div>
            </div>
            <h3 className="text-lg font-semibold text-gray-700 mb-2">No content found</h3>
            <p className="text-gray-500">
              {filter === 'all' ? 'No premium content available yet.' :
               `No ${filter} content available. Try a different filter or check back later.`}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredContent.map((item) => (
              <div key={item.id} className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200 hover:shadow-xl transition-shadow duration-200">
                <div className="flex items-start justify-between mb-4">
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getMembershipBadgeClasses(item.membershipTier)}`}>
                    {formatMembershipTier(item.membershipTier)}
                  </span>
                  {item.views && (
                    <span className="text-sm text-gray-500">
                      👁 {item.views} views
                    </span>
                  )}
                </div>

                <h3 className="text-xl font-bold text-gray-900 mb-3">{item.title}</h3>
                <p className="text-gray-600 mb-4 line-clamp-3">{item.description}</p>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500">
                    Added: {item.createdAt?.toDate?.()?.toLocaleDateString() || 'Unknown'}
                  </span>
                  <Link
                    to={`/premium/${item.id}`}
                    className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium"
                  >
                    View Content →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}